import type { OxlintOverride } from 'oxlint';

export const ENVIRONMENT_OVERRIDES: Array<OxlintOverride> = [
  {
    files: [
      '*.{ts,mts}',
      'lint/**/*.mts',
      'apps/*/nuxt.config.ts',
      'apps/*/uno.config.ts',
      'apps/*/vite.config.ts',
      'apps/*/vitest.config.ts',
      'apps/*/tsdown.config.ts',
      'apps/*/pwa-assets.config.ts',
      'apps/*/vite/**/*.ts',
      'packages/*/tsdown.config.ts',
      'packages/*/prisma.config.ts',
      '**/scripts/**/*.{ts,mts}',
    ],
    env: { node: true },
    rules: {
      'no-console': 'off',
      'node/global-require': 'error',
      'node/no-new-require': 'error',
      'node/no-path-concat': 'error',
      'unicorn/consistent-assert': 'error',
      'unicorn/prefer-import-meta-properties': 'error',
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    plugins: ['vitest'],
    env: { node: true },
    rules: {
      'no-await-in-loop': 'off',
    },
  },
];
