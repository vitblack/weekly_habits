import { CircleAlert } from 'lucide-react';

export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl bg-danger-50 px-3.5 py-3 text-sm font-semibold text-danger-500"
    >
      <CircleAlert className="mt-px size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}
