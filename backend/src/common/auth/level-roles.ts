import type { PrismaService } from '../database/prisma.service';
import { ADMIN_ROLE } from './permissions';

const LEVEL_ROLE: Record<string, string> = { employee: 'Employee', manager: 'Manager' };

/**
 * Gives the logins of these employees the role that matches their access level.
 * Admin and HR accounts are left alone, and so is anyone in a custom level.
 */
export async function syncLevelRoles(prisma: PrismaService, employeeIds: string[], onlyMembers = false) {
  if (!employeeIds.length) return;
  const members = await prisma.accessLevelMember.findMany({
    where: { employee_id: { in: employeeIds } },
    include: { level: { select: { type: true } } },
  });
  const typeOf = new Map(members.map((m) => [m.employee_id, m.level.type]));
  const users = await prisma.user.findMany({
    where: { employee_id: { in: employeeIds } },
    select: { id: true, employee_id: true, roles: { select: { name: true } } },
  });
  for (const user of users) {
    const type = typeOf.get(user.employee_id!);
    if (!type && onlyMembers) continue; // in no level: keep the role chosen by hand
    const wanted = LEVEL_ROLE[type ?? 'employee'];
    const current = user.roles.map((r) => r.name);
    if (!wanted || current.includes(ADMIN_ROLE) || current.includes('HR')) continue;
    const next = [...current.filter((r) => r !== 'Employee' && r !== 'Manager'), wanted];
    if (next.slice().sort().join() === current.slice().sort().join()) continue;
    await prisma.user.update({ where: { id: user.id }, data: { roles: { set: next.map((name) => ({ name })) } } });
  }
}
