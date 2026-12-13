import js from '@eslint/js'
import globals from 'globals'
import { defineConfig, globalIgnores } from 'eslint/config'

// Lint target after the cutover: the Node side (backend/, api/, scripts/) plus
// the plain-JS parts of the SvelteKit app. .svelte and .ts sources are gated by
// `npm run typecheck` (svelte-check --fail-on-warnings), which is the type-aware
// half of the gate; this config never lints generated or built output.
export default defineConfig([
  globalIgnores([
    'node_modules',
    '.svelte-kit',
    '.vercel',
    'build',
    'dist',
    'artifacts',
  ]),
  {
    files: ['backend/**/*.js', 'api/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'svelte.config.js', 'eslint.config.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
  {
    // page.evaluate callbacks run in the browser; window/document are globals there.
    files: [
      'scripts/screenshots.mjs',
      'scripts/screenshots-detail.mjs',
      'scripts/screenshots-search.mjs',
      'scripts/screenshots-watchlist.mjs',
      'scripts/screenshots-phase12.mjs',
      'scripts/cls-probe.mjs',
    ],
    languageOptions: {
      globals: { window: 'readonly', document: 'readonly' },
    },
  },
  {
    files: ['src/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
])
