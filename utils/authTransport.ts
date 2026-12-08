/** Local transport boundary: a failed network request stays a retryable failure,
 * but is handled by the app instead of generating a native red error on every retry. */
export const AUTH_CONNECTION_MESSAGE =
  'Cannot reach the sign-in service. Check your connection and try again.';

export type AuthFetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
export function createAuthTransport(fetcher: AuthFetcher, timeoutMs = 10_000) {
  let unavailable = false;
  const listeners = new Set<(offline: boolean) => void>();
  const report = (offline: boolean) => {
    if (unavailable === offline) return;
    unavailable = offline;
    listeners.forEach((listener) => listener(offline));
  };
  const failedResponse = () =>
    new Response(JSON.stringify({ message: AUTH_CONNECTION_MESSAGE }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  const request: typeof fetch = async (input, init) => {
    if (unavailable) return failedResponse();
    const controller = new AbortController();
    const signal = init?.signal;
    const abort = () => controller.abort();
    if (signal?.aborted) abort();
    signal?.addEventListener('abort', abort, { once: true });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error('Sign-in request timed out'));
        }, timeoutMs);
      });
      const response = await Promise.race([
        fetcher(input, { ...init, signal: controller.signal }),
        timeout,
      ]);
      if (response.status >= 500) report(true);
      return response;
    } catch {
      report(true);
      return failedResponse();
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  };
  return {
    fetch: request,
    reset: () => report(false),
    subscribe(listener: (offline: boolean) => void) {
      listeners.add(listener);
      listener(unavailable);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const authTransport = createAuthTransport((input, init) => fetch(input, init));
