/**
 * React Native's `performance` lacks the User Timing methods that @react-three/fiber's bundled
 * React reconciler calls (dev builds) — without these the 3D navigator crashes on Android with
 * "performance.clearMeasures is not a function". Must be imported before anything else.
 */
const perf = (globalThis as unknown as { performance?: Record<string, unknown> }).performance;
if (perf) {
  const noop = () => undefined;
  for (const name of ['mark', 'measure', 'clearMarks', 'clearMeasures'] as const) {
    if (typeof perf[name] !== 'function') perf[name] = noop;
  }
  if (typeof perf.getEntriesByName !== 'function') perf.getEntriesByName = () => [];
  if (typeof perf.getEntriesByType !== 'function') perf.getEntriesByType = () => [];
}

export {};
