import { ChevronDownIcon } from 'lucide-react';
import type * as React from 'react';
import { cn } from '@/lib/utils';

export type NativeSelectProps = Omit<React.ComponentProps<'select'>, 'size'> & {
  size?: 'sm' | 'default';
};

export function NativeSelect({ className, size = 'default', ...props }: NativeSelectProps) {
  return (
    <div className={cn('relative w-fit', className)} data-slot="native-select-wrapper">
      <select
        data-slot="native-select"
        data-size={size}
        className="h-9 w-full min-w-0 appearance-none rounded-md border border-input bg-background py-1 pr-8 pl-2.5 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[size=sm]:h-8 dark:bg-input/30"
        {...props}
      />
      <ChevronDownIcon
        className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
}

export function Badge({
  className,
  variant = 'secondary',
  ...props
}: React.ComponentProps<'span'> & { variant?: 'default' | 'secondary' | 'outline' | 'destructive' }) {
  const styles = {
    default: 'bg-primary text-primary-foreground border-transparent',
    secondary: 'bg-secondary text-secondary-foreground border-transparent',
    outline: 'border-border text-foreground bg-transparent',
    destructive: 'bg-destructive/15 text-destructive border-destructive/30',
  }[variant];
  return (
    <span
      data-slot="badge"
      className={cn('inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium', styles, className)}
      {...props}
    />
  );
}

export function Alert({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<'div'> & { variant?: 'default' | 'destructive' }) {
  return (
    <div
      role="alert"
      data-slot="alert"
      className={cn(
        'rounded-lg border px-3.5 py-2.5 text-sm',
        variant === 'destructive'
          ? 'border-destructive/40 bg-destructive/10 text-destructive'
          : 'border-border bg-muted/50 text-foreground',
        className,
      )}
      {...props}
    />
  );
}
