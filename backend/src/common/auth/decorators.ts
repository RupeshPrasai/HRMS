import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Resource } from './permissions';

export const IS_PUBLIC = 'isPublic';
export const RESOURCE = 'resource';
export const ANY_USER = 'anyUser';
export const PENDING_PASSWORD_OK = 'pendingPasswordOk';

/** No login needed. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
/** Module the controller belongs to; the HTTP method decides the action. */
export const Access = (resource: Resource) => SetMetadata(RESOURCE, resource);
/** Any logged-in user, no module permission (own profile, logout). */
export const AnyUser = () => SetMetadata(ANY_USER, true);

/** Still reachable while the user has to replace a temporary password. */
export const AllowPendingPassword = () => SetMetadata(PENDING_PASSWORD_OK, true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user,
);
