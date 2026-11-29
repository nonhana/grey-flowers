import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, CloudOff, Disc3, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';

import { apiClient } from '@/app/api/index';
import { invalidateMusicAfterMutation, musicDetailOptions } from '@/app/server-state/modules/music';
import { formatDateTime, formatDuration } from '@/lib/format';
import { toast, toastError } from '@/lib/toast';
import { usePlayerStore } from '@/store/player';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { ConfirmDialog } from '@/ui/primitives/dialog';
import {
  Badge,
  Bone,
  Card,
  MetaLine,
  PageHeader,
  PageShell,
  SectionHeader,
  StateBlock,
} from '@/ui/primitives/surface';

import { EditMusicDialog } from './edit-dialog';

const Row = ({ children, label }: { children: ReactNode; label: string }) => (
  <div className="grid grid-cols-[6rem_1fr] items-baseline gap-3 py-2.5">
    <dt className="font-mono text-caption text-ink-subtle">{label}</dt>
    <dd className="m-0 text-label text-ink">{children}</dd>
  </div>
);

const DetailSkeleton = () => (
  <PageShell>
    <div className="grid revealing gap-5">
      <div className="flex items-center gap-3">
        <Bone className="size-9 rounded-pill" />
        <Bone className="h-7 w-44" />
        <Bone className="ml-auto h-6 w-24 rounded-pill" />
      </div>
      <Bone className="mx-auto aspect-square w-full max-w-72 rounded-panel" />
      <Card className="grid gap-3 p-5">
        <Bone className="h-4 w-16" />
        <div className="grid gap-2.5">
          {Array.from({ length: 5 }, (_, index) => (
            <div className="flex items-center justify-between gap-4 py-1.5" key={index}>
              <Bone className="h-3.5 w-14" />
              <Bone className="h-4 w-40" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  </PageShell>
);

export const MusicDetailPage = () => {
  const { musicId } = useParams({ from: '/music/$musicId' });
  const id = Number(musicId);
  const enabled = Number.isSafeInteger(id) && id > 0;
  const navigate = useNavigate();
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const playlist = usePlayerStore((s) => s.playlist);
  const toggle = usePlayerStore((s) => s.toggle);
  const play = usePlayerStore((s) => s.play);
  const removeTrack = usePlayerStore((s) => s.removeTrack);
  const [editingOpen, setEditingOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const detailQuery = useQuery({ ...musicDetailOptions(id), enabled });

  const removeMutation = useMutation({
    mutationFn: () => apiClient.music.remove(id),
    onError: (removeError) => {
      toastError(removeError);
      setConfirmDelete(false);
    },
    onSuccess: async () => {
      removeTrack(id);
      toast.success('已从音乐库删除');
      await invalidateMusicAfterMutation();
      await navigate({ to: '/music' });
    },
  });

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
          description="请稍后再试或返回音乐库"
          icon={<CloudOff aria-hidden />}
          title="无法加载这首音乐"
          tone="error"
        />
      </PageShell>
    );
  }

  const music = detailQuery.data;
  const isCurrent = currentTrack?.id === music.id;
  const isPlaying = isCurrent && status === 'playing';

  const togglePlayback = () => {
    if (isCurrent) {
      toggle();
      return;
    }
    const index = playlist.findIndex((track) => track.id === music.id);
    if (index === -1) {
      play([music, ...playlist], 0);
      return;
    }
    play(playlist, index);
  };

  return (
    <PageShell>
      <div className="grid gap-5">
        <PageHeader
          actions={
            <Badge pill tone={music.inActivity ? 'accent' : 'neutral'}>
              {music.inActivity ? '已被动态引用' : '未进入动态'}
            </Badge>
          }
          leading={
            <Link
              aria-label="返回音乐库"
              className="
                grid size-9 press place-items-center rounded-pill text-ink-muted transition-colors
                duration-feedback ease-out-soft
                mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
              "
              to="/music"
            >
              <ArrowLeft aria-hidden className="size-4.5" />
            </Link>
          }
          title={music.title}
        />

        <div
          className="
            mx-auto grid aspect-square w-full max-w-72 place-items-center overflow-hidden
            rounded-panel bg-surface shadow-ambient
          "
        >
          {music.cover ? (
            <AssetImage alt="" className="size-full object-cover" src={music.cover} />
          ) : (
            <Disc3 aria-hidden className="size-10 text-ink-subtle" />
          )}
        </div>

        <Card className="grid gap-3 p-5">
          <SectionHeader title="试听" />
          <div className="flex items-center gap-3">
            <Button
              icon={isPlaying ? <Pause aria-hidden /> : <Play aria-hidden />}
              onClick={togglePlayback}
              tone="primary"
            >
              {isPlaying ? '暂停' : '播放'}
            </Button>
            <span className="font-mono text-caption text-ink-subtle">
              {isCurrent ? (isPlaying ? '播放中' : '已暂停') : '尚未播放'}
            </span>
          </div>
        </Card>

        <Card className="grid gap-2 p-5">
          <SectionHeader title="元数据" />
          <dl className="m-0 divide-y divide-line-subtle">
            <Row label="标题">{music.title}</Row>
            <Row label="艺术家">{music.artist || '未知艺术家'}</Row>
            <Row label="专辑">{music.album || '未知专辑'}</Row>
            <Row label="时长">{formatDuration(music.seconds)}</Row>
            <Row label="上传于">{formatDateTime(music.createdAt)}</Row>
            <Row label="动态引用">
              {music.inActivity ? `是（${String(music.activityCount)} 条动态）` : '否'}
            </Row>
          </dl>
        </Card>

        <Card className="grid gap-2 p-5">
          <SectionHeader title="关联资产" />
          <div className="divide-y divide-line-subtle">
            <div className="grid gap-1.5 py-2.5">
              <MetaLine>
                <span>音源</span>
                <span className="ml-auto max-w-full truncate">
                  {music.sourceAsset?.deliveryUrl ?? music.src}
                </span>
              </MetaLine>
              {music.sourceAsset ? (
                <Link
                  className="
                    text-label font-medium text-accent-text
                    mouse:hover:underline
                  "
                  params={{ assetId: String(music.sourceAsset.id) }}
                  to="/assets/$assetId"
                >
                  查看音源资产 #{String(music.sourceAsset.id)}
                </Link>
              ) : null}
            </div>
            <div className="grid gap-1.5 py-2.5">
              <MetaLine>
                <span>封面</span>
                <span className="ml-auto max-w-full truncate">{music.cover}</span>
              </MetaLine>
              {music.coverAsset ? (
                <Link
                  className="
                    text-label font-medium text-accent-text
                    mouse:hover:underline
                  "
                  params={{ assetId: String(music.coverAsset.id) }}
                  to="/assets/$assetId"
                >
                  查看封面资产 #{String(music.coverAsset.id)}
                </Link>
              ) : null}
            </div>
          </div>
        </Card>

        <Card className="grid gap-3 p-5">
          <SectionHeader title="操作" />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              icon={<Pencil aria-hidden />}
              onClick={() => setEditingOpen(true)}
              tone="outline"
            >
              编辑信息
            </Button>
            <Button
              disabled={removeMutation.isPending}
              icon={<Trash2 aria-hidden />}
              onClick={() => setConfirmDelete(true)}
              tone="destructive"
            >
              删除音乐
            </Button>
          </div>
        </Card>
      </div>

      <EditMusicDialog music={music} onClose={() => setEditingOpen(false)} open={editingOpen} />

      <ConfirmDialog
        busy={removeMutation.isPending}
        confirmLabel="删除音乐"
        description={`「${music.title}」的记录将被移除，音源与封面保留在资产库中`}
        onConfirm={() => removeMutation.mutate()}
        onOpenChange={setConfirmDelete}
        open={confirmDelete}
        title={`删除「${music.title}」？`}
        tone="destructive"
      />
    </PageShell>
  );
};
