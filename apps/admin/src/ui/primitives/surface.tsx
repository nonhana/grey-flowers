import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Info,
  OctagonAlert,
  Sparkles,
} from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import type { VariantProps } from '@/lib/tv';
import { cn, tv } from '@/lib/tv';

import { IconButton } from './button';

const pageShell = tv({
  slots: {
    viewport: `
      size-full min-h-0
      md:px-18
      xl:px-55
    `,
    inner: `
      mx-auto flex min-h-0 w-full flex-col px-4
      pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.5rem))]
      md:p-8
    `,
  },
  variants: {
    scroll: {
      body: {
        viewport: `
          overflow-y-auto overscroll-contain
          md:gutter-both
        `,
        inner: 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]',
      },
      child: {
        viewport: 'overflow-hidden',
        inner: 'h-full overflow-hidden pb-[calc(5rem+env(safe-area-inset-bottom))]',
      },
    },
    width: {
      narrow: { inner: 'max-w-2xl' },
      default: { inner: 'max-w-4xl' },
      wide: { inner: 'max-w-6xl' },
    },
  },
  defaultVariants: {
    scroll: 'body',
    width: 'default',
  },
});

export interface PageShellProps extends VariantProps<typeof pageShell> {
  children: ReactNode;
  className?: string;
}

export const PageShell = ({ children, className, scroll, width }: PageShellProps) => {
  const styles = pageShell({ scroll, width });

  return (
    <div className={styles.viewport()}>
      <div className={styles.inner({ className })}>{children}</div>
    </div>
  );
};

export interface PageHeaderProps {
  actions?: ReactNode;
  count?: number;
  description?: string;
  leading?: ReactNode;
  title: string;
}

/** 统一页头：桌面左右单行对齐，手机端自然换行 */
export const PageHeader = ({ actions, count, description, leading, title }: PageHeaderProps) => (
  <header
    className="
      flex flex-col gap-3
      md:flex-row md:items-center md:justify-between md:gap-4
    "
  >
    <div className="flex min-w-0 items-center gap-2">
      {leading ? <div className="-ml-2 shrink-0">{leading}</div> : null}
      <div className="min-w-0">
        <div className="flex items-baseline gap-2.5">
          <h1
            className="
              truncate text-headline-sm font-semibold text-ink
              md:text-headline
            "
          >
            {title}
          </h1>
          {count !== undefined ? (
            <span className="shrink-0 font-mono text-caption text-ink-subtle">{count}</span>
          ) : null}
        </div>
        {description ? <p className="mt-1 text-caption text-ink-muted">{description}</p> : null}
      </div>
    </div>
    {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
);

export const Card = ({ children, className, ...rest }: ComponentProps<'section'>) => (
  <section className={cn('rounded-panel bg-surface shadow-ambient', className)} {...rest}>
    {children}
  </section>
);

export const RowStack = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div
    className={cn(
      'divide-y divide-line-subtle overflow-hidden rounded-panel bg-surface shadow-ambient',
      className,
    )}
  >
    {children}
  </div>
);

export const SectionHeader = ({
  action,
  className,
  count,
  title,
}: {
  action?: ReactNode;
  className?: string;
  count?: number;
  title: string;
}) => (
  <div className={cn('flex items-center justify-between gap-3', className)}>
    <div className="flex min-w-0 items-baseline gap-2">
      <h2 className="truncate text-title-sm font-semibold text-ink">{title}</h2>
      {count !== undefined ? (
        <span className="shrink-0 font-mono text-caption text-ink-subtle">{count}</span>
      ) : null}
    </div>
    {action ? <div className="shrink-0">{action}</div> : null}
  </div>
);

export const MetaLine = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div
    className={cn(
      'flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-caption text-ink-subtle',
      className,
    )}
  >
    {children}
  </div>
);

const badge = tv({
  base: `
    inline-flex shrink-0 items-center gap-1 rounded-badge px-2 py-0.5 text-micro font-medium
    whitespace-nowrap
  `,
  variants: {
    tone: {
      neutral: 'bg-surface-muted text-ink-secondary',
      accent: 'bg-accent-wash text-accent-solid',
      local: 'bg-local-wash text-local-ink',
      warn: 'bg-warn-wash text-warn-ink',
      danger: 'bg-danger-wash text-danger-ink',
    },
    pill: {
      true: 'rounded-pill px-2.5',
      false: '',
    },
  },
  defaultVariants: {
    pill: false,
    tone: 'neutral',
  },
});

export interface BadgeProps extends VariantProps<typeof badge> {
  children: ReactNode;
  className?: string;
}

export const Badge = ({ children, className, pill, tone }: BadgeProps) => (
  <span className={badge({ className, pill, tone })}>{children}</span>
);

export const PublishBadge = ({ published }: { published: boolean }) => (
  <Badge pill tone={published ? 'accent' : 'neutral'}>
    <span
      aria-hidden
      className={cn('size-1.5 rounded-pill', published ? 'bg-accent-focus' : 'bg-ink-subtle')}
    />
    {published ? '已发布' : '草稿'}
  </Badge>
);

const alertBanner = tv({
  base: 'flex items-start gap-2.5 rounded-control border px-3.5 py-2.5 text-label',
  variants: {
    tone: {
      accent: 'border-accent-line bg-accent-wash text-accent-solid',
      local: 'border-local-line bg-local-surface text-local-ink',
      warn: 'border-warn-line bg-warn-wash text-warn-ink',
      danger: 'border-danger-line bg-danger-wash text-danger-ink',
    },
  },
  defaultVariants: {
    tone: 'danger',
  },
});

type AlertBannerTone = NonNullable<VariantProps<typeof alertBanner>['tone']>;

const ALERT_BANNER_ICON: Record<AlertBannerTone, LucideIcon> = {
  accent: Info,
  danger: OctagonAlert,
  local: Sparkles,
  warn: AlertTriangle,
};

export const AlertBanner = ({
  action,
  children,
  className,
  tone = 'danger',
}: {
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: AlertBannerTone;
}) => {
  const Icon = ALERT_BANNER_ICON[tone];

  return (
    <div className={alertBanner({ className, tone })} role="alert">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
};

const stateBlock = tv({
  slots: {
    root: 'grid justify-items-center rounded-panel bg-surface px-6 py-12 text-center shadow-ambient',
    icon: `
      grid size-12 place-items-center rounded-pill
      [&_svg]:size-5
    `,
  },
  variants: {
    tone: {
      empty: {
        icon: 'bg-accent-wash text-accent-solid',
      },
      error: {
        icon: 'bg-danger-wash text-danger-ink',
      },
    },
  },
  defaultVariants: {
    tone: 'empty',
  },
});

export interface StateBlockProps extends VariantProps<typeof stateBlock> {
  action?: ReactNode;
  className?: string;
  description?: ReactNode;
  icon?: ReactNode;
  title: string;
}

/** 空状态与出错状态块：单圆图标 + title-sm + 可选说明 + 至多一个主动作；加载态须改用 Bone */
export const StateBlock = ({
  action,
  className,
  description,
  icon,
  title,
  tone = 'empty',
}: StateBlockProps) => {
  const styles = stateBlock({ tone });

  return (
    <div className={styles.root({ className })}>
      <span aria-hidden className={styles.icon()}>
        {icon ?? (tone === 'error' ? <OctagonAlert aria-hidden /> : <Info aria-hidden />)}
      </span>
      <p className="mt-3.5 text-title-sm font-semibold text-ink">{title}</p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-body text-ink-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
};

export const Bone = ({ className }: { className?: string }) => (
  <span aria-hidden className={cn('bone rounded-control', className)} />
);

const pageButton = tv({
  base: `
    inline-flex h-8 min-w-8 press items-center justify-center rounded-pill font-mono text-caption
    transition-colors duration-feedback ease-out-soft
    disabled:cursor-not-allowed disabled:opacity-45
  `,
  variants: {
    active: {
      true: 'bg-accent-selected font-semibold text-accent-solid-hover',
      false: `
        bg-surface text-ink-muted shadow-ambient
        mouse:hover:not-disabled:bg-accent-wash mouse:hover:not-disabled:text-accent-solid
      `,
    },
  },
  defaultVariants: {
    active: false,
  },
});

const buildPageItems = (
  totalPages: number,
  page: number,
  siblings: number,
): Array<number | 'gap-l' | 'gap-r'> => {
  const current = Math.min(totalPages, Math.max(1, page));
  if (totalPages <= siblings * 2 + 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const start = Math.max(2, current - siblings);
  const end = Math.min(totalPages - 1, current + siblings);
  const items: Array<number | 'gap-l' | 'gap-r'> = [1];
  if (start > 2) items.push('gap-l');
  for (let p = start; p <= end; p += 1) items.push(p);
  if (end < totalPages - 1) items.push('gap-r');
  items.push(totalPages);
  return items;
};

export interface PaginatorProps {
  className?: string;
  isBusy?: boolean;
  onChange: (page: number) => void;
  page: number;
  siblings?: number;
  total?: number;
  totalPages: number;
  unit?: string;
}

export const Paginator = ({
  className,
  isBusy = false,
  onChange,
  page,
  siblings = 1,
  total,
  totalPages,
  unit = '条',
}: PaginatorProps) => {
  if (totalPages <= 1) return null;

  const current = Math.min(totalPages, Math.max(1, page));
  const items = buildPageItems(totalPages, current, siblings);

  return (
    <nav
      aria-label="分页"
      className={cn(
        `
          flex flex-col items-stretch gap-2
          md:flex-row md:items-center md:gap-3
        `,
        className,
      )}
    >
      {total !== undefined ? (
        <span className="font-mono text-caption text-ink-subtle">
          共 {total} {unit} · 第 {current} / {totalPages} 页
        </span>
      ) : null}
      <div
        className="
          flex items-center justify-center gap-1
          md:ml-auto
        "
      >
        <IconButton
          disabled={isBusy || current <= 1}
          label="上一页"
          onClick={() => onChange(current - 1)}
          size="sm"
          tone="outline"
        >
          <ChevronLeft aria-hidden />
        </IconButton>
        {items.map((item) =>
          item === 'gap-l' || item === 'gap-r' ? (
            <span
              aria-hidden
              className="h-8 w-5 text-center font-mono text-caption/8 text-ink-subtle select-none"
              key={item}
            >
              …
            </span>
          ) : (
            <button
              aria-current={item === current ? 'page' : undefined}
              aria-label={`第 ${item} 页`}
              className={pageButton({ active: item === current })}
              disabled={isBusy}
              key={item}
              onClick={() => onChange(item)}
              type="button"
            >
              {item}
            </button>
          ),
        )}
        <IconButton
          disabled={isBusy || current >= totalPages}
          label="下一页"
          onClick={() => onChange(current + 1)}
          size="sm"
          tone="outline"
        >
          <ChevronRight aria-hidden />
        </IconButton>
      </div>
    </nav>
  );
};
