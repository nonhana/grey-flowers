import type { CnOptions, TWMergeConfig } from 'tailwind-variants/config';
import { cnMerge, createTV } from 'tailwind-variants/config';

/**
 * Campanula 自定义语义 Token 合并配置（与 src/styles/theme.css 保持一致）：
 * 让 tailwind-variants 内置合并引擎识别 text-label / rounded-control / shadow-float / duration-* 等自定义刻度，
 * 避免自定义字号类与 text-* 颜色类发生误判冲突。
 */
const twMergeConfig: TWMergeConfig = {
  extend: {
    classGroups: {
      delay: [{ delay: ['float-in', 'rail-label'] }],
      duration: [
        {
          duration: [
            'feedback',
            'state',
            'state-out',
            'panel',
            'panel-out',
            'reveal',
            'drawer',
            'rail-label',
            'move-feedback',
            'move-state',
            'move-state-out',
            'move-panel',
            'move-panel-out',
            'move-reveal',
            'move-drawer',
          ],
        },
      ],
      'field-sizing': ['field-auto'],
      'font-size': ['input-text'],
    },
    theme: {
      ease: ['out-soft', 'in-soft'],
      radius: ['badge', 'thumb', 'control', 'panel', 'sheet', 'pill'],
      shadow: ['ambient', 'float', 'chip', 'field-focus', 'field-error'],
      text: ['headline', 'headline-sm', 'title', 'title-sm', 'body', 'label', 'caption', 'micro'],
    },
  },
};

const TV_CONFIG = { twMergeConfig } as const;

export const tv = createTV(TV_CONFIG);

export const cn = (...inputs: CnOptions) => cnMerge(...inputs)(TV_CONFIG);

export type { VariantProps } from 'tailwind-variants/config';
