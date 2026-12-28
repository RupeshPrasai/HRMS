// The one place that knows where login tokens live. Cookies mirror them so the
// route guard (middleware) can check the session before a page is served.

export interface Session {
  accessToken: string;
  refreshToken: string;
  refreshExpiresIn: number;
  user: unknown;
}

const ACCESS = 'authToken';
const REFRESH = 'refreshToken';
const USER = 'user';

const setCookie = (name: string, value: string, maxAge: number) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${value}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
};

export const getAccessToken = () => (typeof window === 'undefined' ? null : localStorage.getItem(ACCESS));
export const getRefreshToken = () => (typeof window === 'undefined' ? null : localStorage.getItem(REFRESH));

export function saveSession(session: Session) {
  localStorage.setItem(ACCESS, session.accessToken);
  localStorage.setItem(REFRESH, session.refreshToken);
  localStorage.setItem(USER, JSON.stringify(session.user));
  setCookie(ACCESS, session.accessToken, session.refreshExpiresIn);
  setCookie(REFRESH, session.refreshToken, session.refreshExpiresIn);
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  [ACCESS, REFRESH, USER, 'token'].forEach((key) => localStorage.removeItem(key));
  setCookie(ACCESS, '', 0);
  setCookie(REFRESH, '', 0);
}
