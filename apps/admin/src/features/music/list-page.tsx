import type { MusicAdmin, MusicListQuery } from '@grey-flowers/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useSearch } from '@tanstack/react-router';
import { CloudOff, Disc3, Music2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

import { apiClient } from '@/app/api/index';
import { invalidateMusicAfterMutation, musicListOptions } from '@/app/server-state/modules/music';
import { useDebouncedCommit } from '@/hooks/use-debounced-commit';
import { useDialog } from '@/hooks/use-dialog';
import { usePageClamp } from '@/hooks/use-page-clamp';
import { useScrollReset } from '@/hooks/use-scroll-reset';
import { useSearchNavigation } from '@/hooks/use-search-navigation';
import { toast, toastError } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { usePlayerStore } from '@/store/player';
import { Button, buttonClass } from '@/ui/primitives/button';
import { ConfirmDialog } from '@/ui/primitives/dialog';
import { SearchField } from '@/ui/primitives/field';
import { Bone, PageHeader, PageShell, Paginator, StateBlock } from '@/ui/primitives/surface';

import { EditMusicDialog } from './edit-dialog';
import { MusicCard } from './music-card';

const PAGE_SIZE = 12;
const GRID_CLASS = `
  grid auto-rows-[minmax(min-content,1fr)] grid-cols-2 gap-3
  sm:grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] sm:gap-4
`;

const MusicCardSkeleton = () => (
  <div
    aria-hidden
    className="flex h-full flex-col overflow-hidden rounded-panel bg-surface shadow-ambient"
  >
    <Bone className="aspect-square w-full rounded-none" />
    <div className="grid gap-1.5 p-3.5">
      <Bone className="h-4.5 w-4/5" />
      <Bone className="h-3.5 w-3/5" />
      <div className="mt-2 flex items-center justify-between">
        <Bone className="h-3.5 w-12" />
        <div className="flex gap-1.5">
          <Bone className="size-8 rounded-pill" />
          <Bone className="size-8 rounded-pill" />
        </div>
      </div>
    </div>
  </div>
);

export const MusicLibraryPage = () => {
  const search = useSearch({ from: '/music/' });
  const incomplete = search.incomplete === true;
  const page = search.page ?? 1;
  const listRef = useRef<HTMLElement>(null);
  useScrollReset(listRef, [page, search.search, incomplete]);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const toggle = usePlayerStore((s) => s.toggle);
  const play = usePlayerStore((s) => s.play);
  const editDialog = useDialog<MusicAdmin>();
  const deleteDialog = useDialog<MusicAdmin>();

  const navigateSearch = useSearchNavigation('/music', search);

  const [draft, setDraft] = useState(() => search.search ?? '');
  const commitQuery = useDebouncedCommit((value: string) => {
    navigateSearch({ page: undefined, search: value.trim() || undefined }, true);
  }, 300);

  const listQuery: MusicListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(search.search ? { search: search.search } : {}),
    ...(incomplete ? { incomplete: 'true' } : {}),
  };
  const musicQuery = useQuery(musicListOptions(listQuery));
  const data = musicQuery.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const loading = musicQuery.isPending;
  const busy = musicQuery.isFetching;
  const placeholder = musicQuery.isPlaceholderData;
  const error = musicQuery.error;

  const { clamping, totalPages } = usePageClamp({
    emptyPage: items.length === 0,
    page,
    pageSize: PAGE_SIZE,
    setPage: (next) => navigateSearch({ page: next }, true),
    total,
  });
  const hasQuery = search.search !== undefined;

  const removeMutation = useMutation({
    mutationFn: (target: MusicAdmin) => apiClient.music.remove(target.id),
    onError: (removeError) => {
      toastError(removeError);
    },
    onSuccess: async (_data, target) => {
      usePlayerStore.getState().removeTrack(target.id);
      toast.success('已从音乐库删除');
      await invalidateMusicAfterMutation();
    },
  });

  const handlePlayToggle = (index: number) => {
    if (!data || index < 0 || index >= data.items.length) return;
    const track = data.items[index];
    if (currentTrack?.id === track.id) {
      toggle();
    } else {
      play(data.items, index);
    }
  };

  const remove = () => {
    const target = deleteDialog.data;
    if (!target) return;
    deleteDialog.dismiss();
    removeMutation.mutate(target);
  };

  return (
    <PageShell scroll="child" width="wide">
      <PageHeader
        actions={
          <Link className={buttonClass({ tone: 'primary' })} to="/music/upload">
            <Upload aria-hidden className="size-4" />
            上传音乐
          </Link>
        }
        count={data ? total : undefined}
        description="音源与封面都是受管资产，删除音乐不会删除它们"
        title="音乐库"
      />

      <div
        className="
          mt-5 flex flex-col gap-3
          sm:flex-row sm:items-center sm:justify-between
        "
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            aria-pressed={incomplete}
            className={cn(
              `
                inline-flex h-10 press items-center gap-1.5 rounded-pill border px-4 text-label
                font-medium transition-colors duration-feedback ease-out-soft
              `,
              incomplete
                ? 'border-local-line bg-local-surface text-local-ink'
                : `
                  border-line bg-surface text-ink-muted shadow-ambient
                  mouse:hover:border-accent-line mouse:hover:bg-accent-wash
                  mouse:hover:text-accent-solid
                `,
            )}
            onClick={() => {
              navigateSearch({
                incomplete: incomplete ? undefined : true,
                page: undefined,
              });
            }}
            type="button"
          >
            缺元数据
          </button>
        </div>

        <SearchField
          className="
            w-full
            sm:w-72
          "
          label="搜索音乐"
          onChange={(value) => {
            setDraft(value);
            commitQuery(value);
          }}
          placeholder="搜索标题、艺术家、专辑…"
          value={draft}
        />
      </div>

      <section
        aria-busy={busy}
        className={cn(
          'mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain transition-opacity duration-state',
          placeholder && 'opacity-60',
        )}
        inert={placeholder}
        ref={listRef}
      >
        {loading || clamping ? (
          <div className={cn(GRID_CLASS, 'revealing')} key="skeleton">
            {Array.from({ length: PAGE_SIZE }, (_, index) => (
              <MusicCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <StateBlock
            action={
              <Button onClick={() => void musicQuery.refetch()} tone="outline">
                重试
              </Button>
            }
            description="无法加载音乐库，请稍后重试"
            icon={<CloudOff aria-hidden />}
            title="没能连上音乐库"
            tone="error"
          />
        ) : data && data.items.length === 0 ? (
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
              ) : incomplete ? (
                <Button
                  onClick={() =>
                    navigateSearch(
                      {
                        incomplete: undefined,
                        page: undefined,
                        search: undefined,
                      },
                      true,
                    )
                  }
                  tone="outline"
                >
                  查看全部
                </Button>
              ) : (
                <Link className={buttonClass({ tone: 'primary' })} to="/music/upload">
                  <Upload aria-hidden className="size-4" />
                  上传第一首音乐
                </Link>
              )
            }
            description={
              hasQuery
                ? '换一个关键词，或者清除搜索查看全部'
                : incomplete
                  ? '所有曲目都有艺术家与专辑信息'
                  : '上传音频时会自动解析标题、艺术家、专辑与内嵌封面'
            }
            icon={hasQuery || incomplete ? <Music2 aria-hidden /> : <Disc3 aria-hidden />}
            title={hasQuery ? '没有匹配的音乐' : incomplete ? '没有缺元数据的音乐' : '音乐库是空的'}
          />
        ) : (
          <div className={cn(GRID_CLASS, 'revealing')} key="content">
            {data?.items.map((music, index) => (
              <MusicCard
                isCurrent={currentTrack?.id === music.id}
                isPlaying={status === 'playing'}
                key={music.id}
                music={music}
                onDelete={() => deleteDialog.open(music)}
                onEdit={() => editDialog.open(music)}
                onPlayToggle={() => handlePlayToggle(index)}
              />
            ))}
          </div>
        )}
      </section>

      {data && !clamping ? (
        <Paginator
          className="mt-5"
          isBusy={placeholder}
          onChange={(next) => navigateSearch({ page: next > 1 ? next : undefined })}
          page={page}
          total={data.total}
          totalPages={totalPages}
          unit="首"
        />
      ) : null}

      <EditMusicDialog
        music={editDialog.data}
        onClose={editDialog.dismiss}
        onExited={editDialog.clear}
        open={editDialog.isOpen}
      />

      <ConfirmDialog
        busy={removeMutation.isPending}
        confirmLabel="删除音乐"
        description={
          deleteDialog.data
            ? `「${deleteDialog.data.title}」的记录将被移除，音源与封面保留在资产库中`
            : ''
        }
        onConfirm={remove}
        onExited={deleteDialog.clear}
        onOpenChange={(open) => {
          if (!open) deleteDialog.dismiss();
        }}
        open={deleteDialog.isOpen}
        title={deleteDialog.data ? `删除「${deleteDialog.data.title}」？` : ''}
        tone="destructive"
      />
    </PageShell>
  );
};
