import { ForbiddenException, Logger } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';
import { invalidate } from '../cache/cache';
import { ROUTINE_KEYS, tagsForWrite } from '../cache/invalidation';
import type { AccessScope } from '../auth/access-scope';
import { AuditEntry, RequestStore, requestContext } from '../request-context';

/**
 * One Prisma middleware for the two rules that must hold on every query:
 * company scope and the audit trail.
 */

// ---------------------------------------------------------------- company scope

type ModelRule = {
  read: (s: AccessScope) => object;
  write: (s: AccessScope) => object;
  /** Throws unless a new/changed row stays inside what the user may write. */
  check?: (s: AccessScope, data: any, isCreate: boolean) => boolean;
};

const DENY = { id: '__none__' };

/** A value being written to `field` must equal `allowed`; creates must supply it. */
const stays = (field: string, allowed: string, data: any, isCreate: boolean) =>
  data[field] === undefined ? !isCreate : data[field] === allowed;

/** Records owned by one company: read from self and parents, written by self only. */
const companyOwned: ModelRule = {
  read: (s) => ({ company_id: { in: s.readCompanyIds } }),
  write: (s) => ({ company_id: s.companyId }),
  check: (s, data, isCreate) => stays('company_id', s.companyId, data, isCreate),
};

/** Same, but company_id = null means organisation-wide (only admins edit those). */
const companyOrShared: ModelRule = {
  read: (s) => ({ OR: [{ company_id: null }, { company_id: { in: s.readCompanyIds } }] }),
  write: (s) => ({ company_id: s.companyId }),
  check: companyOwned.check,
};

/** Organisation-wide catalogues: the module permission decides who may write. */
const organizationOwned: ModelRule = {
  read: (s) => ({ organization_id: s.organizationId }),
  write: (s) => ({ organization_id: s.organizationId }),
  check: (s, data, isCreate) => stays('organization_id', s.organizationId, data, isCreate),
};

const inOrganization = (rule: ModelRule): ModelRule => ({
  read: (s) => ({ AND: [{ organization_id: s.organizationId }, rule.read(s)] }),
  write: (s) => ({ AND: [{ organization_id: s.organizationId }, rule.write(s)] }),
  check: (s, data, isCreate) =>
    stays('organization_id', s.organizationId, data, isCreate) && rule.check!(s, data, isCreate),
});

const employeeFilter = (s: AccessScope) => ({
  company_id: s.companyId,
  ...(s.employeeIds ? { id: { in: s.employeeIds } } : {}),
});

/** Child rows of an employee follow the employee's visibility. */
const employeeChild: ModelRule = {
  read: (s) => ({ employee: employeeFilter(s) }),
  write: (s) => ({ employee: employeeFilter(s) }),
  check: (s, data) => !s.employeeIds || !data.employee_id || s.employeeIds.includes(data.employee_id),
};

const RULES: Partial<Record<Prisma.ModelName, ModelRule>> = {
  Organization: { read: (s) => ({ id: s.organizationId }), write: () => DENY, check: () => false },
  Company: {
    read: (s) => ({ id: { in: s.readCompanyIds } }),
    write: (s) => ({ id: s.companyId }),
    check: (_s, _data, isCreate) => !isCreate,
  },
  BusinessUnit: inOrganization(companyOrShared),
  Skill: inOrganization(companyOrShared),
  JobFamily: companyOrShared,
  Job: companyOrShared,
  Division: companyOwned,
  Location: companyOwned,
  Branch: companyOwned,
  CostCenter: companyOwned,
  Department: companyOwned,
  Grade: companyOwned,
  Position: companyOwned,
  OrganizationTree: companyOwned,
  JobProfile: organizationOwned,
  FiscalYear: organizationOwned,
  Employee: {
    read: employeeFilter,
    write: employeeFilter,
    check: companyOwned.check,
  },
  Document: employeeChild,
  EmploymentHistory: employeeChild,
  EmergencyContact: employeeChild,
  FamilyMember: employeeChild,
  EmployeeAssignment: employeeChild,
  // Attendance: device data belongs to one company; enrollments follow the employee they belong to.
  Holiday: companyOwned,
  BreakPolicy: companyOwned,
  ShiftTemplate: companyOwned,
  RotationPattern: companyOwned,
  ShiftAssignment: companyOwned,
  ScheduledShift: {
    read: employeeChild.read,
    write: employeeChild.write,
    check: (s, data, isCreate) => companyOwned.check!(s, data, isCreate) && employeeChild.check!(s, data, isCreate),
  },
  AttendanceDevice: companyOwned,
  AttendancePunch: companyOwned,
  AttendancePunchChange: companyOwned,
  AttendanceLeave: companyOwned,
  AttendancePolicy: companyOwned,
  DeviceSyncLog: companyOwned,
  LocalConnector: companyOwned,
  ConnectorEnrollmentToken: companyOwned,
  AttendanceEnrollment: {
    read: employeeChild.read,
    write: employeeChild.write,
    check: (s, data, isCreate) => companyOwned.check!(s, data, isCreate) && employeeChild.check!(s, data, isCreate),
  },
};

const READS = ['findUnique', 'findUniqueOrThrow', 'findFirst', 'findFirstOrThrow', 'findMany', 'count', 'aggregate', 'groupBy'];
const FILTERED_WRITES = ['update', 'updateMany', 'delete', 'deleteMany', 'upsert'];

function applyScope(params: Prisma.MiddlewareParams, scope: AccessScope) {
  const rule = RULES[params.model as Prisma.ModelName];
  if (!rule) return;
  const { action } = params;
  const args = (params.args ??= {});

  const restrict = (filter: object) => {
    const where = args.where ?? {};
    args.where = { ...where, AND: [...[where.AND ?? []].flat(), filter] };
  };
  const verify = (data: any, isCreate: boolean) => {
    if (rule.check && !rule.check(scope, data ?? {}, isCreate)) {
      throw new ForbiddenException('You can only change records of your own company');
    }
  };

  if (READS.includes(action)) restrict(rule.read(scope));
  else if (FILTERED_WRITES.includes(action)) restrict(rule.write(scope));

  if (action === 'create') verify(args.data, true);
  if (action === 'createMany') [args.data].flat().forEach((d) => verify(d, true));
  if (action === 'update' || action === 'updateMany') verify(args.data, false);
  if (action === 'upsert') {
    verify(args.create, true);
    verify(args.update, false);
  }
}

// ---------------------------------------------------------------- audit trail

const AUDITED_ACTIONS = ['create', 'createMany', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany'];
// Tokens are secrets; the two join tables are recorded through their parent's update.
// Raw device imports are recorded in DeviceSyncLog, not punch by punch.
const NOT_AUDITED = ['AttendancePunch', 'DeviceSyncLog', 'ScheduledShift', 'AuditLog', 'RefreshToken', 'PasswordResetToken', 'FiscalYearMonth', 'JobProfileSkill'];
const SECRET_KEYS = ['password_hash', 'token_hash', 'credential_hash'];
/** A login stamping last_login is not a change anyone needs to review. */
const IGNORED_ONLY_KEYS = ['last_login'];

export const toJson = (value: unknown): string | null =>
  value == null
    ? null
    : JSON.stringify(value, (key, v) =>
        SECRET_KEYS.includes(key) ? '[hidden]' : typeof v === 'bigint' ? v.toString() : v,
      );

const delegate = (client: any, model: string) => client[model[0].toLowerCase() + model.slice(1)];

export async function saveAudit(client: PrismaClient, store: RequestStore | undefined, entries: AuditEntry[]) {
  for (const entry of entries) {
    try {
      await client.auditLog.create({
        data: {
          ...entry,
          performed_by: store?.user?.id ?? 'system',
          ip_address: store?.ip ?? null,
          user_agent: store?.userAgent ?? null,
        },
      });
    } catch (error) {
      new Logger('Audit').error(`Could not record ${entry.action} ${entry.entity_type} ${entry.entity_id}`, error as any);
    }
  }
}

export function registerDataHooks(client: PrismaClient) {
  // Cache invalidation, after the write has reached the database. Inside a transaction the change
  // is not visible to others yet, so it waits until the request has finished (see http.ts).
  client.$use(async (params, next) => {
    const result = await next(params);
    const tags = tagsForWrite(params.model, params.action, params.args?.data);
    const store = requestContext.getStore();
    if (tags.length) {
      if (params.runInTransaction && store) tags.forEach((tag) => (store.pendingCache ??= new Set()).add(tag));
      else await invalidate(tags);
    }
    return result;
  });

  client.$use(async (params, next) => {
    const store = requestContext.getStore();
    if (params.model && store?.scope) applyScope(params, store.scope);

    const { model, action, args } = params;
    if (!model || !AUDITED_ACTIONS.includes(action) || NOT_AUDITED.includes(model)) return next(params);
    const data = action === 'upsert' ? args?.update : args?.data;
    if (data && Object.keys(data).every((k) => IGNORED_ONLY_KEYS.includes(k) || !!ROUTINE_KEYS[model]?.includes(k))) return next(params);

    // Read what is about to change, using the same (already scoped) filter.
    let before: any[] = [];
    if (['update', 'delete', 'upsert'].includes(action)) {
      const row = await delegate(client, model).findUnique({ where: args.where });
      if (row) before = [row];
    } else if (action === 'updateMany' || action === 'deleteMany') {
      before = await delegate(client, model).findMany({ where: args?.where });
    }

    const result = await next(params);

    const entityType = model.replace(/([a-z])([A-Z])/g, '$1_$2').toUpperCase();
    const entry = (id: string, kind: AuditEntry['action'], oldValue: unknown, newValue: unknown): AuditEntry => ({
      entity_type: entityType,
      entity_id: id,
      action: kind,
      old_values: toJson(oldValue),
      new_values: toJson(newValue),
    });

    let entries: AuditEntry[];
    if (action === 'create') entries = [entry(result.id, 'CREATE', null, args.data)];
    else if (action === 'createMany') entries = [args.data].flat().map((d: any) => entry(d.id ?? '(bulk)', 'CREATE', null, d));
    else if (action === 'delete') entries = before.map((row) => entry(row.id, 'DELETE', row, null));
    else if (action === 'deleteMany') entries = before.map((row) => entry(row.id, 'DELETE', row, null));
    else if (action === 'upsert' && !before.length) entries = [entry(result.id, 'CREATE', null, args.create)];
    else entries = before.map((row) => entry(row.id, 'UPDATE', row, data));

    // Writing on another connection during a SQLite transaction would block, and a
    // rolled-back change must not be recorded: hold these until the request succeeds.
    if (params.runInTransaction && store) store.pendingAudit.push(...entries);
    else await saveAudit(client, store, entries);

    return result;
  });
}
