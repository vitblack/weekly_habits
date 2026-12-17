import type { ReactNode } from 'react';

export function CardTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-xl font-extrabold">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500">
        {icon}
      </span>
      {children}
    </h2>
  );
}
