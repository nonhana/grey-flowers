import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';
import {
  Bold,
  Check,
  Code,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  Music2,
  Quote,
  Strikethrough,
  Unlink,
} from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';

import { IconButton } from '@/ui/primitives/button';
import { Popover } from '@/ui/primitives/popover';
import { Toolbar } from '@/ui/primitives/toolbar';

interface SelectionToolbarState {
  blockquote: boolean;
  bold: boolean;
  bulletList: boolean;
  code: boolean;
  h2: boolean;
  h3: boolean;
  italic: boolean;
  link: boolean;
  linkHref: string;
  rect: { left: number; top: number } | null;
  strike: boolean;
  visible: boolean;
}

const computeSelectionState = (editor: Editor | null): SelectionToolbarState => {
  if (!editor) {
    return {
      blockquote: false,
      bold: false,
      bulletList: false,
      code: false,
      h2: false,
      h3: false,
      italic: false,
      link: false,
      linkHref: '',
      rect: null,
      strike: false,
      visible: false,
    };
  }

  const { empty, from, to } = editor.state.selection;
  const inExcludedBlock =
    editor.isActive('codeBlock') ||
    editor.isActive('managedImage') ||
    editor.isActive('musicPlayer') ||
    editor.isActive('rawMdc');

  let rect: { left: number; top: number } | null = null;
  const visible = editor.isFocused && !empty && !inExcludedBlock;
  if (visible) {
    try {
      const start = editor.view.coordsAtPos(from);
      const end = editor.view.coordsAtPos(to);
      rect = {
        left: (start.left + end.right) / 2,
        top: Math.min(start.top, end.top),
      };
    } catch {
      rect = null;
    }
  }

  const linkAttrs = editor.getAttributes('link');
  return {
    blockquote: editor.isActive('blockquote'),
    bold: editor.isActive('bold'),
    bulletList: editor.isActive('bulletList'),
    code: editor.isActive('code'),
    h2: editor.isActive('heading', { level: 2 }),
    h3: editor.isActive('heading', { level: 3 }),
    italic: editor.isActive('italic'),
    link: editor.isActive('link'),
    linkHref: typeof linkAttrs.href === 'string' ? linkAttrs.href : '',
    rect,
    strike: editor.isActive('strike'),
    visible: visible && rect !== null,
  };
};

const LinkPopoverButton = ({
  active,
  editor,
  href,
  onPopoverOpenChange,
}: {
  active: boolean;
  editor: Editor;
  href: string;
  onPopoverOpenChange?: (open: boolean) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(href);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    onPopoverOpenChange?.(nextOpen);
    if (nextOpen) setUrlDraft(href);
  };

  const applyLink = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
    }
    setOpen(false);
    onPopoverOpenChange?.(false);
  };

  return (
    <Popover.Root onOpenChange={handleOpenChange} open={open}>
      <Popover.Trigger
        render={
          <Toolbar.Button
            active={active}
            aria-label="链接"
            onMouseDown={(event) => event.preventDefault()}
          >
            <Link2 aria-hidden />
          </Toolbar.Button>
        }
      />
      <Popover.Content align="center" className="flex w-72 items-center gap-1.5 p-2" side="top">
        <input
          aria-label="链接地址"
          className="
            min-w-0 flex-1 rounded-control border border-line bg-surface px-2.5 py-1.5 text-caption
            text-ink outline-none
            focus:border-accent-focus focus:shadow-field-focus
          "
          onChange={(event) => setUrlDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              applyLink();
            }
          }}
          placeholder="https://…"
          type="url"
          value={urlDraft}
        />
        <IconButton label="确认链接" onClick={applyLink} size="sm" tone="primary">
          <Check aria-hidden />
        </IconButton>
        {active ? (
          <IconButton
            label="移除链接"
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              setOpen(false);
              onPopoverOpenChange?.(false);
            }}
            size="sm"
            tone="ghost"
          >
            <Unlink aria-hidden />
          </IconButton>
        ) : null}
      </Popover.Content>
    </Popover.Root>
  );
};

/** 桌面选区气泡工具栏：全程经 Tiptap v3 useEditorState 订阅，与 React Compiler 兼容 */
export const BubbleToolbar = ({
  editor,
  restricted = false,
}: {
  editor: Editor | null;
  restricted?: boolean;
}) => {
  const [linkOpen, setLinkOpen] = useState(false);
  const [savedRect, setSavedRect] = useState<{ left: number; top: number } | null>(null);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => computeSelectionState(current),
  });

  const activeRect = state?.visible && state.rect ? state.rect : linkOpen ? savedRect : null;
  if (!editor || !state || !activeRect) return null;

  const top = Math.max(12, activeRect.top - 48);
  const left =
    typeof window !== 'undefined'
      ? Math.max(120, Math.min(activeRect.left, window.innerWidth - 120))
      : activeRect.left;

  return createPortal(
    <div
      className="
        fixed z-80 hidden -translate-x-1/2
        md:block
      "
      style={{ left, top }}
    >
      <Toolbar.Root aria-label="文字格式工具栏">
        <Toolbar.Button
          active={state.bold}
          aria-label="加粗"
          onClick={() => editor.chain().focus().toggleBold().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Bold aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button
          active={state.italic}
          aria-label="斜体"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Italic aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button
          active={state.strike}
          aria-label="删除线"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Strikethrough aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button
          active={state.code}
          aria-label="行内代码"
          onClick={() => editor.chain().focus().toggleCode().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Code aria-hidden />
        </Toolbar.Button>
        <LinkPopoverButton
          active={state.link}
          editor={editor}
          href={state.linkHref}
          onPopoverOpenChange={(nextOpen) => {
            setLinkOpen(nextOpen);
            if (nextOpen) {
              setSavedRect(state.rect ?? savedRect);
            } else {
              setSavedRect(null);
            }
          }}
        />
        {restricted ? null : (
          <>
            <Toolbar.Separator />
            <Toolbar.Button
              active={state.h2}
              aria-label="二级标题"
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              onMouseDown={(event) => event.preventDefault()}
            >
              <Heading2 aria-hidden />
            </Toolbar.Button>
            <Toolbar.Button
              active={state.h3}
              aria-label="三级标题"
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              onMouseDown={(event) => event.preventDefault()}
            >
              <Heading3 aria-hidden />
            </Toolbar.Button>
            <Toolbar.Button
              active={state.blockquote}
              aria-label="引用"
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              onMouseDown={(event) => event.preventDefault()}
            >
              <Quote aria-hidden />
            </Toolbar.Button>
          </>
        )}
      </Toolbar.Root>
    </div>,
    document.body,
  );
};

/** 移动端贴合底部的快捷排版工具栏（同样严格走 useEditorState） */
export const MobileFormattingBar = ({
  editor,
  onPickImage,
  onPickMusic,
  restricted = false,
}: {
  editor: Editor | null;
  onPickImage?: () => void;
  onPickMusic?: () => void;
  restricted?: boolean;
}) => {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => computeSelectionState(current),
  });

  if (!editor || !state) return null;

  return (
    <div
      className="
        scroll-x-hidden flex items-center gap-0.5 border-t border-line-subtle bg-surface px-2 py-1.5
        pb-[max(0.375rem,env(safe-area-inset-bottom))]
        md:hidden
      "
    >
      <Toolbar.Root
        aria-label="移动端格式工具栏"
        className="border-0 bg-transparent p-0 shadow-none"
      >
        <Toolbar.Button
          active={state.bold}
          aria-label="加粗"
          onClick={() => editor.chain().focus().toggleBold().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Bold aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button
          active={state.italic}
          aria-label="斜体"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Italic aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button
          active={state.strike}
          aria-label="删除线"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Strikethrough aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button
          active={state.code}
          aria-label="行内代码"
          onClick={() => editor.chain().focus().toggleCode().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Code aria-hidden />
        </Toolbar.Button>
        <LinkPopoverButton active={state.link} editor={editor} href={state.linkHref} />
        <Toolbar.Separator />
        {restricted ? null : (
          <Toolbar.Button
            active={state.h2}
            aria-label="二级标题"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            onMouseDown={(event) => event.preventDefault()}
          >
            <Heading2 aria-hidden />
          </Toolbar.Button>
        )}
        <Toolbar.Button
          active={state.bulletList}
          aria-label="无序列表"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <List aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button
          active={state.blockquote}
          aria-label="引用"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          onMouseDown={(event) => event.preventDefault()}
        >
          <Quote aria-hidden />
        </Toolbar.Button>
        {onPickImage || onPickMusic ? <Toolbar.Separator /> : null}
        {onPickImage ? (
          <Toolbar.Button
            aria-label="插入图片"
            onClick={onPickImage}
            onMouseDown={(event) => event.preventDefault()}
          >
            <ImagePlus aria-hidden />
          </Toolbar.Button>
        ) : null}
        {onPickMusic ? (
          <Toolbar.Button
            aria-label="插入音乐"
            onClick={onPickMusic}
            onMouseDown={(event) => event.preventDefault()}
          >
            <Music2 aria-hidden />
          </Toolbar.Button>
        ) : null}
      </Toolbar.Root>
    </div>
  );
};
