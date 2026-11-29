import type { ActivityAdmin, ActivityListQuery } from '@grey-flowers/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { CloudOff, MessageSquareText } from 'lucide-react';
import { useRef, useState } from 'react';

import { apiClient } from '@/app/api/index';
import {
  activityListOptions,
  invalidateActivitiesAfterMutation,
} from '@/app/server-state/modules/activities';
import { useDebouncedCommit } from '@/hooks/use-debounced-commit';
import { useDialog } from '@/hooks/use-dialog';
import { usePageClamp } from '@/hooks/use-page-clamp';
import { useScrollReset } from '@/hooks/use-scroll-reset';
import { useSearchNavigation } from '@/hooks/use-search-navigation';
import { toast, toastError } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { usePlayerStore } from '@/store/player';
import { Button } from '@/ui/primitives/button';
import { ConfirmDialog } from '@/ui/primitives/dialog';
import { SearchField } from '@/ui/primitives/field';
import { Bone, PageHeader, PageShell, Paginator, StateBlock } from '@/ui/primitives/surface';
import { ActivityCaptureCard } from '@/widgets/activity-capture-card';

import { ActivityCard } from './activity-card';
import { ActivityEditDrawer } from './edit-drawer';

const PAGE_SIZE = 10;

const ActivityCardSkeleton = () => (
  <div aria-hidden className="grid gap-3 rounded-panel bg-surface p-5 shadow-ambient">
    <div className="grid gap-2">
      <Bone className="h-4 w-3/4" />
      <Bone className="h-4 w-full" />
    </div>
    <div className="grid grid-cols-2 gap-1.5">
      <Bone className="aspect-square w-full" />
      <Bone className="aspect-square w-full" />
    </div>
    <div className="flex items-center justify-between pt-2">
      <Bone className="h-3.5 w-32" />
      <Bone className="h-3.5 w-16" />
    </div>
  </div>
);

export const ActivitiesPage = () => {
  const search = useSearch({ from: '/activities/' });
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const toggle = usePlayerStore((s) => s.toggle);
  const play = usePlayerStore((s) => s.play);
  const removeTrack = usePlayerStore((s) => s.removeTrack);

  const page = search.page ?? 1;
  const deleteDialog = useDialog<ActivityAdmin>();
  const editDialog = useDialog<ActivityAdmin>();

  const navigateSearch = useSearchNavigation('/activities', search);

  const [draft, setDraft] = useState(() => search.search ?? '');
  const commitSearch = useDebouncedCommit((value: string) => {
    navigateSearch({ page: undefined, search: value.trim() || undefined }, true);
  }, 300);
  const listRef = useRef<HTMLDivElement>(null);
  useScrollReset(listRef, [page, search.search]);

  const listQuery: ActivityListQuery = {
    page,
    pageSize: PAGE_SIZE,
    search: search.search,
  };
  const activitiesQuery = useQuery(activityListOptions(listQuery));
  const data = activitiesQuery.data;
  const loading = activitiesQuery.isPending;
  const busy = activitiesQuery.isFetching;
  const placeholder = activitiesQuery.isPlaceholderData;
  const error = activitiesQuery.error;

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const { clamping, totalPages } = usePageClamp({
    emptyPage: items.length === 0,
    page,
    pageSize: PAGE_SIZE,
    setPage: (next) => navigateSearch({ page: next }, true),
    total,
  });
  const hasQuery = search.search !== undefined;

  const removeMutation = useMutation({
    mutationFn: (target: ActivityAdmin) => apiClient.activities.remove(target.id),
    onError: (cause) => {
      toastError(cause);
    },
    onSuccess: async (_data, target) => {
      for (const track of target.music) removeTrack(track.id);
      toast.success('动态已删除');
      await invalidateActivitiesAfterMutation();
    },
  });

  const handlePlayTrack = (activity: ActivityAdmin, index: number) => {
    if (index < 0 || index >= activity.music.length) return;
    const track = activity.music[index];
    if (currentTrack?.id === track.id) {
      toggle();
      return;
    }
    play(activity.music, index);
  };

  const remove = () => {
    const target = deleteDialog.data;
    if (!target) return;
    deleteDialog.dismiss();
    removeMutation.mutate(target);
  };

  return (
    <PageShell scroll="body" width="narrow">
      <div className="grid gap-6" ref={listRef}>
        <PageHeader
          actions={
            <SearchField
              className="
                w-full
                md:w-64
              "
              label="搜索动态"
              onChange={(value) => {
                setDraft(value);
                commitSearch(value);
              }}
              placeholder="搜索动态内容…"
              value={draft}
            />
          }
          count={data ? total : undefined}
          description="想到就记，发布即公开；图片与音乐来自花园素材库"
          title="动态"
        />

        {/* 顶部内联随手记卡片，与个人书桌共享同一输入体验 */}
        <ActivityCaptureCard />

        <section
          aria-busy={busy}
          aria-label="动态时间线"
          className={cn(
            'grid gap-3.5 transition-opacity duration-state',
            placeholder && 'opacity-60',
          )}
          inert={placeholder}
        >
          {loading || clamping ? (
            <div className="grid revealing gap-3.5" key="skeleton">
              {Array.from({ length: 4 }, (_, index) => (
                <ActivityCardSkeleton key={index} />
              ))}
            </div>
          ) : error ? (
            <StateBlock
              action={
                <Button onClick={() => void activitiesQuery.refetch()} tone="outline">
                  重试
                </Button>
              }
              description="无法加载动态，请稍后再试"
              icon={<CloudOff aria-hidden />}
              title="没能连上动态"
              tone="error"
            />
          ) : items.length === 0 ? (
            <StateBlock
              action={
                hasQuery ? (
                  <Button
                    onClick={() => {
                      setDraft('');
                      navigateSearch({ page: undefined, search: undefined }, true);
                    }}
                    tone="outline"
                  >
                    清除搜索
                  </Button>
                ) : undefined
              }
              description={
                hasQuery
                  ? '换个关键词，或者清除搜索查看全部'
                  : '在上面的随手记输入框写下第一条，按 ⌘+Enter 即可发布'
              }
              icon={<MessageSquareText aria-hidden />}
              title={hasQuery ? '没有匹配的动态' : '还没有动态'}
            />
          ) : (
            <div className="grid revealing gap-3.5" key="content">
              {items.map((activity) => (
                <ActivityCard
                  activity={activity}
                  key={activity.id}
                  onDelete={() => deleteDialog.open(activity)}
                  onEdit={() => editDialog.open(activity)}
                  onPlayTrack={(index) => handlePlayTrack(activity, index)}
                  playingTrackId={status === 'playing' ? (currentTrack?.id ?? null) : null}
                />
              ))}
            </div>
          )}
        </section>

        {data && !clamping ? (
          <Paginator
            isBusy={placeholder}
            onChange={(next) => navigateSearch({ page: next > 1 ? next : undefined })}
            page={page}
            total={total}
            totalPages={totalPages}
            unit="条"
          />
        ) : null}
      </div>

      {/* 原地抽屉编辑，不丢失时间线滚动位置 */}
      <ActivityEditDrawer
        activity={editDialog.data}
        onClose={editDialog.dismiss}
        onExited={editDialog.clear}
        open={editDialog.isOpen}
        session={editDialog.session}
      />

      <ConfirmDialog
        busy={removeMutation.isPending}
        confirmLabel="删除动态"
        description="这条动态将被移除，关联的图片与音乐会保留在素材库中"
        onConfirm={remove}
        onExited={deleteDialog.clear}
        onOpenChange={(open) => {
          if (!open) deleteDialog.dismiss();
        }}
        open={deleteDialog.isOpen}
        title={deleteDialog.data ? `删除动态 #${String(deleteDialog.data.id)}？` : ''}
        tone="destructive"
      />
    </PageShell>
  );
};
