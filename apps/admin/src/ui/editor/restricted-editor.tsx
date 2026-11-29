import type { Editor } from '@tiptap/core';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { Bold, Code, Italic, List, Quote } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { cn } from '@/lib/tv';
import { mdcToTiptapDoc, tiptapDocToMdc } from '@/ui/editor/codec/mdc-codec';
import { BubbleToolbar } from '@/ui/editor/extensions/bubble-toolbar';
import { createRestrictedExtensions } from '@/ui/editor/extensions/presets';
import { Hint } from '@/ui/primitives/tooltip';

const formatToggleClass = (on: boolean) =>
  cn(
    `
      grid size-8 press place-items-center rounded-control text-ink-muted transition-colors
      duration-feedback ease-out-soft
      mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
      [&_svg]:size-3.5
    `,
    on && 'bg-accent-selected text-accent-solid-hover',
  );

const RestrictedFormatButtons = ({ editor }: { editor: Editor | null }) => {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      blockquote: current?.isActive('blockquote') ?? false,
      bold: current?.isActive('bold') ?? false,
      bulletList: current?.isActive('bulletList') ?? false,
      code: current?.isActive('code') ?? false,
      italic: current?.isActive('italic') ?? false,
    }),
  });

  if (!editor || !active) return null;

  return (
    <div className="flex items-center gap-0.5">
      <Hint label="粗体" side="top">
        <button
          aria-label="粗体"
          aria-pressed={active.bold}
          className={formatToggleClass(active.bold)}
          onClick={() => editor.chain().focus().toggleBold().run()}
          onMouseDown={(event) => event.preventDefault()}
          type="button"
        >
          <Bold aria-hidden />
        </button>
      </Hint>
      <Hint label="斜体" side="top">
        <button
          aria-label="斜体"
          aria-pressed={active.italic}
          className={formatToggleClass(active.italic)}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          onMouseDown={(event) => event.preventDefault()}
          type="button"
        >
          <Italic aria-hidden />
        </button>
      </Hint>
      <Hint label="行内代码" side="top">
        <button
          aria-label="行内代码"
          aria-pressed={active.code}
          className={formatToggleClass(active.code)}
          onClick={() => editor.chain().focus().toggleCode().run()}
          onMouseDown={(event) => event.preventDefault()}
          type="button"
        >
          <Code aria-hidden />
        </button>
      </Hint>
      <Hint label="引用" side="top">
        <button
          aria-label="引用"
          aria-pressed={active.blockquote}
          className={formatToggleClass(active.blockquote)}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          onMouseDown={(event) => event.preventDefault()}
          type="button"
        >
          <Quote aria-hidden />
        </button>
      </Hint>
      <Hint label="列表" side="top">
        <button
          aria-label="无序列表"
          aria-pressed={active.bulletList}
          className={formatToggleClass(active.bulletList)}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          onMouseDown={(event) => event.preventDefault()}
          type="button"
        >
          <List aria-hidden />
        </button>
      </Hint>
    </div>
  );
};

/** 可复用的受限 Markdown Tiptap 编辑器（供随手记卡片、动态抽屉编辑与独立编写页共享） */
export const ActivityRichEditor = ({
  className,
  formatBarClassName,
  onChange,
  onImageFiles,
  onSubmit,
  placeholder = '记下此刻的想法… ⌘+Enter 发布',
  showFormatBar = false,
  value,
}: {
  className?: string;
  formatBarClassName?: string;
  onChange: (nextMarkdown: string) => void;
  onImageFiles?: (files: Array<File>) => void;
  onSubmit?: () => void;
  placeholder?: string;
  showFormatBar?: boolean;
  value: string;
}) => {
  const lastEmittedRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const onImageFilesRef = useRef(onImageFiles);
  const onSubmitRef = useRef(onSubmit);

  // 外部系统同步：保持 ProseMirror 事件处理器读取最新回调
  useEffect(() => {
    onChangeRef.current = onChange;
    onImageFilesRef.current = onImageFiles;
    onSubmitRef.current = onSubmit;
  }, [onChange, onImageFiles, onSubmit]);

  const editor = useEditor({
    content: mdcToTiptapDoc(value),
    editorProps: {
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const images = [...files].filter((file) => file.type.startsWith('image/'));
        if (images.length === 0) return false;
        event.preventDefault();
        event.stopPropagation();
        onImageFilesRef.current?.(images);
        return true;
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && !event.isComposing) {
          event.preventDefault();
          onSubmitRef.current?.();
          return true;
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        const images: Array<File> = [];
        for (const item of items) {
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) images.push(file);
          }
        }
        if (images.length === 0) return false;
        event.preventDefault();
        event.stopPropagation();
        onImageFilesRef.current?.(images);
        return true;
      },
    },
    extensions: createRestrictedExtensions(placeholder),
    onUpdate: ({ editor: current }) => {
      const nextMarkdown = tiptapDocToMdc(current.getJSON());
      lastEmittedRef.current = nextMarkdown;
      onChangeRef.current(nextMarkdown);
    },
  });

  // 外部系统同步：当外部重置内容或恢复本机草稿时同步进 ProseMirror
  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    editor.commands.setContent(mdcToTiptapDoc(value), { emitUpdate: false });
  }, [editor, value]);

  return (
    <div className={cn('grid gap-2', className)}>
      <EditorContent className="gf-prose-compact" editor={editor} />
      <BubbleToolbar editor={editor} restricted />
      {showFormatBar ? (
        formatBarClassName ? (
          <div className={formatBarClassName}>
            <div className="overflow-hidden">
              <RestrictedFormatButtons editor={editor} />
            </div>
          </div>
        ) : (
          <RestrictedFormatButtons editor={editor} />
        )
      ) : null}
    </div>
  );
};
