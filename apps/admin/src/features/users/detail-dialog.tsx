import type { CommentAdmin, UserAdminDetailData, UserAdminSummary } from '@grey-flowers/contracts';
import { useQuery } from '@tanstack/react-query';
import { CloudOff, ExternalLink, MessagesSquare } from 'lucide-react';
import { useState } from 'react';

import { usersDetailOptions } from '@/app/server-state/modules/users';
import { formatDateTime } from '@/lib/format';
import { pageUrl } from '@/lib/page-url';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import {
  Badge,
  Bone,
  MetaLine,
  Paginator,
  SectionHeader,
  StateBlock,
} from '@/ui/primitives/surface';

const COMMENT_PAGE_SIZE = 10;

const CommentRow = ({ comment }: { comment: CommentAdmin }) => (
  <article className="grid gap-1.5 rounded-control bg-surface-subtle p-3.5">
    <MetaLine>
      <span className="max-w-64 truncate" title={comment.path}>
        {comment.path}
      </span>
      <span>{formatDateTime(comment.publishedAt)}</span>
      <a
        aria-label="在访客页打开"
        className="
          inline-flex shrink-0 items-center gap-0.5 text-ink-subtle transition-colors
          duration-feedback ease-out-soft
          mouse:hover:text-accent-solid
        "
        href={pageUrl(comment.path)}
        rel="noreferrer noopener"
        target="_blank"
      >
        <ExternalLink aria-hidden className="size-3" />
      </a>
    </MetaLine>

    {comment.replyToUser ? (
      <p className="truncate font-mono text-caption text-ink-subtle">
        回复了 <span className="text-accent-text">@{comment.replyToUser.username}</span>
        {comment.replyToComment ? `：${comment.replyToComment.content}` : ''}
      </p>
    ) : null}

    <p className="line-clamp-3 text-label whitespace-pre-line text-ink">{comment.content}</p>
  </article>
);

const CommentRowSkeleton = () => (
  <article aria-hidden className="grid gap-2 rounded-control bg-surface-subtle p-3.5">
    <Bone className="h-3.5 w-2/3" />
    <Bone className="h-4 w-full" />
    <Bone className="h-4 w-3/4" />
  </article>
);

const DetailBody = ({ user }: { user: UserAdminSummary }) => {
  const [commentPage, setCommentPage] = useState(1);

  const detailQuery = useQuery(
    usersDetailOptions(user.id, {
      commentPage,
      commentPageSize: COMMENT_PAGE_SIZE,
    }),
  );
  const data: UserAdminDetailData | undefined = detailQuery.data;
  const loading = detailQuery.isPending;
  const busy = detailQuery.isFetching;
  const error = detailQuery.error ? '无法加载用户详情，请稍后再试' : '';

  const totalComments = data?.comments.total ?? 0;
  const totalPages = data ? Math.max(1, Math.ceil(data.comments.total / COMMENT_PAGE_SIZE)) : 1;

  return (
    <section aria-busy={busy} className="grid gap-3.5">
      <SectionHeader count={data ? totalComments : undefined} title="评论历史" />

      {loading ? (
        <div className="grid revealing gap-3" key="skeleton">
          {Array.from({ length: 3 }, (_, index) => (
            <CommentRowSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <StateBlock
          action={
            <Button onClick={() => void detailQuery.refetch()} size="sm" tone="outline">
              重试
            </Button>
          }
          description={error}
          icon={<CloudOff aria-hidden />}
          title="没能连上评论历史"
          tone="error"
        />
      ) : data && data.comments.items.length === 0 ? (
        <StateBlock
          description="该用户发布评论后会显示在这里"
          icon={<MessagesSquare aria-hidden />}
          title="还没有评论"
        />
      ) : (
        <div className="grid revealing gap-3" key="content">
          {data?.comments.items.map((comment) => (
            <CommentRow comment={comment} key={comment.id} />
          ))}
        </div>
      )}

      {data ? (
        <Paginator
          onChange={setCommentPage}
          page={commentPage}
          total={totalComments}
          totalPages={totalPages}
          unit="条"
        />
      ) : null}
    </section>
  );
};

export const UserDetailDialog = ({
  onClose,
  onExited,
  open,
  session,
  user,
}: {
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
  session: number;
  user: UserAdminSummary | null;
}) => (
  <AppDialog
    onExited={onExited}
    onOpenChange={(nextOpen) => {
      if (!nextOpen) onClose();
    }}
    open={open}
    size="editor"
    title="用户详情"
  >
    {user ? (
      <div className="grid gap-6">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid size-14 shrink-0 overflow-hidden rounded-pill bg-surface-subtle">
            <AssetImage alt="" className="size-full object-cover" src={user.avatar} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-title-sm font-semibold text-ink">{user.username}</span>
              {user.role === 'ADMIN' ? (
                <Badge pill tone="accent">
                  ADMIN
                </Badge>
              ) : null}
            </div>
            <MetaLine className="mt-1">
              <span className="truncate">{user.email}</span>
              {user.site ? (
                <a
                  aria-label="访问用户主页"
                  className="
                    inline-flex shrink-0 items-center gap-0.5 text-ink-subtle transition-colors
                    duration-feedback ease-out-soft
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
              <span>注册于 {formatDateTime(user.createdAt)}</span>
              <span>共 {user.commentCount} 条评论</span>
            </MetaLine>
          </div>
        </div>

        <DetailBody key={session} user={user} />
      </div>
    ) : null}
  </AppDialog>
);
