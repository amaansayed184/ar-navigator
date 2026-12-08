// A single neutral gray blurhash used as the loading placeholder for every
// real photo in the app (place thumbnails, media strips, hero carousels).
// There's no per-image blurhash stored anywhere in the pipeline yet (place
// media has no blurhash column) — this is a deliberately generic stand-in so
// images fade in from a soft blur instead of popping in abruptly, not a
// per-image blur. Swap for real per-image blurhashes if that's ever added
// to the media upload pipeline.
export const DEFAULT_BLURHASH = 'L6PZfSi_.AyE_3t7t7R**0o#DgR4';
