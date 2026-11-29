import { Progress as BaseProgress } from '@base-ui/react/progress';

import type { VariantProps } from '@/lib/tv';
import { cn, tv } from '@/lib/tv';

const progressIndicator = tv({
  base: 'h-full rounded-pill transition-[width] duration-move-state ease-out-soft',
  variants: {
    tone: {
      accent: 'bg-accent-focus',
      local: 'bg-local-icon',
    },
  },
  defaultVariants: {
    tone: 'accent',
  },
});

export interface ProgressBarProps extends VariantProps<typeof progressIndicator> {
  className?: string;
  label?: string;
  max?: number;
  value: number | null;
}

export const ProgressBar = ({ className, label, max = 100, tone, value }: ProgressBarProps) => (
  <BaseProgress.Root className={cn('grid gap-1.5', className)} max={max} value={value}>
    {label ? (
      <div className="flex items-center justify-between gap-2 text-caption text-ink-muted">
        <BaseProgress.Label className="truncate">{label}</BaseProgress.Label>
        <BaseProgress.Value className="font-mono text-caption text-ink-subtle" />
      </div>
    ) : null}
    <BaseProgress.Track className="h-1.5 w-full overflow-hidden rounded-pill bg-line-subtle">
      <BaseProgress.Indicator className={progressIndicator({ tone })} />
    </BaseProgress.Track>
  </BaseProgress.Root>
);
