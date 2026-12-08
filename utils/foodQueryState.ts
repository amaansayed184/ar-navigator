type QueryState = {
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
};

/** Categories are a prerequisite: their failure must not look like an empty place list. */
export function foodQueryState(categories: QueryState, results: QueryState[], enabled: boolean) {
  return {
    isPending: enabled && (categories.isPending || results.some((r) => r.isPending)),
    isFetching: categories.isFetching || results.some((r) => r.isFetching),
    isError: categories.isError || (results.length > 0 && results.every((r) => r.isError)),
    error: categories.error ?? results.find((r) => r.error)?.error ?? null,
    loaded:
      enabled &&
      !categories.isPending &&
      !categories.isError &&
      results.every((r) => !r.isPending && !r.isError),
  };
}
