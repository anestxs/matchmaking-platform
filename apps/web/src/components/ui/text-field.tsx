import { type ComponentPropsWithRef, type ReactNode, useId } from 'react';
import clsx from 'clsx';

type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'className' | 'id'> & {
  label: string;
  hint?: string;
  error?: string;
  /** Rendered on the same row as the input, e.g. a submit button. */
  trailing?: ReactNode;
};

export function TextField({ label, hint, error, trailing, ...props }: TextFieldProps) {
  const id = useId();
  const message = error ?? hint;
  const messageId = message ? `${id}-message` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
          className={clsx(
            'h-11 min-w-0 flex-1 rounded-xl border bg-background px-3.5 text-sm transition-colors',
            'placeholder:text-muted',
            'focus:ring-2 focus:outline-none',
            error
              ? 'border-danger focus:border-danger focus:ring-danger/30'
              : 'border-border focus:border-brand focus:ring-brand/30',
          )}
          {...props}
        />
        {trailing}
      </div>
      {message ? (
        <p
          id={messageId}
          role={error ? 'alert' : undefined}
          className={clsx('text-xs', error ? 'text-danger' : 'text-muted')}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
