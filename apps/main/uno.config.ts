import { presetRemToPx } from '@unocss/preset-rem-to-px';
import {
  defineConfig,
  presetIcons,
  presetMini,
  presetTypography,
  presetWind3,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss';
import { presetScrollbar } from 'unocss-preset-scrollbar';

export default defineConfig({
  presets: [
    /* Core Presets */
    presetMini(),
    presetWind3(),
    presetIcons(),
    presetTypography(),

    /* Community Presets */
    presetRemToPx(),
    presetScrollbar(),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup()],
  rules: [
    [
      'background-grid',
      {
        'background-image': `linear-gradient(
        0deg,
        transparent 24%,
        var(--background-grid-color) 25%,
        var(--background-grid-color) 26%,
        transparent 27%,
        transparent 74%,
        var(--background-grid-color) 75%,
        var(--background-grid-color) 76%,
        transparent 77%
      ),
      linear-gradient(
        90deg,
        transparent 24%,
        var(--background-grid-color) 25%,
        var(--background-grid-color) 26%,
        transparent 27%,
        transparent 74%,
        var(--background-grid-color) 75%,
        var(--background-grid-color) 76%,
        transparent 77%
      )`,
        'background-size': '100px 100px',
      },
    ],
    [
      'transition-bg-size',
      {
        'transition-property': 'background-size',
      },
    ],
    [
      'transform-style-3d',
      {
        'transform-style': 'preserve-3d',
      },
    ],
    [
      /^perspective-(\d+)$/,
      ([, d]) => {
        const value = d || '0';
        return { perspective: `${Number(value) * 100}px` };
      },
    ],
  ],
  shortcuts: {
    'animate-bounce-x': 'animate-[bounce-x_1s_infinite]',
    'activity-rail-track': [
      'flex',
      'gap-6',
      'overflow-x-auto',
      'pt-[0.125rem]',
      'pb-2',
      'p-inline-[2rem]',
      'scroll-p-inline-[2rem]',
      'scrollbar-none',
      '[-ms-overflow-style:none]',
      'cursor-grab',
      'data-[dragging=true]:cursor-grabbing',
      'motion-reduce:[scroll-behavior:auto]',
      '[&_:where(img,a)]:select-none',
      '[&_:where(img,a)]:[-webkit-user-drag:none]',
      '[&_:where(img,a)]:[-webkit-touch-callout:none]',
      'md:p-inline-[calc(5vw+2rem)]',
      'md:scroll-p-inline-[calc(5vw+2rem)]',
      'xl:p-inline-[calc(15vw+2rem)]',
      'xl:scroll-p-inline-[calc(15vw+2rem)]',
      '2xl:p-inline-[calc(20vw+2rem)]',
      '2xl:scroll-p-inline-[calc(20vw+2rem)]',
    ].join(' '),
    'with-underline':
      'cursor-pointer bg-gradient-to-r from-hana-blue to-hana-blue bg-no-repeat bg-right-bottom bg-[length:0%_2px] transition-bg-size duration-500 hover:bg-left-bottom hover:bg-[length:100%_2px] dark:from-hana-blue-200 dark:to-hana-blue-200',
    'hana-button':
      'flex shrink-0 cursor-pointer select-none items-center rounded-lg px-[10px] py-2 transition-all hover:bg-hana-blue-150 hover:text-hana-blue active:scale-95 active:bg-hana-blue-200 dark:hover:bg-hana-black-800 dark:hover:text-hana-blue-200 dark:active:bg-hana-black-800',
    'hana-button--active':
      'bg-hana-blue-150 text-hana-blue dark:bg-hana-black-800 dark:text-hana-blue-200',
    'hana-button--disabled': 'cursor-not-allowed opacity-50',
    'hana-card':
      'rounded-lg bg-white p-2 text-text shadow-md dark:bg-hana-black dark:text-hana-white-700',
    'volume-slider-base': [
      'appearance-none',
      'rounded-full',
      'outline-none',
      'bg-no-repeat',
      'bg-[length:100%_100%]',
      'transition-all',
      'duration-200',
      '[&::-webkit-slider-thumb]:appearance-none',
      '[&::-webkit-slider-thumb]:h-5',
      '[&::-webkit-slider-thumb]:w-5',
      '[&::-webkit-slider-thumb]:rounded-full',
      '[&::-webkit-slider-thumb]:border-0',
      '[&::-webkit-slider-thumb]:bg-hana-blue',
      '[&::-webkit-slider-thumb]:transition-transform',
      '[&::-webkit-slider-thumb]:duration-200',
      '[&:active::-webkit-slider-thumb]:scale-[1.06]',
      'dark:[&::-webkit-slider-thumb]:bg-hana-blue-300',
    ].join(' '),
    'volume-slider-horizontal': [
      'bg-[linear-gradient(to_right,oklch(0.5_0.1102_250.04)_calc(var(--volume-progress)*100%),oklch(0.93_0.0358_205.23)_calc(var(--volume-progress)*100%))]',
      'dark:bg-[linear-gradient(to_right,oklch(0.75_0.0883_226.04)_calc(var(--volume-progress)*100%),oklch(0.93_0.0358_205.23)_calc(var(--volume-progress)*100%))]',
    ].join(' '),
    'volume-slider-vertical': [
      '[writing-mode:vertical-lr]',
      '[direction:rtl]',
      'bg-[linear-gradient(to_top,oklch(0.5_0.1102_250.04)_calc(var(--volume-progress)*100%),oklch(0.93_0.0358_205.23)_calc(var(--volume-progress)*100%))]',
      'dark:bg-[linear-gradient(to_top,oklch(0.75_0.0883_226.04)_calc(var(--volume-progress)*100%),oklch(0.93_0.0358_205.23)_calc(var(--volume-progress)*100%))]',
    ].join(' '),
    'hana-article-title':
      'flex items-center gap-2 font-bold before:font-light before:text-hana-blue-200 before:content-["#"] hover:text-hana-blue dark:hover:text-hana-blue-200',
    'hana-content-fade':
      '[-webkit-mask-image:linear-gradient(to_bottom,black_calc(100%_-_3.5rem),transparent)] [mask-image:linear-gradient(to_bottom,black_calc(100%_-_3.5rem),transparent)]',
    'custom-markdown': [
      '[&_p]:m-0',
      '[&_p]:whitespace-pre-wrap',
      '[&_p]:break-words',
      '[&_p]:leading-[1.6]',
      '[&_p+p]:mt-3',
      '[&_:where(blockquote,ul,ol,figure)]:mt-3',
      '[&_blockquote]:gap-2',
      '[&_blockquote]:px-3',
      '[&_blockquote]:py-2',
      '[&_:where(ul,ol)]:pl-5',
      '[&_li]:my-1',
      '[&_figcaption]:static',
      '[&_pre]:text-sm',
    ].join(' '),
  },
  theme: {
    fontFamily: {
      code: '"JetBrains Mono", monospace',
      noto: '"Noto Serif", "Noto Serif SC", "Noto Serif JP", serif',
    },
    colors: {
      primary: {
        DEFAULT: 'oklch(0.73 0.0336 251.22)',
        100: 'oklch(0.95 0.0059 239.82)',
        200: 'oklch(0.91 0.011 234.83)',
        300: 'oklch(0.86 0.0181 240.03)',
        400: 'oklch(0.79 0.0259 246.28)',
        500: 'oklch(0.73 0.0336 251.22)',
        600: 'oklch(0.66 0.0398 259.78)',
        700: 'oklch(0.58 0.0386 261.85)',
        800: 'oklch(0.51 0.0317 260.26)',
        900: 'oklch(0.45 0.0237 260.13)',
      },
      hanaBlue: {
        DEFAULT: 'oklch(0.5 0.1102 250.04)',
        50: 'oklch(0.96 0.02 200.64)',
        100: 'oklch(0.93 0.0358 205.23)',
        150: 'oklch(0.93 0.0305 212.05)',
        200: 'oklch(0.84 0.0632 214.03)',
        300: 'oklch(0.75 0.0883 226.04)',
        400: 'oklch(0.64 0.1176 239.66)',
        500: 'oklch(0.5 0.1102 250.04)',
        600: 'oklch(0.41 0.1042 257.32)',
        700: 'oklch(0.33 0.0946 263.24)',
        800: 'oklch(0.26 0.0796 268.39)',
        900: 'oklch(0.19 0.0598 273.58)',
      },
      error: {
        DEFAULT: 'oklch(0.66 0.217 24.44)',
        0: 'oklch(0.96 0.022 24.44)',
        1: 'oklch(0.82 0.099566 21.7035)',
        2: 'oklch(0.75 0.1536 20.96)',
        3: 'oklch(0.66 0.217 24.44)',
        4: 'oklch(0.55 0.2051 24.53)',
      },
      text: {
        DEFAULT: 'oklch(0.16 0.0413 254.41 / 53.33%)',
        0: 'oklch(0.16 0.0413 254.41 / 53.33%)',
        1: 'oklch(0.57 0 0)',
        2: 'oklch(0.51 0 0)',
        3: 'oklch(0.42 0 0)',
        4: 'oklch(0.26 0 0)',
      },
      hanaBlack: {
        DEFAULT: 'oklch(0.36 0 0)',
        100: 'oklch(0.63 0 0)',
        200: 'oklch(0.59 0 0)',
        300: 'oklch(0.55 0 0)',
        400: 'oklch(0.5 0 0)',
        500: 'oklch(0.46 0 0)',
        600: 'oklch(0.41 0 0)',
        700: 'oklch(0.36 0 0)',
        800: 'oklch(0.27 0 0)',
        900: 'oklch(0.17 0 0)',
      },
      hanaWhite: {
        DEFAULT: 'oklch(0.98 0 0)',
        100: 'oklch(1 0 0)',
        200: 'oklch(0.98 0 0)',
        300: 'oklch(0.94 0 0)',
        400: 'oklch(0.9 0 0)',
        500: 'oklch(0.86 0 0)',
        600: 'oklch(0.82 0 0)',
        700: 'oklch(0.78 0 0)',
        800: 'oklch(0.74 0 0)',
        900: 'oklch(0.7 0 0)',
      },
    },
    extend: {
      keyframes: {
        'bounce-x': `0%, 100% {
          transform: translateX(-25%);
          animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
        }
        50% {
          transform: translateX(0);
          animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
        }`,
      },
      animation: {
        'bounce-x': 'bounce-x 1s infinite',
      },
    },
  },
  preflights: [
    {
      getCSS: () => `
        html,
        body {
          font-family: "Noto Serif", "Noto Serif SC", "Noto Serif JP";
          min-width: 320px;
        }

        code,
        pre {
          font-family: "JetBrains Mono";
        }

        ::selection {
          background-color: var(--selection-color);
        }

        .nuxt-loading-indicator {
          background: var(--indicator-color);
        }

        :root {
          --background-grid-color: oklch(0.91 0.011 234.83 / 0.6);
          --background-grid-color-dark: oklch(0.27 0 0);

          --selection-color: oklch(0.93 0.0358 205.23);
          --selection-color-dark: oklch(0.5 0.1102 250.04);

          --indicator-color: oklch(0.5 0.1102 250.04);
          --indicator-color-dark: oklch(0.84 0.0632 214.03);
        }

        .dark {
          --background-grid-color: var(--background-grid-color-dark);
          --selection-color: var(--selection-color-dark);
          --indicator-color: var(--indicator-color-dark);
        }

        @keyframes bounce-x {
          0%, 100% {
            transform: translateX(-25%);
            animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
          }
          50% {
            transform: translateX(0);
            animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
          }
        }
      `,
    },
  ],
});
