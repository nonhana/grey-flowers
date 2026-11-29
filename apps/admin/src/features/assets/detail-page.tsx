import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useParams } from '@tanstack/react-router';
import { ArrowLeft, Check, CloudOff, Copy, Music2, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';

import { apiClient } from '@/app/api/index';
import {
  assetsDetailOptions,
  invalidateAssetsAfterMutation,
} from '@/app/server-state/modules/assets';
import { useDialog } from '@/hooks/use-dialog';
import { formatBytes, formatDateTime, formatDurationMs } from '@/lib/format';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { ConfirmDialog } from '@/ui/primitives/dialog';
import {
  Badge,
  Bone,
  Card,
  PageHeader,
  PageShell,
  SectionHeader,
  StateBlock,
} from '@/ui/primitives/surface';

import { assetErrorMessage, mediaTypeLabels, statusBadgeTone, statusLabels } from './display';

const Row = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="grid grid-cols-[6rem_1fr] items-baseline gap-3 py-2.5">
    <dt className="font-mono text-caption text-ink-subtle">{label}</dt>
    <dd className="m-0 text-label text-ink">{children}</dd>
  </div>
);

const ReferenceRow = ({ count, label }: { count: number; label: string }) => (
  <div className="flex items-center justify-between py-2">
    <span className="text-label text-ink-muted">{label}</span>
    <span
      className={cn(
        'font-mono text-caption font-medium',
        count > 0 ? 'text-accent-solid' : 'text-ink-subtle',
      )}
    >
      {String(count)}
    </span>
  </div>
);

const DetailSkeleton = () => (
  <PageShell>
    <div className="grid revealing gap-5">
      <div className="flex items-center gap-3">
        <Bone className="size-9 rounded-pill" />
        <Bone className="h-7 w-32" />
        <Bone className="ml-auto h-6 w-16 rounded-pill" />
      </div>
      <Bone className="h-88 w-full rounded-panel" />
      <Card className="grid gap-3 p-5">
        <Bone className="h-4 w-16" />
        <Bone className="h-10 w-full" />
      </Card>
    </div>
  </PageShell>
);

export const AssetsDetailPage = () => {
  const { assetId } = useParams({ from: '/assets/$assetId' });
  const id = Number(assetId);
  const enabled = Number.isSafeInteger(id) && id > 0;
  const detailQuery = useQuery({
    ...assetsDetailOptions(id),
    enabled,
  });
  const [copied, setCopied] = useState(false);
  const cleanupDialog = useDialog<void>();
  const deleteDialog = useDialog<void>();

  const statusMutation = useMutation({
    mutationFn: (status: 'AVAILABLE' | 'PENDING_CLEANUP') => apiClient.assets.setStatus(id, status),
    onError: (cause) => {
      toast.error(assetErrorMessage(cause));
      cleanupDialog.dismiss();
    },
    onSuccess: async (_data, status) => {
      cleanupDialog.dismiss();
      toast.success(status === 'PENDING_CLEANUP' ? '已标记为待清理' : '已恢复为可用');
      await invalidateAssetsAfterMutation();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiClient.assets.remove(id),
    onError: (cause) => {
      toast.error(assetErrorMessage(cause));
      deleteDialog.dismiss();
    },
    onSuccess: async () => {
      deleteDialog.dismiss();
      toast.success('资产已删除');
      await invalidateAssetsAfterMutation();
    },
  });

  const busy = statusMutation.isPending || deleteMutation.isPending;

  const copyDeliveryUrl = async () => {
    if (!detailQuery.data) return;
    await navigator.clipboard.writeText(detailQuery.data.asset.deliveryUrl);
    setCopied(true);
    window.setTimeout(setCopied, 1600, false);
  };

  if (!enabled || detailQuery.isPending) {
    return <DetailSkeleton />;
  }

  if (detailQuery.error) {
    return (
      <PageShell>
        <StateBlock
          action={
            <Button onClick={() => void detailQuery.refetch()} tone="outline">
              重试
            </Button>
          }
          description="请稍后再试或返回资产库"
          icon={<CloudOff aria-hidden />}
          title="无法加载该资产"
          tone="error"
        />
      </PageShell>
    );
  }

  const { asset, references } = detailQuery.data;
  const isAudio = asset.mediaType === 'AUDIO';
  const referenced = references.total > 0;

  return (
    <PageShell>
      <div className="grid gap-5">
        <PageHeader
          actions={
            <Badge pill tone={statusBadgeTone(asset.status)}>
              {statusLabels[asset.status]}
            </Badge>
          }
          leading={
            <Link
              aria-label="返回资产库"
              className="
                grid size-9 press place-items-center rounded-pill text-ink-muted transition-colors
                duration-feedback ease-out-soft
                mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
              "
              to="/assets"
            >
              <ArrowLeft aria-hidden className="size-4.5" />
            </Link>
          }
          title={mediaTypeLabels[asset.mediaType]}
        />

        <Card className="grid place-items-center overflow-hidden p-4">
          {isAudio ? (
            <div className="grid w-full gap-4 p-2">
              <div className="grid h-28 place-items-center rounded-control bg-surface-subtle">
                <Music2 aria-hidden className="size-9 text-accent-solid" />
              </div>
              {/* 资产库原始音频试听，用户上传文件不附带字幕轨 */}
              {/* oxlint-disable-next-line jsx-a11y/media-has-caption */}
              <audio className="w-full" controls preload="metadata" src={asset.deliveryUrl} />
            </div>
          ) : (
            <div className="grid place-items-center overflow-hidden rounded-control bg-surface-subtle">
              <AssetImage
                alt={mediaTypeLabels[asset.mediaType]}
                className="max-h-104 w-full object-contain"
                src={asset.deliveryUrl}
              />
            </div>
          )}
        </Card>

        <Card className="grid gap-3 p-5">
          <SectionHeader title="公开地址" />
          <div className="flex min-w-0 items-center gap-2">
            <code
              className="
                min-w-0 flex-1 truncate rounded-control bg-surface-subtle px-3.5 py-2.5 font-mono
                text-caption text-ink
              "
            >
              {asset.deliveryUrl}
            </code>
            <IconButton
              label={copied ? '已复制' : '复制公开地址'}
              onClick={() => void copyDeliveryUrl()}
              tone="outline"
            >
              {copied ? <Check aria-hidden className="text-accent-solid" /> : <Copy aria-hidden />}
            </IconButton>
          </div>
        </Card>

        <Card className="grid gap-2 p-5">
          <SectionHeader title="元数据" />
          <dl className="m-0 divide-y divide-line-subtle">
            <Row label="类型">{mediaTypeLabels[asset.mediaType]}</Row>
            <Row label="MIME">
              <span className="font-mono text-caption">{asset.mimeType}</span>
            </Row>
            <Row label="大小">{formatBytes(asset.byteSize)}</Row>
            {!isAudio && asset.width && asset.height ? (
              <Row label="尺寸">
                {asset.width} × {asset.height} px
              </Row>
            ) : null}
            {asset.durationMs === undefined ? null : (
              <Row label="时长">{formatDurationMs(asset.durationMs)}</Row>
            )}
            <Row label="保存于">{formatDateTime(asset.createdAt)}</Row>
            <Row label="更新于">{formatDateTime(asset.updatedAt)}</Row>
          </dl>
        </Card>

        <Card className="grid gap-2 p-5">
          <SectionHeader title="引用明细" />
          <div className="divide-y divide-line-subtle">
            <ReferenceRow count={references.articleCovers} label="文章封面" />
            <ReferenceRow count={references.articleInlineAssets} label="正文插图" />
            <ReferenceRow count={references.categoryCovers} label="分类封面" />
            <ReferenceRow count={references.musicSources} label="音乐音源" />
            <ReferenceRow count={references.musicCovers} label="音乐封面" />
            <ReferenceRow count={references.activityImages} label="动态图片" />
          </div>
          <p className="mt-1 text-caption text-ink-muted">
            {referenced
              ? `还有 ${String(references.total)} 处正在使用此资产，暂不可标记清理或删除`
              : '当前零引用，可以安全标记待清理或彻底删除'}
          </p>
        </Card>

        {asset.status === 'DELETED' ? (
          <Card className="p-5">
            <p className="text-label text-ink-muted">这个资产已删除，R2 上的对象也已移除</p>
          </Card>
        ) : (
          <Card className="grid gap-3 p-5">
            <SectionHeader title="管理操作" />
            <div className="flex flex-wrap items-center gap-2">
              {asset.status === 'AVAILABLE' ? (
                <Button
                  disabled={referenced || busy}
                  onClick={() => cleanupDialog.open()}
                  tone="outline"
                >
                  标记为待清理
                </Button>
              ) : (
                <>
                  <Button
                    disabled={busy}
                    onClick={() => statusMutation.mutate('AVAILABLE')}
                    tone="outline"
                  >
                    恢复为可用
                  </Button>
                  <Button
                    disabled={referenced || busy}
                    icon={<Trash2 aria-hidden />}
                    onClick={() => deleteDialog.open()}
                    tone="destructive"
                  >
                    彻底删除
                  </Button>
                </>
              )}
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog
        busy={statusMutation.isPending}
        confirmLabel="标记为待清理"
        description="待清理的资产不能再被新内容引用，已有引用不受影响，随时可以恢复"
        onConfirm={() => statusMutation.mutate('PENDING_CLEANUP')}
        onExited={cleanupDialog.clear}
        onOpenChange={(open) => {
          if (!open) cleanupDialog.dismiss();
        }}
        open={cleanupDialog.isOpen}
        title="标记为待清理？"
        tone="primary"
      />
      <ConfirmDialog
        busy={deleteMutation.isPending}
        confirmLabel="彻底删除"
        description="R2 上的文件会立即移除，记录标记为已删除，此操作不可撤销"
        onConfirm={() => deleteMutation.mutate()}
        onExited={deleteDialog.clear}
        onOpenChange={(open) => {
          if (!open) deleteDialog.dismiss();
        }}
        open={deleteDialog.isOpen}
        title="彻底删除这个资产？"
        tone="destructive"
      />
    </PageShell>
  );
};
