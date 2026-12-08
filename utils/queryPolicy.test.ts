import { describe, expect, it } from 'vitest';
import { shouldRetryQuery } from './queryPolicy';

describe('query retry policy', () => {
  it.each([400, 401, 403, 404, 422])('does not retry permanent HTTP %s errors', (status) => {
    expect(shouldRetryQuery(0, { response: { status } })).toBe(false);
  });
  it.each([408, 429, 500, 502, 503])('retries HTTP %s only once', (status) => {
    expect(shouldRetryQuery(0, { response: { status } })).toBe(true);
    expect(shouldRetryQuery(1, { response: { status } })).toBe(false);
  });
  it('retries a network failure once but never a canceled request', () => {
    expect(shouldRetryQuery(0, new Error('Network Error'))).toBe(true);
    expect(shouldRetryQuery(1, new Error('Network Error'))).toBe(false);
    expect(shouldRetryQuery(0, { code: 'ERR_CANCELED' })).toBe(false);
  });
});
