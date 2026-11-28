import e18e from '@e18e/eslint-plugin';
import * as regexpPlugin from 'eslint-plugin-regexp';
import type { DummyRuleMap } from 'oxlint';

import { toErrorRules } from './utils.mts';

const E18E_RULES: DummyRuleMap = {
  ...toErrorRules(e18e.configs.recommended.rules),
  // 业务依赖替换不在当前规范门禁范围
  'e18e/ban-dependencies': 'off',
};

const REGEXP_RULES = toErrorRules(regexpPlugin.configs['flat/recommended'].rules);

export const BASE_RULES: DummyRuleMap = {
  ...E18E_RULES,
  ...REGEXP_RULES,

  // ESLint core
  'arrow-body-style': ['error', 'as-needed'],
  eqeqeq: 'error',
  'func-style': ['error', 'expression'],
  'no-console': 'error',
  'no-underscore-dangle': 'off',
  'no-var': 'error',
  'object-shorthand': 'error',
  'prefer-arrow-callback': 'error',
  'prefer-const': 'error',
  'prefer-object-spread': 'error',
  'no-unused-vars': [
    'error',
    {
      argsIgnorePattern: '^_',
      varsIgnorePattern: '^_',
      caughtErrorsIgnorePattern: '^_',
    },
  ],

  // Oxfmt owns declaration ordering; Oxlint sorts named members only.
  'sort-imports': [
    'error',
    {
      allowSeparatedGroups: true,
      ignoreCase: true,
      ignoreDeclarationSort: true,
      ignoreMemberSort: false,
    },
  ],

  // Import
  'import/consistent-type-specifier-style': ['error', 'prefer-top-level'],
  'import/first': 'error',
  'import/newline-after-import': 'error',
  'import/no-absolute-path': 'error',
  'import/no-amd': 'error',
  'import/no-commonjs': 'error',
  'import/no-cycle': [
    'error',
    {
      ignoreExternal: true,
      ignoreTypes: true,
    },
  ],
  'import/no-duplicates': ['error', { preferInline: false }],
  'import/no-dynamic-require': 'error',
  'import/no-empty-named-blocks': 'error',
  'import/no-mutable-exports': 'error',
  'import/no-self-import': 'error',
  'import/no-unassigned-import': ['error', { allow: ['**/*.css', '**/*.sass', '**/*.scss'] }],
  'import/no-webpack-loader-syntax': 'error',

  // Unicorn
  'unicorn/no-abusive-eslint-disable': 'error',
  'unicorn/no-accessor-recursion': 'error',
  'unicorn/prefer-array-flat-map': 'error',
  'unicorn/prefer-module': 'error',
  'unicorn/prefer-node-protocol': 'error',
  'unicorn/prefer-top-level-await': 'error',
};
