import type { CommentAdmin, CommentAdminTree } from '@grey-flowers/contracts';
import { ExternalLink, MessageSquareReply, MessageSquareText, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/tv';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { Badge, Bone, MetaLine } from '@/ui/primitives/surface';

import { commentPageUrl } from './display';

export const CommentBody = ({
  actions,
  author,
  comment,
  hidePath = false,
  isChild = false,
}: {
  actions: {
    onDelete: () => void;
    onOpenSession?: () => void;
    onReply: () => void;
  };
  author: Pick<CommentAdmin['author'], 'avatar' | 'email' | 'role' | 'username'>;
  comment: Pick<
    CommentAdmin,
    'content' | 'editedAt' | 'id' | 'path' | 'publishedAt' | 'replyToComment' | 'replyToUser'
  >;
  hidePath?: boolean;
  isChild?: boolean;
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="min-w-0 flex-1">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span
          className={cn(
            'grid size-7 shrink-0 overflow-hidden rounded-pill bg-surface-subtle',
            isChild && 'size-5.5',
          )}
        >
          <AssetImage alt="" className="size-full object-cover" src={author.avatar} />
        </span>
        <span className="max-w-44 truncate text-label font-semibold text-ink">
          {author.username}
        </span>
        {author.role === 'ADMIN' ? (
          <Badge pill tone="accent">
            ADMIN
          </Badge>
        ) : null}
        <span
          className="
            hidden max-w-48 truncate font-mono text-micro text-ink-subtle
            md:inline
          "
          title={author.email}
        >
          {author.email}
        </span>
        <span className="ml-auto shrink-0 font-mono text-micro text-ink-subtle">
          {formatDateTime(comment.publishedAt)}
        </span>
      </div>

      {hidePath ? null : (
        <div
          className="
            mt-1.5 flex min-w-0 items-center gap-1.5 font-mono text-caption text-ink-subtle
          "
        >
          <span className="min-w-0 truncate" title={comment.path}>
            {comment.path}
          </span>
          <a
            aria-label="在访客页打开"
            className="
              inline-flex shrink-0 items-center text-ink-subtle transition-colors duration-feedback
              ease-out-soft
              mouse:hover:text-accent-solid
            "
            href={commentPageUrl(comment.path)}
            rel="noreferrer noopener"
            target="_blank"
          >
            <ExternalLink aria-hidden className="size-3" />
          </a>
        </div>
      )}

      {comment.replyToComment ? (
        <p
          className="
            mt-2 line-clamp-2 rounded-control bg-surface-subtle px-3 py-1.5 text-caption
            text-ink-muted
          "
        >
          回复了 {comment.replyToUser?.username ?? '用户'}：{comment.replyToComment.content}
        </p>
      ) : comment.replyToUser ? (
        <p className="mt-2 rounded-control bg-surface-subtle px-3 py-1.5 text-caption text-ink-muted">
          回复了 {comment.replyToUser.username}
        </p>
      ) : null}

      {comment.content ? (
        <p
          className={cn(
            'mt-2.5 text-body whitespace-pre-line text-ink',
            !expanded && 'line-clamp-3',
          )}
        >
          {comment.content}
        </p>
      ) : null}
      {comment.content.length > 120 ? (
        <button
          className="
            mt-1 text-caption font-medium text-accent-text
            mouse:hover:underline
          "
          onClick={() => setExpanded((current) => !current)}
          type="button"
        >
          {expanded ? '收起' : '展开全文'}
        </button>
      ) : null}

      <div className="mt-2.5 flex items-center gap-1">
        {actions.onOpenSession ? (
          <IconButton
            label={`查看评论 #${String(comment.id)} 的会话`}
            onClick={actions.onOpenSession}
            size="sm"
            tone="ghost"
          >
            <MessageSquareText aria-hidden />
          </IconButton>
        ) : null}
        <IconButton
          label={`回复评论 #${String(comment.id)}`}
          onClick={actions.onReply}
          size="sm"
          tone="ghost"
        >
          <MessageSquareReply aria-hidden />
        </IconButton>
        <IconButton
          className="
            text-ink-subtle
            mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
          "
          label={`删除评论 #${String(comment.id)}`}
          onClick={actions.onDelete}
          size="sm"
          tone="ghost"
        >
          <Trash2 aria-hidden />
        </IconButton>
      </div>
    </div>
  );
};

export const CommentCard = ({
  actions,
  comment,
  onToggleSelect,
  selected,
}: {
  actions: {
    onDelete: (target: CommentAdmin) => void;
    onOpenSession: () => void;
    onReply: (target: CommentAdmin) => void;
  };
  comment: CommentAdminTree;
  onToggleSelect: () => void;
  selected: boolean;
}) => (
  <article
    className={cn(
      `
        grid gap-3.5 rounded-panel bg-surface p-5 shadow-ambient
        transition-[box-shadow,background-color] duration-feedback ease-out-soft
      `,
      selected && 'bg-accent-wash/40 ring-1 ring-accent-line',
    )}
  >
    <div className="flex items-start gap-3">
      <input
        aria-label={`选择评论 #${String(comment.id)} 及其全部回复`}
        checked={selected}
        className="mt-1 size-4.5 shrink-0 cursor-pointer accent-accent-solid"
        onChange={onToggleSelect}
        type="checkbox"
      />

      <CommentBody
        actions={{
          onDelete: () => actions.onDelete(comment),
          onOpenSession: actions.onOpenSession,
          onReply: () => actions.onReply(comment),
        }}
        author={comment.author}
        comment={comment}
      />
    </div>

    {comment.children.length > 0 ? (
      <div className="ml-7 grid gap-3 border-l-2 border-line-subtle pl-4">
        {comment.children.map((child) => (
          <CommentBody
            actions={{
              onDelete: () => actions.onDelete(child),
              onReply: () => actions.onReply(child),
            }}
            author={child.author}
            comment={child}
            hidePath
            isChild
            key={child.id}
          />
        ))}
      </div>
    ) : null}

    {comment.childrenCount > 0 ? (
      <MetaLine className="border-t border-line-subtle pt-2.5">
        <span>{comment.childrenCount} 条回复</span>
      </MetaLine>
    ) : null}
  </article>
);

export const CommentCardSkeleton = () => (
  <article aria-hidden className="grid gap-3 rounded-panel bg-surface p-5 shadow-ambient">
    <div className="flex items-start gap-3">
      <Bone className="mt-1 size-4.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Bone className="size-7 shrink-0 rounded-pill" />
          <Bone className="h-4 w-28" />
          <Bone className="ml-auto h-3.5 w-24" />
        </div>
        <Bone className="mt-2 h-3.5 w-48" />
        <div className="mt-2.5 grid gap-1.5">
          <Bone className="h-4 w-full" />
          <Bone className="h-4 w-4/5" />
        </div>
      </div>
    </div>
  </article>
);
