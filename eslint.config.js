// ESLint config for this folder (run: npm install && npm run lint). The LifeStyle monorepo lints it with its own root config.
import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/docs/**', '**/docs-src/**', '**/*.bundled.js', '**/custom-elements.json'],
  },
  js.configs.recommended,
  {
    // Default: browser ES modules (components, runtime assets, playgrounds).
    files: ['**/*.{js,mjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {...globals.browser},
    },
    rules: {
      'no-unused-vars': ['error', {argsIgnorePattern: '^_', caughtErrors: 'none'}],
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: {sourceType: 'commonjs', globals: {...globals.node}},
  },
  {
    // Node: configs and build scripts.
    files: ['eslint.config.js', '**/*.config.{js,mjs}', '**/rollup.config.js', 'decks/**/*.mjs'],
    languageOptions: {globals: {...globals.node}},
  },
  {
    // Browser test suites run by web-test-runner (mocha).
    files: ['**/test/**'],
    languageOptions: {globals: {...globals.browser, ...globals.mocha}},
  },
];
