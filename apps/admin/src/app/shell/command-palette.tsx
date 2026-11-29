import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, FileText, PenLine, Search, SquarePen, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDebounce } from 'use-debounce';

import { articlesListOptions } from '@/app/server-state/modules/articles';
import { cn } from '@/lib/tv';
import type { FileRouteTypes } from '@/routeTree.gen';
import { Dialog } from '@/ui/primitives/dialog';
import { Badge, Bone } from '@/ui/primitives/surface';

import { NAV_SECTIONS } from './console-rail';

interface CommandEntry {
  group: 'actions' | 'articles' | 'routes';
  hint?: string;
  icon: LucideIcon;
  id: string;
  keywords: string;
  label: string;
  published?: boolean;
  to: FileRouteTypes['to'];
  params?: Record<string, string>;
}

const QUICK_ACTIONS: ReadonlyArray<CommandEntry> = [
  {
    group: 'actions',
    hint: '新建空白稿纸',
    icon: SquarePen,
    id: 'action-new-article',
    keywords: '写文章 新建文章 草稿 article new write',
    label: '写新文章',
    to: '/articles/new',
  },
  {
    group: 'actions',
    hint: '发一条短动态',
    icon: PenLine,
    id: 'action-new-activity',
    keywords: '记动态 发动态 随手记 activity new',
    label: '记一条动态',
    to: '/activities/new',
  },
];

const ROUTE_ENTRIES: ReadonlyArray<CommandEntry> = NAV_SECTIONS.flatMap((section) =>
  section.items.map((item) => ({
    group: 'routes' as const,
    icon: item.icon,
    id: `route-${item.path}`,
    keywords: item.keywords,
    label: item.label,
    to: item.path,
  })),
);

export interface CommandPaletteProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export const CommandPalette = ({ onOpenChange, open }: CommandPaletteProps) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [debouncedQuery] = useDebounce(query.trim(), 200);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // 外部系统同步：全局 ⌘K / Ctrl+K 快捷键监听
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpenChange, open]);

  const articlesQuery = useQuery({
    ...articlesListOptions({
      page: 1,
      pageSize: 6,
      q: debouncedQuery || undefined,
      status: 'all',
    }),
    enabled: open && debouncedQuery.length > 0,
  });

  const qLower = query.trim().toLowerCase();
  const matchEntry = (entry: CommandEntry) =>
    !qLower ||
    entry.label.toLowerCase().includes(qLower) ||
    entry.keywords.toLowerCase().includes(qLower) ||
    (entry.hint?.toLowerCase().includes(qLower) ?? false);

  const actionItems = QUICK_ACTIONS.filter(matchEntry);
  const routeItems = ROUTE_ENTRIES.filter(matchEntry);
  const articleItems: Array<CommandEntry> =
    debouncedQuery.length > 0
      ? (articlesQuery.data?.items ?? []).map((article) => ({
          group: 'articles',
          hint: article.to,
          icon: FileText,
          id: `article-${article.id}`,
          keywords: article.title,
          label: article.title,
          params: { articleId: String(article.id) },
          published: article.published,
          to: '/articles/$articleId',
        }))
      : [];

  const flatItems = [...actionItems, ...articleItems, ...routeItems];
  const clampedIndex = flatItems.length === 0 ? 0 : Math.min(activeIndex, flatItems.length - 1);

  const selectEntry = (entry: CommandEntry) => {
    onOpenChange(false);
    setQuery('');
    setActiveIndex(0);
    if (entry.to === '/articles/$articleId' && entry.params?.articleId) {
      void navigate({
        params: { articleId: entry.params.articleId },
        to: '/articles/$articleId',
      });
      return;
    }
    void navigate({ to: entry.to });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);
    if (!nextOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  };

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className="
            fixed inset-0 z-70 bg-scrim backdrop-blur-xs transition-opacity duration-state
            ease-out-soft
            data-ending-style:opacity-0 data-ending-style:duration-state-out
            data-ending-style:ease-in-soft
            data-starting-style:opacity-0
          "
        />
        <Dialog.Viewport className="fixed inset-0 z-70 flex items-start justify-center px-4 pt-[12vh]">
          <Dialog.Popup
            className="
              w-full max-w-150 overflow-hidden rounded-sheet border border-line-subtle bg-surface
              shadow-float transition-[transform,opacity] duration-panel ease-out-soft outline-none
              data-ending-style:translate-y-1 data-ending-style:scale-98 data-ending-style:opacity-0
              data-ending-style:duration-panel-out data-ending-style:ease-in-soft
              data-starting-style:translate-y-2 data-starting-style:scale-98
              data-starting-style:opacity-0
            "
            initialFocus={inputRef}
          >
            <Dialog.Title className="sr-only">全局命令与文章检索</Dialog.Title>
            <div className="flex items-center gap-3 border-b border-line-subtle px-4 py-3">
              <Search aria-hidden className="size-4.5 shrink-0 text-accent-text" />
              <input
                aria-label="搜索文章、跳转页面或执行动作"
                className="
                  w-full bg-transparent input-text text-ink outline-none
                  placeholder:text-ink-subtle
                  [&::-webkit-search-cancel-button]:hidden
                "
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setActiveIndex((i) => (flatItems.length ? (i + 1) % flatItems.length : 0));
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setActiveIndex((i) =>
                      flatItems.length ? (i - 1 + flatItems.length) % flatItems.length : 0,
                    );
                  } else if (
                    event.key === 'Enter' &&
                    !event.nativeEvent.isComposing &&
                    flatItems[clampedIndex]
                  ) {
                    event.preventDefault();
                    selectEntry(flatItems[clampedIndex]);
                  }
                }}
                placeholder="搜索文章标题、跳转页面或快捷新建…"
                ref={inputRef}
                type="search"
                value={query}
              />
              {query ? (
                <button
                  aria-label="清空搜索"
                  className="
                    inline-flex size-7 shrink-0 press items-center justify-center rounded-pill
                    text-ink-subtle transition-colors duration-feedback
                    mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
                  "
                  onClick={() => {
                    setQuery('');
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  type="button"
                >
                  <X aria-hidden className="size-4" />
                </button>
              ) : (
                <kbd
                  className="
                    hidden rounded-badge bg-surface-muted px-1.5 py-0.5 font-mono text-micro
                    text-ink-subtle
                    sm:inline-block
                  "
                >
                  ESC
                </kbd>
              )}
            </div>

            <div className="max-h-[55dvh] overflow-y-auto overscroll-contain p-2">
              {articlesQuery.isFetching && debouncedQuery.length > 0 ? (
                <div className="grid gap-1.5 p-2">
                  <Bone className="h-10 w-full" />
                  <Bone className="h-10 w-4/5" />
                </div>
              ) : null}

              {flatItems.length === 0 && !articlesQuery.isFetching ? (
                <p className="px-4 py-8 text-center text-caption text-ink-subtle">
                  没有匹配到页面或文章
                </p>
              ) : null}

              {(
                [
                  { items: actionItems, title: '快速创作' },
                  { items: articleItems, title: '匹配文章' },
                  { items: routeItems, title: '前往页面' },
                ] as const
              ).map((group) => {
                if (group.items.length === 0) return null;
                return (
                  <div
                    className="
                      mb-2
                      last:mb-0
                    "
                    key={group.title}
                  >
                    <p className="px-3 pt-2 pb-1 text-micro font-medium text-ink-subtle">
                      {group.title}
                    </p>
                    <div className="grid gap-0.5">
                      {group.items.map((entry) => {
                        const idx = flatItems.indexOf(entry);
                        const active = idx === clampedIndex;
                        return (
                          <button
                            className={cn(
                              `
                                flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-left
                                transition-colors duration-feedback ease-out-soft
                              `,
                              active
                                ? 'bg-accent-wash text-accent-solid'
                                : `
                                  text-ink
                                  mouse:hover:bg-accent-wash/60
                                `,
                            )}
                            key={entry.id}
                            onClick={() => selectEntry(entry)}
                            onMouseEnter={() => setActiveIndex(idx)}
                            type="button"
                          >
                            <entry.icon
                              aria-hidden
                              className={cn(
                                'size-4 shrink-0',
                                active ? 'text-accent-solid' : 'text-ink-subtle',
                              )}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-label font-medium">
                                  {entry.label}
                                </span>
                                {entry.published !== undefined ? (
                                  <Badge pill tone={entry.published ? 'accent' : 'neutral'}>
                                    {entry.published ? '已发布' : '草稿'}
                                  </Badge>
                                ) : null}
                              </div>
                              {entry.hint ? (
                                <p className="truncate font-mono text-micro text-ink-subtle">
                                  {entry.hint}
                                </p>
                              ) : null}
                            </div>
                            <ArrowRight
                              aria-hidden
                              className={cn(
                                'size-4 shrink-0 transition-opacity duration-feedback',
                                active ? 'text-accent-text opacity-100' : 'opacity-0',
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
