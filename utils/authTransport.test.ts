import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAuthTransport, type AuthFetcher } from './authTransport';

afterEach(() => vi.useRealTimers());
describe('authentication outage recovery', () => {
  it('turns DNS failures into retryable failures and stops repeated network attempts until retry', async () => {
    const fetcher = vi.fn<AuthFetcher>().mockRejectedValue(new TypeError('Network request failed'));
    const transport = createAuthTransport(fetcher);
    const status = vi.fn();
    const unsubscribe = transport.subscribe(status);
    expect((await transport.fetch('https://example.test/auth')).status).toBe(503);
    expect((await transport.fetch('https://example.test/auth')).status).toBe(503);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(status).toHaveBeenLastCalledWith(true);
    fetcher.mockResolvedValue(new Response('{}', { status: 200 }));
    transport.reset();
    expect((await transport.fetch('https://example.test/auth')).status).toBe(200);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(status).toHaveBeenLastCalledWith(false);
    unsubscribe();
  });
  it('preserves invalid-credential responses without treating them as an outage', async () => {
    const response = new Response('{"message":"Invalid credentials"}', { status: 400 });
    const fetcher = vi.fn<AuthFetcher>().mockResolvedValue(response);
    const transport = createAuthTransport(fetcher);
    expect(await transport.fetch('https://example.test/auth')).toBe(response);
    await transport.fetch('https://example.test/auth');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it('bounds a request that never resolves and aborts the native request', async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn<AuthFetcher>().mockImplementation(() => new Promise(() => {}));
    const transport = createAuthTransport(fetcher, 1000);
    const pending = transport.fetch('https://example.test/auth');
    await vi.advanceTimersByTimeAsync(1000);
    expect((await pending).status).toBe(503);
    expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
  it('pauses requests after a server outage and reports the state to late subscribers', async () => {
    const fetcher = vi.fn<AuthFetcher>().mockResolvedValue(new Response('', { status: 503 }));
    const transport = createAuthTransport(fetcher);
    await transport.fetch('https://example.test/auth');
    const listener = vi.fn();
    transport.subscribe(listener);
    expect(listener).toHaveBeenCalledWith(true);
    await transport.fetch('https://example.test/auth');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
