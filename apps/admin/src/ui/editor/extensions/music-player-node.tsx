import type { MusicTrack } from '@grey-flowers/contracts';
import { useQueries } from '@tanstack/react-query';
import { mergeAttributes, Node } from '@tiptap/core';
import type { ReactNodeViewProps } from '@tiptap/react';
import { NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react';
import { Disc3, ListMusic, Pause, Play, RefreshCw, Trash2 } from 'lucide-react';

import { isApiRequestError } from '@/app/api/errors';
import { musicDetailOptions } from '@/app/server-state/modules/music';
import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/tv';
import { usePlayerStore } from '@/store/player';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { Badge, Bone } from '@/ui/primitives/surface';

export interface MusicPlayerNodeOptions {
  onEditTracks?: (currentIds: Array<number>, commit: (nextIds: Array<number>) => void) => void;
}

const buildKeyedIds = (ids: ReadonlyArray<number>): Array<{ id: number; key: string }> => {
  const seen = new Map<number, number>();
  return ids.map((id) => {
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    return { id, key: `${id}#${count}` };
  });
};

const MusicPlayerView = ({
  deleteNode,
  extension,
  node,
  selected,
  updateAttributes,
}: ReactNodeViewProps) => {
  const rawIds = Array.isArray(node.attrs.ids) ? node.attrs.ids : [];
  const ids = rawIds.filter(
    (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
  );
  const keyedIds = buildKeyedIds(ids);

  const trackQueries = useQueries({
    queries: ids.map((id) => ({
      ...musicDetailOptions(id),
      staleTime: 5 * 60 * 1000,
    })),
  });

  const currentTrackId = usePlayerStore((s) => s.currentTrack?.id ?? null);
  const status = usePlayerStore((s) => s.status);
  const play = usePlayerStore((s) => s.play);
  const toggle = usePlayerStore((s) => s.toggle);

  const resolvedTracks = trackQueries
    .map((query) => query.data)
    .filter((track) => track !== undefined);

  const options = extension.options as MusicPlayerNodeOptions;

  const handlePlayTrack = (track: MusicTrack) => {
    if (currentTrackId === track.id) {
      toggle();
      return;
    }
    const index = resolvedTracks.findIndex((item) => item.id === track.id);
    play(resolvedTracks, index === -1 ? 0 : index);
  };

  return (
    <NodeViewWrapper className="my-5" data-type="music-player">
      <div
        className={cn(
          `
            overflow-hidden rounded-panel border bg-surface shadow-ambient
            transition-[border-color,box-shadow] duration-feedback ease-out-soft
          `,
          selected ? 'border-accent-focus shadow-field-focus' : 'border-line',
        )}
        contentEditable={false}
      >
        <div
          className="
            flex items-center justify-between gap-2 border-b border-line-subtle px-4 py-2.5
          "
        >
          <div className="flex items-center gap-2">
            <ListMusic aria-hidden className="size-4 text-accent-text" />
            <span className="text-caption font-medium text-ink">音乐播放器</span>
            <Badge pill tone="accent">
              {ids.length} 首
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            {options.onEditTracks ? (
              <Button
                icon={<RefreshCw aria-hidden />}
                onClick={() =>
                  options.onEditTracks?.(ids, (nextIds) => {
                    if (nextIds.length === 0) {
                      deleteNode();
                    } else {
                      updateAttributes({ ids: nextIds });
                    }
                  })
                }
                size="sm"
                tone="ghost"
              >
                重选曲目
              </Button>
            ) : null}
            <IconButton label="删除音乐块" onClick={deleteNode} size="sm" tone="ghost">
              <Trash2 aria-hidden className="text-danger-ink" />
            </IconButton>
          </div>
        </div>

        <ul className="m-0 grid list-none divide-y divide-line-subtle p-1">
          {keyedIds.map(({ id, key }, index) => {
            const query = trackQueries[index];
            const track = query.data;

            if (query.isPending) {
              return (
                <li className="flex items-center gap-3 px-3 py-2" key={key}>
                  <Bone className="size-10 shrink-0 rounded-thumb" />
                  <div className="grid flex-1 gap-1.5">
                    <Bone className="h-4 w-40" />
                    <Bone className="h-3 w-24" />
                  </div>
                </li>
              );
            }

            if (!track) {
              const notFound = isApiRequestError(query.error, 'NOT_FOUND');
              return (
                <li className="flex items-center justify-between gap-3 px-3 py-2.5" key={key}>
                  <div className="min-w-0">
                    <p className="font-mono text-caption text-ink-muted">曲目 #{id}</p>
                    <p className="text-micro text-warn-ink">
                      {notFound ? '音乐库已移除此曲目，主站将自动跳过' : '读取曲目信息失败'}
                    </p>
                  </div>
                </li>
              );
            }

            const isCurrent = currentTrackId === track.id;
            const isPlaying = isCurrent && status === 'playing';
            const cover = track.coverAsset?.deliveryUrl ?? track.cover;

            return (
              <li key={key}>
                <button
                  className={cn(
                    `
                      flex w-full press items-center gap-3 rounded-control px-3 py-2 text-left
                      transition-colors duration-feedback ease-out-soft
                    `,
                    isCurrent ? 'bg-accent-wash' : 'mouse:hover:bg-accent-wash/50',
                  )}
                  onClick={() => handlePlayTrack(track)}
                  type="button"
                >
                  <span
                    className="
                      relative grid size-10 shrink-0 place-items-center overflow-hidden
                      rounded-thumb bg-surface-muted
                    "
                  >
                    {cover ? (
                      <AssetImage alt="" className="size-full object-cover" src={cover} />
                    ) : (
                      <Disc3 aria-hidden className="size-4 text-ink-subtle" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'block truncate text-label font-medium',
                        isCurrent ? 'text-accent-solid' : 'text-ink',
                      )}
                    >
                      {track.title}
                    </span>
                    <span className="block truncate text-caption text-ink-muted">
                      {[track.artist || '未知艺术家', track.album].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-caption text-ink-subtle">
                    {formatDuration(track.seconds)}
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-pill',
                      isCurrent
                        ? 'bg-accent-solid text-ink-on-solid'
                        : 'bg-surface-muted text-ink-secondary',
                    )}
                  >
                    {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </NodeViewWrapper>
  );
};

export const MusicPlayerNode = Node.create<MusicPlayerNodeOptions>({
  atom: true,
  draggable: true,
  group: 'block',
  name: 'musicPlayer',
  selectable: true,

  addOptions() {
    return {
      onEditTracks: undefined,
    };
  },

  addAttributes() {
    return {
      ids: { default: [] },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="music-player"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'music-player' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MusicPlayerView);
  },
});
