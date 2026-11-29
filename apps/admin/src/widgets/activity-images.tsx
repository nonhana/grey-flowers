import type { ActivityAdmin, ActivityImageItem } from '@grey-flowers/contracts';
import { ImagePlus, Images, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { apiClient } from '@/app/api/index';
import { cn } from '@/lib/tv';
import { maxUploadMb, uploadSizeError } from '@/lib/upload-limits';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { FieldLabel } from '@/ui/primitives/field';
import { ProgressBar } from '@/ui/primitives/progress';

export const MAX_IMAGES = 9;

export interface ComposerImage {
  assetId: number | null;
  error: string;
  file: File | null;
  id: string;
  progress: number;
  status: 'committed' | 'error' | 'uploading';
  url: string;
}

export const toImageItem = (image: ComposerImage): ActivityImageItem =>
  image.assetId !== null ? { assetId: image.assetId } : { url: image.url };

export const toComposerImages = (
  items: ReadonlyArray<Pick<ActivityAdmin['images'][number], 'assetId' | 'url'>>,
): Array<ComposerImage> =>
  items.map((image) => ({
    assetId: image.assetId,
    error: '',
    file: null,
    id: crypto.randomUUID(),
    progress: 1,
    status: 'committed',
    url: image.url,
  }));

/** 动态附件图片共享状态机：统一上传、AbortController 卸载中止、资产库多选与拖拽排序 */
export const useActivityImages = ({
  initialImages = [],
  onRejected,
}: {
  initialImages?: ReadonlyArray<ComposerImage>;
  onRejected?: (message: string) => void;
} = {}) => {
  const [images, setImages] = useState<Array<ComposerImage>>(() => [...initialImages]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const uploadsRef = useRef<Set<AbortController>>(new Set());

  // 外部系统同步：卸载时中止在途上传，避免已卸载组件收到迟到回调
  useEffect(() => {
    const uploads = uploadsRef.current;
    return () => {
      for (const controller of uploads) controller.abort();
      uploads.clear();
    };
  }, []);

  const patchImage = (id: string, patch: Partial<ComposerImage>) => {
    setImages((current) =>
      current.map((image) => (image.id === id ? { ...image, ...patch } : image)),
    );
  };

  const uploadOne = (id: string, file: File) => {
    const controller = new AbortController();
    uploadsRef.current.add(controller);

    const run = async () => {
      try {
        const asset = await apiClient.assets.upload(
          { file },
          (progress) => {
            if (controller.signal.aborted) return;
            patchImage(id, { progress });
          },
          undefined,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setImages((current) => {
            if (!current.some((image) => image.id === id)) return current;
            return current.map((image) =>
              image.id === id
                ? {
                    ...image,
                    assetId: asset.id,
                    progress: 1,
                    status: 'committed',
                    url: asset.deliveryUrl,
                  }
                : image,
            );
          });
        }
      } catch {
        if (!controller.signal.aborted) {
          patchImage(id, { error: '上传失败', status: 'error' });
        }
      }
      uploadsRef.current.delete(controller);
    };
    void run();
  };

  const addUploads = (files: Array<File>) => {
    const slots = MAX_IMAGES - images.length;
    if (slots <= 0) return;
    const sized = files.filter((file) => uploadSizeError(file, 'IMAGE') === null);
    if (sized.length < files.length) {
      onRejected?.(`部分图片为空文件或超出 ${maxUploadMb('IMAGE')} MB 上限，已拒收`);
    }
    const batch = sized.slice(0, slots).map((file) => ({
      assetId: null,
      error: '',
      file,
      id: crypto.randomUUID(),
      progress: 0,
      status: 'uploading' as const,
      url: '',
    }));
    setImages((current) => [...current, ...batch]);
    for (const item of batch) uploadOne(item.id, item.file);
  };

  const toggleAsset = (asset: { id: number; deliveryUrl: string }) => {
    setImages((current) => {
      if (current.some((image) => image.assetId === asset.id)) {
        return current.filter((image) => image.assetId !== asset.id);
      }
      if (current.length >= MAX_IMAGES) return current;
      return [
        ...current,
        {
          assetId: asset.id,
          error: '',
          file: null,
          id: crypto.randomUUID(),
          progress: 1,
          status: 'committed',
          url: asset.deliveryUrl,
        },
      ];
    });
  };

  const removeImage = (id: string) => {
    setImages((current) => current.filter((image) => image.id !== id));
  };

  const reorderImage = (from: number, to: number) => {
    setImages((current) => {
      if (from === to) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDragIndex(null);
  };

  const retryImage = (id: string) => {
    const target = images.find((item) => item.id === id);
    if (!target?.file) return;
    patchImage(id, { error: '', progress: 0, status: 'uploading' });
    uploadOne(id, target.file);
  };

  const committedImages = images.filter((image) => image.status === 'committed');
  const hasUploading = images.some((image) => image.status === 'uploading');
  const atLimit = images.length >= MAX_IMAGES;

  return {
    addUploads,
    atLimit,
    committedImages,
    dragIndex,
    hasUploading,
    images,
    removeImage,
    reorderImage,
    retryImage,
    setDragIndex,
    setImages,
    toggleAsset,
  };
};

export const ImageStrip = ({
  atLimit,
  compact = false,
  dragIndex,
  images,
  onDragIndexChange,
  onOpenAssets,
  onOpenFilePicker,
  onPreview,
  onRemove,
  onReorder,
  onRetry,
}: {
  atLimit: boolean;
  compact?: boolean;
  dragIndex: number | null;
  images: Array<ComposerImage>;
  onDragIndexChange: (index: number | null) => void;
  onOpenAssets?: () => void;
  onOpenFilePicker?: () => void;
  onPreview?: (index: number) => void;
  onRemove: (id: string) => void;
  onReorder: (from: number, to: number) => void;
  onRetry: (id: string) => void;
}) => {
  const committedCount = images.filter((image) => image.status === 'committed').length;

  return (
    <section
      className={cn(
        'grid gap-2.5',
        !compact &&
          `
            p-4
            md:px-5
          `,
      )}
    >
      {compact ? null : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel>
            图片（{committedCount} / {MAX_IMAGES}）
          </FieldLabel>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenAssets ? (
              <Button
                disabled={atLimit}
                icon={<Images aria-hidden />}
                onClick={onOpenAssets}
                size="sm"
                tone="outline"
              >
                从资产库
              </Button>
            ) : null}
            {onOpenFilePicker ? (
              <Button
                disabled={atLimit}
                icon={<ImagePlus aria-hidden />}
                onClick={onOpenFilePicker}
                size="sm"
                tone="outline"
              >
                上传图片
              </Button>
            ) : null}
          </div>
        </div>
      )}

      {images.length === 0 ? (
        compact ? null : (
          <p className="text-caption text-ink-subtle">
            拖拽或粘贴图片即可直传，最多 {MAX_IMAGES} 张，可拖动缩略图排序
          </p>
        )
      ) : (
        // 缩略图重排是内部 DOM 拖拽，阻止冒泡避免外层 dropzone 误判为文件拖放
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <ul
          className="
            m-0 flex snap-x snap-mandatory list-none gap-2 overflow-x-auto overscroll-x-contain p-0
            pb-1
          "
          onDragEnter={(event) => event.stopPropagation()}
          onDragLeave={(event) => event.stopPropagation()}
          onDragOver={(event) => event.stopPropagation()}
          onDrop={(event) => event.stopPropagation()}
        >
          {images.map((image, index) => (
            // HTML5 列表项拖拽重排
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
            <li
              className={cn(
                `
                  relative shrink-0 snap-start overflow-hidden rounded-control border
                  border-line-subtle bg-surface-subtle
                `,
                compact ? 'size-22' : 'size-28',
                image.status === 'error' && 'border-danger-line',
              )}
              draggable={image.status === 'committed'}
              key={image.id}
              onDragEnd={() => onDragIndexChange(null)}
              onDragOver={(event) => {
                if (dragIndex !== null) event.preventDefault();
              }}
              onDragStart={() => onDragIndexChange(index)}
              onDrop={(event) => {
                event.preventDefault();
                if (dragIndex !== null) onReorder(dragIndex, index);
              }}
            >
              {image.status === 'committed' ? (
                <>
                  {onPreview ? (
                    <button
                      aria-label={`预览第 ${index + 1} 张图片`}
                      className="size-full cursor-pointer"
                      onClick={() => onPreview(index)}
                      type="button"
                    >
                      <AssetImage alt="" className="size-full object-cover" src={image.url} />
                    </button>
                  ) : (
                    <AssetImage alt="" className="size-full object-cover" src={image.url} />
                  )}
                  <span
                    className="
                      absolute top-1 left-1 rounded-pill bg-surface/90 px-1.5 py-0.5 font-mono
                      text-micro font-medium text-ink shadow-ambient
                    "
                  >
                    {index + 1}
                  </span>
                  <IconButton
                    className="
                      absolute top-1 right-1 bg-surface/90 text-ink shadow-ambient
                      mouse:hover:not-disabled:bg-danger-wash
                      mouse:hover:not-disabled:text-danger-ink
                    "
                    label={`移除第 ${index + 1} 张图片`}
                    onClick={() => onRemove(image.id)}
                    size="sm"
                    tone="ghost"
                  >
                    <X aria-hidden />
                  </IconButton>
                </>
              ) : image.status === 'uploading' ? (
                <div
                  className="
                    absolute inset-0 grid place-content-center gap-1.5 bg-surface-subtle p-2.5
                  "
                >
                  <ProgressBar value={Math.round(image.progress * 100)} />
                  <span className="text-center font-mono text-micro text-ink-muted">
                    {Math.round(image.progress * 100)}%
                  </span>
                </div>
              ) : (
                <div
                  className="
                    absolute inset-0 grid place-content-center gap-1.5 bg-danger-wash p-2
                    text-center
                  "
                >
                  <span className="text-micro text-danger-ink">{image.error}</span>
                  <div className="flex justify-center gap-1">
                    <Button onClick={() => onRetry(image.id)} size="sm" tone="outline">
                      重试
                    </Button>
                    <IconButton
                      label="移除失败图片"
                      onClick={() => onRemove(image.id)}
                      size="sm"
                      tone="ghost"
                    >
                      <X aria-hidden />
                    </IconButton>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
