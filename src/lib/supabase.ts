import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// "Ghi nhớ đăng nhập": when on (default), the session lives in localStorage and
// survives closing the browser; when off, it lives in sessionStorage and ends
// when the browser closes.
const REMEMBER_KEY = 'hve-remember-login';

const safe = <T,>(fn: () => T, fallback: T): T => {
  try { return fn(); } catch { return fallback; }
};

export const getRememberLogin = () => safe(() => localStorage.getItem(REMEMBER_KEY) !== 'false', true);

export const setRememberLogin = (remember: boolean) =>
  safe(() => localStorage.setItem(REMEMBER_KEY, remember ? 'true' : 'false'), undefined);

const authStorage = {
  getItem: (key: string) =>
    safe(() => localStorage.getItem(key) ?? sessionStorage.getItem(key), null),
  setItem: (key: string, value: string) =>
    safe(() => {
      if (getRememberLogin()) {
        localStorage.setItem(key, value);
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, value);
        localStorage.removeItem(key);
      }
    }, undefined),
  removeItem: (key: string) =>
    safe(() => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }, undefined),
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    storage: authStorage,
  },
});
