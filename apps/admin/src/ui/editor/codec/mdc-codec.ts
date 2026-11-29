import type { JSONContent } from '@tiptap/core';
import remarkGfm from 'remark-gfm';
import remarkMdc from 'remark-mdc';
import remarkParse from 'remark-parse';
import remarkStringify from 'remark-stringify';
import type { Processor } from 'unified';
import { unified } from 'unified';

const MAX_MUSIC_IDS = 20;
const POSITIVE_INT_RE = /^[1-9]\d*$/;
const MARK_ORDER = ['link', 'bold', 'italic', 'strike', 'code'] as const;
const SAFE_INLINE_TYPES = new Set([
  'break',
  'delete',
  'emphasis',
  'inlineCode',
  'link',
  'strong',
  'text',
]);
const WRAPPABLE_MARK_TYPES = new Set(['bold', 'italic', 'link', 'strike']);

interface PositionPoint {
  offset?: number;
}

interface AstPosition {
  end?: PositionPoint;
  start?: PositionPoint;
}

interface MdastNode {
  alt?: string | null;
  attributes?: Record<string, string | undefined>;
  checked?: boolean | null;
  children?: Array<MdastNode>;
  depth?: number;
  lang?: string | null;
  meta?: string | null;
  name?: string;
  ordered?: boolean | null;
  position?: AstPosition;
  spread?: boolean;
  start?: number | null;
  title?: string | null;
  type: string;
  url?: string;
  value?: string;
}

interface MarkEntry {
  attrs?: Record<string, unknown>;
  type: string;
}

export const parseMusicIds = (raw: string | undefined): Array<number> | null => {
  if (!raw) return null;
  const parts = raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (parts.length === 0 || parts.length > MAX_MUSIC_IDS) return null;

  const ids: Array<number> = [];
  for (const part of parts) {
    if (!POSITIVE_INT_RE.test(part)) return null;
    const num = Number(part);
    if (!Number.isSafeInteger(num) || num <= 0) return null;
    ids.push(num);
  }
  return ids;
};

export const serializeMusicDirective = (ids: ReadonlyArray<number>) =>
  `::music-player{ids="${ids.join(',')}"}\n::`;

const parseProcessor = unified().use(remarkParse).use(remarkGfm).use(remarkMdc);

// 自定义 remark-stringify 处理器：rawMdc / musicPlayer / managedImage 按原始 MDC 文本直出，避免被转义
const remarkRawMdcStringify = function remarkRawMdcStringify(this: Processor) {
  const data = this.data() as Record<string, unknown>;
  const extensions = (data.toMarkdownExtensions ??= []) as Array<Record<string, unknown>>;
  extensions.push({
    handlers: {
      rawMdc: (node: { value?: string }) => node.value ?? '',
    },
  });
};

const stringifyProcessor = unified()
  .use(remarkGfm)
  .use(remarkRawMdcStringify)
  .use(remarkStringify, {
    bullet: '-',
    emphasis: '*',
    fence: '`',
    fences: true,
    listItemIndent: 'one',
    rule: '-',
    strong: '*',
  });

const sliceRaw = (node: MdastNode, source: string): string => {
  const start = node.position?.start?.offset;
  const end = node.position?.end?.offset;
  if (typeof start === 'number' && typeof end === 'number' && end >= start) {
    return source.slice(start, end);
  }
  return node.value ?? '';
};

const convertImageNode = (node: MdastNode): JSONContent => {
  const attrs = node.attributes ?? {};
  const rawAssetId = attrs['asset-id'];
  const parsedAssetId =
    typeof rawAssetId === 'string' && POSITIVE_INT_RE.test(rawAssetId) ? Number(rawAssetId) : null;

  const extraEntries = Object.entries(attrs).filter(
    ([key, val]) => val !== undefined && !(key === 'asset-id' && parsedAssetId !== null),
  );
  const extraAttrs =
    extraEntries.length > 0 ? Object.fromEntries(extraEntries as Array<[string, string]>) : null;

  return {
    type: 'managedImage',
    attrs: {
      alt: node.alt ?? '',
      assetId: parsedAssetId,
      extraAttrs,
      src: node.url ?? '',
      title: node.title ?? null,
    },
  };
};

const hasUnsafeInlineNode = (nodes: ReadonlyArray<MdastNode>, allowDirectImage = false): boolean =>
  nodes.some((node) => {
    if (node.type === 'image') {
      return !allowDirectImage;
    }
    if (!SAFE_INLINE_TYPES.has(node.type)) {
      return true;
    }
    if (node.attributes && Object.keys(node.attributes).length > 0) {
      return true;
    }
    return node.children ? hasUnsafeInlineNode(node.children, false) : false;
  });

const convertInlineNodes = (
  nodes: ReadonlyArray<MdastNode>,
  marks: ReadonlyArray<MarkEntry> = [],
): Array<JSONContent> => {
  const out: Array<JSONContent> = [];

  for (const node of nodes) {
    switch (node.type) {
      case 'text': {
        const text = node.value ?? '';
        if (text.length > 0) {
          out.push(
            marks.length > 0 ? { marks: [...marks], text, type: 'text' } : { text, type: 'text' },
          );
        }
        break;
      }
      case 'strong': {
        out.push(...convertInlineNodes(node.children ?? [], [...marks, { type: 'bold' }]));
        break;
      }
      case 'emphasis': {
        out.push(...convertInlineNodes(node.children ?? [], [...marks, { type: 'italic' }]));
        break;
      }
      case 'delete': {
        out.push(...convertInlineNodes(node.children ?? [], [...marks, { type: 'strike' }]));
        break;
      }
      case 'inlineCode': {
        const text = node.value ?? '';
        if (text.length > 0) {
          out.push({ marks: [...marks, { type: 'code' }], text, type: 'text' });
        }
        break;
      }
      case 'link': {
        const linkMark: MarkEntry = {
          attrs: { href: node.url ?? '', title: node.title ?? null },
          type: 'link',
        };
        out.push(...convertInlineNodes(node.children ?? [], [...marks, linkMark]));
        break;
      }
      case 'break': {
        out.push({ type: 'hardBreak' });
        break;
      }
      default: {
        if (node.children) {
          out.push(...convertInlineNodes(node.children, marks));
        } else if (node.value) {
          out.push(
            marks.length > 0
              ? { marks: [...marks], text: node.value, type: 'text' }
              : { text: node.value, type: 'text' },
          );
        }
        break;
      }
    }
  }

  return out;
};

const convertParagraphNode = (node: MdastNode, source: string): Array<JSONContent> => {
  const children = node.children ?? [];
  if (hasUnsafeInlineNode(children, true)) {
    return [
      {
        attrs: { label: 'MDC 段落', raw: sliceRaw(node, source) },
        type: 'rawMdc',
      },
    ];
  }

  const hasImage = children.some((child) => child.type === 'image');
  if (!hasImage) {
    const inline = convertInlineNodes(children);
    return [inline.length > 0 ? { content: inline, type: 'paragraph' } : { type: 'paragraph' }];
  }

  const blocks: Array<JSONContent> = [];
  let buffer: Array<MdastNode> = [];

  const flushBuffer = () => {
    const inline = convertInlineNodes(buffer);
    const hasMeaningfulContent = inline.some(
      (item) => item.type !== 'text' || (item.text ?? '').trim().length > 0,
    );
    if (hasMeaningfulContent) {
      blocks.push({ content: inline, type: 'paragraph' });
    }
    buffer = [];
  };

  for (const child of children) {
    if (child.type === 'image') {
      flushBuffer();
      blocks.push(convertImageNode(child));
    } else {
      buffer.push(child);
    }
  }
  flushBuffer();

  return blocks.length > 0 ? blocks : [{ type: 'paragraph' }];
};

const convertBlockNode = (node: MdastNode, source: string): Array<JSONContent> => {
  switch (node.type) {
    case 'paragraph':
      return convertParagraphNode(node, source);

    case 'heading': {
      const children = node.children ?? [];
      if (hasUnsafeInlineNode(children, false)) {
        return [{ attrs: { label: '标题 MDC', raw: sliceRaw(node, source) }, type: 'rawMdc' }];
      }
      const level = Math.min(6, Math.max(1, node.depth ?? 1));
      const inline = convertInlineNodes(children);
      return [
        inline.length > 0
          ? { attrs: { level }, content: inline, type: 'heading' }
          : { attrs: { level }, type: 'heading' },
      ];
    }

    case 'blockquote': {
      const inner = convertBlockNodes(node.children ?? [], source);
      return [
        {
          content: inner.length > 0 ? inner : [{ type: 'paragraph' }],
          type: 'blockquote',
        },
      ];
    }

    case 'list': {
      const rawItems = node.children ?? [];
      if (rawItems.some((item) => typeof item.checked === 'boolean')) {
        return [{ attrs: { label: '任务列表', raw: sliceRaw(node, source) }, type: 'rawMdc' }];
      }
      const items = rawItems.map((item) => {
        const inner = convertBlockNodes(item.children ?? [], source);
        return {
          content: inner.length > 0 ? inner : [{ type: 'paragraph' }],
          type: 'listItem',
        };
      });
      // StarterKit listItem 要求首块为 paragraph；若包含嵌套 rawMdc / 图片等非常规首块则整体保真降级
      if (items.some((item) => item.content[0]?.type !== 'paragraph')) {
        return [{ attrs: { label: '列表 MDC', raw: sliceRaw(node, source) }, type: 'rawMdc' }];
      }
      if (node.ordered) {
        return [
          {
            attrs: { start: node.start ?? 1 },
            content: items,
            type: 'orderedList',
          },
        ];
      }
      return [{ content: items, type: 'bulletList' }];
    }

    case 'code': {
      const text = node.value ?? '';
      return [
        {
          attrs: {
            language: node.lang ?? null,
            meta: node.meta ?? null,
          },
          ...(text.length > 0 ? { content: [{ text, type: 'text' }] } : {}),
          type: 'codeBlock',
        },
      ];
    }

    case 'thematicBreak':
      return [{ type: 'horizontalRule' }];

    case 'table': {
      const hasUnsafeCell = (node.children ?? []).some((row) =>
        (row.children ?? []).some((cell) => hasUnsafeInlineNode(cell.children ?? [], false)),
      );
      if (hasUnsafeCell) {
        return [{ attrs: { label: '表格 MDC', raw: sliceRaw(node, source) }, type: 'rawMdc' }];
      }
      const rows = (node.children ?? []).map((row, rowIndex) => {
        const cellType = rowIndex === 0 ? 'tableHeader' : 'tableCell';
        const cells = (row.children ?? []).map((cell) => {
          const inline = convertInlineNodes(cell.children ?? []);
          return {
            content: [
              inline.length > 0 ? { content: inline, type: 'paragraph' } : { type: 'paragraph' },
            ],
            type: cellType,
          };
        });
        return { content: cells, type: 'tableRow' };
      });
      return [{ content: rows, type: 'table' }];
    }

    case 'containerComponent': {
      const attrs = node.attributes ?? {};
      const attrKeys = Object.keys(attrs);
      if (
        node.name === 'music-player' &&
        (node.children?.length ?? 0) === 0 &&
        attrKeys.length === 1 &&
        attrKeys[0] === 'ids'
      ) {
        const ids = parseMusicIds(attrs.ids);
        if (ids !== null) {
          return [{ attrs: { ids }, type: 'musicPlayer' }];
        }
      }
      return [
        {
          attrs: { label: node.name ? `::${node.name}` : 'MDC', raw: sliceRaw(node, source) },
          type: 'rawMdc',
        },
      ];
    }

    default: {
      const raw = sliceRaw(node, source);
      if (!raw.trim()) return [];
      const label = node.name ? `:${node.name}` : node.type === 'html' ? 'HTML' : 'MDC';
      return [{ attrs: { label, raw }, type: 'rawMdc' }];
    }
  }
};

const convertBlockNodes = (nodes: ReadonlyArray<MdastNode>, source: string): Array<JSONContent> =>
  nodes.flatMap((node) => convertBlockNode(node, source));

/** Markdown / MDC 文本 → Tiptap JSONContent（所有未知 MDC 指令落入 rawMdc 节点原样保留） */
export const mdcToTiptapDoc = (markdown: string): JSONContent => {
  const normalized = markdown.replaceAll('\r\n', '\n');
  if (!normalized.trim()) {
    return { content: [{ type: 'paragraph' }], type: 'doc' };
  }

  const tree = parseProcessor.parse(normalized) as unknown as MdastNode;
  const blocks = convertBlockNodes(tree.children ?? [], normalized);

  return {
    content: blocks.length > 0 ? blocks : [{ type: 'paragraph' }],
    type: 'doc',
  };
};

const escapeImageAlt = (alt: string) => alt.replaceAll('\\', '\\\\').replaceAll(']', '\\]');

const formatImageAttrs = (
  assetId: unknown,
  extraAttrs: Record<string, string> | null | undefined,
): string => {
  const parts: Array<string> = [];
  if (typeof assetId === 'number' && Number.isInteger(assetId) && assetId > 0) {
    parts.push(`asset-id=${assetId}`);
  }
  if (extraAttrs) {
    for (const [key, val] of Object.entries(extraAttrs)) {
      if (key === 'asset-id' && parts.length > 0) continue;
      parts.push(`${key}="${val.replaceAll('"', '\\"')}"`);
    }
  }
  return parts.length > 0 ? `{${parts.join(' ')}}` : '';
};

const serializeManagedImage = (attrs: Record<string, unknown>): string | null => {
  if (attrs.uploading === true) return null;
  const src = typeof attrs.src === 'string' ? attrs.src : '';
  if (!src) return null;
  const alt = typeof attrs.alt === 'string' ? escapeImageAlt(attrs.alt) : '';
  const title = typeof attrs.title === 'string' && attrs.title.length > 0 ? attrs.title : null;
  const titlePart = title ? ` "${title.replaceAll('"', '\\"')}"` : '';
  const extraAttrs =
    attrs.extraAttrs && typeof attrs.extraAttrs === 'object'
      ? (attrs.extraAttrs as Record<string, string>)
      : null;
  const attrSuffix = formatImageAttrs(attrs.assetId, extraAttrs);
  return `![${alt}](${src}${titlePart})${attrSuffix}`;
};

const sortMarks = (marks: ReadonlyArray<MarkEntry>): Array<MarkEntry> =>
  [...marks].toSorted((a, b) => {
    const ai = MARK_ORDER.indexOf(a.type as (typeof MARK_ORDER)[number]);
    const bi = MARK_ORDER.indexOf(b.type as (typeof MARK_ORDER)[number]);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

interface NormalizedInlineItem {
  marks: Array<MarkEntry>;
  node: MdastNode;
}

const markKey = (mark: MarkEntry): string =>
  mark.type === 'link'
    ? `link:${typeof mark.attrs?.href === 'string' ? mark.attrs.href : ''}\0${typeof mark.attrs?.title === 'string' ? mark.attrs.title : ''}`
    : mark.type;

const wrapChildrenWithMark = (children: Array<MdastNode>, mark: MarkEntry): MdastNode => {
  switch (mark.type) {
    case 'bold':
      return { children, type: 'strong' };
    case 'italic':
      return { children, type: 'emphasis' };
    case 'strike':
      return { children, type: 'delete' };
    case 'link': {
      const href = typeof mark.attrs?.href === 'string' ? mark.attrs.href : '';
      const title = typeof mark.attrs?.title === 'string' ? mark.attrs.title : null;
      return { children, title, type: 'link', url: href };
    }
    default:
      return children[0] ?? { type: 'text', value: '' };
  }
};

const groupInlineItems = (items: ReadonlyArray<NormalizedInlineItem>): Array<MdastNode> => {
  const result: Array<MdastNode> = [];
  let i = 0;

  while (i < items.length) {
    const current = items[i];
    if (current.marks.length === 0) {
      result.push(current.node);
      i += 1;
      continue;
    }

    let bestMark = current.marks[0];
    let bestKey = markKey(bestMark);
    let bestRun = 0;

    for (const candidate of current.marks) {
      const key = markKey(candidate);
      let run = 0;
      while (i + run < items.length && items[i + run].marks.some((mark) => markKey(mark) === key)) {
        run += 1;
      }
      if (run > bestRun) {
        bestMark = candidate;
        bestKey = key;
        bestRun = run;
      }
    }

    const group: Array<NormalizedInlineItem> = [];
    for (let offset = 0; offset < bestRun; offset += 1) {
      const item = items[i + offset];
      group.push({
        marks: item.marks.filter((mark) => markKey(mark) !== bestKey),
        node: item.node,
      });
    }

    result.push(wrapChildrenWithMark(groupInlineItems(group), bestMark));
    i += bestRun;
  }

  return result;
};

const tiptapInlineToMdast = (nodes: ReadonlyArray<JSONContent> | undefined): Array<MdastNode> => {
  if (!nodes || nodes.length === 0) return [];
  const items: Array<NormalizedInlineItem> = [];

  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      const outerMarks = sortMarks(node.marks ?? []).filter((mark) =>
        WRAPPABLE_MARK_TYPES.has(mark.type),
      );
      items.push({ marks: outerMarks, node: { type: 'break' } });
      continue;
    }

    if (node.type !== 'text' || !node.text) continue;

    const marks = sortMarks(node.marks ?? []);
    const hasCode = marks.some((mark) => mark.type === 'code');
    const outerMarks = marks.filter((mark) => WRAPPABLE_MARK_TYPES.has(mark.type));

    items.push({
      marks: outerMarks,
      node: hasCode ? { type: 'inlineCode', value: node.text } : { type: 'text', value: node.text },
    });
  }

  return groupInlineItems(items);
};

const tiptapBlockToMdast = (node: JSONContent): MdastNode | null => {
  switch (node.type ?? '') {
    case 'paragraph':
      return {
        children: tiptapInlineToMdast(node.content),
        type: 'paragraph',
      };

    case 'heading': {
      const level = typeof node.attrs?.level === 'number' ? node.attrs.level : 1;
      return {
        children: tiptapInlineToMdast(node.content),
        depth: Math.min(6, Math.max(1, level)),
        type: 'heading',
      };
    }

    case 'blockquote': {
      const children = tiptapBlocksToMdast(node.content);
      return {
        children: children.length > 0 ? children : [{ children: [], type: 'paragraph' }],
        type: 'blockquote',
      };
    }

    case 'bulletList': {
      const items = (node.content ?? []).map((item) => ({
        children: tiptapBlocksToMdast(item.content),
        spread: false,
        type: 'listItem',
      }));
      return { children: items, ordered: false, spread: false, type: 'list' };
    }

    case 'orderedList': {
      const start = typeof node.attrs?.start === 'number' ? node.attrs.start : 1;
      const items = (node.content ?? []).map((item) => ({
        children: tiptapBlocksToMdast(item.content),
        spread: false,
        type: 'listItem',
      }));
      return { children: items, ordered: true, spread: false, start, type: 'list' };
    }

    case 'codeBlock': {
      const lang =
        typeof node.attrs?.language === 'string' && node.attrs.language
          ? node.attrs.language
          : null;
      const meta = typeof node.attrs?.meta === 'string' && node.attrs.meta ? node.attrs.meta : null;
      const value = (node.content ?? [])
        .map((child) => (child.type === 'text' ? (child.text ?? '') : ''))
        .join('');
      return { lang, meta, type: 'code', value };
    }

    case 'horizontalRule':
      return { type: 'thematicBreak' };

    case 'table': {
      const rows = (node.content ?? []).map((row) => {
        const cells = (row.content ?? []).map((cell) => {
          const inline: Array<MdastNode> = [];
          for (const block of cell.content ?? []) {
            if (inline.length > 0) inline.push({ type: 'break' });
            inline.push(...tiptapInlineToMdast(block.content));
          }
          return { children: inline, type: 'tableCell' };
        });
        return { children: cells, type: 'tableRow' };
      });
      return { children: rows, type: 'table' };
    }

    case 'managedImage': {
      const serialized = serializeManagedImage(node.attrs ?? {});
      return serialized ? { type: 'rawMdc', value: serialized } : null;
    }

    case 'musicPlayer': {
      const rawIds = Array.isArray(node.attrs?.ids) ? node.attrs.ids : [];
      const ids = rawIds.filter(
        (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
      );
      if (ids.length === 0) return null;
      return { type: 'rawMdc', value: serializeMusicDirective(ids) };
    }

    case 'rawMdc': {
      const raw = typeof node.attrs?.raw === 'string' ? node.attrs.raw.trimEnd() : '';
      return raw ? { type: 'rawMdc', value: raw } : null;
    }

    default:
      return null;
  }
};

const tiptapBlocksToMdast = (nodes: ReadonlyArray<JSONContent> | undefined): Array<MdastNode> => {
  if (!nodes) return [];
  const out: Array<MdastNode> = [];
  for (const node of nodes) {
    const converted = tiptapBlockToMdast(node);
    if (converted) out.push(converted);
  }
  return out;
};

/** Tiptap JSONContent → 无损 Markdown / MDC 文本 */
export const tiptapDocToMdc = (doc: JSONContent): string => {
  const blocks = tiptapBlocksToMdast(doc.content);
  const isEmptyDoc =
    blocks.length === 0 ||
    (blocks.length === 1 &&
      blocks[0]?.type === 'paragraph' &&
      (blocks[0].children?.length ?? 0) === 0);

  if (isEmptyDoc) return '';

  const root = { children: blocks, type: 'root' };
  const output = stringifyProcessor.stringify(root as never);
  return output.trimEnd();
};
