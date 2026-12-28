import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMe } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { HabitForm } from '@/habits/habit-form';
import { useHabits } from '@/habits/queries';
import { HABIT_TEMPLATES } from '@/habits/templates';
import { useT } from '@/i18n';

export function HabitEditorPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: habits, isPending } = useHabits();
  const habit = id ? habits?.find((h) => h.id === id) : undefined;
  const t = useT();
  const me = useMe();
  const editable = !habit || habit.assigneeIds.every((a) => me.profiles.some((p) => p.id === a));
  const preset = HABIT_TEMPLATES[Number(params.get('template'))];
  const template = preset && { ...preset, title: t.habits.templates[preset.key] };

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link
        to="/habits"
        className="flex items-center gap-1 self-start font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> {t.habits.title}
      </Link>
      <h1 className="text-3xl font-extrabold">{id ? t.habits.editHabit : t.habits.newHabit}</h1>
      <Card className="p-5 sm:p-7">
        {id && isPending ? (
          <div className="h-64 animate-pulse rounded-xl bg-line/60" />
        ) : id && !habit ? (
          <FormError message={t.habits.notFound} />
        ) : !editable ? (
          <FormError message={t.errors.codes.PROFILE_FORBIDDEN} />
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
