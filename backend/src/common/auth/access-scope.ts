import type { PrismaClient } from '@prisma/client';
import { ancestorIds } from '../company-scope';
import type { LevelScope } from './menu-access';
import { ADMIN_ROLE } from './permissions';

export interface AccessScope {
  organizationId: string;
  companyId: string;
  /** Own company and its parents: whose shared records may be read. */
  readCompanyIds: string[];
  /** Employee ids this user may see; null = every employee of their company. */
  employeeIds: string[] | null;
}

const NOTHING = '__none__';

const roleScope = (roles: string[]): LevelScope =>
  roles.includes('HR') || roles.includes('Payroll') ? 'company' : roles.includes('Manager') ? 'reports' : 'own';

/** null = unrestricted (admin). A user with no employee link sees no company data. */
export async function resolveScope(
  prisma: PrismaClient,
  roles: string[],
  employeeId: string | null,
  levelScope: LevelScope | null = null,
): Promise<AccessScope | null> {
  if (roles.includes(ADMIN_ROLE)) return null;

  const employee = employeeId
    ? await prisma.employee.findUnique({
        where: { id: employeeId },
        select: { id: true, company_id: true, company: { select: { organization_id: true } } },
      })
    : null;
  if (!employee) {
    return { organizationId: NOTHING, companyId: NOTHING, readCompanyIds: [], employeeIds: [] };
  }

  const organizationId = employee.company.organization_id;
  const companies = await prisma.company.findMany({
    where: { organization_id: organizationId },
    select: { id: true, parent_company_id: true },
  });

  const reach = levelScope ?? roleScope(roles);
  let employeeIds: string[] | null = [employee.id];
  if (reach === 'company') {
    employeeIds = null;
  } else if (reach === 'reports') {
    const staff = await prisma.employee.findMany({
      where: { company_id: employee.company_id },
      select: { id: true, reporting_to_id: true },
    });
    // The whole reporting line below the manager, not only direct reports.
    for (let i = 0; i < employeeIds.length; i++) {
      for (const e of staff) {
        if (e.reporting_to_id === employeeIds[i] && !employeeIds.includes(e.id)) employeeIds.push(e.id);
      }
    }
  }

  return {
    organizationId,
    companyId: employee.company_id,
    readCompanyIds: ancestorIds(companies, employee.company_id),
    employeeIds,
  };
}
