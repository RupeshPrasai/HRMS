import { create } from 'zustand';
import { apiClient } from '@/lib/api';

interface User {
  id: string;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;

  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string, firstName?: string, lastName?: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
  hydrate: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,
  isHydrated: false,

  login: async (username, password) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await apiClient.login({ username, password });
      apiClient.setToken(data.accessToken);

      if (typeof window !== 'undefined') {
        localStorage.setItem('authToken', data.accessToken);
        localStorage.setItem('user', JSON.stringify(data.user));
        document.cookie = `authToken=${data.accessToken}; path=/; max-age=86400`;
      }

      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Login failed',
        isLoading: false
      });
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
      apiClient.setToken(data.accessToken);

      if (typeof window !== 'undefined') {
        localStorage.setItem('authToken', data.accessToken);
        localStorage.setItem('user', JSON.stringify(data.user));
        document.cookie = `authToken=${data.accessToken}; path=/; max-age=86400`;
      }

      set({
        user: data.user,
        isAuthenticated: true,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.message || 'Registration failed',
        isLoading: false
      });
      throw error;
    }
  },

  logout: () => {
    apiClient.setToken('');

    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      document.cookie = 'authToken=; path=/; max-age=0';
    }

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

  hydrate: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      const user = localStorage.getItem('user');

      if (token && user) {
        try {
          apiClient.setToken(token);
          set({
            user: JSON.parse(user),
            isAuthenticated: true,
            isHydrated: true
          });
        } catch (error) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          set({ isHydrated: true });
        }
      } else {
        set({ isHydrated: true });
      }
    }
  },
}));
