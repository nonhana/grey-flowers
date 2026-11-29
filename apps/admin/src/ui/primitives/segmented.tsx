import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import type { ReactNode } from 'react';

import type { VariantProps } from '@/lib/tv';
import { tv } from '@/lib/tv';

const segmented = tv({
  slots: {
    root: 'inline-flex',
    list: 'relative inline-flex items-center rounded-pill border border-line-subtle bg-ground p-1',
    tab: `
      relative z-1 inline-flex h-full items-center justify-center gap-1.5 rounded-pill font-medium
      whitespace-nowrap text-ink-muted transition-colors duration-state ease-out-soft
      disabled:cursor-not-allowed disabled:opacity-50
      data-active:font-semibold data-active:text-accent-solid-hover
      mouse:hover:not-disabled:text-ink
    `,
  },
  variants: {
    size: {
      sm: {
        list: 'h-9',
        tab: 'px-3 text-caption',
      },
      md: {
        list: 'h-10',
        tab: 'px-3.5 text-label',
      },
    },
  },
  defaultVariants: {
    size: 'md',
  },
});

export interface SegmentedOption<T extends string> {
  count?: number;
  disabled?: boolean;
  label: ReactNode;
  value: T;
}

export interface SegmentedProps<T extends string> extends VariantProps<typeof segmented> {
  'aria-label': string;
  className?: string;
  onChange: (value: T) => void;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
}

export const Segmented = <T extends string>({
  'aria-label': ariaLabel,
  className,
  onChange,
  options,
  size,
  value,
}: SegmentedProps<T>) => {
  const styles = segmented({ size });

  return (
    <BaseTabs.Root
      className={styles.root({ className })}
      onValueChange={(next) => {
        if (typeof next === 'string') onChange(next as T);
      }}
      value={value}
    >
      <BaseTabs.List aria-label={ariaLabel} className={styles.list()}>
        <BaseTabs.Indicator
          className="
            pointer-events-none absolute inset-y-1 left-0 w-(--active-tab-width)
            translate-x-(--active-tab-left) rounded-pill bg-accent-selected
            transition-[translate,width] duration-move-panel ease-out-soft
          "
        />
        {options.map((option) => (
          <BaseTabs.Tab
            className={styles.tab()}
            disabled={option.disabled}
            key={option.value}
            value={option.value}
          >
            <span>{option.label}</span>
            {option.count !== undefined ? (
              <span className="font-mono text-micro opacity-75">{option.count}</span>
            ) : null}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
    </BaseTabs.Root>
  );
};
