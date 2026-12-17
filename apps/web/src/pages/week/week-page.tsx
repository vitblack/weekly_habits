import {
  addDays,
  indexLogs,
  isLoggableOn,
  isoWeek,
  isScheduledOn,
  isWithinRange,
  logsOf,
  startOfIsoWeek,
  startOfMonth,
  todayInTimeZone,
  toRule,
  weekDates,
  weekProgress,
  type HabitDto,
  type LogStatus,
} from '@weekly-habits/shared';
import { Check, ChevronLeft, ChevronRight, Minus, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMe } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Toggle } from '@/components/ui/controls';
import { useToast } from '@/components/ui/toast';
import { habitIcon } from '@/habits/icons';
import { useCheckIn, useTracker } from '@/habits/queries';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { weekMonthLabel } from '@weekly-habits/print';
import { useLocale, useT } from '@/i18n';

const GRID = 'grid grid-cols-7 sm:grid-cols-[minmax(0,1fr)_repeat(7,3.5rem)]';

export function WeekPage() {
  const me = useMe();
  const today = todayInTimeZone(me.user.timezone);
  const [params, setParams] = useSearchParams();
  const monday = startOfIsoWeek(params.get('week') ?? today);
  const days = weekDates(monday);
  const children = me.profiles.filter((p) => p.kind === 'CHILD');
  const [profileId, setProfileId] = useState((children[0] ?? me.user).id);
  const profile = me.profiles.find((p) => p.id === profileId) ?? me.user;

  const tracker = useTracker(monday, days[6]!);
  const logs = useMemo(() => indexLogs(tracker.data?.logs ?? []), [tracker.data]);
  const checkIn = useCheckIn();
  const toast = useToast();
  const t = useT();
  const { locale } = useLocale();

  const mine = (tracker.data?.habits ?? []).filter(
    (h) => h.assigneeIds.includes(profile.id) && days.some((d) => isWithinRange(toRule(h), d)),
  );
  const groups: { title: string; habits: HabitDto[] }[] = [
    {
      title: t.tracking.groupDaily,
      habits: mine.filter((h) => h.kind === 'DAILY' || h.kind === 'TIMES_PER_WEEK'),
    },
    { title: t.tracking.groupWeekdays, habits: mine.filter((h) => h.kind === 'WEEKDAYS') },
  ];
  const goals = mine.filter(
    (h) => h.kind === 'MONTHLY_GOAL' && isLoggableOn(toRule(h), startOfMonth(monday)),
  );

  const toggle = (habit: HabitDto, date: string, current: LogStatus | undefined) =>
    checkIn.mutate(
      { habitId: habit.id, userId: profile.id, date, status: current === 'DONE' ? null : 'DONE' },
      { onError: (e) => toast({ message: errorMessage(e) }) },
    );

  const setWeek = (d: string) =>
    setParams(startOfIsoWeek(d) === startOfIsoWeek(today) ? {} : { week: d }, { replace: true });
  const printHref = `/print?week=${monday}&profiles=${profile.id}`;

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">{t.tracking.weekTitle(isoWeek(monday).week)}</h1>
          <p className="text-ink-soft">{weekMonthLabel(monday, locale)}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setWeek(addDays(monday, -7))}
            aria-label={t.tracking.previousWeek}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
          <Button
            variant="secondary"
            onClick={() => setWeek(today)}
            disabled={monday === startOfIsoWeek(today)}
          >
            {t.dates.today}
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => setWeek(addDays(monday, 7))}
            aria-label={t.tracking.nextWeek}
          >
            <ChevronRight className="size-5" aria-hidden />
          </Button>
          <Link
            to={printHref}
            aria-label={t.tracking.print}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-500 px-4 font-bold text-white hover:bg-brand-600"
          >
            <Printer className="size-5" aria-hidden />{' '}
            <span className="hidden sm:inline">{t.tracking.print}</span>
          </Link>
        </div>
      </div>

      {me.profiles.length > 1 && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          role="radiogroup"
          aria-label={t.tracking.person}
        >
          {me.profiles.map((p) => (
            <Toggle
              key={p.id}
              pressed={p.id === profile.id}
              onPressedChange={() => setProfileId(p.id)}
              className="shrink-0 pr-4 pl-1.5"
            >
              <Avatar name={p.name} color={p.accentColor} size="sm" />
              {p.name}
            </Toggle>
          ))}
        </div>
      )}

      <FormError message={tracker.error ? errorMessage(tracker.error) : null} />

      {tracker.isPending ? (
        <div className="h-72 animate-pulse rounded-card bg-line/60" aria-hidden />
      ) : mine.length === 0 ? (
        <Card className="p-8 text-center text-ink-soft">{t.tracking.noHabitsThisWeek}</Card>
      ) : (
        <Card className="overflow-hidden" style={{ ['--accent' as string]: profile.accentColor }}>
          {/* On phones the title gets its own line above the seven boxes. */}
          <div role="table" aria-label={t.tracking.weekOf(profile.name)}>
            <div role="row" className={cn(GRID, 'border-b border-line')}>
              <span role="columnheader" className="hidden sm:block">
                <span className="sr-only">{t.tracking.habitColumn}</span>
              </span>
              {days.map((d, i) => (
                <span
                  key={d}
                  role="columnheader"
                  aria-label={t.tracking.dayLabel(t.dates.weekdaysLong[i]!, Number(d.slice(8)))}
                  className={cn('py-2 text-center', d === today && 'bg-brand-50')}
                >
                  <span
                    className={cn(
                      'block font-display text-sm font-bold',
                      d === today ? 'text-brand-600' : 'text-ink-soft',
                    )}
                  >
                    {t.dates.weekdayLetters[i]}
                  </span>
                  <span className="block text-xs text-ink-muted">{Number(d.slice(8))}</span>
                </span>
              ))}
            </div>
            {groups
              .filter((g) => g.habits.length > 0)
              .map((group) => (
                <div key={group.title} role="rowgroup">
                  <div className="bg-canvas px-3 py-1.5 text-xs font-extrabold tracking-wide text-ink-muted uppercase">
                    {group.title}
                  </div>
                  {group.habits.map((habit) => {
                    const Icon = habitIcon(habit.icon);
                    const history = logsOf(logs, habit.id, profile.id);
                    const progress =
                      habit.kind === 'TIMES_PER_WEEK'
                        ? weekProgress(toRule(habit), history, monday)
                        : null;
                    return (
                      <div key={habit.id} role="row" className={cn(GRID, 'border-t border-line')}>
                        <span
                          role="rowheader"
                          className="col-span-7 flex items-center gap-2 px-3 pt-2 font-semibold sm:col-span-1 sm:py-2"
                        >
                          <Icon className="size-4 shrink-0 text-ink-muted" aria-hidden />
                          <span className="truncate">{habit.title}</span>
                          {progress && (
                            <span className="shrink-0 text-xs text-ink-muted">
                              {progress.done}/{progress.target}
                            </span>
                          )}
                        </span>
                        {days.map((date) => {
                          const due = isScheduledOn(toRule(habit), date);
                          const status = history.get(date);
                          return (
                            <span
                              key={date}
                              role="cell"
                              className={cn(
                                'flex items-center justify-center py-1.5',
                                date === today && 'bg-brand-50/60',
                              )}
                            >
                              {due ? (
                                <CellButton
                                  status={status}
                                  disabled={date > today}
                                  label={t.tracking.cellLabel(
                                    habit.title,
                                    t.dates.weekdaysLong[days.indexOf(date)]!,
                                  )}
                                  onClick={() => toggle(habit, date, status)}
                                />
                              ) : (
                                <span className="text-line-strong" aria-hidden>
                                  ·
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              ))}
          </div>
        </Card>
      )}

      {goals.length > 0 && (
        <Card className="p-4">
          <h2 className="mb-2 text-lg font-extrabold">{t.tracking.monthlyGoals}</h2>
          <ul className="flex flex-col">
            {goals.map((goal) => {
              const first = startOfMonth(monday);
              const status = logsOf(logs, goal.id, profile.id).get(first);
              return (
                <li key={goal.id} className="flex items-center gap-3 py-1.5">
                  <CellButton
                    status={status}
                    label={goal.title}
                    onClick={() => toggle(goal, first, status)}
                  />
                  <span
                    className={cn(
                      'font-semibold',
                      status === 'DONE' && 'text-ink-muted line-through',
                    )}
                  >
                    {goal.title}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </section>
  );
}

function CellButton({
  status,
  disabled,
  label,
  onClick,
}: {
  status: LogStatus | undefined;
  disabled?: boolean;
  label: string;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={status === 'DONE'}
      aria-label={label}
      className={cn(
        'flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 transition-colors disabled:cursor-default disabled:opacity-40',
        status === 'DONE'
          ? 'border-[var(--accent,var(--color-brand-500))] bg-[var(--accent,var(--color-brand-500))] text-white'
          : status === 'SKIPPED'
            ? 'border-line bg-canvas text-ink-muted'
            : 'border-line-strong bg-paper text-transparent hover:border-[var(--accent,var(--color-brand-500))]',
      )}
    >
      {status === 'SKIPPED' ? (
        <Minus className="size-4" aria-hidden />
      ) : (
        <Check className="size-5" strokeWidth={3} aria-hidden />
      )}
    </button>
  );
}
