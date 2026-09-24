/**
 * Native: no-op on purpose. mobile-app (IPD-27) doesn't load Inter/Manrope on iOS/Android, so the
 * system font is used there — keeping native identical to the repo's current UI.
 */
export function installWebFonts(): void {}
