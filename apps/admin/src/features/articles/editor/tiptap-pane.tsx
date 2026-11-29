import type { MusicTrack } from '@grey-flowers/contracts';
import { useQueries } from '@tanstack/react-query';
import type { Editor } from '@tiptap/core';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import { useEffect, useRef, useState } from 'react';

import { apiClient, isApiRequestError } from '@/app/api';
import { markAssetsStale } from '@/app/server-state/modules/assets';
import { musicDetailOptions } from '@/app/server-state/modules/music';
import { useDialog } from '@/hooks/use-dialog';
import { toast } from '@/lib/toast';
import { uploadSizeError } from '@/lib/upload-limits';
import { mdcToTiptapDoc, tiptapDocToMdc } from '@/ui/editor/codec/mdc-codec';
import { BubbleToolbar, MobileFormattingBar } from '@/ui/editor/extensions/bubble-toolbar';
import { createArticleExtensions } from '@/ui/editor/extensions/presets';
import type { SlashMenuState } from '@/ui/editor/extensions/slash-command';
import { SlashCommandMenu } from '@/ui/editor/extensions/slash-command';
import type { ImageViewerState } from '@/ui/editor/image-viewer-dialog';
import { ImageViewerDialog } from '@/ui/editor/image-viewer-dialog';
import type { TocHeading } from '@/ui/editor/toc';
import { extractTocFromDoc } from '@/ui/editor/toc';
import { AssetPickerDialog } from '@/widgets/asset-picker';
import { MusicPickerDialog } from '@/widgets/music-picker';

const FILE_EXT_RE = /\.[^.]+$/;

const areTocHeadingsEqual = (
  prev: ReadonlyArray<TocHeading> | null,
  next: ReadonlyArray<TocHeading> | null,
): boolean => {
  if (prev === next) return true;
  if (!prev || !next || prev.length !== next.length) return false;
  return prev.every(
    (item, index) =>
      item.id === next[index]?.id &&
      item.level === next[index]?.level &&
      item.pos === next[index]?.pos &&
      item.text === next[index]?.text,
  );
};

const findPlaceholderBySrc = (
  doc: Editor['state']['doc'],
  src: string,
): { attrs: Record<string, unknown>; pos: number; size: number } | null => {
  let match: { attrs: Record<string, unknown>; pos: number; size: number } | null = null;
  doc.descendants((node, pos) => {
    if (match !== null) return false;
    if (node.type.name === 'managedImage' && node.attrs.src === src) {
      match = { attrs: node.attrs, pos, size: node.nodeSize };
      return false;
    }
    return true;
  });
  return match;
};

const musicTrackQueryOptions = (id: number) => ({
  ...musicDetailOptions(id),
  staleTime: 5 * 60 * 1000,
});

type MusicEditSession =
  | { commit: (ids: Array<number>) => void; currentIds: Array<number>; kind: 'edit' }
  | { kind: 'insert' };

const TocSyncBridge = ({
  editor,
  onTocChange,
}: {
  editor: Editor | null;
  onTocChange?: (headings: Array<TocHeading>) => void;
}) => {
  const headings = useEditorState({
    editor,
    equalityFn: areTocHeadingsEqual,
    selector: ({ editor: current }) => (current ? extractTocFromDoc(current.state.doc) : []),
  });

  // 外部系统同步：把由 useEditorState 派生的文档大纲同步给父级侧栏
  useEffect(() => {
    if (headings) onTocChange?.(headings);
  }, [headings, onTocChange]);

  return null;
};

export interface TiptapPaneProps {
  editorRef?: { current: Editor | null };
  onChange: (nextMarkdown: string) => void;
  onMediaInserted?: () => void;
  onRequestSave: () => void;
  onTocChange?: (headings: Array<TocHeading>) => void;
  value: string;
}

export const TiptapPane = ({
  editorRef,
  onChange,
  onMediaInserted,
  onRequestSave,
  onTocChange,
  value,
}: TiptapPaneProps) => {
  const [slashState, setSlashState] = useState<SlashMenuState | null>(null);
  const [assetPickerOpen, setAssetPickerOpen] = useState(false);
  const [musicPicker, setMusicPicker] = useState<MusicEditSession | null>(null);
  const viewerDialog = useDialog<ImageViewerState>();

  const lastEmittedRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const onRequestSaveRef = useRef(onRequestSave);
  const onMediaInsertedRef = useRef(onMediaInserted);

  // 外部系统同步：将最新回调交由 ProseMirror 事件处理器读取
  useEffect(() => {
    onChangeRef.current = onChange;
    onRequestSaveRef.current = onRequestSave;
    onMediaInsertedRef.current = onMediaInserted;
  }, [onChange, onMediaInserted, onRequestSave]);

  const editorInstanceRef = useRef<Editor | null>(null);
  const activeUploadsRef = useRef<Set<AbortController>>(new Set());

  // 外部系统同步：组件卸载时中止未完成的图片上传，避免向已卸载编辑器写回或触发孤儿保存
  useEffect(() => {
    const uploads = activeUploadsRef.current;
    return () => {
      for (const controller of uploads) controller.abort();
      uploads.clear();
    };
  }, []);

  const uploadAndInsertImage = async (file: File) => {
    const activeEditor = editorInstanceRef.current;
    if (!activeEditor) return;

    const sizeError = uploadSizeError(file, 'IMAGE');
    if (sizeError !== null) {
      toast.error(sizeError);
      return;
    }

    const tempSrc = URL.createObjectURL(file);
    const defaultAlt = file.name.replace(FILE_EXT_RE, '');
    const controller = new AbortController();
    activeUploadsRef.current.add(controller);

    activeEditor
      .chain()
      .focus()
      .insertContent({
        attrs: {
          alt: defaultAlt,
          assetId: null,
          src: tempSrc,
          uploadProgress: 0,
          uploading: true,
        },
        type: 'managedImage',
      })
      .run();

    const updatePlaceholderNode = (patch: Record<string, unknown> | null) => {
      const current = editorInstanceRef.current;
      if (!current || current.isDestroyed) return;
      const { doc, tr } = current.state;
      const found = findPlaceholderBySrc(doc, tempSrc);
      if (found === null) return;
      if (patch === null) {
        current.view.dispatch(tr.delete(found.pos, found.pos + found.size));
      } else {
        current.view.dispatch(tr.setNodeMarkup(found.pos, undefined, { ...found.attrs, ...patch }));
      }
    };

    try {
      const asset = await apiClient.assets.upload(
        { file },
        (progress) => {
          if (controller.signal.aborted) return;
          updatePlaceholderNode({ uploadProgress: Math.round(progress * 100) });
        },
        undefined,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        markAssetsStale();
        updatePlaceholderNode({
          assetId: asset.id,
          src: asset.deliveryUrl,
          uploadProgress: null,
          uploading: false,
        });
        onMediaInsertedRef.current?.();
      }
    } catch (cause) {
      if (!controller.signal.aborted) {
        updatePlaceholderNode(null);
        toast.error(isApiRequestError(cause) ? cause.message : '图片上传失败');
      }
    }
    activeUploadsRef.current.delete(controller);
    URL.revokeObjectURL(tempSrc);
  };

  const editor = useEditor({
    content: mdcToTiptapDoc(value),
    editorProps: {
      handleDrop: (_view, event) => {
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const images = [...files].filter((file) => file.type.startsWith('image/'));
        if (images.length === 0) return false;
        event.preventDefault();
        for (const image of images) void uploadAndInsertImage(image);
        return true;
      },
      handleKeyDown: (_view, event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
          event.preventDefault();
          onRequestSaveRef.current();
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
        for (const image of images) void uploadAndInsertImage(image);
        return true;
      },
    },
    extensions: createArticleExtensions({
      onEditMusicTracks: (currentIds, commit) =>
        setMusicPicker({ commit, currentIds, kind: 'edit' }),
      onPickImage: () => setAssetPickerOpen(true),
      onPickMusic: () => setMusicPicker({ kind: 'insert' }),
      onPreviewImage: (viewer) => viewerDialog.open(viewer),
      onStateChange: setSlashState,
    }),
    onUpdate: ({ editor: current }) => {
      const nextMarkdown = tiptapDocToMdc(current.getJSON());
      lastEmittedRef.current = nextMarkdown;
      onChangeRef.current(nextMarkdown);
    },
  });

  // 外部系统同步：把 ProseMirror 实例暴露给外层（用于 TOC 跳转与上传回调）
  useEffect(() => {
    editorInstanceRef.current = editor;
    if (editorRef) editorRef.current = editor;
    return () => {
      editorInstanceRef.current = null;
      if (editorRef) editorRef.current = null;
    };
  }, [editor, editorRef]);

  // 外部系统同步：当版本恢复、冲突采用服务端、本地恢复槽或源码切回带来外部正文替换时同步进 ProseMirror
  useEffect(() => {
    if (value === lastEmittedRef.current) return;
    lastEmittedRef.current = value;
    editor.commands.setContent(mdcToTiptapDoc(value), { emitUpdate: false });
  }, [editor, value]);

  const editMusicIds = musicPicker?.kind === 'edit' ? musicPicker.currentIds : [];
  const editMusicQueries = useQueries({
    queries: editMusicIds.map(musicTrackQueryOptions),
  });
  const selectedMusicTracks: Array<MusicTrack> = editMusicQueries
    .map((query) => query.data)
    .filter((track) => track !== undefined);

  return (
    <>
      <EditorContent className="gf-prose" editor={editor} />

      <TocSyncBridge editor={editor} onTocChange={onTocChange} />
      <BubbleToolbar editor={editor} />
      <SlashCommandMenu editor={editor} state={slashState} />

      <div
        className="
          fixed inset-x-0 bottom-0 z-30
          md:hidden
        "
      >
        <MobileFormattingBar
          editor={editor}
          onPickImage={() => setAssetPickerOpen(true)}
          onPickMusic={() => setMusicPicker({ kind: 'insert' })}
        />
      </div>

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setAssetPickerOpen(false)}
        onSelect={(asset) => {
          editor
            .chain()
            .focus()
            .insertContent({
              attrs: {
                alt: '',
                assetId: asset.id,
                src: asset.deliveryUrl,
                title: null,
              },
              type: 'managedImage',
            })
            .run();
          setAssetPickerOpen(false);
          onMediaInserted?.();
        }}
        open={assetPickerOpen}
        title="插入图片"
      />

      <MusicPickerDialog
        isOpen={musicPicker !== null}
        maxSelection={20}
        onConfirm={(tracks) => {
          const ids = tracks.map((track) => track.id);
          if (musicPicker?.kind === 'edit') {
            musicPicker.commit(ids);
          } else if (ids.length > 0) {
            editor.chain().focus().insertContent({ attrs: { ids }, type: 'musicPlayer' }).run();
            onMediaInserted?.();
          }
          setMusicPicker(null);
        }}
        onOpenChange={(open) => {
          if (!open) setMusicPicker(null);
        }}
        selected={selectedMusicTracks}
      />

      <ImageViewerDialog
        onClose={viewerDialog.dismiss}
        onExited={viewerDialog.clear}
        open={viewerDialog.isOpen}
        viewer={viewerDialog.data}
      />
    </>
  );
};
