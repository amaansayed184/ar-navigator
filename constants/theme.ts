import { Colors } from './colors';

export const Theme = {
  colors: Colors,

  typography: {
    display: { fontSize: 40, lineHeight: 44, fontWeight: '700' as const },
    titleLG: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const },
    titleMD: { fontSize: 22, lineHeight: 29, fontWeight: '600' as const },
    titleSM: { fontSize: 18, lineHeight: 25, fontWeight: '600' as const },
    bodyLG: { fontSize: 16, lineHeight: 26, fontWeight: '400' as const },
    bodyMD: { fontSize: 14, lineHeight: 21, fontWeight: '400' as const },
    bodySM: { fontSize: 13, lineHeight: 20, fontWeight: '400' as const },
    labelMD: { fontSize: 12, lineHeight: 17, fontWeight: '500' as const },
    labelSM: { fontSize: 11, lineHeight: 15, fontWeight: '500' as const },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    '2xl': 24,
    '3xl': 32,
    '4xl': 48,
  },

  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 9999,
  },

  shadows: {
    // Dark scheme: shadowColor stays pure black (matches design-reference tokens/shadow.css :root).
    dark: {
      sm: {
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      md: {
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
      lg: {
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.16,
        shadowRadius: 16,
      },
    },
    // Light scheme: shadowColor uses the warm on-background tint, not pure black
    // (matches design-reference tokens/shadow.css :root[data-theme="light"]).
    light: {
      sm: {
        elevation: 2,
        shadowColor: '#1a1a2e',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      md: {
        elevation: 4,
        shadowColor: '#1a1a2e',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      lg: {
        elevation: 8,
        shadowColor: '#1a1a2e',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: 16,
      },
    },
  },

  animation: {
    duration: {
      fast: 150,
      normal: 250,
      slow: 400,
    },
    springs: {
      press: { damping: 100, stiffness: 500, mass: 0.8 },
      entrance: { damping: 20, stiffness: 200 },
      sheet: { damping: 25, stiffness: 150 },
    },
  },

  zIndex: {
    base: 0,
    floating: 10,
    modal: 100,
    toast: 1000,
  },
} as const;
