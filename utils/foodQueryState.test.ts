import { describe, expect, it } from 'vitest';
import { foodQueryState } from './foodQueryState';
const ok = { isPending: false, isFetching: false, isError: false, error: null };
describe('nearby places availability', () => {
  it('reports category failures instead of a successful empty list', () => {
    const error = new Error('API offline');
    const state = foodQueryState({ ...ok, isError: true, error }, [], true);
    expect(state.isError).toBe(true);
    expect(state.error).toBe(error);
    expect(state.loaded).toBe(false);
  });
  it('reports category retries as fetching', () => {
    expect(foodQueryState({ ...ok, isPending: true, isFetching: true }, [], true).isFetching).toBe(
      true,
    );
  });
  it('does not confuse all failed place requests with an empty area', () => {
    const failed = { ...ok, isError: true, error: new Error('offline') };
    expect(foodQueryState(ok, [failed], true)).toMatchObject({ isError: true, loaded: false });
  });
  it('keeps partial results usable without declaring all requests successful', () => {
    const failed = { ...ok, isError: true, error: new Error('offline') };
    expect(foodQueryState(ok, [ok, failed], true)).toMatchObject({ isError: false, loaded: false });
  });
  it('recognizes a genuinely empty category catalogue after a successful request', () => {
    expect(foodQueryState(ok, [], true)).toMatchObject({ isError: false, loaded: true });
  });
});
