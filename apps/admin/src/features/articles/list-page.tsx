import type { ArticleListAdmin } from '@grey-flowers/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearch } from '@tanstack/react-router';
import { FileText, SearchX, SquarePen } from 'lucide-react';
import { useRef, useState } from 'react';

import { articlesListOptions } from '@/app/server-state/modules/articles';
import { useDebouncedCommit } from '@/hooks/use-debounced-commit';
import { usePageClamp } from '@/hooks/use-page-clamp';
import { useScrollReset } from '@/hooks/use-scroll-reset';
import { useSearchNavigation } from '@/hooks/use-search-navigation';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/tv';
import { Button, buttonClass } from '@/ui/primitives/button';
import { SearchField } from '@/ui/primitives/field';
import { Segmented } from '@/ui/primitives/segmented';
import {
  AlertBanner,
  Bone,
  MetaLine,
  PageHeader,
  PageShell,
  Paginator,
  PublishBadge,
  RowStack,
  StateBlock,
} from '@/ui/primitives/surface';

import type { ArticleStatusFilter } from './display';

const PAGE_SIZE = 20;

const FILTER_OPTIONS = [
  { label: '全部', value: 'all' as const },
  { label: '草稿', value: 'draft' as const },
  { label: '已发布', value: 'published' as const },
];

const EMPTY_TITLE: Record<ArticleStatusFilter, string> = {
  all: '这座花园还没有文章',
  draft: '没有草稿在等你',
  published: '还没有已发布的文章',
};

const EMPTY_COPY: Record<ArticleStatusFilter, string> = {
  all: '点「写文章」直接落纸，会自动存为草稿',
  draft: '未发布的新草稿会出现在这里',
  published: '在写作台打开右上角属性抽屉即可发布到主站',
};

const ArticleRow = ({ article }: { article: ArticleListAdmin }) => (
  <Link
    className="
      group grid gap-1.5 px-5 py-4 transition-colors duration-feedback ease-out-soft
      mouse:hover:bg-accent-wash
    "
    params={{ articleId: String(article.id) }}
    to="/articles/$articleId"
  >
    <div className="flex items-start justify-between gap-3">
      <span
        className="
          text-body font-semibold text-ink transition-colors duration-feedback ease-out-soft
          mouse:group-hover:text-accent-solid
        "
      >
        {article.title || '无题草稿'}
      </span>
      <PublishBadge published={article.published} />
    </div>
    <p className="truncate text-label text-ink-muted">
      {article.description && article.description.length > 0 ? article.description : '无简介'}
    </p>
    <MetaLine>
      <span>{article.category ?? '未分类'}</span>
      <span>{article.tags.join(' · ') || '无标签'}</span>
      <span>{article.wordCount} 字</span>
      <span>rev {article.revision}</span>
      <span className="ml-auto">{formatDateTime(article.editedAt)}</span>
    </MetaLine>
  </Link>
);

const ArticleRowSkeleton = () => (
  <div aria-hidden className="grid gap-2 px-5 py-4">
    <div className="flex items-start justify-between gap-3">
      <Bone className="h-5 w-48" />
      <Bone className="h-5 w-14 rounded-pill" />
    </div>
    <Bone className="h-4 w-3/5" />
    <div className="flex items-center gap-3">
      <Bone className="h-3.5 w-14" />
      <Bone className="h-3.5 w-24" />
      <Bone className="h-3.5 w-12" />
      <Bone className="ml-auto h-3.5 w-28" />
    </div>
  </div>
);

export const ArticlesListPage = () => {
  const search = useSearch({ from: '/articles/' });
  const status = search.status ?? 'all';
  const page = search.page ?? 1;

  const navigateSearch = useSearchNavigation('/articles', search);
  const listRef = useRef<HTMLDivElement>(null);
  useScrollReset(listRef, [page, search.q, status]);

  const [draft, setDraft] = useState(() => search.q ?? '');
  const commitQuery = useDebouncedCommit((value: string) => {
    navigateSearch({ page: undefined, q: value.trim() || undefined }, true);
  }, 250);

  const articlesQuery = useQuery(
    articlesListOptions({
      page,
      pageSize: PAGE_SIZE,
      q: search.q,
      status,
    }),
  );
  const data = articlesQuery.data;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const loading = articlesQuery.isPending;
  const busy = articlesQuery.isFetching;
  const placeholder = articlesQuery.isPlaceholderData;
  const error = articlesQuery.error;

  const { clamping, totalPages } = usePageClamp({
    emptyPage: items.length === 0,
    page,
    pageSize: PAGE_SIZE,
    setPage: (next) => navigateSearch({ page: next }, true),
    total,
  });
  const isSearching = search.q !== undefined;

  return (
    <PageShell scroll="child">
      <PageHeader
        actions={
          <Link className={buttonClass({ tone: 'primary' })} to="/articles/new">
            <SquarePen aria-hidden className="size-4" />
            写文章
          </Link>
        }
        count={data ? total : undefined}
        description="草稿与已发布都在这里，点开任意一篇进入写作台"
        title="文章"
      />

      {/* 页内筛选条：桌面与移动端均可见，折叠侧栏时也能直接切草稿/已发布 */}
      <div
        className="
          mt-5 flex flex-col gap-3
          sm:flex-row sm:items-center sm:justify-between
        "
      >
        <Segmented
          aria-label="筛选文章状态"
          onChange={(nextStatus) => {
            navigateSearch({
              page: undefined,
              status: nextStatus === 'all' ? undefined : nextStatus,
            });
          }}
          options={FILTER_OPTIONS}
          value={status}
        />

        <SearchField
          className="
            w-full
            sm:w-64
          "
          label="搜索文章标题"
          onChange={(value) => {
            setDraft(value);
            commitQuery(value);
          }}
          placeholder="搜索标题…"
          value={draft}
        />
      </div>

      <div
        aria-busy={busy}
        className={cn(
          'mt-4 min-h-0 flex-1 overflow-y-auto overscroll-contain transition-opacity duration-state',
          placeholder && 'opacity-60',
        )}
        inert={placeholder}
        ref={listRef}
      >
        {loading || clamping ? (
          <RowStack className="revealing" key="skeleton">
            {Array.from({ length: 8 }, (_, index) => (
              <ArticleRowSkeleton key={index} />
            ))}
          </RowStack>
        ) : error ? (
          <AlertBanner
            action={
              <Button onClick={() => void articlesQuery.refetch()} size="sm" tone="outline">
                重试
              </Button>
            }
          >
            {error.message}
          </AlertBanner>
        ) : items.length === 0 ? (
          isSearching ? (
            <StateBlock
              action={
                <Button
                  onClick={() => {
                    setDraft('');
                    navigateSearch({ page: undefined, q: undefined }, true);
                  }}
                  tone="outline"
                >
                  清除搜索
                </Button>
              }
              description="搜索仅匹配文章标题，换个关键词试试"
              icon={<SearchX aria-hidden />}
              title={`没有标题匹配「${search.q ?? ''}」`}
            />
          ) : (
            <StateBlock
              action={
                <Link className={buttonClass({ tone: 'primary' })} to="/articles/new">
                  <SquarePen aria-hidden className="size-4" />
                  写文章
                </Link>
              }
              description={EMPTY_COPY[status]}
              icon={<FileText aria-hidden />}
              title={EMPTY_TITLE[status]}
            />
          )
        ) : (
          <RowStack className="revealing" key="content">
            {items.map((article) => (
              <ArticleRow article={article} key={article.id} />
            ))}
          </RowStack>
        )}
      </div>

      {data && !clamping ? (
        <Paginator
          className="mt-5"
          isBusy={placeholder}
          onChange={(next) => navigateSearch({ page: next > 1 ? next : undefined })}
          page={page}
          total={total}
          totalPages={totalPages}
          unit="篇"
        />
      ) : null}
    </PageShell>
  );
};
