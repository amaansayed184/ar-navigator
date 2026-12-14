/** @type {import('tailwindcss').Config} */
const appColors = require('./constants/palette.js');

module.exports = {
  content: [
    './App.tsx',
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './context/**/*.{js,jsx,ts,tsx}',
    './screens/**/*.{js,jsx,ts,tsx}',
    './hooks/**/*.{js,jsx,ts,tsx}',
    './store/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  darkMode: 'class',
  theme: {
    extend: {
      // ─── Luminescent Curator Palette ───────────────────────────────────────
      colors: Object.keys(appColors.light).reduce((acc, key) => {
        const cssVarName = key.replace(/([A-Z])/g, '-$1').toLowerCase();
        acc[cssVarName] = `var(--${cssVarName})`;
        return acc;
      }, {}),
      // ─── Border Radius Tokens ──────────────────────────────────────────────
      borderRadius: {
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '24px',
        full: '9999px',
      },

      // ─── Typography Tokens ─────────────────────────────────────────────────
      fontFamily: {
        display: ['Manrope', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },

      fontSize: {
        display: ['40px', { lineHeight: '1.1', fontWeight: '700' }],
        'title-lg': ['28px', { lineHeight: '1.2', fontWeight: '700' }],
        'title-md': ['22px', { lineHeight: '1.3', fontWeight: '600' }],
        'title-sm': ['18px', { lineHeight: '1.4', fontWeight: '600' }],
        'body-lg': ['16px', { lineHeight: '1.6', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '1.5', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '1.5', fontWeight: '400' }],
        'label-md': ['12px', { lineHeight: '1.4', fontWeight: '500' }],
        'label-sm': ['11px', { lineHeight: '1.4', fontWeight: '500' }],
      },

      // ─── Spacing Tokens ────────────────────────────────────────────────────
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '12px',
        lg: '16px',
        xl: '20px',
        '2xl': '24px',
        '3xl': '32px',
        '4xl': '48px',
      },
    },
  },
  plugins: [
    function ({ addBase }) {
      const getCssVars = (themeObj) => {
        const vars = {};
        for (const [key, value] of Object.entries(themeObj)) {
          const cssVarName = key.replace(/([A-Z])/g, '-$1').toLowerCase();
          vars[`--${cssVarName}`] = value;
        }
        return vars;
      };

      addBase({
        ':root': getCssVars(appColors.light),
        '.dark': getCssVars(appColors.dark),
      });
    },
  ],
};
