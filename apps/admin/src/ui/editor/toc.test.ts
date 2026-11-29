import { getSchema } from '@tiptap/core';
import { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { describe, expect, it, vi } from 'vitest';

import { mdcToTiptapDoc } from './codec/mdc-codec';
import { createArticleExtensions } from './extensions/presets';
import { extractTocFromDoc } from './toc';

vi.mock('@/app/api/index', () => ({ apiClient: {} }));
vi.mock('@/store/player', () => ({ usePlayerStore: () => null }));

const articleSchema = getSchema(createArticleExtensions());
const parseToProseMirrorDoc = (md: string) =>
  ProseMirrorNode.fromJSON(articleSchema, mdcToTiptapDoc(md));

describe('extractTocFromDoc', () => {
  it('提取 H1–H3 标题并忽略 H4–H6 与空标题，同时输出真实 ProseMirror 位置', () => {
    const doc = parseToProseMirrorDoc(
      [
        '# 一级标题',
        '',
        '## 二级 **加粗** 标题',
        '',
        '### 三级标题',
        '',
        '#### 四级标题不入大纲',
        '',
        '##   ',
      ].join('\n'),
    );

    const toc = extractTocFromDoc(doc);
    expect(toc.map(({ level, text }) => ({ level, text }))).toEqual([
      { level: 1, text: '一级标题' },
      { level: 2, text: '二级 加粗 标题' },
      { level: 3, text: '三级标题' },
    ]);
    expect(toc[0]?.pos).toBe(0);
    expect(toc[1]?.pos).toBeGreaterThan(toc[0]?.pos ?? 0);
    expect(toc[2]?.pos).toBeGreaterThan(toc[1]?.pos ?? 0);
  });

  it('代码块与 rawMdc 内部的 # 绝不进入大纲', () => {
    const doc = parseToProseMirrorDoc(
      [
        '## 真实章节',
        '',
        '```markdown',
        '# 代码块里的假标题',
        '## 二级假标题',
        '```',
        '',
        '::callout{type="info"}',
        '## MDC 内部标题',
        '::',
      ].join('\n'),
    );

    const toc = extractTocFromDoc(doc);
    expect(toc.map((item) => item.text)).toEqual(['真实章节']);
  });
});
