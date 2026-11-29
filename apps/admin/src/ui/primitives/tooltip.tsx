import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { ComponentProps, ReactElement, ReactNode } from 'react';

export const TooltipProvider = ({ children }: { children: ReactNode }) => (
  <BaseTooltip.Provider closeDelay={0} delay={350}>
    {children}
  </BaseTooltip.Provider>
);

export interface HintProps {
  children: ReactElement;
  disabled?: boolean;
  label: string;
  shortcut?: string;
  side?: ComponentProps<typeof BaseTooltip.Positioner>['side'];
}

/** 语义化悬浮提示：支持向任意元素（含 TanStack Link 与原生按钮）注入触发器 */
export const Hint = ({ children, disabled = false, label, shortcut, side = 'top' }: HintProps) => {
  if (disabled) return children;

  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner className="z-85" side={side} sideOffset={8}>
          <BaseTooltip.Popup
            className="
              flex origin-(--transform-origin) items-center gap-2 rounded-control border
              border-line-subtle bg-surface px-2.5 py-1.5 text-caption font-medium text-ink
              shadow-float transition-[transform,opacity] duration-state ease-out-soft
              data-ending-style:scale-98 data-ending-style:opacity-0
              data-ending-style:duration-state-out data-ending-style:ease-in-soft
              data-starting-style:scale-98 data-starting-style:opacity-0
            "
          >
            <span>{label}</span>
            {shortcut ? (
              <kbd
                className="
                  rounded-badge bg-surface-muted px-1.5 py-0.5 font-mono text-micro font-medium
                  text-ink-muted
                "
              >
                {shortcut}
              </kbd>
            ) : null}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
};
