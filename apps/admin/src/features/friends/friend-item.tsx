import type { FriendAdmin } from '@grey-flowers/contracts';
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';

import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { Bone } from '@/ui/primitives/surface';

export const FriendItem = ({
  busy,
  friend,
  isBottom,
  isTop,
  onDelete,
  onEdit,
  onMoveDown,
  onMoveUp,
}: {
  busy: boolean;
  friend: FriendAdmin;
  isBottom: boolean;
  isTop: boolean;
  onDelete: () => void;
  onEdit: () => void;
  onMoveDown: () => void;
  onMoveUp: () => void;
}) => (
  <div className="flex items-center gap-4 px-5 py-3.5">
    <div
      className="
        grid size-12 shrink-0 place-items-center overflow-hidden rounded-thumb bg-surface-subtle
      "
    >
      <AssetImage
        alt={`${friend.site} 头像`}
        className="size-full object-cover"
        src={friend.image}
      />
    </div>
    <div className="min-w-0 flex-1">
      <p className="truncate text-body font-semibold text-ink">
        {friend.site}
        <span className="ml-2 text-caption font-normal text-ink-subtle">{friend.owner}</span>
      </p>
      <p className="truncate font-mono text-caption text-ink-subtle">{friend.url}</p>
    </div>
    <div className="flex shrink-0 items-center gap-0.5">
      <IconButton
        disabled={busy || isTop}
        label={`上移友链 ${friend.site}`}
        onClick={onMoveUp}
        size="sm"
        tone="ghost"
      >
        <ArrowUp aria-hidden />
      </IconButton>
      <IconButton
        disabled={busy || isBottom}
        label={`下移友链 ${friend.site}`}
        onClick={onMoveDown}
        size="sm"
        tone="ghost"
      >
        <ArrowDown aria-hidden />
      </IconButton>
      <IconButton label={`编辑友链 ${friend.site}`} onClick={onEdit} size="sm" tone="ghost">
        <Pencil aria-hidden />
      </IconButton>
      <IconButton
        className="
          text-ink-subtle
          mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
        "
        label={`删除友链 ${friend.site}`}
        onClick={onDelete}
        size="sm"
        tone="ghost"
      >
        <Trash2 aria-hidden />
      </IconButton>
    </div>
  </div>
);

export const FriendItemSkeleton = () => (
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
