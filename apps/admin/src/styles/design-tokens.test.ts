import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const SRC_ROOT = fileURLToPath(new URL('..', import.meta.url));
const ADMIN_ROOT = fileURLToPath(new URL('../..', import.meta.url));

const SCANNED_EXT_RE = /\.(?:ts|tsx|css)$/;
const IGNORED_FILES = new Set([
  'styles/primitives.css',
  'styles/design-tokens.test.ts',
  'routeTree.gen.ts',
]);

// 裸色值（#RGB/#RGBA/#RRGGBB/#RRGGBBAA、rgb/rgba/hsl/hsla/oklch/oklab/lab/lch/color/color-mix）、裸毫秒时长、裸三次贝塞尔曲线
const RAW_HEX_COLOR_RE = /#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b/i;
const RAW_FN_COLOR_RE = /\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color|color-mix)\s*\(/i;
const RAW_MS_RE = /\b\d+(?:\.\d+)?ms\b/;
const RAW_CUBIC_BEZIER_RE = /cubic-bezier\s*\(/i;
const RAW_STYLE_UTIL_IMPORT_RE =
  /from\s+['"](?:tailwind-variants(?:\/[^'"]+)?|cn|class-variance-authority)['"]/;
const BLOCK_COMMENT_RE = /\/\*[\s\S]*?\*\//g;
const NON_NEWLINE_RE = /[^\n]/g;
const LINE_COMMENT_RE = /(^|[^:\\])\/\/.*$/;

const collectFiles = (dir: string, acc: Array<string> = []): Array<string> => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, acc);
    } else if (SCANNED_EXT_RE.test(entry.name)) {
      const rel = relative(SRC_ROOT, full).replaceAll('\\', '/');
      if (!IGNORED_FILES.has(rel) && !rel.endsWith('.test.ts')) {
        acc.push(full);
      }
    }
  }
  return acc;
};

interface Violation {
  file: string;
  line: number;
  rule: string;
  text: string;
}

const stripCommentsPreservingLines = (source: string): string =>
  source.replace(BLOCK_COMMENT_RE, (match) => match.replace(NON_NEWLINE_RE, ' '));

const scanSourceForTokenViolations = (filePath: string, source: string): Array<Violation> => {
  const violations: Array<Violation> = [];
  const lines = stripCommentsPreservingLines(source).split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].replace(LINE_COMMENT_RE, '$1');
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (RAW_HEX_COLOR_RE.test(line)) {
      violations.push({ file: filePath, line: i + 1, rule: 'raw-hex-color', text: trimmed });
    }
    if (RAW_FN_COLOR_RE.test(line)) {
      violations.push({ file: filePath, line: i + 1, rule: 'raw-fn-color', text: trimmed });
    }
    if (RAW_MS_RE.test(line)) {
      violations.push({ file: filePath, line: i + 1, rule: 'raw-ms-duration', text: trimmed });
    }
    if (RAW_CUBIC_BEZIER_RE.test(line)) {
      violations.push({ file: filePath, line: i + 1, rule: 'raw-cubic-bezier', text: trimmed });
    }
  }
  return violations;
};

describe('Campanula 语义化 Design Token 硬门禁', () => {
  it('扫描器能准确拦住裸 hex（含 4 位）/ color-mix / oklch / ms / cubic-bezier 与同行注释后色值', () => {
    const synthetic = [
      'const a = "#10B981";',
      'const alpha = "#0f08";',
      'const b = "oklch(0.95 0.02 160)";',
      'const mix = "color-mix(in srgb, red 50%, blue)";',
      '/* ok */ color: #fff;',
      'const c = "transition: opacity 200ms cubic-bezier(0.2, 0.8, 0.2, 1)";',
    ].join('\n');
    const caught = scanSourceForTokenViolations('synthetic.tsx', synthetic);
    expect(caught.map((v) => v.rule)).toEqual([
      'raw-hex-color',
      'raw-hex-color',
      'raw-fn-color',
      'raw-fn-color',
      'raw-hex-color',
      'raw-ms-duration',
      'raw-cubic-bezier',
    ]);
  });

  it('apps/admin/src 下除 primitives.css 外不含任何裸色值、裸毫秒时长或裸贝塞尔曲线', () => {
    const files = collectFiles(SRC_ROOT);
    expect(files.length).toBeGreaterThan(50);

    const allViolations: Array<Violation> = [];
    for (const file of files) {
      const rel = relative(SRC_ROOT, file).replaceAll('\\', '/');
      const content = readFileSync(file, 'utf8');
      allViolations.push(...scanSourceForTokenViolations(rel, content));
    }

    expect(allViolations).toEqual([]);
  });

  it('theme.css 已启用 Tailwind v4 默认命名空间清空且 index.html 声明 only light', () => {
    const themeCss = readFileSync(join(SRC_ROOT, 'styles/theme.css'), 'utf8');
    expect(themeCss).toContain('--color-*: initial;');
    expect(themeCss).toContain('--text-*: initial;');
    expect(themeCss).toContain('--radius-*: initial;');
    expect(themeCss).toContain('--shadow-*: initial;');
    expect(themeCss).toContain('--ease-*: initial;');
    expect(themeCss).toContain('--animate-*: initial;');
    expect(themeCss).toContain('--font-*: initial;');

    const indexHtml = readFileSync(join(ADMIN_ROOT, 'index.html'), 'utf8');
    expect(indexHtml).toContain('content="only light"');
  });

  it('禁止绕过 @/lib/tv 直接导入未注册自定义 Token 的 tailwind-variants / cn / cva', () => {
    const files = collectFiles(SRC_ROOT);
    const badImports: Array<string> = [];
    for (const file of files) {
      const rel = relative(SRC_ROOT, file).replaceAll('\\', '/');
      if (rel === 'lib/tv.ts') continue;
      if (RAW_STYLE_UTIL_IMPORT_RE.test(readFileSync(file, 'utf8'))) {
        badImports.push(rel);
      }
    }
    expect(badImports).toEqual([]);
  });
});
