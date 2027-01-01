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
}
