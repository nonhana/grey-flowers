import type { MusicListQuery, MusicTrack } from '@grey-flowers/contracts';
import { useQuery } from '@tanstack/react-query';
import { Check, Disc3, ListMusic } from 'lucide-react';
import { useState } from 'react';
import { useDebounce } from 'use-debounce';

import { musicPickerOptions } from '@/app/server-state/modules/music';
import { useOpenSession } from '@/hooks/use-open-session';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/tv';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { SearchField } from '@/ui/primitives/field';
import { Badge, Bone, Paginator, RowStack, StateBlock } from '@/ui/primitives/surface';

const PAGE_SIZE = 20;

const MusicRowSkeleton = () => (
  <div aria-hidden className="flex w-full items-center gap-3 px-3 py-2.5">
    <Bone className="size-11 shrink-0 rounded-thumb" />
    <div className="grid min-w-0 flex-1 gap-1.5">
      <Bone className="h-4 w-3/5" />
      <Bone className="h-3.5 w-2/5" />
    </div>
    <Bone className="h-3.5 w-10 shrink-0" />
  </div>
);

const MusicPickerSession = ({
  isOpen,
  maxSelection,
  onConfirm,
  onOpenChange,
  selected,
  session,
}: {
  isOpen: boolean;
  maxSelection: number;
  onConfirm: (tracks: Array<MusicTrack>) => void;
  onOpenChange: (open: boolean) => void;
  selected: Array<MusicTrack>;
  session: number;
}) => {
  const [selection, setSelection] = useState<Map<number, MusicTrack>>(
    () => new Map(selected.map((track) => [track.id, track])),
  );
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const committedQuery = useDebounce(query, 300)[0];
  const [prevCommitted, setPrevCommitted] = useState(committedQuery);
  if (prevCommitted !== committedQuery) {
    setPrevCommitted(committedQuery);
    setPage(1);
  }

  const listQuery: MusicListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(committedQuery ? { search: committedQuery } : {}),
  };
  const pickerQuery = useQuery({
    ...musicPickerOptions(session, listQuery),
    enabled: isOpen,
  });
  const data = pickerQuery.data;
  const error = pickerQuery.error ? '无法加载音乐库，请稍后重试' : '';

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const atLimit = selection.size >= maxSelection;

  const toggleTrack = (track: MusicTrack) => {
    setSelection((current) => {
      const next = new Map(current);
      if (next.has(track.id)) {
        next.delete(track.id);
      } else if (!atLimit) {
        next.set(track.id, track);
      }
      return next;
    });
  };

  const confirm = () => {
    onConfirm([...selection.values()]);
    onOpenChange(false);
  };

  const footer = (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
      <span className="font-mono text-caption whitespace-nowrap text-ink-subtle">
        已选 {selection.size} / {maxSelection}
      </span>
      <div className="ml-auto flex items-center gap-2">
        {data && data.total > PAGE_SIZE ? (
          <Paginator onChange={setPage} page={page} totalPages={totalPages} />
        ) : null}
        <Button onClick={() => onOpenChange(false)} tone="outline">
          取消
        </Button>
        <Button disabled={selection.size === 0} onClick={confirm} tone="primary">
          确定
        </Button>
      </div>
    </div>
  );

  return (
    <AppDialog
      footer={footer}
      onOpenChange={onOpenChange}
      open={isOpen}
      size="picker"
      title="选择音乐"
    >
      <div className="grid gap-4">
        <SearchField
          label="搜索音乐"
          onChange={setQuery}
          placeholder="搜索标题、艺术家、专辑…"
          value={query}
        />

        {error ? (
          <StateBlock
            action={
              <Button onClick={() => void pickerQuery.refetch()} tone="primary">
                重试
              </Button>
            }
            description={error}
            icon={<Disc3 aria-hidden />}
            title="没能连上音乐库"
            tone="error"
          />
        ) : pickerQuery.isPending && pickerQuery.isFetching ? (
          <RowStack>
            {Array.from({ length: 6 }, (_, index) => (
              <MusicRowSkeleton key={index} />
            ))}
          </RowStack>
        ) : data && data.items.length === 0 ? (
          <StateBlock
            description={committedQuery ? '换一个关键词试试' : '先去音乐库上传曲目再关联'}
            icon={<ListMusic aria-hidden />}
            title={committedQuery ? '没有匹配的音乐' : '音乐库是空的'}
          />
        ) : data ? (
          <ul className="m-0 grid revealing list-none gap-1.5 p-0">
            {data.items.map((music) => {
              const isSelected = selection.has(music.id);
              const disabledRow = !isSelected && atLimit;
              const cover = music.coverAsset?.deliveryUrl ?? music.cover;
              return (
                <li className="min-w-0" key={music.id}>
                  <button
                    aria-pressed={isSelected}
                    className={cn(
                      `
                        flex w-full press items-center gap-3 rounded-control border px-3 py-2.5
                        text-left transition-[border-color,background-color] duration-feedback
                        ease-out-soft
                        disabled:cursor-not-allowed disabled:opacity-45
                      `,
                      isSelected
                        ? 'border-accent-line bg-accent-wash'
                        : `
                          border-line-subtle bg-surface
                          mouse:hover:not-disabled:bg-accent-wash/50
                        `,
                    )}
                    disabled={disabledRow}
                    onClick={() => toggleTrack(music)}
                    type="button"
                  >
                    <span
                      className="
                        grid size-11 shrink-0 place-items-center overflow-hidden rounded-thumb
                        bg-surface-muted
                      "
                    >
                      {cover ? (
                        <AssetImage alt="" className="size-full object-cover" src={cover} />
                      ) : (
                        <Disc3 aria-hidden className="size-5 text-ink-subtle" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          'block truncate text-label font-medium',
                          isSelected ? 'text-accent-solid' : 'text-ink',
                        )}
                      >
                        {music.title}
                      </span>
                      <span className="block truncate text-caption text-ink-muted">
                        {music.artist || '未知艺术家'} · {music.album || '未知专辑'}
                      </span>
                    </span>
                    {music.inActivity ? <Badge tone="neutral">动态中</Badge> : null}
                    <span className="shrink-0 font-mono text-caption text-ink-subtle">
                      {formatDuration(music.seconds)}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        'grid size-5 shrink-0 place-items-center rounded-pill border',
                        isSelected
                          ? 'border-accent-solid bg-accent-solid text-ink-on-solid'
                          : 'border-line-strong text-transparent',
                      )}
                    >
                      <Check className="size-3" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </AppDialog>
  );
};

export const MusicPickerDialog = ({
  isOpen,
  maxSelection,
  onConfirm,
  onOpenChange,
  selected,
}: {
  isOpen: boolean;
  maxSelection: number;
  onConfirm: (tracks: Array<MusicTrack>) => void;
  onOpenChange: (open: boolean) => void;
  selected: Array<MusicTrack>;
}) => {
  const session = useOpenSession(isOpen);

  return (
    <MusicPickerSession
      isOpen={isOpen}
      key={session}
      maxSelection={maxSelection}
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      selected={selected}
      session={session}
    />
  );
};
