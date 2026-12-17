import { cn } from '@/lib/cn';

const sizes = { sm: 'size-8 text-sm', md: 'size-11 text-lg', lg: 'size-20 text-3xl' } as const;

/** A profile's initial on its accent colour. */
export function Avatar({
  name,
  color,
  size = 'md',
  className,
}: {
  name: string;
  color: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-display font-extrabold text-white',
        sizes[size],
        className,
      )}
      style={{ backgroundColor: color }}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
