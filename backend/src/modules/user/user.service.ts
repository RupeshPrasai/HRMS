import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { requestContext, runUnscoped } from '@/common/request-context';
import { saveAudit, toJson } from '@/common/database/data-hooks';
import { hashPassword, temporaryPassword } from '@/common/auth/password';
import { ACTIONS, ADMIN_ROLE, RESOURCES } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/auth-user';
import { effectiveAccess, LevelScope } from '@/common/auth/menu-access';
import { syncLevelRoles } from '@/common/auth/level-roles';
import { mailConfigured, sendInvitation } from '@/common/mail';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

const SELECT = {
  id: true, username: true, email: true, first_name: true, middle_name: true, last_name: true,
  employee_id: true, is_active: true, last_login: true, created_at: true,
  must_change_password: true, deactivated_at: true, deactivation_reason: true,
  roles: { select: { name: true } },
} as const;

@Injectable()
export class UserService {
  private readonly logger = new Logger('Users');

  constructor(private prisma: PrismaService) {}

  async findAll(actor: AuthUser) {
    // This employee query is company scoped, which in turn scopes the user list.
    const employees = await this.prisma.employee.findMany({
      select: { id: true, employee_id: true, first_name: true, last_name: true },
    });
    const byId = new Map(employees.map((e) => [e.id, e]));
    const users = await this.prisma.user.findMany({
      where: this.isAdmin(actor) ? {} : { OR: [{ id: actor.id }, { employee_id: { in: [...byId.keys()] } }] },
      select: SELECT,
      orderBy: { username: 'asc' },
    });
    return users.map((u) => this.view(u, byId.get(u.employee_id)));
  }

  async create(actor: AuthUser, dto: CreateUserDto) {
    const roles = dto.roles?.length ? dto.roles : ['Employee'];
    await this.checkRoles(actor, roles);
    const employeeId = await this.checkEmployeeLink(dto.employee_id);
    if (!this.isAdmin(actor) && !employeeId) {
      throw new BadRequestException('Choose the employee this login belongs to');
    }
    const email = dto.email.trim().toLowerCase();
    await this.checkUnique(dto.username, email);
    if (dto.invite) this.requireMail();
    const password = dto.password || temporaryPassword();

    const user = await this.prisma.user.create({
      data: {
        username: dto.username.trim(),
        email,
        password_hash: await hashPassword(password),
        must_change_password: dto.must_change_password ?? true,
        first_name: dto.first_name,
        middle_name: dto.middle_name,
        last_name: dto.last_name,
        employee_id: employeeId,
        is_active: dto.is_active ?? true,
        roles: { connect: roles.map((name) => ({ name })) },
      },
      select: SELECT,
    });
    // Someone already placed in an access level gets the role that goes with it.
    if (employeeId) await syncLevelRoles(this.prisma, [employeeId], true);
    const saved = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: SELECT });
    // A generated password is returned this once; only its hash is stored.
    const invite_sent = dto.invite ? await this.sendInvite(saved, password) : undefined;
    return { ...this.view(saved), temporary_password: dto.password ? null : password, invite_sent };
  }

  async update(actor: AuthUser, id: string, dto: UpdateUserDto) {
    const target = (await this.findAll(actor)).find((u) => u.id === id);
    if (!target) throw new NotFoundException('User not found');
    const isAdmin = this.isAdmin(actor);
    if (!isAdmin && target.roles.includes(ADMIN_ROLE)) {
      throw new ForbiddenException('Only an administrator can change an administrator');
    }

    const self = id === actor.id;
    const rolesChange = !!dto.roles && [...dto.roles].sort().join() !== [...target.roles].sort().join();
    const linkChange = dto.employee_id !== undefined && (dto.employee_id || null) !== target.employee_id;
    if (self && dto.password) throw new BadRequestException('Use Change password for your own password');
    if (self && dto.is_active === false) throw new BadRequestException('You cannot deactivate your own account');
    if (self && !isAdmin && (rolesChange || linkChange)) {
      throw new ForbiddenException('You cannot change your own roles or employee link');
    }
    if (rolesChange) await this.checkRoles(actor, dto.roles!);
    if (dto.invite) {
      // Only a hash is stored, so an invitation can carry only a password set along with it.
      if (!dto.password) throw new BadRequestException('Set a new password to send an invitation');
      this.requireMail();
    }

    const losesAdmin =
      target.is_active && target.roles.includes(ADMIN_ROLE) &&
      (dto.is_active === false || (!!dto.roles && !dto.roles.includes(ADMIN_ROLE)));
    if (losesAdmin) {
      const others = await this.prisma.user.count({
        where: { id: { not: id }, is_active: true, roles: { some: { name: ADMIN_ROLE } } },
      });
      if (!others) throw new BadRequestException('At least one active administrator is required');
    }

    const email = dto.email?.trim().toLowerCase();
    if (email && email !== target.email) await this.checkUnique(undefined, email, id);

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        first_name: dto.first_name,
        middle_name: dto.middle_name,
        last_name: dto.last_name,
        email,
        is_active: dto.is_active,
        ...(dto.is_active === false && target.is_active
          ? { deactivated_at: new Date(), deactivation_reason: dto.deactivation_reason?.trim() || null }
          : {}),
        ...(dto.is_active === true && !target.is_active ? { deactivated_at: null, deactivation_reason: null } : {}),
        ...(linkChange ? { employee_id: await this.checkEmployeeLink(dto.employee_id, id) } : {}),
        ...(dto.password ? { password_hash: await hashPassword(dto.password), must_change_password: dto.must_change_password ?? true } : {}),
        ...(rolesChange ? { roles: { set: dto.roles!.map((name) => ({ name })) } } : {}),
      },
      select: SELECT,
    });
    // A new password or deactivation signs the user out everywhere. So does reactivation,
    // so that a login left over from before cannot come back to life.
    if (dto.password || dto.is_active === false || (dto.is_active === true && !target.is_active)) {
      await this.prisma.refreshToken.deleteMany({ where: { user_id: id } });
    }
    if (linkChange && user.employee_id) await syncLevelRoles(this.prisma, [user.employee_id], true);
    const invite_sent = dto.invite ? await this.sendInvite(user, dto.password!) : undefined;
    return { ...this.view(user), invite_sent };
  }

  /** Checked before saving, so asking for an invitation never leaves a login nobody was told about. */
  private requireMail() {
    if (!mailConfigured()) {
      throw new BadRequestException('Email is not set up, so no invitation can be sent. Add SMTP_HOST to the backend .env, or press OK to save without one.');
    }
  }

  private sendInvite(user: { email: string; first_name: string | null; username: string; must_change_password: boolean }, password: string) {
    return sendInvitation(user.email, user.first_name ?? undefined, user.username, password, user.must_change_password).then(
      () => true,
      (err) => (this.logger.error(`Invitation to ${user.email} failed: ${err.message}`), false),
    );
  }

  /** One user with what they can do, where they are signed in and, for administrators, what changed. */
  async findOne(actor: AuthUser, id: string) {
    const user = (await this.findAll(actor)).find((u) => u.id === id);
    if (!user) throw new NotFoundException('User not found');

    const roles = await this.prisma.role.findMany({
      where: { name: { in: user.roles } },
      include: { permissions: true },
    });
    const access = await effectiveAccess(this.prisma, { employee_id: user.employee_id, roles });
    const tokens = await this.prisma.refreshToken.findMany({
      where: { user_id: id },
      select: { session_id: true, created_at: true, expires_at: true, revoked_at: true },
      orderBy: { created_at: 'asc' },
    });
    // Each refresh adds a token, so the first one dates the sign-in and the live one the last activity.
    const started = new Map<string, Date>();
    for (const t of tokens) if (!started.has(t.session_id)) started.set(t.session_id, t.created_at);
    const sessions = tokens
      .filter((t) => !t.revoked_at && t.expires_at > new Date())
      .map((t) => ({ id: t.session_id, signed_in: started.get(t.session_id), last_active: t.created_at }))
      .reverse();

    // The audit log spans every company, so only administrators read it.
    const activity = this.isAdmin(actor)
      ? await this.prisma.auditLog.findMany({
          where: { OR: [{ entity_type: 'USER', entity_id: id }, { performed_by: id }] },
          select: { id: true, entity_type: true, action: true, performed_by: true, created_at: true },
          orderBy: { created_at: 'desc' },
          take: 20,
        })
      : [];
    const names = new Map(
      (await this.prisma.user.findMany({
        where: { id: { in: activity.map((a) => a.performed_by) } },
        select: { id: true, username: true },
      })).map((u) => [u.id, u.username]),
    );

    return {
      ...user,
      permissions: access.permissions,
      data_access: this.dataAccess(user.roles, !!user.employee_id, access.level_scope),
      sessions,
      activity: activity.map((a) => ({ ...a, performed_by: names.get(a.performed_by) ?? a.performed_by })),
    };
  }

  async resetPassword(actor: AuthUser, id: string) {
    await this.manageable(actor, id);
    const password = temporaryPassword();
    await this.prisma.user.update({
      where: { id },
      data: { password_hash: await hashPassword(password), must_change_password: true },
    });
    await this.prisma.refreshToken.deleteMany({ where: { user_id: id } });
    await this.prisma.passwordResetToken.deleteMany({ where: { user_id: id } });
    return { temporary_password: password };
  }

  async signOut(actor: AuthUser, id: string) {
    await this.manageable(actor, id);
    await this.prisma.refreshToken.deleteMany({ where: { user_id: id } });
    // Sessions are not audited on their own, so the forced sign-out is recorded here.
    await saveAudit(this.prisma, requestContext.getStore(), [
      { entity_type: 'USER', entity_id: id, action: 'UPDATE', old_values: null, new_values: toJson({ signed_out: true }) },
    ]);
    return { message: 'Signed out' };
  }

  /** Someone else's account that this actor is allowed to act on. */
  private async manageable(actor: AuthUser, id: string) {
    if (id === actor.id) throw new BadRequestException('Use Change password or Sign out for your own account');
    const target = (await this.findAll(actor)).find((u) => u.id === id);
    if (!target) throw new NotFoundException('User not found');
    if (!this.isAdmin(actor) && target.roles.includes(ADMIN_ROLE)) {
      throw new ForbiddenException('Only an administrator can change an administrator');
    }
    return target;
  }

  /** Mirrors resolveScope in common/auth/access-scope.ts. */
  private dataAccess(roles: string[], linked: boolean, level: LevelScope | null) {
    if (roles.includes(ADMIN_ROLE)) return 'Every company';
    if (!linked) return 'No company data (not linked to an employee record)';
    if (level ? level === 'company' : roles.includes('HR') || roles.includes('Payroll')) return 'Every employee of their own company';
    if (level ? level === 'reports' : roles.includes('Manager')) return 'Themselves and everyone who reports to them';
    return 'Their own record only';
  }

  async roles() {
    const roles = await this.prisma.role.findMany({ include: { permissions: true }, orderBy: { name: 'asc' } });
    return {
      resources: RESOURCES,
      actions: ACTIONS,
      roles: roles.map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        permissions: r.permissions.map((p) => `${p.resource}:${p.action}`),
      })),
    };
  }

  async setPermissions(actor: AuthUser, roleId: string, permissions: string[]) {
    if (!this.isAdmin(actor)) throw new ForbiddenException('Only an administrator can change role permissions');
    const role = await this.prisma.role.findUnique({ where: { id: roleId } });
    if (!role) throw new NotFoundException('Role not found');
    if (role.name === ADMIN_ROLE) throw new BadRequestException('The Admin role always has full access');
    const found = await this.prisma.permission.findMany({ where: { name: { in: permissions } } });
    if (found.length !== new Set(permissions).size) throw new BadRequestException('Unknown permission');
    await this.prisma.role.update({
      where: { id: roleId },
      data: { permissions: { set: permissions.map((name) => ({ name })) } },
    });
    return this.roles();
  }

  private isAdmin(user: AuthUser) {
    return user.roles.includes(ADMIN_ROLE);
  }

  private view(user: any, employee?: { employee_id: string; first_name: string; last_name: string }) {
    return {
      ...user,
      roles: user.roles.map((r: { name: string }) => r.name),
      employee: employee
        ? { code: employee.employee_id, name: `${employee.first_name} ${employee.last_name}` }
        : null,
    };
  }

  private async checkRoles(actor: AuthUser, roles: string[]) {
    if (!this.isAdmin(actor) && roles.includes(ADMIN_ROLE)) {
      throw new ForbiddenException('Only an administrator can grant the Admin role');
    }
    const count = await this.prisma.role.count({ where: { name: { in: roles } } });
    if (count !== new Set(roles).size) throw new BadRequestException('Unknown role');
  }

  private async checkEmployeeLink(employeeId?: string | null, userId?: string) {
    if (!employeeId) return null;
    // Scoped: an employee of another company counts as not found.
    const employee = await this.prisma.employee.findUnique({ where: { id: employeeId } });
    if (!employee) throw new BadRequestException('Employee not found');
    const taken = await this.prisma.user.findFirst({
      where: { employee_id: employeeId, ...(userId ? { id: { not: userId } } : {}) },
    });
    if (taken) throw new ConflictException(`That employee is already linked to user "${taken.username}"`);
    return employeeId;
  }

  private async checkUnique(username?: string, email?: string, exceptId?: string) {
    const clash = await runUnscoped(() =>
      this.prisma.user.findFirst({
        where: {
          OR: [...(username ? [{ username: username.trim() }] : []), { email }],
          ...(exceptId ? { id: { not: exceptId } } : {}),
        },
      }),
    );
    if (clash) throw new ConflictException('A user with this username or email already exists');
  }
}
