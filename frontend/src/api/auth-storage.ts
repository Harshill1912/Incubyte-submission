import type { AuthResult } from './types';

const STORAGE_KEY = 'ticketnest.auth';

/** Keeps the logged-in user and token in localStorage so a page refresh does not log them out. */
export const authStorage = {
  load(): AuthResult | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthResult) : null;
    } catch {
      return null;
    }
  },

  save(auth: AuthResult): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  },

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  },
};
