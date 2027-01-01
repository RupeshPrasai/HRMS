import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { hashPassword, isHashed } from './password';
import { ADMIN_ROLE, DEFAULT_ROLES, RESOURCES, ACTIONS } from './permissions';
import { jwtSecret } from './jwt';

/** Idempotent start-up tasks that bring an existing database up to date. */
@Injectable()
export class BootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger('Bootstrap');

  constructor(private prisma: PrismaService) {}

  async onApplicationBootstrap() {
    if (/change|your-|secret-key/i.test(jwtSecret())) {
      this.logger.warn('JWT_SECRET looks like a placeholder. Set a long random value in backend/.env.');
    }
    await this.ensureRoles();
    await this.convertOldPasswords();
    await this.assignMissingRoles();
  }

  private async ensureRoles() {
    // Permissions that did not exist before this start: existing roles get theirs once.
    const added = new Set<string>();
    for (const resource of RESOURCES) {
      for (const action of ACTIONS) {
        const where = { resource_action: { resource, action } };
        if (!(await this.prisma.permission.findUnique({ where }))) {
          await this.prisma.permission.create({ data: { name: `${resource}:${action}`, resource, action } });
          added.add(`${resource}:${action}`);
        }
      }
    }
    for (const [name, role] of Object.entries(DEFAULT_ROLES)) {
      const existing = await this.prisma.role.findUnique({ where: { name }, include: { permissions: true } });
      const connect = role.permissions.map((p) => ({ name: p }));
      if (!existing) {
        await this.prisma.role.create({ data: { name, description: role.description, permissions: { connect } } });
      } else if (name === ADMIN_ROLE && existing.permissions.length < connect.length) {
        await this.prisma.role.update({ where: { name }, data: { permissions: { connect } } });
      } else {
        // Only brand-new permissions, so changes made on the Users screen are not undone.
        const fresh = connect.filter((p) => added.has(p.name));
        if (fresh.length) await this.prisma.role.update({ where: { name }, data: { permissions: { connect: fresh } } });
      }
    }
  }

  /** Base64 is reversible, so old passwords are re-hashed and keep working. */
  private async convertOldPasswords() {
    const users = await this.prisma.user.findMany({ select: { id: true, password_hash: true } });
    let converted = 0;
    for (const user of users.filter((u) => !isHashed(u.password_hash))) {
      const password = Buffer.from(user.password_hash, 'base64').toString('utf8');
      await this.prisma.user.update({ where: { id: user.id }, data: { password_hash: await hashPassword(password) } });
      converted++;
    }
    if (converted) this.logger.log(`Converted ${converted} password(s) to bcrypt`);
  }

  private async assignMissingRoles() {
    const users = await this.prisma.user.findMany({ include: { roles: true }, orderBy: { created_at: 'asc' } });
    let hasAdmin = users.some((u) => u.is_active && u.roles.some((r) => r.name === ADMIN_ROLE));

    for (const user of users.filter((u) => !u.roles.length)) {
      let role = 'Employee';
      if (user.employee_id) {
        const employee = await this.prisma.employee.findUnique({ where: { id: user.employee_id } });
        const wanted = this.systemRole(employee?.details);
        if (wanted && wanted !== ADMIN_ROLE && DEFAULT_ROLES[wanted]) role = wanted;
      } else if (!hasAdmin && user.is_active) {
        // The account that existed before roles were introduced becomes the administrator.
        role = ADMIN_ROLE;
        hasAdmin = true;
      }
      await this.prisma.user.update({ where: { id: user.id }, data: { roles: { connect: { name: role } } } });
      this.logger.log(`Gave user "${user.username}" the ${role} role`);
    }
  }

  private systemRole(details?: string | null): string | null {
    try {
      return details ? JSON.parse(details).system_role : null;
    } catch {
      return null;
    }
  }
}
