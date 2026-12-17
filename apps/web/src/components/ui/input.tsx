import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'h-11 w-full rounded-xl border border-line-strong bg-paper px-3.5 text-base text-ink transition-colors placeholder:text-ink-muted',
          'focus:border-brand-500 focus:ring-4 focus:ring-brand-100 focus:outline-none',
          'aria-invalid:border-danger-500 aria-invalid:ring-danger-50',
          className,
        )}
        {...props}
      />
    );
  },
);
