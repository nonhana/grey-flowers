import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { buttonClass } from '@/ui/primitives/button';

import { cn, tv } from './tv';

const THEME_CSS_PATH = fileURLToPath(new URL('../styles/theme.css', import.meta.url));
const THEME_TEXT_RE = /^\s*--text-([a-z0-9-]+):/gm;
const THEME_RADIUS_RE = /^\s*--radius-([a-z0-9-]+):/gm;
const THEME_SHADOW_RE = /^\s*--shadow-([a-z0-9-]+):/gm;
const THEME_EASE_RE = /^\s*--ease-([a-z0-9-]+):/gm;
const UTILITY_DURATION_RE = /^@utility\s+duration-([a-z0-9-]+)\s*\{/gm;
const UTILITY_DELAY_RE = /^@utility\s+delay-([a-z0-9-]+)\s*\{/gm;

const extractNames = (css: string, re: RegExp) =>
  Array.from(css.matchAll(re), (m) => m[1]).filter((name) => name !== '*' && !name.includes('--'));

describe('tv / cn · Campanula 语义 Token 合并表', () => {
  it('cn 正确区分自定义字号类与文字颜色类，不发生误删', () => {
    expect(cn('bg-accent-solid text-ink-on-solid', 'text-label')).toBe(
      'bg-accent-solid text-ink-on-solid text-label',
    );
    expect(cn('text-label', 'text-accent-text')).toBe('text-label text-accent-text');
    expect(cn('text-micro', 'text-danger-ink')).toBe('text-micro text-danger-ink');
    expect(cn('text-label/relaxed', 'text-ink')).toBe('text-label/relaxed text-ink');
    expect(cn('input-text text-ink', 'text-caption')).toBe('text-ink text-caption');
    expect(cn('text-body', 'text-label')).toBe('text-label');
    expect(cn('px-2', false, null, undefined, 0, { 'py-1': true, 'py-2': false })).toBe(
      'px-2 py-1',
    );
  });

  it('tv 内置冲突合并与 className 覆盖完整保留自定义语义刻度', () => {
    const primaryLg = buttonClass({ size: 'lg', tone: 'primary' });
    expect(primaryLg).toContain('bg-accent-solid');
    expect(primaryLg).toContain('text-ink-on-solid');
    expect(primaryLg).toContain('text-label');

    const destructiveSm = buttonClass({ size: 'sm', tone: 'destructive' });
    expect(destructiveSm).toContain('bg-danger-solid');
    expect(destructiveSm).toContain('text-ink-on-solid');
    expect(destructiveSm).toContain('text-caption');

    // className 覆盖时：覆盖字号不应删掉颜色，覆盖圆角应替代默认圆角
    const overridden = buttonClass({
      className: 'rounded-control text-caption',
      size: 'lg',
      tone: 'primary',
    });
    expect(overridden).toContain('text-ink-on-solid');
    expect(overridden).toContain('text-caption');
    expect(overridden).not.toContain('text-label');
    expect(overridden).toContain('rounded-control');
    expect(overridden).not.toContain('rounded-pill');

    // slots 场景共享同一份 Campanula 合并配置
    const cardSlots = tv({
      slots: {
        body: 'rounded-panel text-body text-ink',
      },
      variants: {
        dense: {
          true: { body: 'text-caption' },
        },
      },
    });
    const denseBody = cardSlots({ dense: true }).body({ className: 'text-ink-muted' });
    expect(denseBody).toContain('rounded-panel');
    expect(denseBody).toContain('text-caption');
    expect(denseBody).not.toContain('text-body');
    expect(denseBody).toContain('text-ink-muted');
    expect(denseBody).not.toContain(' text-ink ');
  });

  it('theme.css 中声明的全部自定义 text / radius / shadow / ease / duration / delay 均已同步注册', () => {
    const themeCss = readFileSync(THEME_CSS_PATH, 'utf8');

    for (const name of extractNames(themeCss, THEME_TEXT_RE)) {
      const merged = cn('text-ink-on-solid', `text-${name}`);
      expect(merged).toContain('text-ink-on-solid');
      expect(merged).toContain(`text-${name}`);

      const viaTv = tv({ base: 'text-ink-on-solid' })({ className: `text-${name}` });
      expect(viaTv).toContain('text-ink-on-solid');
      expect(viaTv).toContain(`text-${name}`);
    }

    for (const name of extractNames(themeCss, THEME_RADIUS_RE)) {
      expect(cn('rounded-control', `rounded-${name}`)).toBe(`rounded-${name}`);
    }

    for (const name of extractNames(themeCss, THEME_SHADOW_RE)) {
      expect(cn('shadow-ambient', `shadow-${name}`)).toBe(`shadow-${name}`);
    }

    for (const name of extractNames(themeCss, THEME_EASE_RE)) {
      expect(cn('ease-out-soft', `ease-${name}`)).toBe(`ease-${name}`);
    }

    for (const name of extractNames(themeCss, UTILITY_DURATION_RE)) {
      expect(cn('duration-feedback', `duration-${name}`)).toBe(`duration-${name}`);
    }

    for (const name of extractNames(themeCss, UTILITY_DELAY_RE)) {
      expect(cn('delay-float-in', `delay-${name}`)).toBe(`delay-${name}`);
    }
  });
});
