import { create } from 'zustand';
import { apiClient } from '@/lib/api';
import { clearSession, getAccessToken, getRefreshToken, saveSession } from '@/lib/session';

export interface User {
  id: string;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  employee_id?: string | null;
  must_change_password?: boolean;
  roles: string[];
  permissions: string[];
  /** Page address -> view | edit, when the access level controls the menus; null = it does not. */
  menus?: Record<string, 'view' | 'edit'> | null;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;

  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, firstName?: string, lastName?: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  hydrate: () => Promise<void>;
}

/** Admins may do everything; others need the module permission. */
export const can = (user: User | null, permission: string) =>
  !!user && (user.roles?.includes('Admin') || user.permissions?.includes(permission));

/** Whether a menu entry shows. `otherwise` is the rule for people whose access level does not control the menus. */
export const showsMenu = (user: User | null, href: string, otherwise = true) => (user?.menus ? href in user.menus : otherwise);

/** Admins, and access levels with Edit on Employees, but never on one's own record. The API enforces the same. */
export const canEditEmployees = (user: User | null, employeeId?: string) =>
  !!user && (user.roles?.includes('Admin') || (user.menus?.['/hr/people/employees'] === 'edit' && (!employeeId || user.employee_id !== employeeId)));

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,
  isHydrated: false,

  login: async (username, password) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.login({ username, password });
      saveSession(data);
      set({ user: data.user, isAuthenticated: true, isLoading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Login failed', isLoading: false });
      throw error;
    }
  },

  register: async (username, email, password, firstName, lastName) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.register({
        username,
        email,
        password,
        first_name: firstName,
        last_name: lastName,
      });
      saveSession(data);
      set({ user: data.user, isAuthenticated: true, isLoading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.message || 'Registration failed', isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    // End the session on the server first; sign out locally even if that fails.
    await apiClient.logout().catch(() => undefined);
    clearSession();
    set({ user: null, isAuthenticated: false, error: null });
  },

  checkAuth: async () => {
    try {
      const { data } = await apiClient.getCurrentUser();
      set({ user: data, isAuthenticated: true });
    } catch (error) {
      set({ user: null, isAuthenticated: false });
    }
  },

  // Stored values are not proof of a login: the server has to confirm it.
  hydrate: async () => {
    if (typeof window === 'undefined') return;
    if (getAccessToken() && getRefreshToken()) await get().checkAuth();
    else clearSession();
    set({ isHydrated: true });
  },
}));
