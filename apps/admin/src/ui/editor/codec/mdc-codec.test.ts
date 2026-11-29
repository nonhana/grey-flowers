import type { JSONContent } from '@tiptap/core';
import { getSchema } from '@tiptap/core';
import { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { describe, expect, it, vi } from 'vitest';

import { createArticleExtensions } from '../extensions/presets';
import { mdcToTiptapDoc, parseMusicIds, tiptapDocToMdc } from './mdc-codec';

vi.mock('@/app/api/index', () => ({ apiClient: {} }));
vi.mock('@/store/player', () => ({ usePlayerStore: () => null }));

const TABLE_HEADER_RE = /\|\s*维度\s*\|\s*说明\s*\|/;

const articleSchema = getSchema(createArticleExtensions());
const roundTrip = (md: string) => tiptapDocToMdc(mdcToTiptapDoc(md));
const schemaRoundTrip = (md: string) => {
  const pmDoc = ProseMirrorNode.fromJSON(articleSchema, mdcToTiptapDoc(md));
  return tiptapDocToMdc(pmDoc.toJSON() as JSONContent);
};

describe('mdc-codec · parseMusicIds', () => {
  it('解析合法正整数序列并保留原始顺序', () => {
    expect(parseMusicIds('5, 3, 12')).toEqual([5, 3, 12]);
  });

  it('拒绝空值、非正整数与超过 20 首的列表', () => {
    expect(parseMusicIds('')).toBeNull();
    expect(parseMusicIds('0,3')).toBeNull();
    expect(parseMusicIds('abc')).toBeNull();
    expect(parseMusicIds(Array.from({ length: 21 }, (_, i) => String(i + 1)).join(','))).toBeNull();
  });
});

describe('mdc-codec · 托管图片与普通外链图', () => {
  it('精确解析与写回带 {asset-id=N} 的受管图片', () => {
    const md = '![晨光书桌](https://cdn.caelum.moe/assets/2026/11/desk.webp){asset-id=42}';
    const doc = mdcToTiptapDoc(md);

    expect(doc.content).toEqual([
      {
        attrs: {
          alt: '晨光书桌',
          assetId: 42,
          extraAttrs: null,
          src: 'https://cdn.caelum.moe/assets/2026/11/desk.webp',
          title: null,
        },
        type: 'managedImage',
      },
    ]);
    expect(tiptapDocToMdc(doc)).toBe(md);
  });

  it('普通外链图片不伪造 asset-id 属性', () => {
    const md = '![外部配图](https://example.com/photo.png)';
    const doc = mdcToTiptapDoc(md);

    expect(doc.content?.[0]).toMatchObject({
      attrs: { alt: '外部配图', assetId: null, src: 'https://example.com/photo.png' },
      type: 'managedImage',
    });
    expect(tiptapDocToMdc(doc)).toBe(md);
    expect(tiptapDocToMdc(doc)).not.toContain('asset-id');
  });

  it('跳过仍在上传中的临时图片占位节点，不污染持久化正文', () => {
    const output = tiptapDocToMdc({
      content: [
        { content: [{ text: '正文', type: 'text' }], type: 'paragraph' },
        { attrs: { alt: '上传中', src: 'blob:temp', uploading: true }, type: 'managedImage' },
      ],
      type: 'doc',
    });

    expect(output).toBe('正文');
  });
});

describe('mdc-codec · 音乐播放器与未知 MDC 指令', () => {
  it('精确解析与写回 ::music-player{ids="3,5"} 保留曲目顺序', () => {
    const md = '::music-player{ids="8,3,15"}\n::';
    const doc = mdcToTiptapDoc(md);

    expect(doc.content).toEqual([{ attrs: { ids: [8, 3, 15] }, type: 'musicPlayer' }]);
    expect(tiptapDocToMdc(doc)).toBe(md);
  });

  it('格式异常的 ::music-player 降级为 rawMdc 原样保真，不静默丢弃', () => {
    const md = '::music-player{ids="bad"}\n::';
    const doc = mdcToTiptapDoc(md);

    expect(doc.content?.[0]?.type).toBe('rawMdc');
    expect(tiptapDocToMdc(doc)).toBe(md);
  });

  it('未知 MDC 块（如 ::callout、未来 ::video-player）落入 rawMdc 原样无损往返', () => {
    const md = [
      '::callout{type="tip"}',
      '这是一段 **重点提示**。',
      '::',
      '',
      '::video-player{src="https://cdn.caelum.moe/demo.mp4" poster="/p.webp"}',
      '::',
    ].join('\n');
    const doc = mdcToTiptapDoc(md);

    expect(doc.content?.map((n) => n.type)).toEqual(['rawMdc', 'rawMdc']);
    expect(tiptapDocToMdc(doc)).toBe(md);
  });

  it('包含行内 MDC 指令的段落作为 rawMdc 原样保真', () => {
    const md = '请查看 :badge[新特性]{tone="mint"} 说明。';
    const doc = mdcToTiptapDoc(md);

    expect(doc.content?.[0]?.type).toBe('rawMdc');
    expect(tiptapDocToMdc(doc)).toBe(md);
  });
});

describe('mdc-codec · 代码块与行内代码隔离', () => {
  it('围栏代码块与行内代码中的 MDC / 图片语法绝不被误解析', () => {
    const md = [
      '使用 `::music-player{ids="1"}` 或 `![a](b){asset-id=9}` 作为示例。',
      '',
      '```markdown',
      '::music-player{ids="3,5"}',
      '::',
      '![示例](https://example.com/a.png){asset-id=99}',
      '```',
    ].join('\n');

    const doc = mdcToTiptapDoc(md);
    expect(doc.content?.map((n) => n.type)).toEqual(['paragraph', 'codeBlock']);
    expect(doc.content?.[1]?.attrs).toMatchObject({ language: 'markdown' });
    expect(tiptapDocToMdc(doc)).toBe(md);
  });
});

describe('mdc-codec · 富文本与 GFM 表格二次往返幂等性', () => {
  it('复杂长文连续两次往返结果完全一致', () => {
    const fixture = [
      '# 清晨的书桌',
      '',
      '这是一段包含 **加粗**、*斜体*、~~删除线~~、`inlineCode` 与 [链接](https://caelum.moe) 的正文。',
      '',
      '> 引用一段安静的话',
      '',
      '## 列表与表格',
      '',
      '- 第一项',
      '- 第二项',
      '',
      '1. 步骤一',
      '2. 步骤二',
      '',
      '| 维度 | 说明 |',
      '| --- | --- |',
      '| 底色 | **晨光底** |',
      '| 面板 | `surface` |',
      '',
      '![封面图](https://cdn.caelum.moe/a.webp){asset-id=7}',
      '',
      '::music-player{ids="2,9"}',
      '::',
      '',
      '::callout{type="note"}',
      '保留未知 MDC 原文',
      '::',
      '',
      '---',
      '',
      '```ts',
      'const greeting = "hello";',
      '```',
    ].join('\n');

    const first = roundTrip(fixture);
    const second = roundTrip(first);

    expect(second).toBe(first);
    expect(first).toContain('![封面图](https://cdn.caelum.moe/a.webp){asset-id=7}');
    expect(first).toContain('::music-player{ids="2,9"}\n::');
    expect(first).toContain('::callout{type="note"}\n保留未知 MDC 原文\n::');
    expect(first).toMatch(TABLE_HEADER_RE);
    expect(first).toContain('**晨光底**');
  });

  it('空白文档往返返回空字符串', () => {
    expect(roundTrip('')).toBe('');
    expect(roundTrip('   \n\n  ')).toBe('');
  });
});

describe('mdc-codec · 真实 ProseMirror Schema 往返保真', () => {
  it('围栏代码块的 meta（文件名与行高亮）经 ProseMirror Schema 往返不丢失', () => {
    const md = ['```ts [vite.config.ts] {1-3}', 'export default defineConfig({});', '```'].join(
      '\n',
    );
    expect(schemaRoundTrip(md)).toBe(md);
  });

  it('混合嵌套行内格式（链接内含行内代码、加粗内含斜体/链接）经 Schema 往返保持单节点', () => {
    const md = [
      '请先 [查看 `vite.config.ts` 文档](https://vitejs.dev) 再调整配置。',
      '',
      '这是一段 **加粗中的 *斜体* 文字** 以及 **包含 [链接](https://caelum.moe) 的粗体**。',
    ].join('\n');
    expect(schemaRoundTrip(md)).toBe(md);
  });

  it('链接包图片、标题/表格内含行内 MDC 与 GFM 任务列表安全降级为 rawMdc 原样保真', () => {
    const md = [
      '[![徽章](https://cdn.caelum.moe/badge.png)](https://caelum.moe)',
      '',
      '## 章节标题 :badge[v2]',
      '',
      '| 项目 | 状态 |',
      '| --- | --- |',
      '| 编辑器 | :badge[稳定] |',
      '',
      '- [x] 完成重构',
      '- [ ] 补充回归',
      '',
      '- 含行内指令 :badge[new] 的列表项',
    ].join('\n');

    expect(schemaRoundTrip(md)).toBe(md);
  });
});
