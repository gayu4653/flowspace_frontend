import { create } from 'zustand';
import type { AuthState, User } from '../types';
import { authApi } from '../api';

// Use sessionStorage only - no localStorage
const SESSION_KEY = 'fs_auth';

const loadFromSession = (): { user: User | null; token: string | null } => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { user: null, token: null };
    return JSON.parse(raw);
  } catch {
    return { user: null, token: null };
  }
};

const saveToSession = (user: User | null, token: string | null) => {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user, token }));
  } catch {}
};

const clearSession = () => {
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
};

const initial = loadFromSession();

const useAuthStore = create<AuthState>()((set) => ({
  user:  initial.user,
  token: initial.token,

  setAuth: (user: User, token: string) => {
    saveToSession(user, token);
    set({ user, token });
  },

  logout: () => {
    authApi.logout();
    clearSession();
    set({ user: null, token: null });
  },
}));

export default useAuthStore;
