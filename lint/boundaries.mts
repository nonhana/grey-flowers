import type { OxlintOverride } from 'oxlint';

const ROOT_ALIAS_PREFIXES = ['~~/', '@@/'];
const RELATIVE_PREFIXES = [
  './',
  '../',
  '../../',
  '../../../',
  '../../../../',
  '../../../../../',
  '../../../../../../',
  '../../../../../../../',
];

const expandPrefixedPatterns = (
  prefixes: ReadonlyArray<string>,
  dirs: ReadonlyArray<string>,
): Array<string> =>
  prefixes.flatMap((prefix) => dirs.flatMap((dir) => [`${prefix}${dir}`, `${prefix}${dir}/**`]));

// Nuxt 4 app/ 结构下，~/ 与 @/ 专指前端 srcDir（app/），
// 服务端与 shared/ 禁止通过别名、相对路径或 Nuxt 前端虚拟模块导入任何前端实现。
const MAIN_CLIENT_IMPORT_PATTERNS = [
  '~',
  '~/**',
  '@',
  '@/**',
  ...expandPrefixedPatterns(ROOT_ALIAS_PREFIXES, ['app']),
  ...expandPrefixedPatterns(RELATIVE_PREFIXES, ['app']),
  '#app',
  '#app/**',
  'nuxt/app',
  'nuxt/app/**',
  '#components',
];

const MAIN_SERVER_IMPORT_PATTERNS = [
  ...expandPrefixedPatterns([...ROOT_ALIAS_PREFIXES, '#'], ['server']),
  ...expandPrefixedPatterns(RELATIVE_PREFIXES, ['server']),
];

const MAIN_SHARED_FORBIDDEN_PATTERNS = [
  ...MAIN_CLIENT_IMPORT_PATTERNS,
  ...MAIN_SERVER_IMPORT_PATTERNS,
];

const DB_FORBIDDEN_PATTERNS = ['@grey-flowers/db', '@grey-flowers/db/**', '@prisma/*'];

export const BOUNDARY_OVERRIDES: Array<OxlintOverride> = [
  {
    files: ['apps/main/app/**/*.{ts,vue}'],
    env: { browser: true },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: MAIN_SERVER_IMPORT_PATTERNS,
              message: '客户端代码禁止导入 server/ 模块。',
            },
            {
              group: DB_FORBIDDEN_PATTERNS,
              message: 'apps/main 禁止直接依赖 @grey-flowers/db 或 Prisma，请通过 API 网关访问。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/main/server/**/*.ts'],
    env: { node: true },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: MAIN_CLIENT_IMPORT_PATTERNS,
              message: '服务端代码禁止导入前端模块。',
            },
            {
              group: DB_FORBIDDEN_PATTERNS,
              message: 'apps/main 禁止直接依赖 @grey-flowers/db 或 Prisma，请通过 API 网关访问。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/main/shared/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: MAIN_SHARED_FORBIDDEN_PATTERNS,
              message: 'shared/ 跨端模块禁止导入客户端或服务端专属实现。',
            },
            {
              group: DB_FORBIDDEN_PATTERNS,
              message: 'shared/ 跨端模块禁止依赖 @grey-flowers/db 或 Prisma。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/admin/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../../**'],
              message: 'Use the @/ alias for non-adjacent imports (keep ./ and ../ only).',
            },
            {
              group: [...DB_FORBIDDEN_PATTERNS, '@grey-flowers/api', '@grey-flowers/api/**'],
              message: 'apps/admin 禁止导入 @grey-flowers/db、Prisma 或 @grey-flowers/api。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/src/**/*.ts'],
    env: { node: true },
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['../../**'],
              message: 'Use the @/ alias for non-adjacent imports (keep ./ and ../ only).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/contracts/src/**/*.ts', 'packages/db/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'hono',
                'hono/**',
                '@grey-flowers/api',
                '@grey-flowers/admin',
                '@grey-flowers/main',
              ],
              message: '底层共享包禁止反向依赖 Hono 或任何 app 模块。',
            },
          ],
        },
      ],
    },
  },
];
