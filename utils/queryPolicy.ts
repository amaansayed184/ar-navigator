/** Retry a transient failure once; permanent failures need user action. */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;
  const failure = error as { code?: string; response?: { status?: number } } | null;
  if (failure?.code === 'ERR_CANCELED') return false;
  const status = failure?.response?.status;
  return status === undefined || status === 408 || status === 429 || status >= 500;
}
