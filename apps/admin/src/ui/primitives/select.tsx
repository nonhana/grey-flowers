import { Select as BaseSelect } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';

import { cn } from '@/lib/tv';

import { controlClass, FieldLabel } from './field';

const ALL_KEY = '__all__';

export interface SelectFieldProps<T extends string> {
  allowAll?: boolean;
  className?: string;
  disabled?: boolean;
  hideLabel?: boolean;
  label: string;
  onChange: (value: T | undefined) => void;
  optionLabels: Record<string, string>;
  options: ReadonlyArray<T>;
  placeholderLabel?: string;
  value: T | undefined;
}

export const SelectField = <T extends string>({
  allowAll = true,
  className,
  disabled = false,
  hideLabel = false,
  label,
  onChange,
  optionLabels,
  options,
  placeholderLabel = '全部',
  value,
}: SelectFieldProps<T>) => {
  const items: Record<string, string> = allowAll
    ? { [ALL_KEY]: placeholderLabel, ...optionLabels }
    : { ...optionLabels };

  const currentValue = value ?? (allowAll ? ALL_KEY : null);
  const displayLabel =
    value !== undefined
      ? hideLabel
        ? `${label} · ${optionLabels[value] ?? value}`
        : (optionLabels[value] ?? value)
      : placeholderLabel;

  return (
    <div className={cn('grid min-w-0 gap-1.5', className)}>
      {hideLabel ? null : <FieldLabel>{label}</FieldLabel>}
      <BaseSelect.Root
        disabled={disabled}
        items={items}
        onValueChange={(next) => {
          onChange(next === null || next === ALL_KEY ? undefined : (next as T));
        }}
        value={currentValue}
      >
        <BaseSelect.Trigger
          aria-label={label}
          className={cn(
            controlClass,
            `
              flex items-center justify-between gap-2 text-left
              [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-subtle
            `,
          )}
        >
          <span className="truncate text-ink">{displayLabel}</span>
          <BaseSelect.Icon>
            <ChevronDown aria-hidden />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner alignItemWithTrigger={false} className="z-80" sideOffset={6}>
            <BaseSelect.Popup
              className="
                max-h-(--available-height) min-w-(--anchor-width) origin-(--transform-origin)
                overflow-y-auto rounded-panel border border-line-subtle bg-surface p-1 shadow-float
                transition-[transform,opacity] duration-state ease-out-soft outline-none
                data-ending-style:scale-98 data-ending-style:opacity-0
                data-ending-style:duration-state-out data-ending-style:ease-in-soft
                data-starting-style:scale-98 data-starting-style:opacity-0
              "
            >
              <BaseSelect.List className="grid gap-0.5">
                {allowAll ? (
                  <BaseSelect.Item
                    className="
                      flex cursor-pointer items-center justify-between gap-2 rounded-control px-3
                      py-2 text-label text-ink transition-colors duration-feedback ease-out-soft
                      outline-none select-none
                      data-highlighted:bg-accent-wash data-highlighted:text-accent-solid
                      data-selected:font-medium data-selected:text-accent-solid
                    "
                    value={ALL_KEY}
                  >
                    <BaseSelect.ItemText>{placeholderLabel}</BaseSelect.ItemText>
                    <BaseSelect.ItemIndicator>
                      <Check aria-hidden className="size-4 text-accent-text" />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                ) : null}
                {options.map((option) => (
                  <BaseSelect.Item
                    className="
                      flex cursor-pointer items-center justify-between gap-2 rounded-control px-3
                      py-2 text-label text-ink transition-colors duration-feedback ease-out-soft
                      outline-none select-none
                      data-highlighted:bg-accent-wash data-highlighted:text-accent-solid
                      data-selected:font-medium data-selected:text-accent-solid
                    "
                    key={option}
                    value={option}
                  >
                    <BaseSelect.ItemText>{optionLabels[option] ?? option}</BaseSelect.ItemText>
                    <BaseSelect.ItemIndicator>
                      <Check aria-hidden className="size-4 text-accent-text" />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    </div>
  );
};
