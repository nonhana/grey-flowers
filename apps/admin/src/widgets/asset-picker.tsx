import type { AssetDto, AssetMediaType } from '@grey-flowers/contracts';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Check, Images, ImageUp, Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { apiClient, isAbortError, isApiRequestError } from '@/app/api';
import { assetsPickerOptions, markAssetsStale } from '@/app/server-state/modules/assets';
import { useOpenSession } from '@/hooks/use-open-session';
import { formatBytes } from '@/lib/format';
import { cn } from '@/lib/tv';
import { uploadSizeError } from '@/lib/upload-limits';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { ProgressBar } from '@/ui/primitives/progress';
import { AlertBanner, Bone, StateBlock } from '@/ui/primitives/surface';

export const AssetPickerDialog = ({
  mediaType,
  onClose,
  onDone,
  onSelect,
  open,
  selectedAssetIds,
  selectionCount,
  title,
}: {
  mediaType: AssetMediaType;
  onClose: () => void;
  onDone?: () => void;
  onSelect: (asset: AssetDto) => void;
  open: boolean;
  selectedAssetIds?: ReadonlySet<number>;
  selectionCount?: number;
  title: string;
}) => {
  // 每次 open 产生新的 session 进 query key：重开永远是全新列表，关闭动画期间/快速重开不让旧结果或错误闪现
  const session = useOpenSession(open);
  const [uploading, setUploading] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // 外部系统同步：在途上传的取消柄，外壳卸载时掐断上传杜绝迟到回调
  const uploadAbortRef = useRef<AbortController | null>(null);
  useEffect(() => () => uploadAbortRef.current?.abort(), []);

  const pickerQuery = useInfiniteQuery({
    ...assetsPickerOptions(mediaType, session),
    enabled: open,
  });
  // 按 id 去重（Map）：并发页返回重叠窗口时同一条目只渲染一次
  const itemsById = new Map(
    pickerQuery.data?.pages
      .flatMap((page) => page.items)
      .map((asset) => [asset.id, asset] as const) ?? [],
  );
  const items = [...itemsById.values()];
  const total = pickerQuery.data?.pages[0]?.total ?? 0;

  const error =
    uploadError ??
    (pickerQuery.error
      ? isApiRequestError(pickerQuery.error)
        ? pickerQuery.error.message
        : '资产加载失败'
      : null);

  const upload = async (file: File) => {
    const sizeError = uploadSizeError(file, mediaType);
    if (sizeError !== null) {
      setUploadError(sizeError);
      return;
    }
    setUploadError(null);
    setUploading(0);
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    try {
      const asset = await apiClient.assets.upload(
        { file },
        (progress) => setUploading(Math.round(progress * 100)),
        undefined,
        controller.signal,
      );
      if (!controller.signal.aborted) {
        markAssetsStale();
        onSelect(asset);
      }
    } catch (cause) {
      if (!isAbortError(cause) && !controller.signal.aborted) {
        setUploadError(isApiRequestError(cause) ? cause.message : '上传失败');
      }
    }
    // 不用 try/finally：React Compiler 尚不支持带 finally 的 try 语句
    if (uploadAbortRef.current === controller) uploadAbortRef.current = null;
    setUploading(null);
  };

  return (
    <AppDialog
      footer={
        onDone ? (
          <Button disabled={uploading !== null} onClick={onDone} tone="primary">
            完成（已选 {selectionCount ?? 0}）
          </Button>
        ) : undefined
      }
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          uploadAbortRef.current?.abort();
          onClose();
        }
      }}
      open={open}
      size="picker"
      title={title}
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            busy={uploading !== null}
            icon={<ImageUp aria-hidden />}
            onClick={() => fileInputRef.current?.click()}
            tone="local"
          >
            {mediaType === 'AUDIO' ? '上传新音频' : '上传新图片'}
          </Button>
          <input
            accept={mediaType === 'AUDIO' ? 'audio/*' : 'image/*'}
            aria-hidden
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
              event.target.value = '';
            }}
            ref={fileInputRef}
            tabIndex={-1}
            type="file"
          />
        </div>

        {uploading !== null ? (
          <ProgressBar label="正在上传" tone="local" value={uploading} />
        ) : null}

        {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}

        {pickerQuery.isPending && pickerQuery.isFetching ? (
          <ul
            className="
              grid grid-cols-3 gap-3
              sm:grid-cols-4
            "
          >
            {Array.from({ length: 8 }, (_, index) => (
              <li key={index}>
                <div aria-hidden className="grid gap-1.5 rounded-control bg-surface-subtle p-1.5">
                  <Bone className="aspect-square w-full rounded-thumb" />
                  <Bone className="h-3.5 w-2/3" />
                </div>
              </li>
            ))}
          </ul>
        ) : items.length === 0 ? (
          <StateBlock
            description="点击上方按钮上传，上传完成后自动选中"
            icon={<Images aria-hidden />}
            title="还没有可用资产"
          />
        ) : (
          <ul
            className="
              grid revealing grid-cols-3 gap-3
              sm:grid-cols-4
            "
          >
            {items.map((asset) => {
              const isSelected = selectedAssetIds?.has(asset.id) ?? false;
              return (
                <li key={asset.id}>
                  <button
                    aria-pressed={isSelected}
                    className={cn(
                      `
                        relative grid w-full press gap-1.5 rounded-control border p-1.5 text-left
                        transition-[border-color,background-color,box-shadow] duration-feedback
                        ease-out-soft
                      `,
                      isSelected
                        ? 'border-accent-focus bg-accent-wash shadow-ambient'
                        : `
                          border-line-subtle bg-surface shadow-ambient
                          mouse:hover:border-accent-line mouse:hover:bg-accent-wash/50
                        `,
                    )}
                    onClick={() => onSelect(asset)}
                    type="button"
                  >
                    <span
                      className="
                        grid aspect-square place-items-center overflow-hidden rounded-thumb
                        bg-surface-muted
                      "
                    >
                      <AssetImage
                        alt=""
                        className="size-full object-cover"
                        src={asset.deliveryUrl}
                      />
                    </span>
                    {isSelected ? (
                      <span
                        aria-hidden
                        className="
                          absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-pill
                          bg-accent-solid text-ink-on-solid shadow-chip
                        "
                      >
                        <Check className="size-3.5" />
                      </span>
                    ) : null}
                    <span className="px-0.5 font-mono text-micro text-ink-subtle">
                      {formatBytes(asset.byteSize)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {items.length > 0 && pickerQuery.hasNextPage ? (
          <div className="flex justify-center pt-1">
            <Button
              busy={pickerQuery.isFetching}
              onClick={() => void pickerQuery.fetchNextPage()}
              tone="outline"
            >
              加载更多（{items.length}/{total}）
            </Button>
          </div>
        ) : null}

        {pickerQuery.isFetching && items.length > 0 && !pickerQuery.hasNextPage ? (
          <div className="flex justify-center text-ink-subtle">
            <Loader2 aria-hidden className="size-4 spin-loop" />
          </div>
        ) : null}
      </div>
    </AppDialog>
  );
};
