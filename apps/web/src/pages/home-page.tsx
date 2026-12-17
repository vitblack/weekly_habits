import { CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <Card className="flex flex-col items-center gap-4 p-8 text-center">
        <CheckCircle2 className="size-12 text-brand-500" aria-hidden />
        <h1 className="text-3xl font-extrabold">Deprinderi</h1>
        <p className="text-ink-soft">Obiceiuri mici, în fiecare zi, pentru toată familia.</p>
        <Button size="lg" className="w-full">
          Începe
        </Button>
      </Card>
    </main>
  );
}
