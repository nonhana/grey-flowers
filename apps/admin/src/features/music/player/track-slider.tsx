import { Slider } from '@/ui/primitives/slider';

export interface TrackSliderProps {
  className?: string;
  label: string;
  maxValue: number;
  onChange: (value: number) => void;
  step?: number;
  value: number;
  variant?: 'bar' | 'progress';
}

export const TrackSlider = ({
  className,
  label,
  maxValue,
  onChange,
  step = 0.1,
  value,
  variant = 'bar',
}: TrackSliderProps) => {
  const safeMax = maxValue > 0 ? maxValue : 1;
  const safeValue = Math.max(0, Math.min(safeMax, value));

  return (
    <Slider
      aria-label={label}
      className={className}
      disabled={maxValue <= 0}
      max={safeMax}
      min={0}
      onChange={(next) => onChange(Math.max(0, Math.min(maxValue, next)))}
      step={step}
      value={safeValue}
      variant={variant}
    />
  );
};
