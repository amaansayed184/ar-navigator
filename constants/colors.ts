/**
 * App color tokens for runtime TypeScript usage.
 * Keep this in sync with constants/colors.js which is consumed by tailwind.config.js.
 */
export const Colors = {
  dark: {
    background: '#0d0f12',
    surface: '#141720',
    surfaceRaised: '#1c2030',
    surfaceSubtle: '#171b26',

    primary: '#f59e0b',
    primaryStrong: '#d97706',
    secondary: '#10b981',
    secondaryStrong: '#059669',

    onBackground: '#f1f5f9',
    onSurface: '#e2e8f0',
    onSurfaceMuted: '#64748b',
    onPrimary: '#0d0f12',

    outline: '#252d3d',

    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
  },
  light: {
    background: '#faf8f4',
    surface: '#ffffff',
    surfaceRaised: '#f3f0eb',
    surfaceSubtle: '#f7f5f0',

    primary: '#d97706',
    primaryStrong: '#b45309',
    secondary: '#059669',
    secondaryStrong: '#047857',

    onBackground: '#1a1a2e',
    onSurface: '#1e293b',
    onSurfaceMuted: '#64748b',
    onPrimary: '#ffffff',

    outline: '#e2ddd6',

    success: '#059669',
    warning: '#d97706',
    error: '#dc2626',
  },
} as const;

export type ColorScheme = keyof typeof Colors;
export type AppColors = (typeof Colors)[ColorScheme];
