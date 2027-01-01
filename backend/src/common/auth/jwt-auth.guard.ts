import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../database/prisma.service';
import { requestContext } from '../request-context';
import { resolveScope } from './access-scope';
import type { AuthUser } from './auth-user';
import { ANY_USER, IS_PUBLIC, PENDING_PASSWORD_OK, RESOURCE } from './decorators';
import { verifyAccessToken } from './jwt';
import { effectiveAccess, menuAllows } from './menu-access';
import { ADMIN_ROLE, Action } from './permissions';

const METHOD_ACTION: Record<string, Action> = {
  GET: 'READ', HEAD: 'READ', POST: 'CREATE', PUT: 'UPDATE', PATCH: 'UPDATE', DELETE: 'DELETE',
};

/** Registered globally, so a new controller is protected without doing anything. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private reflector: Reflector, private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const meta = <T>(key: string) =>
      this.reflector.getAllAndOverride<T>(key, [context.getHandler(), context.getClass()]);
    if (meta<boolean>(IS_PUBLIC)) return true;

    const request = context.switchToHttp().getRequest();
    const [type, token] = (request.headers.authorization ?? '').split(' ');
    const payload = type === 'Bearer' && token ? verifyAccessToken(token) : null;
    if (!payload) throw new UnauthorizedException('Please sign in');

    // Looked up per request so logout, deactivation and role changes apply at once.
    const [user, session] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: { roles: { include: { permissions: true } } },
      }),
      this.prisma.refreshToken.findFirst({
        where: { session_id: payload.sid, user_id: payload.sub, revoked_at: null, expires_at: { gt: new Date() } },
        select: { id: true },
      }),
    ]);
    if (!user?.is_active || !session) throw new UnauthorizedException('Your session has ended. Please sign in again.');

    const authUser: AuthUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      employee_id: user.employee_id,
      sessionId: payload.sid,
      must_change_password: user.must_change_password,
      ...(await effectiveAccess(this.prisma, user)),
    };
    request.user = authUser;
    if (user.must_change_password && !meta<boolean>(PENDING_PASSWORD_OK)) {
      throw new ForbiddenException({ code: 'PASSWORD_CHANGE_REQUIRED', message: 'Set a new password to continue' });
    }
    const scope = await resolveScope(this.prisma, authUser.roles, authUser.employee_id, authUser.level_scope);
    const store = requestContext.getStore();
    if (store) {
      store.user = authUser;
      store.scope = scope;
    }

    const denied = new ForbiddenException('You do not have permission to do this');
    const action = METHOD_ACTION[request.method];
    // An access level with menus set up also decides which records each menu may change.
    // Changing the person's own record needs no menu or module permission: EmployeeController
    // allows only the fields their access level sets to Edit.
    if (request.method === 'PATCH' && authUser.employee_id && request.path === `/employees/${authUser.employee_id}`) return true;

    const byMenu = authUser.menus ? menuAllows(authUser.menus, request.path, action) : undefined;
    if (byMenu === false) throw denied;

    if (meta<boolean>(ANY_USER) || authUser.roles.includes(ADMIN_ROLE)) return true;

    // A controller that names no module is admin-only.
    const resource = meta<string>(RESOURCE);
    if (resource && authUser.permissions.includes(`${resource}:${action}`)) return true;
    throw denied;
  }
}
