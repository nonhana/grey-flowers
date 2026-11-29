import { Field } from '@base-ui/react/field';
import { Form as BaseForm } from '@base-ui/react/form';
import { Input as BaseInput } from '@base-ui/react/input';
import { Search, X } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/tv';

export const controlClass = `
  input-text min-h-11 w-full rounded-control border border-line bg-surface px-3.5 py-2 text-ink
  transition-[border-color,box-shadow,background-color] duration-feedback ease-out-soft outline-none
  placeholder:text-ink-subtle
  mouse:hover:not-disabled:border-accent-line
  focus:border-accent-focus focus:shadow-field-focus
  disabled:cursor-not-allowed disabled:opacity-50
  data-invalid:border-danger-solid data-invalid:focus:shadow-field-error
`;

const labelClass = 'text-caption font-medium text-ink-secondary';
const hintClass = 'text-caption text-ink-subtle';
const errorClass = 'text-caption text-danger-ink';

export const Form = ({ className, ...rest }: ComponentProps<typeof BaseForm>) => (
  <BaseForm className={cn('grid gap-4', className)} {...rest} />
);

export const FieldLabel = ({ children, className, ...rest }: ComponentProps<'span'>) => (
  <span className={cn(labelClass, className)} {...rest}>
    {children}
  </span>
);

export interface TextFieldProps extends Omit<
  ComponentProps<'input'>,
  'className' | 'onChange' | 'value'
> {
  className?: string;
  description?: ReactNode;
  errorMessage?: string;
  inputClassName?: string;
  label: string;
  onChange?: (value: string) => void;
  value?: string;
}

export const TextField = ({
  className,
  description,
  disabled,
  errorMessage,
  inputClassName,
  label,
  name,
  onChange,
  required,
  value,
  ...rest
}: TextFieldProps) => (
  <Field.Root
    className={cn('grid gap-1.5', className)}
    disabled={disabled}
    invalid={errorMessage ? true : undefined}
    name={name}
  >
    <Field.Label className={labelClass}>
      {label}
      {required ? (
        <span aria-hidden className="ml-0.5 text-danger-ink">
          *
        </span>
      ) : null}
    </Field.Label>
    <BaseInput
      className={cn(controlClass, inputClassName)}
      onValueChange={onChange}
      required={required}
      value={value}
      {...rest}
    />
    {description ? (
      <Field.Description className={hintClass}>{description}</Field.Description>
    ) : null}
    {errorMessage ? (
      <Field.Error className={errorClass} match>
        {errorMessage}
      </Field.Error>
    ) : (
      <>
        <Field.Error className={errorClass} match="valueMissing">
          请填写{label}
        </Field.Error>
        <Field.Error className={errorClass} match="typeMismatch">
          请输入有效的{label}
        </Field.Error>
      </>
    )}
  </Field.Root>
);

export interface TextAreaFieldProps extends Omit<
  ComponentProps<'textarea'>,
  'className' | 'onChange' | 'value'
> {
  autoResize?: boolean;
  className?: string;
  description?: ReactNode;
  errorMessage?: string;
  inputClassName?: string;
  label: string;
  onChange?: (value: string) => void;
  value?: string;
}

export const TextAreaField = ({
  autoResize = true,
  className,
  description,
  disabled,
  errorMessage,
  inputClassName,
  label,
  name,
  onChange,
  required,
  rows = 3,
  value,
  ...rest
}: TextAreaFieldProps) => (
  <Field.Root
    className={cn('grid gap-1.5', className)}
    disabled={disabled}
    invalid={errorMessage ? true : undefined}
    name={name}
  >
    <Field.Label className={labelClass}>
      {label}
      {required ? (
        <span aria-hidden className="ml-0.5 text-danger-ink">
          *
        </span>
      ) : null}
    </Field.Label>
    <Field.Control
      render={
        <textarea
          className={cn(
            controlClass,
            'min-h-22 leading-relaxed',
            autoResize ? 'field-auto resize-none' : 'resize-y',
            inputClassName,
          )}
          onChange={(event) => onChange?.(event.target.value)}
          required={required}
          rows={rows}
          value={value}
          {...rest}
        />
      }
    />
    {description ? (
      <Field.Description className={hintClass}>{description}</Field.Description>
    ) : null}
    {errorMessage ? (
      <Field.Error className={errorClass} match>
        {errorMessage}
      </Field.Error>
    ) : (
      <Field.Error className={errorClass} match="valueMissing">
        请填写{label}
      </Field.Error>
    )}
  </Field.Root>
);

export interface SearchFieldProps {
  className?: string;
  label: string;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}

export const SearchField = ({
  className,
  label,
  onChange,
  placeholder = '搜索…',
  value,
}: SearchFieldProps) => (
  <div className={cn('relative flex items-center', className)}>
    <Search aria-hidden className="pointer-events-none absolute left-3.5 size-4 text-ink-subtle" />
    <input
      aria-label={label}
      className="
        h-11 w-full rounded-pill border border-line bg-surface px-10 input-text text-ink
        shadow-ambient transition-[border-color,box-shadow] duration-feedback ease-out-soft
        outline-none
        placeholder:text-ink-subtle
        focus:border-accent-focus focus:shadow-field-focus
        mouse:hover:border-accent-line
        [&::-webkit-search-cancel-button]:hidden
      "
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      type="search"
      value={value}
    />
    {value ? (
      <button
        aria-label="清空搜索"
        className="
          absolute right-1.5 inline-flex size-8 press items-center justify-center rounded-pill
          text-ink-muted transition-colors duration-feedback ease-out-soft
          mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
        "
        onClick={() => onChange('')}
        type="button"
      >
        <X aria-hidden className="size-4" />
      </button>
    ) : null}
  </div>
);
