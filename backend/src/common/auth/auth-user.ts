import type { LevelScope, Menus } from './menu-access';

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  employee_id: string | null;
  sessionId: string;
  must_change_password: boolean;
  roles: string[];
  /** "RESOURCE:ACTION" strings. */
  permissions: string[];
  /** Page address -> view | edit, when the access level controls the menus; null = it does not. */
  menus: Menus | null;
  /** Whose records a custom access level covers; null = the roles decide. */
  level_scope: LevelScope | null;
}
