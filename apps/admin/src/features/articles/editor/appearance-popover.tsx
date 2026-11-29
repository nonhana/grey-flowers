import { Focus, Minus, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/tv';
import { Button, IconButton } from '@/ui/primitives/button';
import { Popover } from '@/ui/primitives/popover';
import { Segmented } from '@/ui/primitives/segmented';
import { Hint } from '@/ui/primitives/tooltip';

export type PaperWidth = '100%' | '680px' | '760px' | '900px';
export type PaperLineHeight = '1.7' | '1.85' | '2.0';

export interface EditorAppearance {
  focusMode: boolean;
  fontSize: number;
  lineHeight: PaperLineHeight;
  paperWidth: PaperWidth;
}

const STORAGE_KEY = 'gf.admin.editor.appearance';

export const DEFAULT_APPEARANCE: EditorAppearance = {
  focusMode: false,
  fontSize: 16,
  lineHeight: '1.85',
  paperWidth: '760px',
};

const WIDTH_OPTIONS: ReadonlyArray<{ label: string; value: PaperWidth }> = [
  { label: '窄稿 680', value: '680px' },
  { label: '标准 760', value: '760px' },
  { label: '宽幅 900', value: '900px' },
  { label: '铺满', value: '100%' },
];

const LINE_HEIGHT_OPTIONS: ReadonlyArray<{ label: string; value: PaperLineHeight }> = [
  { label: '紧凑', value: '1.7' },
  { label: '舒适', value: '1.85' },
  { label: '宽松', value: '2.0' },
];

const isPaperWidth = (val: unknown): val is PaperWidth =>
  val === '680px' || val === '760px' || val === '900px' || val === '100%';

const isLineHeight = (val: unknown): val is PaperLineHeight =>
  val === '1.7' || val === '1.85' || val === '2.0';

const loadAppearance = (): EditorAppearance => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<EditorAppearance>;
    return {
      focusMode: parsed.focusMode === true,
      fontSize:
        typeof parsed.fontSize === 'number'
          ? Math.min(19, Math.max(15, Math.round(parsed.fontSize)))
          : DEFAULT_APPEARANCE.fontSize,
      lineHeight: isLineHeight(parsed.lineHeight)
        ? parsed.lineHeight
        : DEFAULT_APPEARANCE.lineHeight,
      paperWidth: isPaperWidth(parsed.paperWidth)
        ? parsed.paperWidth
        : DEFAULT_APPEARANCE.paperWidth,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
};

const saveAppearance = (value: EditorAppearance) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // 隐私模式下忽略持久化失败
  }
};

export const useEditorAppearance = () => {
  const [prefs, setPrefs] = useState<EditorAppearance>(loadAppearance);

  const update = (patch: Partial<EditorAppearance>) => {
    setPrefs((current) => {
      const next = { ...current, ...patch };
      saveAppearance(next);
      return next;
    });
  };

  const reset = () => {
    saveAppearance(DEFAULT_APPEARANCE);
    setPrefs(DEFAULT_APPEARANCE);
  };

  const isDefault =
    prefs.paperWidth === DEFAULT_APPEARANCE.paperWidth &&
    prefs.fontSize === DEFAULT_APPEARANCE.fontSize &&
    prefs.lineHeight === DEFAULT_APPEARANCE.lineHeight &&
    prefs.focusMode === DEFAULT_APPEARANCE.focusMode;

  return { isDefault, prefs, reset, update };
};

export const AppearancePopover = ({
  isDefault,
  onReset,
  onUpdate,
  prefs,
}: {
  isDefault: boolean;
  onReset: () => void;
  onUpdate: (patch: Partial<EditorAppearance>) => void;
  prefs: EditorAppearance;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
      <Hint label="排版与专注设置" side="bottom">
        <Popover.Trigger
          render={
            <IconButton
              className={cn(open && 'bg-accent-selected text-accent-solid-hover')}
              label="排版与专注设置"
              size="sm"
              tone="ghost"
            >
              <SlidersHorizontal aria-hidden />
            </IconButton>
          }
        />
      </Hint>
      <Popover.Content align="end" className="grid w-78 gap-4 p-4">
        {/* 纸张宽度 */}
        <div className="grid gap-2">
          <span className="text-micro font-medium text-ink-subtle">纸张宽度</span>
          <div className="grid grid-cols-2 gap-1.5">
            {WIDTH_OPTIONS.map((option) => {
              const active = prefs.paperWidth === option.value;
              return (
                <button
                  aria-pressed={active}
                  className={cn(
                    `
                      h-9 press rounded-control border px-2.5 font-mono text-caption font-medium
                      transition-colors duration-feedback ease-out-soft
                    `,
                    active
                      ? 'border-accent-line bg-accent-selected text-accent-solid-hover'
                      : `
                        border-line bg-surface text-ink-secondary
                        mouse:hover:border-accent-line mouse:hover:bg-accent-wash
                      `,
                  )}
                  key={option.value}
                  onClick={() => onUpdate({ paperWidth: option.value })}
                  type="button"
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 字号与行高 */}
        <div className="grid gap-3 rounded-control bg-surface-subtle p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-caption font-medium text-ink-secondary">正文字号</span>
            <div className="flex items-center gap-1.5">
              <IconButton
                disabled={prefs.fontSize <= 15}
                label="减小字号"
                onClick={() => onUpdate({ fontSize: Math.max(15, prefs.fontSize - 1) })}
                size="sm"
                tone="outline"
              >
                <Minus aria-hidden />
              </IconButton>
              <span className="w-11 text-center font-mono text-caption font-medium text-ink">
                {prefs.fontSize}px
              </span>
              <IconButton
                disabled={prefs.fontSize >= 19}
                label="增大字号"
                onClick={() => onUpdate({ fontSize: Math.min(19, prefs.fontSize + 1) })}
                size="sm"
                tone="outline"
              >
                <Plus aria-hidden />
              </IconButton>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
            <span className="text-caption font-medium text-ink-secondary">正文行高</span>
            <Segmented
              aria-label="正文行高"
              onChange={(lineHeight) => onUpdate({ lineHeight })}
              options={LINE_HEIGHT_OPTIONS}
              size="sm"
              value={prefs.lineHeight}
            />
          </div>
        </div>

        {/* 专注模式 */}
        <button
          aria-pressed={prefs.focusMode}
          className={cn(
            `
              flex h-10 press items-center justify-between gap-2 rounded-control border px-3
              text-label font-medium transition-colors duration-feedback ease-out-soft
            `,
            prefs.focusMode
              ? 'border-accent-line bg-accent-selected text-accent-solid-hover'
              : `
                border-line bg-surface text-ink-secondary
                mouse:hover:border-accent-line mouse:hover:bg-accent-wash
              `,
          )}
          onClick={() => onUpdate({ focusMode: !prefs.focusMode })}
          type="button"
        >
          <span className="flex items-center gap-2">
            <Focus aria-hidden className="size-4" />
            <span>专注写作模式</span>
          </span>
          <span className="font-mono text-caption">{prefs.focusMode ? '开' : '关'}</span>
        </button>

        <div className="flex justify-end border-t border-line-subtle pt-3">
          <Button
            disabled={isDefault}
            icon={<RotateCcw aria-hidden />}
            onClick={onReset}
            size="sm"
            tone="outline"
          >
            恢复默认
          </Button>
        </div>
      </Popover.Content>
    </Popover.Root>
  );
};
