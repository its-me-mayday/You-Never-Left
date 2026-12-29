import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.test.js'], environment: 'node' } },
      {
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.js'],
          environment: 'node',
          setupFiles: ['tests/support/setup.js'],
          testTimeout: 120_000,
          hookTimeout: 120_000,
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      reportOnFailure: true,
      reporter: ['text', 'html', 'json-summary'],
      thresholds: {
        statements: 98,
        branches: 95,
        functions: 98,
        lines: 98,
        'src/{domain,i18n}/**': { statements: 100, branches: 100, functions: 100, lines: 100 },
      },
    },
  },
});
