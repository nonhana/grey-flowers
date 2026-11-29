import { Loader2 } from 'lucide-react';
import type { ComponentProps, MouseEvent, ReactNode } from 'react';

import type { VariantProps } from '@/lib/tv';
import { cn, tv } from '@/lib/tv';

export const buttonClass = tv({
  base: `
    pill-hit inline-flex shrink-0 press items-center justify-center rounded-pill border font-medium
    whitespace-nowrap transition-[background-color,border-color,color,scale,opacity]
    duration-feedback ease-out-soft select-none
    disabled:cursor-not-allowed
    aria-disabled:cursor-not-allowed
  `,
  variants: {
    tone: {
      primary: `
        border-transparent bg-accent-solid text-ink-on-solid
        disabled:bg-surface-muted disabled:text-ink-subtle
        mouse:hover:not-disabled:not-aria-disabled:bg-accent-solid-hover
      `,
      local: `
        border-transparent bg-local-wash text-local-ink
        disabled:opacity-50
        mouse:hover:not-disabled:not-aria-disabled:bg-local-wash-hover
      `,
      outline: `
        border-line bg-surface text-ink-secondary
        disabled:opacity-50
        mouse:hover:not-disabled:not-aria-disabled:border-accent-line
        mouse:hover:not-disabled:not-aria-disabled:bg-accent-wash
        mouse:hover:not-disabled:not-aria-disabled:text-accent-solid
      `,
      ghost: `
        border-transparent bg-transparent text-ink-secondary
        disabled:opacity-50
        mouse:hover:not-disabled:not-aria-disabled:bg-accent-wash
        mouse:hover:not-disabled:not-aria-disabled:text-accent-solid
      `,
      destructive: `
        border-transparent bg-danger-solid text-ink-on-solid
        disabled:bg-surface-muted disabled:text-ink-subtle
        mouse:hover:not-disabled:not-aria-disabled:bg-danger-solid-hover
      `,
    },
    size: {
      sm: `
        h-8 gap-1.5 px-3 text-caption
        [&_svg]:size-3.5
      `,
      md: `
        h-10 gap-2 px-4 text-label
        [&_svg]:size-4
      `,
      lg: `
        h-11 gap-2 px-5 text-label
        [&_svg]:size-4
      `,
    },
    shape: {
      pill: '',
      icon: 'px-0',
    },
  },
  compoundVariants: [
    {
      class: `
        size-8
        [&_svg]:size-4
      `,
      shape: 'icon',
      size: 'sm',
    },
    {
      class: `
        size-11
        md:size-10
        [&_svg]:size-5
      `,
      shape: 'icon',
      size: 'md',
    },
    {
      class: `
        size-11
        [&_svg]:size-5
      `,
      shape: 'icon',
      size: 'lg',
    },
  ],
  defaultVariants: {
    shape: 'pill',
    size: 'md',
    tone: 'outline',
  },
});

type ButtonVariantProps = VariantProps<typeof buttonClass>;

export interface ButtonProps
  extends Omit<ComponentProps<'button'>, 'children'>, Omit<ButtonVariantProps, 'shape'> {
  busy?: boolean;
  children?: ReactNode;
  icon?: ReactNode;
}

export const Button = ({
  busy = false,
  children,
  className,
  disabled,
  icon,
  onClick,
  size,
  tone,
  type = 'button',
  ...rest
}: ButtonProps) => {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (busy || disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      aria-busy={busy ? true : undefined}
      aria-disabled={busy || disabled ? true : undefined}
      className={buttonClass({ className, shape: 'pill', size, tone })}
      disabled={disabled}
      onClick={handleClick}
      type={type}
      {...rest}
    >
      {icon ? (
        <>
          {busy ? <Loader2 aria-hidden className="shrink-0 spin-loop" /> : icon}
          {children}
        </>
      ) : (
        <span className="inline-grid place-items-center">
          <span
            className={cn(
              'col-start-1 row-start-1 inline-flex items-center gap-2',
              busy && 'invisible',
            )}
          >
            {children}
          </span>
          {busy ? (
            <Loader2 aria-hidden className="col-start-1 row-start-1 shrink-0 spin-loop" />
          ) : null}
        </span>
      )}
    </button>
  );
};

export interface IconButtonProps
  extends Omit<ComponentProps<'button'>, 'children'>, Omit<ButtonVariantProps, 'shape'> {
  busy?: boolean;
  children: ReactNode;
  label: string;
}

export const IconButton = ({
  busy = false,
  children,
  className,
  disabled,
  label,
  onClick,
  size,
  tone = 'ghost',
  type = 'button',
  ...rest
}: IconButtonProps) => {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (busy || disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      aria-busy={busy ? true : undefined}
      aria-disabled={busy || disabled ? true : undefined}
      aria-label={label}
      className={buttonClass({ className, shape: 'icon', size, tone })}
      disabled={disabled}
      onClick={handleClick}
      type={type}
      {...rest}
    >
      {busy ? <Loader2 aria-hidden className="shrink-0 spin-loop" /> : children}
    </button>
  );
};

const textButton = tv({
  base: `
    inline-flex h-11 shrink-0 press items-center justify-center gap-1.5 rounded-pill px-3 text-label
    whitespace-nowrap transition-colors duration-feedback ease-out-soft select-none
    disabled:cursor-not-allowed disabled:opacity-50
    aria-disabled:cursor-not-allowed aria-disabled:opacity-50
    md:h-9
    [&_svg]:size-4
  `,
  variants: {
    tone: {
      accent: `
        text-accent-text
        mouse:hover:not-disabled:not-aria-disabled:bg-accent-wash
        mouse:hover:not-disabled:not-aria-disabled:text-accent-solid-hover
      `,
      muted: `
        text-ink-secondary
        mouse:hover:not-disabled:not-aria-disabled:bg-surface-muted
        mouse:hover:not-disabled:not-aria-disabled:text-ink
      `,
      danger: `
        text-danger-ink
        mouse:hover:not-disabled:not-aria-disabled:bg-danger-wash
      `,
    },
    emphasis: {
      true: 'font-semibold',
      false: 'font-medium',
    },
  },
  defaultVariants: {
    emphasis: false,
    tone: 'accent',
  },
});

export interface TextButtonProps extends ComponentProps<'button'>, VariantProps<typeof textButton> {
  busy?: boolean;
}

export const TextButton = ({
  busy = false,
  children,
  className,
  disabled,
  emphasis,
  onClick,
  tone,
  type = 'button',
  ...rest
}: TextButtonProps) => {
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (busy || disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      aria-busy={busy ? true : undefined}
      aria-disabled={busy || disabled ? true : undefined}
      className={textButton({ className, emphasis, tone })}
      disabled={disabled}
      onClick={handleClick}
      type={type}
      {...rest}
    >
      <span className="inline-grid place-items-center">
        <span
          className={cn(
            'col-start-1 row-start-1 inline-flex items-center gap-1.5',
            busy && 'invisible',
          )}
        >
          {children}
        </span>
        {busy ? (
          <Loader2 aria-hidden className="col-start-1 row-start-1 shrink-0 spin-loop" />
        ) : null}
      </span>
    </button>
  );
};
