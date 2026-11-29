import type { UserAdminSummary } from '@grey-flowers/contracts';
import { ExternalLink, Pencil, Trash2, UserRound } from 'lucide-react';

import { formatDateTime } from '@/lib/format';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { Badge, Bone, MetaLine } from '@/ui/primitives/surface';

export const UserCard = ({
  actions,
  user,
}: {
  actions: {
    onDelete: () => void;
    onDetail: () => void;
    onEdit: () => void;
  };
  user: UserAdminSummary;
}) => (
  <article
    className="
      rounded-panel bg-surface p-4 shadow-ambient transition-shadow duration-feedback ease-out-soft
      mouse:hover:shadow-float
    "
  >
    <div className="flex min-w-0 items-center gap-3.5">
      <span className="grid size-10 shrink-0 overflow-hidden rounded-pill bg-surface-subtle">
        <AssetImage alt="" className="size-full object-cover" src={user.avatar} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-body font-semibold text-ink">{user.username}</span>
          {user.role === 'ADMIN' ? (
            <Badge pill tone="accent">
              ADMIN
            </Badge>
          ) : null}
          <span
            className="
              hidden min-w-0 truncate font-mono text-caption text-ink-subtle
              sm:inline
            "
            title={user.email}
          >
            {user.email}
          </span>
        </div>

        <MetaLine className="mt-1">
          <span>{formatDateTime(user.createdAt)}</span>
          <span>{user.commentCount} 条评论</span>
          {user.site ? (
            <a
              aria-label="访问用户主页"
              className="
                inline-flex items-center gap-0.5 text-ink-subtle transition-colors duration-feedback
                ease-out-soft
                mouse:hover:text-accent-solid
              "
              href={user.site}
              rel="noreferrer noopener"
              target="_blank"
            >
              <ExternalLink aria-hidden className="size-3" />
              主页
            </a>
          ) : null}
        </MetaLine>
      </div>

      <span className="flex shrink-0 items-center gap-0.5">
        <IconButton label="查看详情" onClick={actions.onDetail} size="sm" tone="ghost">
          <UserRound aria-hidden />
        </IconButton>
        <IconButton label="编辑用户" onClick={actions.onEdit} size="sm" tone="ghost">
          <Pencil aria-hidden />
        </IconButton>
        <IconButton
          className="
            text-ink-subtle
            mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
          "
          label="删除用户"
          onClick={actions.onDelete}
          size="sm"
          tone="ghost"
        >
          <Trash2 aria-hidden />
        </IconButton>
      </span>
    </div>
  </article>
);

export const UserCardSkeleton = () => (
  <article aria-hidden className="rounded-panel bg-surface p-4 shadow-ambient">
    <div className="flex min-w-0 items-center gap-3.5">
      <Bone className="size-10 shrink-0 rounded-pill" />
      <div className="grid min-w-0 flex-1 gap-1.5">
        <Bone className="h-4.5 w-36" />
        <div className="flex gap-3">
          <Bone className="h-3.5 w-28" />
          <Bone className="h-3.5 w-16" />
        </div>
      </div>
      <span className="flex shrink-0 gap-1">
        <Bone className="size-8 rounded-pill" />
        <Bone className="size-8 rounded-pill" />
        <Bone className="size-8 rounded-pill" />
      </span>
    </div>
  </article>
);
