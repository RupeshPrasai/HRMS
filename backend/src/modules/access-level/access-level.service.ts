import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { ADMIN_ROLE } from '@/common/auth/permissions';
import { syncLevelRoles } from '@/common/auth/level-roles';
import type { AuthUser } from '@/common/auth/auth-user';
import { CreateAccessLevelDto, UpdateAccessLevelDto } from './access-level.dto';

const DEFAULT_ID = 'default-employee';
const TYPES = ['employee', 'manager', 'custom'];
const VALUES = ['none', 'view', 'edit', 'edit-approval'];
/** What someone sees of their own record until an administrator decides otherwise. */
const BASIC_FIELDS = [
  'employee_id', 'first_name', 'middle_name', 'last_name', 'preferred_name', 'job_title', 'department_id',
  'division_id', 'location', 'reports_to_id', 'hire_date', 'employment_status', 'work_email', 'work_phone',
  'work_phone_ext', 'mobile_phone',
];

/** Only known values are stored; "none" is the same as leaving the field out. */
const clean = (access: unknown): string => {
  const entries = Object.entries((access ?? {}) as Record<string, unknown>);
  if (entries.length > 2000 || entries.some(([key, value]) => key.length > 100 || !VALUES.includes(value as string))) {
    throw new BadRequestException('Unknown field access value');
  }
  return JSON.stringify(Object.fromEntries(entries.filter(([, value]) => value !== 'none')));
};

@Injectable()
export class AccessLevelService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    await this.ensureDefault();
    const [levels, members, employees] = await Promise.all([
      this.prisma.accessLevel.findMany({ orderBy: { created_at: 'asc' } }),
      this.prisma.accessLevelMember.findMany(),
      // Company scoped, so nobody is listed whom the reader may not see.
      this.prisma.employee.findMany({ select: { id: true } }),
    ]);
    const visible = new Set(employees.map((e) => e.id));
    const assigned = new Set(members.map((m) => m.employee_id));
    return levels.map((level) => ({
      id: level.id,
      type: level.type,
      name: level.name,
      description: level.description,
      access: JSON.parse(level.access),
      is_default: level.is_default,
      created_at: level.created_at,
      member_ids: level.is_default
        ? employees.filter((e) => !assigned.has(e.id)).map((e) => e.id)
        : members.filter((m) => m.level_id === level.id && visible.has(m.employee_id)).map((m) => m.employee_id),
    }));
  }

  // Levels apply to every company, so only an administrator defines them.
  async create(actor: AuthUser, dto: CreateAccessLevelDto) {
    this.adminOnly(actor);
    const level = await this.prisma.accessLevel.create({
      data: { type: dto.type, name: dto.name.trim(), description: dto.description?.trim() ?? '', access: clean(dto.access) },
    });
    return { id: level.id };
  }

  async update(actor: AuthUser, id: string, dto: UpdateAccessLevelDto) {
    this.adminOnly(actor);
    await this.get(id);
    await this.prisma.accessLevel.update({
      where: { id },
      data: { name: dto.name.trim(), description: dto.description?.trim() ?? '', access: clean(dto.access) },
    });
    return { id };
  }

  async remove(actor: AuthUser, id: string) {
    this.adminOnly(actor);
    const level = await this.get(id);
    if (level.is_default) throw new BadRequestException('The default level cannot be deleted');
    const members = await this.prisma.accessLevelMember.findMany({ where: { level_id: id } });
    await this.prisma.accessLevel.delete({ where: { id } });
    await syncLevelRoles(this.prisma, members.map((m) => m.employee_id));
    return { id };
  }

  /** Moves employees into a level. The default level means "in no other level". */
  async setMembers(id: string, employeeIds: string[]) {
    const level = await this.get(id);
    const ids = [...new Set(employeeIds)];
    // Scoped: an employee of another company counts as not found.
    const found = await this.prisma.employee.count({ where: { id: { in: ids } } });
    if (found !== ids.length) throw new BadRequestException('Employee not found');

    await this.prisma.accessLevelMember.deleteMany({ where: { employee_id: { in: ids } } });
    if (!level.is_default) {
      for (const employee_id of ids) {
        await this.prisma.accessLevelMember.create({ data: { employee_id, level_id: id } });
      }
    }
    await syncLevelRoles(this.prisma, ids);
    return { id };
  }

  async import(actor: AuthUser, levels: any[]) {
    this.adminOnly(actor);
    let imported = 0;
    for (const row of levels.slice(0, 200)) {
      // The old id is kept, because time off categories refer to it.
      const id = String(row?.id ?? '');
      const name = String(row?.name ?? '').trim().slice(0, 100);
      if (!id || !name || !TYPES.includes(row.type)) continue;
      if (await this.prisma.accessLevel.findUnique({ where: { id } })) continue;
      await this.prisma.accessLevel.create({
        data: { id, type: row.type, name, description: String(row.description ?? '').slice(0, 500), access: clean(row.access) },
      });
      imported++;
      const wanted = Array.isArray(row.member_ids) ? row.member_ids.map(String) : [];
      const employees = await this.prisma.employee.findMany({ where: { id: { in: wanted } }, select: { id: true } });
      const taken = await this.prisma.accessLevelMember.findMany({ where: { employee_id: { in: wanted } } });
      const free = employees.map((e) => e.id).filter((e) => !taken.some((t) => t.employee_id === e));
      for (const employee_id of free) {
        await this.prisma.accessLevelMember.create({ data: { employee_id, level_id: id } });
      }
      await syncLevelRoles(this.prisma, free);
    }
    return { imported };
  }

  private adminOnly(actor: AuthUser) {
    if (!actor.roles.includes(ADMIN_ROLE)) throw new ForbiddenException('Only an administrator can change access levels');
  }

  private async get(id: string) {
    const level = await this.prisma.accessLevel.findUnique({ where: { id } });
    if (!level) throw new NotFoundException('Access level not found');
    return level;
  }

  private async ensureDefault() {
    if (await this.prisma.accessLevel.findUnique({ where: { id: DEFAULT_ID } })) return;
    await this.prisma.accessLevel.create({
      data: {
        id: DEFAULT_ID,
        type: 'employee',
        name: 'Basic (default)',
        description: 'For everyone who is not in another level: basic job and contact details of their own record.',
        access: JSON.stringify(Object.fromEntries(BASIC_FIELDS.map((f) => [f, 'view']))),
        is_default: true,
      },
    });
  }
}
