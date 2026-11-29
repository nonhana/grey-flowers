import { Combobox as BaseCombobox } from '@base-ui/react/combobox';
import { Check, Plus, X } from 'lucide-react';
import { useRef, useState } from 'react';

import { cn } from '@/lib/tv';

import { FieldLabel } from './field';

export interface MultiComboboxProps {
  allowCreate?: boolean;
  className?: string;
  disabled?: boolean;
  label?: string;
  onChange: (next: Array<string>) => void;
  options: ReadonlyArray<string>;
  placeholder?: string;
  value: ReadonlyArray<string>;
}

/** 多选标签组合框：支持模糊筛选、回车新建条目与胶囊移除 */
export const MultiCombobox = ({
  allowCreate = true,
  className,
  disabled = false,
  label,
  onChange,
  options,
  placeholder = '搜索或回车新建…',
  value,
}: MultiComboboxProps) => {
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const normalizedQuery = query.trim();
  const mergedOptions = [...new Set([...options, ...value])];
  const hasExactMatch = mergedOptions.some(
    (option) => option.toLowerCase() === normalizedQuery.toLowerCase(),
  );
  const canCreate = allowCreate && normalizedQuery.length > 0 && !hasExactMatch;
  const items = canCreate ? [...mergedOptions, normalizedQuery] : mergedOptions;

  return (
    <div className={cn('grid gap-1.5', className)}>
      {label ? <FieldLabel>{label}</FieldLabel> : null}
      <BaseCombobox.Root
        autoHighlight
        disabled={disabled}
        inputValue={query}
        items={items}
        multiple
        onInputValueChange={(nextQuery) => setQuery(nextQuery)}
        onValueChange={(nextValues) => {
          onChange(nextValues);
          setQuery('');
        }}
        value={value}
      >
        <BaseCombobox.Chips
          className="
            flex min-h-11 flex-wrap items-center gap-1.5 rounded-control border border-line
            bg-surface px-2.5 py-1.5 transition-[border-color,box-shadow] duration-feedback
            ease-out-soft
            focus-within:border-accent-focus focus-within:shadow-field-focus
            mouse:hover:border-accent-line
          "
          ref={containerRef}
        >
          {value.map((tag) => (
            <BaseCombobox.Chip
              className="
                inline-flex h-7 items-center gap-1 rounded-pill bg-accent-wash pr-1.5 pl-2.5
                text-caption font-medium text-accent-solid
              "
              key={tag}
            >
              <span>{tag}</span>
              <BaseCombobox.ChipRemove
                aria-label={`移除 ${tag}`}
                className="
                  inline-flex size-4.5 items-center justify-center rounded-pill text-accent-solid
                  transition-colors duration-feedback ease-out-soft
                  mouse:hover:bg-accent-selected mouse:hover:text-accent-solid-hover
                "
              >
                <X aria-hidden className="size-3" />
              </BaseCombobox.ChipRemove>
            </BaseCombobox.Chip>
          ))}
          <BaseCombobox.Input
            aria-label={label ?? placeholder}
            className="
              min-w-24 flex-1 bg-transparent py-0.5 input-text text-ink outline-none
              placeholder:text-ink-subtle
            "
            placeholder={value.length === 0 ? placeholder : ''}
          />
        </BaseCombobox.Chips>

        <BaseCombobox.Portal>
          <BaseCombobox.Positioner anchor={containerRef} className="z-80" sideOffset={6}>
            <BaseCombobox.Popup
              className="
                max-h-60 w-(--anchor-width) origin-(--transform-origin) overflow-y-auto
                rounded-panel border border-line-subtle bg-surface p-1 shadow-float
                transition-[transform,opacity] duration-state ease-out-soft outline-none
                data-ending-style:scale-98 data-ending-style:opacity-0
                data-ending-style:duration-state-out data-ending-style:ease-in-soft
                data-starting-style:scale-98 data-starting-style:opacity-0
              "
            >
              <BaseCombobox.Empty className="px-3 py-2 text-caption text-ink-subtle">
                无匹配项
              </BaseCombobox.Empty>
              <BaseCombobox.List className="grid gap-0.5">
                {(item: string) => {
                  const isCreateItem = canCreate && item === normalizedQuery;
                  return (
                    <BaseCombobox.Item
                      className="
                        flex cursor-pointer items-center justify-between gap-2 rounded-control px-3
                        py-2 text-label text-ink transition-colors duration-feedback ease-out-soft
                        outline-none select-none
                        data-highlighted:bg-accent-wash data-highlighted:text-accent-solid
                        data-selected:font-medium data-selected:text-accent-solid
                      "
                      key={item}
                      value={item}
                    >
                      <span className="flex min-w-0 items-center gap-1.5 truncate">
                        {isCreateItem ? (
                          <>
                            <Plus aria-hidden className="size-3.5 shrink-0 text-accent-text" />
                            <span className="truncate">新建「{item}」</span>
                          </>
                        ) : (
                          item
                        )}
                      </span>
                      <BaseCombobox.ItemIndicator>
                        <Check aria-hidden className="size-4 shrink-0 text-accent-text" />
                      </BaseCombobox.ItemIndicator>
                    </BaseCombobox.Item>
                  );
                }}
              </BaseCombobox.List>
            </BaseCombobox.Popup>
          </BaseCombobox.Positioner>
        </BaseCombobox.Portal>
      </BaseCombobox.Root>
    </div>
  );
};
