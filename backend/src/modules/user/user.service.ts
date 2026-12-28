import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { runUnscoped } from '@/common/request-context';
import { hashPassword } from '@/common/auth/password';
import { ACTIONS, ADMIN_ROLE, RESOURCES } from '@/common/auth/permissions';
import type { AuthUser } from '@/common/auth/auth-user';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

const SELECT = {
  id: true, username: true, email: true, first_name: true, last_name: true,
  employee_id: true, is_active: true, last_login: true, created_at: true,
  roles: { select: { name: true } },
} as const;

@Injectable()
export class UserService {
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

    const user = await this.prisma.user.create({
      data: {
        username: dto.username.trim(),
        email,
        password_hash: await hashPassword(dto.password),
        first_name: dto.first_name,
        last_name: dto.last_name,
        employee_id: employeeId,
        is_active: dto.is_active ?? true,
        roles: { connect: roles.map((name) => ({ name })) },
      },
      select: SELECT,
    });
    return this.view(user);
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
    if (self && dto.is_active === false) throw new BadRequestException('You cannot deactivate your own account');
    if (self && !isAdmin && (rolesChange || linkChange)) {
      throw new ForbiddenException('You cannot change your own roles or employee link');
    }
    if (rolesChange) await this.checkRoles(actor, dto.roles!);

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
        last_name: dto.last_name,
        email,
        is_active: dto.is_active,
        ...(linkChange ? { employee_id: await this.checkEmployeeLink(dto.employee_id, id) } : {}),
        ...(dto.password ? { password_hash: await hashPassword(dto.password) } : {}),
        ...(rolesChange ? { roles: { set: dto.roles!.map((name) => ({ name })) } } : {}),
      },
      select: SELECT,
    });
    // A new password or deactivation signs the user out everywhere.
    if (dto.is_active === false || (dto.password && !self)) {
      await this.prisma.refreshToken.deleteMany({ where: { user_id: id } });
    }
    return this.view(user);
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
