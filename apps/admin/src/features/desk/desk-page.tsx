import type { ArticleListAdmin, OverviewPendingItem } from '@grey-flowers/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Images,
  MessageSquareText,
  MessagesSquare,
  Music2,
  SquarePen,
} from 'lucide-react';
import { useState } from 'react';

import { articlesListOptions } from '@/app/server-state/modules/articles';
import { overviewCountsOptions } from '@/app/server-state/modules/overview';
import { formatCount, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/tv';
import type { FileRoutesByTo } from '@/routeTree.gen';
import { Button, buttonClass } from '@/ui/primitives/button';
import {
  AlertBanner,
  Badge,
  Bone,
  Card,
  MetaLine,
  PageHeader,
  PageShell,
  PublishBadge,
  RowStack,
  SectionHeader,
} from '@/ui/primitives/surface';
import { ActivityCaptureCard } from '@/widgets/activity-capture-card';

type PendingLinkMeta =
  | {
      icon: LucideIcon;
      label: string;
      search: FileRoutesByTo['/articles']['types']['fullSearchSchema'];
      to: '/articles';
      tone: 'accent' | 'local';
    }
  | {
      icon: LucideIcon;
      label: string;
      search: FileRoutesByTo['/assets']['types']['fullSearchSchema'];
      to: '/assets';
      tone: 'accent' | 'local';
    }
  | {
      icon: LucideIcon;
      label: string;
      search: FileRoutesByTo['/music']['types']['fullSearchSchema'];
      to: '/music';
      tone: 'accent' | 'local';
    };

const PENDING_META: Record<OverviewPendingItem['key'], PendingLinkMeta> = {
  draft_articles: {
    icon: FileText,
    label: '篇草稿待续写',
    search: { status: 'draft' },
    to: '/articles',
    tone: 'accent',
  },
  incomplete_music: {
    icon: Music2,
    label: '首音乐缺元数据',
    search: { incomplete: true },
    to: '/music',
    tone: 'local',
  },
  pending_cleanup_assets: {
    icon: Images,
    label: '个资产待清理',
    search: { status: 'PENDING_CLEANUP' },
    to: '/assets',
    tone: 'local',
  },
};

const computeGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了，记下此刻的灵感';
  if (hour < 11) return '早安，花园正安静';
  if (hour < 14) return '午安，来写点什么吧';
  if (hour < 19) return '下午好，继续打理花园';
  return '晚上好，整理今天的思绪';
};

const DraftRow = ({ article }: { article: ArticleListAdmin }) => (
  <Link
    className="
      group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors duration-feedback
      ease-out-soft
      mouse:hover:bg-accent-wash
    "
    params={{ articleId: String(article.id) }}
    to="/articles/$articleId"
  >
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        <span
          className="
            truncate text-body font-medium text-ink transition-colors duration-feedback
            ease-out-soft
            mouse:group-hover:text-accent-solid
          "
        >
          {article.title || '无题草稿'}
        </span>
        <PublishBadge published={article.published} />
      </div>
      <MetaLine className="mt-1">
        <span>{article.wordCount} 字</span>
        <span>{article.category ?? '未分类'}</span>
        <span>{formatDateTime(article.editedAt)}</span>
      </MetaLine>
    </div>
    <ArrowRight
      aria-hidden
      className="
        size-4 shrink-0 text-ink-subtle transition-transform duration-feedback ease-out-soft
        mouse:group-hover:translate-x-0.5 mouse:group-hover:text-accent-solid
      "
    />
  </Link>
);

export const DeskPage = () => {
  const [greeting] = useState(computeGreeting);

  const draftsQuery = useQuery(articlesListOptions({ page: 1, pageSize: 5, status: 'draft' }));
  const draftItems = draftsQuery.data?.items ?? [];
  const needRecentFallback = !draftsQuery.isPending && draftItems.length === 0;
  const recentQuery = useQuery({
    ...articlesListOptions({ page: 1, pageSize: 3, status: 'all' }),
    enabled: needRecentFallback,
  });

  const overviewQuery = useQuery(overviewCountsOptions());
  const overview = overviewQuery.data;

  const hasDrafts = draftItems.length > 0;
  const displayedArticles = hasDrafts ? draftItems : (recentQuery.data?.items ?? []);
  const articlesLoading = draftsQuery.isPending || (needRecentFallback && recentQuery.isPending);
  const pendingItems = (overview?.pending ?? []).filter((item) => item.count > 0);

  return (
    <PageShell scroll="body" width="default">
      <div className="grid gap-8">
        <PageHeader
          actions={
            <Link className={buttonClass({ tone: 'primary' })} to="/articles/new">
              <SquarePen aria-hidden className="size-4" />
              写文章
            </Link>
          }
          description={greeting}
          title="创作书桌"
        />

        {/* 首屏核心：随时落笔的随手记卡片 */}
        <ActivityCaptureCard />

        {/* 继续写作：优先展示最近 5 篇草稿，无草稿时退回最近 3 篇文章 */}
        <section aria-label="继续写作" className="grid gap-3">
          <SectionHeader
            action={
              <Link
                className="
                  inline-flex items-center gap-1 text-caption font-medium text-ink-muted
                  transition-colors duration-feedback ease-out-soft
                  mouse:hover:text-accent-solid
                "
                search={hasDrafts ? { status: 'draft' } : {}}
                to="/articles"
              >
                <span>{hasDrafts ? '全部草稿' : '全部文章'}</span>
                <ArrowRight aria-hidden className="size-3.5" />
              </Link>
            }
            count={hasDrafts ? draftsQuery.data?.total : recentQuery.data?.total}
            title={hasDrafts ? '继续写作' : '最近文章'}
          />

          {articlesLoading ? (
            <RowStack className="revealing">
              {Array.from({ length: 3 }, (_, index) => (
                <div aria-hidden className="grid gap-2 px-5 py-4" key={index}>
                  <Bone className="h-5 w-1/2" />
                  <Bone className="h-3.5 w-1/3" />
                </div>
              ))}
            </RowStack>
          ) : draftsQuery.error ? (
            <AlertBanner
              action={
                <Button onClick={() => void draftsQuery.refetch()} size="sm" tone="outline">
                  重试
                </Button>
              }
            >
              {draftsQuery.error.message}
            </AlertBanner>
          ) : displayedArticles.length === 0 ? (
            <Card
              className="
                flex flex-col items-start justify-between gap-4 p-5
                sm:flex-row sm:items-center
              "
            >
              <div>
                <p className="text-body font-medium text-ink">稿纸还空着</p>
                <p className="mt-0.5 text-caption text-ink-muted">
                  点右侧直接开始写第一篇文章，输入正文会自动保存为草稿
                </p>
              </div>
              <Link className={buttonClass({ size: 'sm', tone: 'primary' })} to="/articles/new">
                <SquarePen aria-hidden className="size-4" />
                写第一篇
              </Link>
            </Card>
          ) : (
            <RowStack className="revealing">
              {displayedArticles.map((article) => (
                <DraftRow article={article} key={article.id} />
              ))}
            </RowStack>
          )}
        </section>

        {/* 花园轻脉搏：仅消费 overviewCountsOptions()，零图表负担 */}
        <section aria-label="花园轻脉搏" className="grid gap-3">
          <SectionHeader title="花园轻脉搏" />

          {overviewQuery.isPending ? (
            <div className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <Bone className="h-9 w-36 rounded-pill" />
                <Bone className="h-9 w-36 rounded-pill" />
              </div>
              <Bone className="h-14 w-full rounded-panel" />
            </div>
          ) : overviewQuery.error ? (
            <AlertBanner
              action={
                <Button onClick={() => void overviewQuery.refetch()} size="sm" tone="outline">
                  重试
                </Button>
              }
            >
              {overviewQuery.error.message}
            </AlertBanner>
          ) : overview ? (
            <div className="grid revealing gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {pendingItems.length === 0 ? (
                  <Badge pill tone="accent">
                    <CheckCircle2 aria-hidden className="size-3.5" />
                    花园整齐，没有待处理项
                  </Badge>
                ) : (
                  pendingItems.map((item) => {
                    const meta = PENDING_META[item.key];
                    return (
                      <Link
                        className={cn(
                          `
                            inline-flex h-9 press items-center gap-2 rounded-pill border px-3.5
                            text-caption font-medium transition-colors duration-feedback
                            ease-out-soft
                          `,
                          meta.tone === 'local'
                            ? `
                              border-local-line bg-local-surface text-local-ink
                              mouse:hover:bg-local-wash
                            `
                            : `
                              border-accent-line bg-accent-wash text-accent-solid
                              mouse:hover:bg-accent-selected
                            `,
                        )}
                        key={item.key}
                        search={meta.search}
                        to={meta.to}
                      >
                        <meta.icon aria-hidden className="size-3.5 shrink-0" />
                        <span className="font-mono font-semibold">{item.count}</span>
                        <span>{meta.label}</span>
                      </Link>
                    );
                  })
                )}
              </div>

              <Card
                className="
                  grid grid-cols-2 divide-y divide-line-subtle
                  sm:grid-cols-5 sm:divide-x sm:divide-y-0
                "
              >
                {(
                  [
                    {
                      icon: FileText,
                      label: '已发文章',
                      to: '/articles',
                      value: overview.counts.articles.published,
                    },
                    {
                      icon: MessageSquareText,
                      label: '动态',
                      to: '/activities',
                      value: overview.counts.activities.total,
                    },
                    {
                      icon: MessagesSquare,
                      label: '评论',
                      to: '/comments',
                      value: overview.counts.comments.total,
                    },
                    {
                      icon: Music2,
                      label: '音乐',
                      to: '/music',
                      value: overview.counts.music.total,
                    },
                    {
                      fullSpanOnMobile: true,
                      icon: Images,
                      label: '资产',
                      to: '/assets',
                      value: overview.counts.assets.total,
                    },
                  ] as const
                ).map((tile) => (
                  <Link
                    className={cn(
                      `
                        flex items-center gap-2.5 px-4 py-3.5 transition-colors duration-feedback
                        ease-out-soft
                        mouse:hover:bg-accent-wash
                      `,
                      'fullSpanOnMobile' in tile &&
                        `
                          col-span-2
                          sm:col-span-1
                        `,
                    )}
                    key={tile.to}
                    to={tile.to}
                  >
                    <tile.icon aria-hidden className="size-4 shrink-0 text-accent-solid" />
                    <span className="min-w-0">
                      <span className="block font-mono text-label font-semibold text-ink">
                        {formatCount(tile.value)}
                      </span>
                      <span className="block text-micro text-ink-subtle">{tile.label}</span>
                    </span>
                  </Link>
                ))}
              </Card>
            </div>
          ) : null}
        </section>
      </div>
    </PageShell>
  );
};
