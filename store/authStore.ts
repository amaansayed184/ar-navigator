import { configureApiInterceptors } from '@/services/api';
import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  authError: string | null;
  setAuthError: (message: string | null) => void;

  setSession: (session: Session | null) => void;
  clearSession: () => void;
  setHydrated: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  session: null,
  isAuthenticated: false,
  isHydrated: false,
  authError: null,
  setAuthError: (authError) => set({ authError }),

  setSession: (session) => {
    set({
      session,
      user: session?.user || null,
      isAuthenticated: !!session?.user,
    });
  },

  clearSession: () => {
    set({
      session: null,
      user: null,
      isAuthenticated: false,
    });
  },

  setHydrated: () => {
    set({ isHydrated: true });
  },
}));

configureApiInterceptors({
  tokenGetter: () => useAuthStore.getState().session?.access_token || null,
  onUnauthorized: () => {
    useAuthStore.getState().clearSession();
  },
});
