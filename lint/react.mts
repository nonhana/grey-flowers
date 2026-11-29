import { fileURLToPath } from 'node:url';

import { getDefaultSelectors } from 'eslint-plugin-better-tailwindcss/defaults';
import type { DummyRuleMap, OxlintConfig, OxlintOverride } from 'oxlint';

const ADMIN_CWD = fileURLToPath(new URL('../apps/admin/', import.meta.url));

export const REACT_SETTINGS: NonNullable<OxlintConfig['settings']> = {
  'better-tailwindcss': {
    cwd: ADMIN_CWD,
    entryPoint: 'src/styles/index.css',
    rootFontSize: 16,
    selectors: getDefaultSelectors(),
    strictness: 'loose',
  },
};

const BETTER_TAILWIND_RULES: DummyRuleMap = {
  'better-tailwindcss/enforce-canonical-classes': 'warn',
  'better-tailwindcss/enforce-consistent-class-order': 'warn',
  'better-tailwindcss/enforce-consistent-line-wrapping': [
    'warn',
    { printWidth: 100, strictness: 'loose' },
  ],
  'better-tailwindcss/no-conflicting-classes': 'error',
  'better-tailwindcss/no-deprecated-classes': 'warn',
  'better-tailwindcss/no-duplicate-classes': 'warn',
  'better-tailwindcss/no-restricted-classes': [
    'error',
    {
      restrict: [
        {
          message:
            '禁止 arbitrary 色值，请使用 Campanula 语义色 Token（bg-ground / bg-surface / text-ink / bg-accent-wash 等）',
          pattern:
            '^(?:.*:)?(?:bg|text|border|ring|outline|fill|stroke|accent|caret|decoration|divide|from|via|to)-\\[(?:#|rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color\\()',
        },
        {
          message: '禁止 arbitrary 字号/圆角/阴影/动效值，请使用 Campanula 语义 Token',
          pattern: '^(?:.*:)?(?:text|rounded|shadow|duration|delay|ease)-\\[',
        },
        {
          message:
            '禁止数字 duration-/delay-，请使用语义动效时长类（duration-feedback / duration-state / duration-panel / duration-move-* 等）',
          pattern: '^(?:.*:)?(?:duration|delay)-\\d+$',
        },
        {
          message:
            '禁止在组件内写 motion-reduce:/motion-safe:，降级统一由 src/styles/primitives.css 接管',
          pattern: '(?:^|:)motion-(?:reduce|safe):',
        },
      ],
    },
  ],
  'better-tailwindcss/no-unknown-classes': 'error',
  'better-tailwindcss/no-unnecessary-whitespace': 'warn',
};

const REACT_HOOK_AND_COMPILER_RULES: DummyRuleMap = {
  'react/exhaustive-deps': 'warn',
  'react/rules-of-hooks': 'error',
  // ---------- React Compiler ---------- //
  'react/capitalized-calls': 'warn',
  'react/error-boundaries': 'warn',
  'react/exhaustive-effect-dependencies': 'warn',
  'react/globals': 'warn',
  'react/hooks': 'warn',
  'react/immutability': 'warn',
  'react/incompatible-library': 'warn',
  'react/invariant': 'warn',
  'react/memo-dependencies': 'warn',
  'react/no-deriving-state-in-effects': 'warn',
  'react/preserve-manual-memoization': 'warn',
  'react/purity': 'warn',
  'react/refs': 'warn',
  'react/rule-suppression': 'warn',
  'react/set-state-in-effect': 'warn',
  'react/set-state-in-render': 'warn',
  'react/static-components': 'warn',
  'react/syntax': 'warn',
  'react/todo': 'warn',
  'react/unsupported-syntax': 'warn',
  'react/use-memo': 'warn',
  'react/void-use-memo': 'warn',
};

const REACT_JSX_RULES: DummyRuleMap = {
  // React 19 使用 automatic react-jsx 运行时，无需手动引入 React
  'react/react-in-jsx-scope': 'off',
  'react/iframe-missing-sandbox': 'error',
  'react/jsx-key': 'error',
  'react/jsx-no-target-blank': 'error',
  'react/jsx-no-useless-fragment': ['error', { allowExpressions: true }],
  'react/no-array-index-key': 'warn',
  'react/no-danger-with-children': 'error',
  'react/no-direct-mutation-state': 'error',
  'react/no-find-dom-node': 'error',
  'react/no-render-return-value': 'error',
  'react/no-unsafe': 'warn',
  'react/no-unstable-nested-components': 'error',
  'react/self-closing-comp': ['error', { component: true, html: true }],
};

const JSX_A11Y_RULES: DummyRuleMap = {
  'jsx-a11y/alt-text': 'error',
  'jsx-a11y/anchor-has-content': 'error',
  'jsx-a11y/aria-props': 'error',
  'jsx-a11y/aria-proptypes': 'error',
  'jsx-a11y/aria-role': 'error',
  'jsx-a11y/control-has-associated-label': 'error',
  'jsx-a11y/heading-has-content': 'error',
  'jsx-a11y/html-has-lang': 'error',
  'jsx-a11y/iframe-has-title': 'error',
  'jsx-a11y/img-redundant-alt': 'error',
  'jsx-a11y/label-has-associated-control': ['error', { assert: 'either', depth: 25 }],
  'jsx-a11y/no-autofocus': 'error',
  'jsx-a11y/no-distracting-elements': 'error',
  'jsx-a11y/no-redundant-roles': 'error',
  'jsx-a11y/role-has-required-aria-props': 'error',
  'jsx-a11y/role-supports-aria-props': 'error',
  'jsx-a11y/tabindex-no-positive': 'error',
};

export const REACT_OVERRIDES: Array<OxlintOverride> = [
  {
    files: ['apps/admin/src/**/*.{ts,tsx}'],
    env: { browser: true },
    plugins: ['react'],
    rules: {
      ...REACT_HOOK_AND_COMPILER_RULES,
    },
  },
  {
    files: ['apps/admin/**/*.tsx'],
    env: { browser: true },
    plugins: ['react', 'jsx-a11y'],
    rules: {
      ...BETTER_TAILWIND_RULES,
      ...REACT_JSX_RULES,
      ...JSX_A11Y_RULES,
    },
  },
  {
    files: ['apps/admin/src/features/*/search.ts'],
    rules: {
      // Zod schema 的 .catch(default) 会被 AST 规则误判为顶层 Promise.catch
      'unicorn/prefer-top-level-await': 'off',
    },
  },
];
