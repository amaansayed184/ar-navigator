// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/**',
      'build/**',
      'node_modules/**',
      '.expo/**',
      'expo-env.d.ts',
      'nativewind-env.d.ts',
      'scripts/**',
    ],
  },
  {
    // react-three-fiber JSX uses three.js props (args, position, attach…) the DOM rule doesn't know
    files: ['components/three/**', 'app/(tabs)/navigate.tsx'],
    rules: { 'react/no-unknown-property': 'off' },
  },
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
    },
  },
]);
