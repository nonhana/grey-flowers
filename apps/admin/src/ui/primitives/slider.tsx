import { Slider as BaseSlider } from '@base-ui/react/slider';

import type { VariantProps } from '@/lib/tv';
import { tv } from '@/lib/tv';

const slider = tv({
  slots: {
    root: 'group relative flex w-full touch-none items-center select-none',
    control: 'flex w-full cursor-pointer items-center',
    track: 'relative w-full rounded-pill bg-line',
    thumb: `
      block rounded-pill bg-accent-solid transition-[opacity,scale] duration-feedback ease-out-soft
      outline-none
      focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-focus
    `,
  },
  variants: {
    variant: {
      bar: {
        control: 'py-2.5',
        track: 'h-1',
        thumb: 'size-3.5 shadow-chip',
      },
      progress: {
        control: 'py-2',
        track: `
          h-0.5 transition-[height] duration-move-feedback ease-out-soft
          group-focus-within:h-1
          group-data-dragging:h-1
          mouse:group-hover:h-1
        `,
        thumb: `
          h-3.5 w-1 opacity-0
          group-focus-within:opacity-100
          group-data-dragging:opacity-100
          mouse:group-hover:opacity-100
        `,
      },
    },
    disabled: {
      true: {
        control: 'cursor-not-allowed opacity-50',
      },
    },
  },
  defaultVariants: {
    disabled: false,
    variant: 'bar',
  },
});

export interface SliderProps extends VariantProps<typeof slider> {
  'aria-label': string;
  className?: string;
  max?: number;
  min?: number;
  onChange?: (value: number) => void;
  onCommit?: (value: number) => void;
  step?: number;
  value: number;
}

export const Slider = ({
  'aria-label': ariaLabel,
  className,
  disabled = false,
  max = 100,
  min = 0,
  onChange,
  onCommit,
  step = 1,
  value,
  variant,
}: SliderProps) => {
  const styles = slider({ disabled, variant });

  return (
    <BaseSlider.Root
      className={styles.root({ className })}
      disabled={disabled}
      max={max}
      min={min}
      onValueChange={(next) => {
        if (typeof next === 'number') onChange?.(next);
      }}
      onValueCommitted={(next) => {
        if (typeof next === 'number') onCommit?.(next);
      }}
      step={step}
      value={value}
    >
      <BaseSlider.Control className={styles.control()}>
        <BaseSlider.Track className={styles.track()}>
          <BaseSlider.Indicator className="h-full rounded-pill bg-accent-focus" />
          <BaseSlider.Thumb aria-label={ariaLabel} className={styles.thumb()} />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  );
};
