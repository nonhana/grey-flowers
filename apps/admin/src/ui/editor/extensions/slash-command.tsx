import { Popover as BasePopover } from '@base-ui/react/popover';
import type { Editor, Range } from '@tiptap/core';
import { Extension } from '@tiptap/core';
import { Suggestion } from '@tiptap/suggestion';
import type { LucideIcon } from 'lucide-react';
import {
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  List,
  ListOrdered,
  Minus,
  Music2,
  Quote,
  Table2,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { cn } from '@/lib/tv';

export interface SlashCommandItem {
  description: string;
  icon: LucideIcon;
  id: string;
  keywords: string;
  label: string;
  run: (ctx: { editor: Editor; range: Range }) => void;
}

export interface SlashMenuState {
  clientRect: (() => DOMRect | null) | null;
  command: (item: SlashCommandItem) => void;
  items: Array<SlashCommandItem>;
  open: boolean;
}

export interface SlashCommandCallbacks {
  onPickImage?: () => void;
  onPickMusic?: () => void;
  onStateChange?: (state: SlashMenuState | null) => void;
}

export interface SlashMenuController {
  handleKeyDown: (event: KeyboardEvent) => boolean;
}

export const buildSlashItems = (callbacks: {
  onPickImage?: () => void;
  onPickMusic?: () => void;
}): Array<SlashCommandItem> => [
  {
    description: '章节主标题',
    icon: Heading1,
    id: 'h1',
    keywords: 'h1 heading1 title 标题 一级',
    label: '一级标题',
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run(),
  },
  {
    description: '主要小节标题',
    icon: Heading2,
    id: 'h2',
    keywords: 'h2 heading2 标题 二级',
    label: '二级标题',
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run(),
  },
  {
    description: '次级小节标题',
    icon: Heading3,
    id: 'h3',
    keywords: 'h3 heading3 标题 三级',
    label: '三级标题',
    run: ({ editor, range }) =>
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run(),
  },
  {
    description: '项目符号列表',
    icon: List,
    id: 'bullet-list',
    keywords: 'ul bullet list 无序 列表',
    label: '无序列表',
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    description: '编号步骤列表',
    icon: ListOrdered,
    id: 'ordered-list',
    keywords: 'ol ordered number list 有序 列表',
    label: '有序列表',
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    description: '引用段落或摘录',
    icon: Quote,
    id: 'blockquote',
    keywords: 'quote blockquote 引用',
    label: '引用',
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
  },
  {
    description: '带语法高亮的代码块',
    icon: Code,
    id: 'code-block',
    keywords: 'code codeblock fence 代码块',
    label: '代码块',
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleCodeBlock().run(),
  },
  {
    description: '插入 3×3 GFM 表格',
    icon: Table2,
    id: 'table',
    keywords: 'table grid 表格',
    label: '表格',
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertTable({ cols: 3, rows: 3, withHeaderRow: true })
        .run(),
  },
  {
    description: '水平分隔线',
    icon: Minus,
    id: 'hr',
    keywords: 'hr divider line 分隔线 分割线',
    label: '分隔线',
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
  ...(callbacks.onPickImage
    ? [
        {
          description: '从资产库选择或上传图片',
          icon: ImagePlus,
          id: 'image',
          keywords: 'image img photo picture asset 图片 插图',
          label: '插入图片',
          run: ({ editor, range }: { editor: Editor; range: Range }) => {
            editor.chain().focus().deleteRange(range).run();
            callbacks.onPickImage?.();
          },
        },
      ]
    : []),
  ...(callbacks.onPickMusic
    ? [
        {
          description: '嵌入主站音乐播放器卡片',
          icon: Music2,
          id: 'music',
          keywords: 'music audio player track 音乐 歌曲 播放器',
          label: '插入音乐播放器',
          run: ({ editor, range }: { editor: Editor; range: Range }) => {
            editor.chain().focus().deleteRange(range).run();
            callbacks.onPickMusic?.();
          },
        },
      ]
    : []),
  {
    description: '原样保真自定义 MDC 指令块',
    icon: Code2,
    id: 'raw-mdc',
    keywords: 'mdc callout video custom directive 指令 自定义',
    label: '自定义 MDC 块',
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          attrs: {
            label: '::callout',
            raw: '::callout{type="info"}\n在这里填写内容\n::',
          },
          type: 'rawMdc',
        })
        .run(),
  },
];

export type SlashCommandExtensionOptions = SlashCommandCallbacks;

const slashControllers = new WeakMap<Editor, SlashMenuController>();

export const SlashCommand = Extension.create<SlashCommandExtensionOptions>({
  name: 'slashCommand',

  addOptions() {
    return {
      onPickImage: undefined,
      onPickMusic: undefined,
      onStateChange: undefined,
    };
  },

  addProseMirrorPlugins() {
    const options = this.options;
    const editorInstance = this.editor;
    const allItems = buildSlashItems({
      onPickImage: options.onPickImage,
      onPickMusic: options.onPickMusic,
    });

    return [
      Suggestion<SlashCommandItem, SlashCommandItem>({
        char: '/',
        command: ({ editor, props, range }) => {
          props.run({ editor, range });
        },
        editor: editorInstance,
        items: ({ query }) => {
          const q = query.trim().toLowerCase();
          if (!q) return allItems;
          return allItems.filter(
            (item) =>
              item.label.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.keywords.toLowerCase().includes(q),
          );
        },
        render: () => {
          let lastState: SlashMenuState | null = null;
          return {
            onExit: () => {
              options.onStateChange?.(lastState ? { ...lastState, open: false } : null);
            },
            onKeyDown: ({ event }) =>
              slashControllers.get(editorInstance)?.handleKeyDown(event) ?? false,
            onStart: (props) => {
              lastState = {
                clientRect: props.clientRect ?? null,
                command: props.command,
                items: props.items,
                open: true,
              };
              options.onStateChange?.(lastState);
            },
            onUpdate: (props) => {
              lastState = {
                clientRect: props.clientRect ?? null,
                command: props.command,
                items: props.items,
                open: true,
              };
              options.onStateChange?.(lastState);
            },
          };
        },
        startOfLine: false,
      }),
    ];
  },
});

/** Slash 菜单浮层：渲染在主 React 树内（共享全部样式与上下文），支持方向键与回车选择 */
export const SlashCommandMenu = ({
  editor,
  state,
}: {
  editor: Editor | null;
  state: SlashMenuState | null;
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const activeIndex =
    state && state.items.length > 0 ? Math.min(selectedIndex, state.items.length - 1) : 0;

  // 外部系统同步：把当前菜单键盘导航桥接给 ProseMirror Suggestion 插件的命令式 onKeyDown 钩子
  useEffect(() => {
    if (!editor) return undefined;
    if (!state?.open) {
      slashControllers.delete(editor);
      return undefined;
    }
    slashControllers.set(editor, {
      handleKeyDown: (event: KeyboardEvent) => {
        const list = state.items;
        if (list.length === 0) return false;
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setSelectedIndex((activeIndex + 1) % list.length);
          return true;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          setSelectedIndex((activeIndex - 1 + list.length) % list.length);
          return true;
        }
        if (event.key === 'Enter' && !event.isComposing) {
          event.preventDefault();
          state.command(list[activeIndex]);
          return true;
        }
        return false;
      },
    });
    return () => {
      slashControllers.delete(editor);
    };
  }, [activeIndex, editor, state]);

  const rect = state?.clientRect ? state.clientRect() : null;
  const open = Boolean(state?.open && rect);
  const virtualAnchor = rect
    ? {
        getBoundingClientRect: () => state?.clientRect?.() ?? rect,
      }
    : null;

  return (
    <BasePopover.Root modal={false} open={open}>
      <BasePopover.Portal>
        <BasePopover.Positioner
          align="start"
          anchor={virtualAnchor}
          className="z-80"
          collisionPadding={12}
          positionMethod="fixed"
          side="bottom"
          sideOffset={8}
        >
          <BasePopover.Popup
            aria-label="插入内容块"
            className="
              max-h-72 w-66 origin-(--transform-origin) overflow-y-auto rounded-panel border
              border-line-subtle bg-surface p-1.5 shadow-float transition-[transform,opacity]
              duration-state ease-out-soft outline-none
              data-ending-style:scale-98 data-ending-style:opacity-0
              data-ending-style:duration-state-out data-ending-style:ease-in-soft
              data-starting-style:scale-98 data-starting-style:opacity-0
            "
            finalFocus={false}
            initialFocus={false}
            role="menu"
          >
            {!state || state.items.length === 0 ? (
              <p className="px-3 py-2 text-caption text-ink-subtle">没有匹配的命令</p>
            ) : (
              <div className="grid gap-0.5">
                {state.items.map((item, index) => {
                  const active = index === activeIndex;
                  return (
                    <button
                      aria-label={item.label}
                      className={cn(
                        `
                          flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left
                          transition-colors duration-feedback ease-out-soft
                        `,
                        active
                          ? 'bg-accent-wash text-accent-solid'
                          : `
                            text-ink
                            mouse:hover:bg-accent-wash/60
                          `,
                      )}
                      key={item.id}
                      onClick={() => state.command(item)}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setSelectedIndex(index)}
                      role="menuitem"
                      type="button"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'grid size-8 shrink-0 place-items-center rounded-thumb',
                          active
                            ? 'bg-accent-selected text-accent-solid-hover'
                            : 'bg-surface-subtle text-ink-muted',
                        )}
                      >
                        <item.icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label font-medium">{item.label}</span>
                        <span className="block truncate text-micro text-ink-subtle">
                          {item.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
};
