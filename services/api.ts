import axios from 'axios';
import Constants from 'expo-constants';

/**
 * Backend base URL. `EXPO_PUBLIC_API_URL=auto` (development) uses the same computer the app
 * was loaded from: the phone already reaches the dev server at that address, and the backend
 * runs next to it on port 3000. That keeps working when the Wi-Fi gives the PC a new IP.
 * Any other value is used as-is (e.g. a deployed backend).
 */
function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL ?? 'auto';
  if (configured !== 'auto') return configured;
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${devHost ?? 'localhost'}:3000/api/v1`;
}

export const API_URL = resolveApiUrl();

// ─── Auth bridge ─────────────────────────────────────────────────────────────
// Populated from the auth store in step 7 / root layout so services have no
// direct dependency on the store module (avoids circular imports).

let tokenGetter: (() => string | null) | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function configureApiInterceptors(opts: {
  tokenGetter: () => string | null;
  onUnauthorized: () => void;
}) {
  tokenGetter = opts.tokenGetter;
  unauthorizedHandler = opts.onUnauthorized;
}

// ─── Axios instance ───────────────────────────────────────────────────────────

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 60_000, // 60 seconds to allow for AI planning
});

// Inject bearer token on every request
apiClient.interceptors.request.use((config) => {
  const token = tokenGetter?.();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally (clear session + redirect to login)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  },
);
