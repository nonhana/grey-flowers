import type { CommentAdmin, CommentAdminTree, CommentListQuery } from '@grey-flowers/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { CloudOff, MessagesSquare } from 'lucide-react';
import { useRef, useState } from 'react';

import { apiClient } from '@/app/api/index';
import {
  commentsListOptions,
  invalidateCommentsAfterMutation,
} from '@/app/server-state/modules/comments';
import { useDebouncedCommit } from '@/hooks/use-debounced-commit';
import { useDialog } from '@/hooks/use-dialog';
import { usePageClamp } from '@/hooks/use-page-clamp';
import { useScrollReset } from '@/hooks/use-scroll-reset';
import { useSearchNavigation } from '@/hooks/use-search-navigation';
import { toast, toastError } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { Button } from '@/ui/primitives/button';
import { ConfirmDialog } from '@/ui/primitives/dialog';
import { PageHeader, PageShell, Paginator, StateBlock } from '@/ui/primitives/surface';

import { CommentCard, CommentCardSkeleton } from './comment-card';
import type { CommentFilterDraft } from './filter-controls';
import { commentsFilterToSearch, EMPTY_FILTER, FilterControls } from './filter-controls';
import type { ReplyTarget } from './reply-dialog';
import { ReplyDialog } from './reply-dialog';
import { SessionDialog } from './session-dialog';

const PAGE_SIZE = 20;

const toReplyTarget = (comment: CommentAdmin): ReplyTarget => ({
  content: comment.content,
  id: comment.id,
  username: comment.author.username,
});

export const CommentsPage = () => {
  const search = useSearch({ from: '/comments' });
  const page = search.page ?? 1;
  const listRef = useRef<HTMLElement>(null);
  useScrollReset(listRef, [
    page,
    search.search,
    search.path,
    search.authorId,
    search.startDate,
    search.endDate,
  ]);

  const navigateSearch = useSearchNavigation('/comments', search);

  const [draft, setDraft] = useState<CommentFilterDraft>(() => ({
    authorId: search.authorId === undefined ? '' : String(search.authorId),
    endDate: search.endDate ?? '',
    path: search.path ?? '',
    search: search.search ?? '',
    startDate: search.startDate ?? '',
  }));
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const sessionDialog = useDialog<CommentAdminTree>();
  const replyDialog = useDialog<ReplyTarget>();
  const deleteDialog = useDialog<{
    childrenCount: number;
    comment: CommentAdmin;
  }>();
  const batchDialog = useDialog<Array<number>>();

  const commitFilters = useDebouncedCommit((next: CommentFilterDraft) => {
    navigateSearch(commentsFilterToSearch(next), true);
  }, 300);

  const handleFilterChange = (next: CommentFilterDraft) => {
    setDraft(next);
    commitFilters(next);
  };

  // 筛选提交或翻页即清空选择集，防止跨页误删
  const filterKey = [
    search.authorId ?? '',
    search.endDate ?? '',
    search.path ?? '',
    search.search ?? '',
    search.startDate ?? '',
  ].join('|');
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setSelectedIds(new Set());
  }
  const [prevPage, setPrevPage] = useState(page);
  if (prevPage !== page) {
    setPrevPage(page);
    setSelectedIds(new Set());
  }

  const listQuery: CommentListQuery = {
    page,
    pageSize: PAGE_SIZE,
    ...(search.search ? { search: search.search } : {}),
    ...(search.path ? { path: search.path } : {}),
    ...(search.authorId !== undefined ? { authorId: search.authorId } : {}),
    ...(search.startDate ? { startDate: search.startDate } : {}),
    ...(search.endDate ? { endDate: search.endDate } : {}),
  };
  const commentsQuery = useQuery(commentsListOptions(listQuery));
  const data = commentsQuery.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const { clamping, totalPages } = usePageClamp({
    emptyPage: items.length === 0,
    page,
    pageSize: PAGE_SIZE,
    setPage: (next) => navigateSearch({ page: next }, true),
    total,
  });

  const loading = commentsQuery.isPending;
  const busy = commentsQuery.isFetching;
  const placeholder = commentsQuery.isPlaceholderData;
  const error = commentsQuery.error ? '无法加载评论，请稍后再试' : '';

  const removeMutation = useMutation({
    mutationFn: (id: number) => apiClient.comments.remove(id),
    onError: (cause) => {
      toastError(cause);
    },
    onSuccess: async (result) => {
      toast.success(
        `已删除 ${result.deleted} 条评论${
          result.cascade > 0 ? `（含 ${result.cascade} 条回复）` : ''
        }`,
      );
      await invalidateCommentsAfterMutation();
    },
  });

  const removeBatchMutation = useMutation({
    mutationFn: (ids: Array<number>) => apiClient.comments.removeBatch(ids),
    onError: (cause) => {
      toastError(cause);
    },
    onSuccess: async (result) => {
      toast.success(`已删除 ${result.deleted} 条评论`);
      // 批删成功后才清空选择集，失败时保留以便重试
      setSelectedIds(new Set());
      await invalidateCommentsAfterMutation();
    },
  });

  const hasFilter =
    search.search !== undefined ||
    search.path !== undefined ||
    search.authorId !== undefined ||
    search.startDate !== undefined ||
    search.endDate !== undefined;

  const toggleSelect = (id: number) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const removeSingle = () => {
    const target = deleteDialog.data;
    if (!target) return;
    const { comment } = target;
    deleteDialog.dismiss();
    if (sessionDialog.data?.id === comment.id) sessionDialog.dismiss();
    removeMutation.mutate(comment.id);
  };

  const removeBatch = () => {
    const ids = batchDialog.data;
    if (!ids || ids.length === 0) return;
    batchDialog.dismiss();
    removeBatchMutation.mutate(ids);
  };

  return (
    <PageShell scroll="child" width="wide">
      <PageHeader
        count={data ? data.total : undefined}
        description="评论与访客互动都在这里，回复会通知作者，删除前请确认级联影响"
        title="评论"
      />

      <div className="mt-5">
        <FilterControls onChange={handleFilterChange} value={draft} />
      </div>

      {/* 薄荷雾批量操作条 */}
      {selectedIds.size > 0 ? (
        <div
          className="
            mt-3 flex items-center justify-between gap-3 rounded-panel border border-accent-line
            bg-accent-wash px-4 py-2.5
          "
        >
          <span className="font-mono text-caption font-medium text-accent-solid">
            已选 {selectedIds.size} 条评论
          </span>
          <div className="flex items-center gap-2">
            <Button onClick={() => setSelectedIds(new Set())} size="sm" tone="ghost">
              取消选择
            </Button>
            <Button onClick={() => batchDialog.open([...selectedIds])} size="sm" tone="destructive">
              删除所选
            </Button>
          </div>
        </div>
      ) : null}

      <section
        aria-busy={busy}
        className={cn(
          'mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain transition-opacity duration-state',
          placeholder && 'opacity-60',
        )}
        inert={placeholder}
        ref={listRef}
      >
        {loading || clamping ? (
          <div className="grid revealing gap-3.5" key="skeleton">
            {Array.from({ length: 6 }, (_, index) => (
              <CommentCardSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <StateBlock
            action={
              <Button onClick={() => void commentsQuery.refetch()} tone="outline">
                重试
              </Button>
            }
            description={error}
            icon={<CloudOff aria-hidden />}
            title="没能连上评论"
            tone="error"
          />
        ) : data && data.items.length === 0 ? (
          <StateBlock
            action={
              hasFilter ? (
                <Button
                  onClick={() => {
                    setDraft(EMPTY_FILTER);
                    navigateSearch(
                      {
                        authorId: undefined,
                        endDate: undefined,
                        page: undefined,
                        path: undefined,
                        search: undefined,
                        startDate: undefined,
                      },
                      true,
                    );
                  }}
                  tone="outline"
                >
                  清除筛选
                </Button>
              ) : undefined
            }
            description={
              hasFilter
                ? '换一组条件，或者清除筛选查看全部'
                : '访客在文章或动态下发布评论后会显示在这里'
            }
            icon={<MessagesSquare aria-hidden />}
            title={hasFilter ? '没有符合筛选条件的评论' : '还没有评论'}
          />
        ) : (
          <div className="grid revealing gap-3.5" key="content">
            {data?.items.map((comment) => (
              <CommentCard
                actions={{
                  onDelete: (target) =>
                    deleteDialog.open({
                      childrenCount: target.id === comment.id ? comment.childrenCount : 0,
                      comment: target,
                    }),
                  onOpenSession: () => sessionDialog.open(comment),
                  onReply: (target) => replyDialog.open(toReplyTarget(target)),
                }}
                comment={comment}
                key={comment.id}
                onToggleSelect={() => toggleSelect(comment.id)}
                selected={selectedIds.has(comment.id)}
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
          unit="条"
        />
      ) : null}

      <SessionDialog
        comment={sessionDialog.data}
        onClose={sessionDialog.dismiss}
        onDelete={(target) =>
          deleteDialog.open({
            childrenCount:
              target.id === sessionDialog.data?.id ? sessionDialog.data.childrenCount : 0,
            comment: target,
          })
        }
        onExited={sessionDialog.clear}
        onReply={(target) => replyDialog.open(toReplyTarget(target))}
        open={sessionDialog.isOpen}
        session={sessionDialog.session}
      />

      <ReplyDialog
        onClose={replyDialog.dismiss}
        onExited={replyDialog.clear}
        open={replyDialog.isOpen}
        session={replyDialog.session}
        target={replyDialog.data}
      />

      <ConfirmDialog
        busy={removeMutation.isPending}
        confirmLabel="删除评论"
        description={
          deleteDialog.data
            ? `将删除该评论${
                deleteDialog.data.childrenCount > 0
                  ? `及其 ${deleteDialog.data.childrenCount} 条回复`
                  : ''
              }（作者：${deleteDialog.data.comment.author.username}），不可恢复`
            : ''
        }
        onConfirm={removeSingle}
        onExited={deleteDialog.clear}
        onOpenChange={(open) => {
          if (!open) deleteDialog.dismiss();
        }}
        open={deleteDialog.isOpen}
        title={deleteDialog.data ? `删除评论 #${String(deleteDialog.data.comment.id)}？` : ''}
        tone="destructive"
      />

      <ConfirmDialog
        busy={removeBatchMutation.isPending}
        confirmLabel="删除所选"
        description={
          batchDialog.data
            ? `将删除所选的 ${batchDialog.data.length} 条评论及其全部回复，不可恢复`
            : ''
        }
        onConfirm={removeBatch}
        onExited={batchDialog.clear}
        onOpenChange={(open) => {
          if (!open) batchDialog.dismiss();
        }}
        open={batchDialog.isOpen}
        title="批量删除评论？"
        tone="destructive"
      />
    </PageShell>
  );
};
