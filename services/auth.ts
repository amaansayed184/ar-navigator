import {
  isAuthRetryableFetchError,
  type AuthChangeEvent,
  type Session,
} from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { authTransport, AUTH_CONNECTION_MESSAGE } from '@/utils/authTransport';

function handleAuthFailure(error: unknown) {
  const message = isAuthRetryableFetchError(error)
    ? AUTH_CONNECTION_MESSAGE
    : error instanceof Error
      ? error.message
      : 'Sign-in failed. Please try again.';
  useAuthStore.getState().setAuthError(message);
}

export const AuthService = {
  async signUp(email: string, password: string, displayName: string) {
    authTransport.reset();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });
    if (error) throw isAuthRetryableFetchError(error) ? new Error(AUTH_CONNECTION_MESSAGE) : error;
    return data;
  },
  async signIn(email: string, password: string) {
    authTransport.reset();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw isAuthRetryableFetchError(error) ? new Error(AUTH_CONNECTION_MESSAGE) : error;
    useAuthStore.getState().setSession(data.session);
    useAuthStore.getState().setAuthError(null);
    if (AppState.currentState === 'active') void supabase.auth.startAutoRefresh();
    return data;
  },
  async signOut() {
    authTransport.reset();
    const { error } = await supabase.auth.signOut();
    if (error) throw isAuthRetryableFetchError(error) ? new Error(AUTH_CONNECTION_MESSAGE) : error;
    useAuthStore.getState().clearSession();
  },
  async getSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw isAuthRetryableFetchError(error) ? new Error(AUTH_CONNECTION_MESSAGE) : error;
    return data.session;
  },
  async retrySession() {
    authTransport.reset();
    try {
      const session = await this.getSession();
      useAuthStore.getState().setSession(session);
      if (AppState.currentState === 'active') await supabase.auth.startAutoRefresh();
    } catch (error) {
      handleAuthFailure(error);
    }
  },
  initializeAuthListener() {
    let active = true;
    let offline = false;
    const unsubscribeTransport = authTransport.subscribe((unavailable) => {
      offline = unavailable;
      useAuthStore.getState().setAuthError(unavailable ? AUTH_CONNECTION_MESSAGE : null);
      if (unavailable) {
        useAuthStore.getState().setHydrated();
        void supabase.auth.stopAutoRefresh();
      }
    });
    // Network recovery must never leave the splash screen stuck.
    const hydrationTimer = setTimeout(() => {
      if (active) useAuthStore.getState().setHydrated();
    }, 12_000);
    this.getSession()
      .then((session) => {
        if (active) useAuthStore.getState().setSession(session);
      })
      .catch((error) => {
        if (active) handleAuthFailure(error);
      })
      .finally(() => {
        clearTimeout(hydrationTimer);
        if (active) useAuthStore.getState().setHydrated();
      });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
      if (active) useAuthStore.getState().setSession(session);
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !offline) void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    });
    return {
      unsubscribe() {
        active = false;
        clearTimeout(hydrationTimer);
        unsubscribeTransport();
        subscription.unsubscribe();
        appState.remove();
        void supabase.auth.stopAutoRefresh();
      },
    };
  },
};
