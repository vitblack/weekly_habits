import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { FormError } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { HabitForm } from '@/habits/habit-form';
import { useHabits } from '@/habits/queries';
import { HABIT_TEMPLATES } from '@/habits/templates';

export function HabitEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: habits, isPending } = useHabits();
  const habit = id ? habits?.find((h) => h.id === id) : undefined;
  const template = HABIT_TEMPLATES[Number(params.get('template'))];

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link
        to="/habits"
        className="flex items-center gap-1 self-start font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> Deprinderi
      </Link>
      <h1 className="text-3xl font-extrabold">{id ? 'Editează deprinderea' : 'Deprindere nouă'}</h1>
      <Card className="p-5 sm:p-7">
        {id && isPending ? (
          <div className="h-64 animate-pulse rounded-xl bg-line/60" />
        ) : id && !habit ? (
          <FormError message="Deprinderea nu a fost găsită." />
        ) : (
          <HabitForm
            habit={habit}
            template={template}
            defaultAssigneeId={params.get('for') ?? undefined}
            onDone={() => navigate('/habits')}
          />
        )}
      </Card>
    </section>
  );
}
