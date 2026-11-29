import type { WorkAdmin } from '@grey-flowers/contracts';
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';

import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { Bone } from '@/ui/primitives/surface';

export const WorkItem = ({
  busy,
  isBottom,
  isTop,
  onDelete,
  onEdit,
  onMoveDown,
  onMoveUp,
  work,
}: {
  busy: boolean;
  isBottom: boolean;
  isTop: boolean;
  onDelete: () => void;
  onEdit: () => void;
  onMoveDown: () => void;
  onMoveUp: () => void;
  work: WorkAdmin;
}) => (
  <div className="flex items-center gap-4 px-5 py-3.5">
    <div
      className="
        grid size-12 shrink-0 place-items-center overflow-hidden rounded-thumb bg-surface-subtle
      "
    >
      <AssetImage alt={`${work.site} 配图`} className="size-full object-cover" src={work.image} />
    </div>
    <div className="min-w-0 flex-1">
      <p className="truncate text-body font-semibold text-ink">
        {work.site}
        <span className="ml-2 text-caption font-normal text-ink-subtle">{work.owner}</span>
      </p>
      <p className="truncate font-mono text-caption text-ink-subtle">{work.url}</p>
    </div>
    <div className="flex shrink-0 items-center gap-0.5">
      <IconButton
        disabled={busy || isTop}
        label={`上移作品 ${work.site}`}
        onClick={onMoveUp}
        size="sm"
        tone="ghost"
      >
        <ArrowUp aria-hidden />
      </IconButton>
      <IconButton
        disabled={busy || isBottom}
        label={`下移作品 ${work.site}`}
        onClick={onMoveDown}
        size="sm"
        tone="ghost"
      >
        <ArrowDown aria-hidden />
      </IconButton>
      <IconButton label={`编辑作品 ${work.site}`} onClick={onEdit} size="sm" tone="ghost">
        <Pencil aria-hidden />
      </IconButton>
      <IconButton
        className="
          text-ink-subtle
          mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
        "
        label={`删除作品 ${work.site}`}
        onClick={onDelete}
        size="sm"
        tone="ghost"
      >
        <Trash2 aria-hidden />
      </IconButton>
    </div>
  </div>
);

export const WorkItemSkeleton = () => (
  <div aria-hidden className="flex items-center gap-4 px-5 py-3.5">
    <Bone className="size-12 shrink-0 rounded-thumb" />
    <div className="grid min-w-0 flex-1 gap-1.5">
      <Bone className="h-4.5 w-40" />
      <Bone className="h-3.5 w-52" />
    </div>
    <div className="flex shrink-0 gap-1.5">
      <Bone className="size-8 rounded-pill" />
      <Bone className="size-8 rounded-pill" />
    </div>
  </div>
);
