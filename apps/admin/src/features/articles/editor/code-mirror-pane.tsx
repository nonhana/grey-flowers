import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
import { syntaxHighlighting } from '@codemirror/language';
import { searchKeymap } from '@codemirror/search';
import type { Extension } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import type { AssetDto, MusicTrack } from '@grey-flowers/contracts';
import CodeMirror from '@uiw/react-codemirror';
import { cn } from 'cn';
import { RotateCcw } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';

import { apiClient } from '@/app/api/index';
import { ensureMusicDetail } from '@/app/server-state/modules/music';
import { useDialog } from '@/hooks/use-dialog';
import { useKeyboardInset } from '@/hooks/use-keyboard-inset';
import { IMAGE_ACCEPT_MAP } from '@/lib/media-accept';
import { isUrl } from '@/lib/url';
import { Button } from '@/ui/button';
import {
  altForAsset,
  altForFile,
  insertBlock,
  insertInline,
  isInsideCode,
  wrappedMarkdown,
  wrapSelection,
} from '@/ui/editor/markdown-ops';
import { paperHighlight } from '@/ui/editor/paper-highlight';
import { paperTheme } from '@/ui/editor/paper-theme';
import { Alert } from '@/ui/feedback';
import { AssetPickerDialog } from '@/widgets/asset-picker';
import { MusicPickerDialog } from '@/widgets/music-picker';

import { EditorToolbar } from './editor-toolbar';
import { ImageAltDialog } from './image-alt-dialog';
import { ImageViewerDialog } from './image-viewer-dialog';
import {
  formatMusicDirective,
  imageActions,
  insertUpload,
  livePreview,
  locateMusicDirective,
  musicActions,
  removeImage,
  removeUpload,
  rewriteImageAlt,
  rewriteMusicIds,
  updateUpload,
  uploadField,
} from './live-preview/index';

const MAX_MUSIC_IDS = 10;
const IMAGE_FILENAME_RE = /\.(?:png|jpe?g|gif|webp)$/i;

export const CodeMirrorPane = ({
  onChange,
  onRequestSave,
  value,
}: {
  onChange: (value: string) => void;
  onRequestSave: () => void;
  value: string;
}) => {
  const viewRef = useRef<EditorView | null>(null);
  const [failedFiles, setFailedFiles] = useState<Array<File>>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const viewerDialog = useDialog<{
    src: string;
    alt: string;
    assetId: string | null;
  }>();
  const altDialog = useDialog<{ src: string; alt: string }>();
  const musicDialog = useDialog<{
    at: number | null;
    selected: Array<MusicTrack>;
  }>();
  const [altDraft, setAltDraft] = useState('');
  const keyboardInset = useKeyboardInset();

  // 图片动作安装到模块级 imageActions 槽位：effect 空依赖只装一次，handler 经 useEffectEvent 恒读最新的 dialog store 与 viewRef
  const openViewer = useEffectEvent((src: string, alt: string, assetId: string | null) => {
    viewerDialog.open({ src, alt, assetId });
  });
  const editAlt = useEffectEvent((src: string, alt: string) => {
    altDialog.open({ src, alt });
    setAltDraft(alt);
  });
  const removeImageAt = useEffectEvent((src: string, anchor: number) => {
    const view = viewRef.current;
    if (view) removeImage(view, src, anchor);
  });

  const changeMusicAt = useEffectEvent((at: number) => {
    const view = viewRef.current;
    const directive = view && locateMusicDirective(view.state, at);
    if (!directive) return;
    const load = async () => {
      const results = await Promise.allSettled(directive.ids.map(ensureMusicDetail));
      musicDialog.open({
        at,
        selected: results.flatMap((result) =>
          result.status === 'fulfilled' ? [result.value] : [],
        ),
      });
    };
    void load();
  });

  useEffect(() => {
    imageActions.current = {
      open: openViewer,
      edit: editAlt,
      remove: removeImageAt,
    };
    musicActions.current = { change: changeMusicAt };
    return () => {
      imageActions.current = null;
      musicActions.current = null;
    };
  }, []);

  const uploadImages = (files: Array<File>, target: EditorView | null, at?: number) => {
    const view = target;
    if (!view) return;
    files.forEach((file) => {
      const id = crypto.randomUUID();
      const insertAt = at ?? view.state.selection.main.head;
      const objectUrl = URL.createObjectURL(file);
      setFailedFiles((current) => current.filter((item) => item !== file));
      view.dispatch({
        effects: insertUpload.of({
          id,
          insertAt,
          objectUrl,
          progress: 0,
          file,
        }),
      });
      const upload = async () => {
        try {
          const asset = await apiClient.assets.upload({ file }, (progress) =>
            view.dispatch({ effects: updateUpload.of({ id, progress }) }),
          );
          // 上传在途期间的输入会平移占位插入点（uploadField 按文档变更重映射），完成时读 field 实时坐标避免按陈旧 insertAt 漂移
          const liveAt =
            view.state.field(uploadField, false)?.find((entry) => entry.id === id)?.insertAt ??
            insertAt;
          view.dispatch({
            changes: {
              from: Math.min(liveAt, view.state.doc.length),
              insert: wrappedMarkdown(asset, altForFile(file)),
            },
            effects: removeUpload.of(id),
          });
        } catch {
          view.dispatch({ effects: removeUpload.of(id) });
          setFailedFiles((current) => [...current, file]);
        }
        // 不用 try/finally：React Compiler 尚不支持带 finally 的 try 语句
        URL.revokeObjectURL(objectUrl);
      };
      void upload();
    });
  };

  // 扩展是静态的（交互出口走模块级 imageActions 槽位，闭包用稳定 ref）：只在挂载时构建一次，避免逐键 reconfigure 重建 ViewPlugin/装饰造成排版抖动
  const [extensions] = useState<Array<Extension>>(() => [
    EditorView.lineWrapping,
    history(),
    // 用 GFM base：表格才被解析成 Table 节点，块级观感类才套得上；与主站 @nuxtjs/mdc 的表格渲染语义一致
    markdown({ base: markdownLanguage }),
    syntaxHighlighting(paperHighlight, { fallback: true }),
    keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
    paperTheme,
    ...livePreview(),
    EditorView.domEventHandlers({
      paste: (event, view) => {
        const images = [...(event.clipboardData?.files ?? [])].filter(
          (file) => file.type.startsWith('image/') || IMAGE_FILENAME_RE.test(file.name),
        );
        if (images.length > 0) {
          event.preventDefault();
          uploadImages(images, view);
          return true;
        }

        const text = event.clipboardData?.getData('text/plain');
        if (text && isUrl(text)) {
          const selection = view.state.selection.main;
          const selected = view.state.sliceDoc(selection.from, selection.to);
          if (selected && !isInsideCode(view, selection.from)) {
            event.preventDefault();
            wrapSelection(view, '[', `](${text.trim()})`);
            return true;
          }
        }
        return false;
      },
    }),
  ]);

  // drop 事件先到 CodeMirror 内置处理器：对二进制图片是无害 no-op（按文本读入被控制字符过滤成空串），图片上传/插入由 dropzone 接手；粘贴仍走 domEventHandlers，故关掉 onPaste（noPaste）
  const { getRootProps, isDragActive } = useDropzone({
    accept: IMAGE_ACCEPT_MAP,
    multiple: true,
    noClick: true,
    noKeyboard: true,
    noPaste: true,
    onDrop: (acceptedFiles, _rejections, event) => {
      const view = viewRef.current;
      if (!view || acceptedFiles.length === 0) return;
      const pos =
        'clientX' in event ? view.posAtCoords({ x: event.clientX, y: event.clientY }) : null;
      uploadImages(acceptedFiles, view, pos ?? undefined);
    },
  });

  const runCommand = (run: (view: EditorView) => void) => {
    const view = viewRef.current;
    if (view) run(view);
  };

  const saveAlt = () => {
    const target = altDialog.data;
    if (!target) return;
    const view = viewRef.current;
    if (view) rewriteImageAlt(view, target.src, altDraft);
    altDialog.dismiss();
  };

  const confirmMusic = (tracks: Array<MusicTrack>) => {
    const view = viewRef.current;
    const target = musicDialog.data;
    if (!view || !target) return;
    const ids = tracks.map((track) => track.id);
    if (target.at === null) insertBlock(view, formatMusicDirective(ids));
    else rewriteMusicIds(view, target.at, ids);
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-paper">
      <EditorToolbar
        keyboardInset={keyboardInset}
        onOpenMusicPicker={() => musicDialog.open({ at: null, selected: [] })}
        onOpenPicker={() => setPickerOpen(true)}
        onRun={runCommand}
      />

      {/* 捕获编辑器子树冒泡的 Cmd/Ctrl+S 快捷键，容器本身非交互控件 */}
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        {...getRootProps()}
        className={cn(
          'relative min-h-0 flex-1 overflow-hidden bg-paper',
          isDragActive && 'outline-2 -outline-offset-2 outline-focus',
        )}
        onKeyDown={(event) => {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
            event.preventDefault();
            onRequestSave();
          }
        }}
      >
        {isDragActive ? (
          <div
            className="
              pointer-events-none absolute inset-x-0 top-0 z-10 grid place-items-center bg-scrim/40
              py-2
            "
          >
            <span
              className="
                rounded-control bg-case-raised px-3 py-1 font-mono text-xs text-ink-strong
                shadow-float
              "
            >
              松开以插入图片
            </span>
          </div>
        ) : null}
        {/* theme="none" 必须：默认 "light" 注入写死的 backgroundColor: #fff，暗色下把纸面刷白、正文浅灰压白；纸面明暗全交给 paperTheme 的 --color-paper */}
        <CodeMirror
          basicSetup={false}
          className="h-full text-left"
          extensions={extensions}
          onChange={onChange}
          onCreateEditor={(view) => {
            viewRef.current = view;
          }}
          placeholder="从这里开始写。粘贴或拖入图片会直接上传并插入。"
          theme="none"
          value={value}
        />
      </div>

      {failedFiles.length > 0 ? (
        <Alert
          action={
            <Button
              icon={<RotateCcw aria-hidden />}
              onPress={() => uploadImages([...failedFiles], viewRef.current)}
              size="sm"
            >
              重试
            </Button>
          }
          className="rounded-none border-x-0 border-b-0"
        >
          {failedFiles.length} 张图片没能上传。
        </Alert>
      ) : null}

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setPickerOpen(false)}
        onSelect={(asset: AssetDto) => {
          const view = viewRef.current;
          if (view) insertInline(view, wrappedMarkdown(asset, altForAsset(asset)));
          setPickerOpen(false);
        }}
        open={pickerOpen}
        title="选择正文图片"
      />

      <MusicPickerDialog
        isOpen={musicDialog.isOpen}
        maxSelection={MAX_MUSIC_IDS}
        onConfirm={confirmMusic}
        onOpenChange={(isOpen) => {
          if (!isOpen) musicDialog.dismiss();
        }}
        selected={musicDialog.data?.selected ?? []}
      />

      <ImageViewerDialog
        onClose={viewerDialog.dismiss}
        onExited={viewerDialog.clear}
        open={viewerDialog.isOpen}
        viewer={viewerDialog.data}
      />

      <ImageAltDialog
        draft={altDraft}
        onClose={altDialog.dismiss}
        onDraftChange={setAltDraft}
        onExited={altDialog.clear}
        onSave={saveAlt}
        open={altDialog.isOpen}
        target={altDialog.data}
      />
    </div>
  );
};
