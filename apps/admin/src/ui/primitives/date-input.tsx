import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/tv';

import { IconButton, TextButton } from './button';
import { controlClass, FieldLabel } from './field';
import { Popover } from './popover';

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'] as const;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad2 = (n: number) => String(n).padStart(2, '0');

const formatIso = (year: number, monthIndex: number, day: number) =>
  `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;

const parseIso = (
  value: string | undefined,
): { year: number; month: number; day: number } | null => {
  if (!value) return null;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const probe = new Date(year, month, day);
  if (probe.getFullYear() !== year || probe.getMonth() !== month || probe.getDate() !== day) {
    return null;
  }
  return { year, month, day };
};

interface CalendarCell {
  day: number;
  inMonth: boolean;
  iso: string;
}

const buildMonthGrid = (year: number, month: number): Array<CalendarCell> => {
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();
  const cells: Array<CalendarCell> = [];

  for (let i = firstDayOfWeek - 1; i >= 0; i -= 1) {
    const prevDate = new Date(year, month - 1, prevMonthDays - i);
    cells.push({
      day: prevDate.getDate(),
      inMonth: false,
      iso: formatIso(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ day, inMonth: true, iso: formatIso(year, month, day) });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= remaining; day += 1) {
    const nextDate = new Date(year, month + 1, day);
    cells.push({
      day: nextDate.getDate(),
      inMonth: false,
      iso: formatIso(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
    });
  }

  return cells;
};

export interface DateInputProps {
  className?: string;
  hideLabel?: boolean;
  label: string;
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  value: string | undefined;
}

/** 轻巧月历日期选择器（纯原生 Date 计算，无第三方日期库依赖） */
export const DateInput = ({
  className,
  hideLabel = false,
  label,
  onChange,
  placeholder = '选择日期',
  value,
}: DateInputProps) => {
  const [todayState, setTodayState] = useState(() => {
    const now = new Date();
    return {
      iso: formatIso(now.getFullYear(), now.getMonth(), now.getDate()),
      month: now.getMonth(),
      year: now.getFullYear(),
    };
  });
  const parsed = parseIso(value);

  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() => ({
    month: parsed?.month ?? todayState.month,
    year: parsed?.year ?? todayState.year,
  }));

  const cells = buildMonthGrid(cursor.year, cursor.month);

  const shiftMonth = (delta: number) => {
    setCursor((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { month: next.getMonth(), year: next.getFullYear() };
    });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      const now = new Date();
      const nextToday = {
        iso: formatIso(now.getFullYear(), now.getMonth(), now.getDate()),
        month: now.getMonth(),
        year: now.getFullYear(),
      };
      setTodayState(nextToday);
      const target = parseIso(value);
      setCursor({
        month: target?.month ?? nextToday.month,
        year: target?.year ?? nextToday.year,
      });
    }
  };

  const todayIso = todayState.iso;

  return (
    <div className={cn('grid min-w-0 gap-1.5', className)}>
      {hideLabel ? null : <FieldLabel>{label}</FieldLabel>}
      <Popover.Root onOpenChange={handleOpenChange} open={open}>
        <div className="relative flex items-center">
          <Popover.Trigger
            aria-label={label}
            className={cn(
              controlClass,
              'flex items-center justify-between gap-2 text-left',
              value ? 'pr-9 font-mono text-label text-ink' : 'text-ink-subtle',
            )}
          >
            <span className="truncate">{value ?? placeholder}</span>
            {value ? null : <Calendar aria-hidden className="size-4 shrink-0 text-ink-subtle" />}
          </Popover.Trigger>
          {value ? (
            <button
              aria-label={`清空${label}`}
              className="
                absolute right-1.5 inline-flex size-7 press items-center justify-center rounded-pill
                text-ink-muted transition-colors duration-feedback ease-out-soft
                mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
              "
              onClick={() => onChange(undefined)}
              type="button"
            >
              <X aria-hidden className="size-3.5" />
            </button>
          ) : null}
        </div>
        <Popover.Content align="start" className="w-72 p-3">
          <div className="mb-2.5 flex items-center justify-between">
            <IconButton label="上个月" onClick={() => shiftMonth(-1)} size="sm" tone="ghost">
              <ChevronLeft aria-hidden />
            </IconButton>
            <span className="font-mono text-label font-semibold text-ink">
              {cursor.year} 年 {cursor.month + 1} 月
            </span>
            <IconButton label="下个月" onClick={() => shiftMonth(1)} size="sm" tone="ghost">
              <ChevronRight aria-hidden />
            </IconButton>
          </div>

          <div className="mb-1 grid grid-cols-7 text-center">
            {WEEKDAYS.map((day) => (
              <span className="py-1 text-micro font-medium text-ink-subtle" key={day}>
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((cell) => {
              const selected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  aria-current={isToday ? 'date' : undefined}
                  aria-pressed={selected}
                  className={cn(
                    `
                      inline-flex size-9 press items-center justify-center rounded-pill font-mono
                      text-caption transition-colors duration-feedback ease-out-soft
                    `,
                    selected
                      ? 'bg-accent-solid font-semibold text-ink-on-solid'
                      : isToday
                        ? `
                          bg-accent-wash font-semibold text-accent-solid
                          mouse:hover:bg-accent-selected
                        `
                        : cell.inMonth
                          ? `
                            text-ink
                            mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
                          `
                          : `
                            text-ink-subtle opacity-50
                            mouse:hover:bg-surface-muted
                          `,
                  )}
                  key={cell.iso}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                  type="button"
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-line-subtle pt-2">
            <TextButton
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
              tone="accent"
            >
              今天
            </TextButton>
            {value ? (
              <TextButton
                onClick={() => {
                  onChange(undefined);
                  setOpen(false);
                }}
                tone="muted"
              >
                清除
              </TextButton>
            ) : null}
          </div>
        </Popover.Content>
      </Popover.Root>
    </div>
  );
};
