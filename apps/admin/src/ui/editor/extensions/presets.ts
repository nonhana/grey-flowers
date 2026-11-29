import type { AnyExtension } from '@tiptap/core';
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { Link } from '@tiptap/extension-link';
import { Placeholder } from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableRow } from '@tiptap/extension-table-row';
import { StarterKit } from '@tiptap/starter-kit';
import { common, createLowlight } from 'lowlight';

import type { ImageViewerState } from '@/ui/editor/image-viewer-dialog';

import { ManagedImage } from './managed-image';
import { MusicPlayerNode } from './music-player-node';
import { RawMdcNode } from './raw-mdc-node';
import type { SlashCommandExtensionOptions } from './slash-command';
import { SlashCommand } from './slash-command';

const lowlight = createLowlight(common);

/** 扩展代码围栏节点，保真保留 MDC 文件名与行高亮等 meta 属性（如 ```ts [app.ts] {1-3}） */
const CodeBlockWithMeta = CodeBlockLowlight.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      meta: {
        default: null,
        parseHTML: () => null,
        renderHTML: () => ({}),
      },
    };
  },
});

/** 受限 Markdown 预设：严格对齐 apps/api/src/lib/restricted-markdown.ts，供动态与书桌随手记复用 */
export const createRestrictedExtensions = (
  placeholder = '记下此刻的想法…',
): Array<AnyExtension> => [
  StarterKit.configure({
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    link: false,
    underline: false,
  }),
  Link.configure({
    autolink: true,
    openOnClick: false,
  }),
  CodeBlockWithMeta.configure({
    lowlight,
  }),
  Placeholder.configure({
    placeholder,
  }),
];

export interface ArticleExtensionOptions extends SlashCommandExtensionOptions {
  onEditMusicTracks?: (currentIds: Array<number>, commit: (nextIds: Array<number>) => void) => void;
  onPreviewImage?: (viewer: ImageViewerState) => void;
  placeholder?: string;
}

/** 文章完整创作预设：全套 Markdown/GFM + 代码高亮 + 托管图片 / 音乐播放器 / 未知 MDC 原样保真 + Slash 命令 */
export const createArticleExtensions = (
  options: ArticleExtensionOptions = {},
): Array<AnyExtension> => [
  StarterKit.configure({
    codeBlock: false,
    link: false,
    underline: false,
  }),
  Link.configure({
    autolink: true,
    openOnClick: false,
  }),
  CodeBlockWithMeta.configure({
    lowlight,
  }),
  Table.configure({
    resizable: false,
  }),
  TableRow,
  TableHeader,
  TableCell,
  ManagedImage.configure({
    onPreview: options.onPreviewImage,
  }),
  MusicPlayerNode.configure({
    onEditTracks: options.onEditMusicTracks,
  }),
  RawMdcNode,
  Placeholder.configure({
    placeholder: options.placeholder ?? '开始书写，输入 / 插入标题、图片、音乐或代码块…',
  }),
  SlashCommand.configure({
    onPickImage: options.onPickImage,
    onPickMusic: options.onPickMusic,
    onStateChange: options.onStateChange,
  }),
];
