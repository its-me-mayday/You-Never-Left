import js from '@eslint/js';
import importX from 'eslint-plugin-import-x';
import globals from 'globals';

export default [
  { ignores: ['vendor/', 'coverage/', 'playwright-report/', 'test-results/'] },
  js.configs.recommended,
  {
    plugins: { import: importX },
    languageOptions: { ecmaVersion: 2024, sourceType: 'module' },
    settings: { 'import-x/resolver-next': [importX.createNodeResolver()] },
    rules: {
      'import/no-cycle': 'error',
      'import/no-unresolved': 'off',
      'import/named': 'error',
      'import/no-duplicates': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: 'error',
      'no-param-reassign': 'off',
    },
  },
  { files: ['src/**'], languageOptions: { globals: { ...globals.browser } } },
  {
    // The rules of the game know nothing about the browser, the scene or the page.
    files: ['src/domain/**'],
    languageOptions: {
      globals: {
        ...Object.fromEntries(Object.keys(globals.browser).map((k) => [k, 'off'])),
        globalThis: 'readonly',
      },
    },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(?!\\./|\\.\\./i18n/translator\\.js$)',
              message: 'The domain only depends on itself.',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'document', 'window', 'localStorage', 'performance'],
    },
  },
  { files: ['tests/**', '*.config.js'], languageOptions: { globals: { ...globals.node } } },
  { files: ['tests/e2e/**'], languageOptions: { globals: { ...globals.browser } } },
];
