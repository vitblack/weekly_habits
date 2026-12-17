import {
  addDays,
  countsTowardDay,
  currentStreak,
  indexLogs,
  isLoggableOn,
  isScheduledOn,
  logsOf,
  startOfIsoWeek,
  startOfMonth,
  todayInTimeZone,
  toRule,
  weekdayIndex,
  weekProgress,
  type HabitDto,
  type LogIndex,
  type UserDto,
} from '@weekly-habits/shared';
import { ChevronLeft, ChevronRight, PartyPopper, Plus, Target } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMe } from '@/auth/session';
import { PushPrompt } from '@/notifications/push-prompt';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Toggle } from '@/components/ui/controls';
import { useToast } from '@/components/ui/toast';
import { formatDate } from '@/habits/describe';
import { useCheckIn, useTracker } from '@/habits/queries';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { HabitCard } from './habit-card';
import { useT } from '@/i18n';

/** How far back a day can be filled in from this screen. */
const MAX_DAYS_BACK = 6;
/** History loaded for streaks; the API serves at most 62 days per request. */
const HISTORY_DAYS = 55;

export function TodayPage() {
  const me = useMe();
  const t = useT();
  const today = todayInTimeZone(me.user.timezone);
  const [params, setParams] = useSearchParams();
  const requested = params.get('date');
  const date =
    requested && requested <= today && requested >= addDays(today, -MAX_DAYS_BACK)
      ? requested
      : today;
  const isParent = me.profiles.length > 1;
  const [profileId, setProfileId] = useState<string | null>(null);

  const weekEnd = addDays(startOfIsoWeek(date), 6);
  const tracker = useTracker(addDays(date, -HISTORY_DAYS), weekEnd);
  const logs = useMemo(() => indexLogs(tracker.data?.logs ?? []), [tracker.data]);

  const goTo = (d: string) => setParams(d === today ? {} : { date: d }, { replace: true });
  const profiles = profileId ? me.profiles.filter((p) => p.id === profileId) : me.profiles;
  const sections = profiles
    .map((profile) => ({
      profile,
      habits: (tracker.data?.habits ?? []).filter((h) => h.assigneeIds.includes(profile.id)),
    }))
    .filter((s) => s.habits.length > 0 || !isParent);

  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  const dayTitle =
    date === today
      ? t.dates.today
      : date === addDays(today, -1)
        ? t.dates.yesterday
        : t.dates.weekdaysLong[weekdayIndex(date)];

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">{dayTitle}</h1>
          <p className="text-ink-soft">
            {t.dates.fullDate(
              t.dates.weekdaysLong[weekdayIndex(date)]!,
              d,
              t.dates.months[m - 1]!,
              y,
            )}
          </p>
        </div>
        <div className="flex gap-1">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => goTo(addDays(date, -1))}
            disabled={date <= addDays(today, -MAX_DAYS_BACK)}
            aria-label={t.tracking.previousDay}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={() => goTo(addDays(date, 1))}
            disabled={date >= today}
            aria-label={t.tracking.nextDay}
          >
            <ChevronRight className="size-5" aria-hidden />
          </Button>
        </div>
      </div>

      <PushPrompt />

      {isParent && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label={t.common.showFor}
        >
          <Toggle
            pressed={!profileId}
            onPressedChange={() => setProfileId(null)}
            className="shrink-0 px-4"
          >
            {t.common.all}
          </Toggle>
          {me.profiles.map((p) => (
            <Toggle
              key={p.id}
              pressed={profileId === p.id}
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
        <div className="flex flex-col gap-3" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-card bg-line/60" />
          ))}
        </div>
      ) : sections.length === 0 ? (
        <EmptyState canCreate={me.user.kind === 'ADULT'} />
      ) : (
        sections.map(({ profile, habits }) => (
          <ProfileDay
            key={profile.id}
            profile={profile}
            habits={habits}
            logs={logs}
            date={date}
            today={today}
            showHeader={isParent}
            canCreate={me.user.kind === 'ADULT'}
          />
        ))
      )}
    </section>
  );
}

interface ProfileDayProps {
  profile: UserDto;
  habits: HabitDto[];
  logs: LogIndex;
  date: string;
  today: string;
  showHeader: boolean;
  canCreate: boolean;
}

function ProfileDay({
  profile,
  habits,
  logs,
  date,
  today,
  showHeader,
  canCreate,
}: ProfileDayProps) {
  const checkIn = useCheckIn();
  const toast = useToast();
  const t = useT();
  const accent = profile.accentColor;

  const due = habits.filter((h) => isScheduledOn(toRule(h), date));
  const goals = habits.filter(
    (h) => h.kind === 'MONTHLY_GOAL' && isLoggableOn(toRule(h), startOfMonth(date)),
  );
  const statusOf = (h: HabitDto, on: string) => logsOf(logs, h.id, profile.id).get(on);
  // "Not applicable" days and weekly habits whose target is met don't count.
  const counted = due.filter((h) =>
    countsTowardDay(toRule(h), logsOf(logs, h.id, profile.id), date),
  );
  const doneCount = counted.filter((h) => statusOf(h, date) === 'DONE').length;
  const allDone = counted.length > 0 && doneCount === counted.length;

  const set = (habit: HabitDto, on: string, status: 'DONE' | 'SKIPPED' | null) =>
    checkIn.mutate(
      { habitId: habit.id, userId: profile.id, date: on, status },
      { onError: (e) => toast({ message: errorMessage(e) }) },
    );

  return (
    <div className="flex flex-col gap-3">
      {(showHeader || counted.length > 0) && (
        <div className="flex items-center gap-3">
          {showHeader && <Avatar name={profile.name} color={accent} />}
          <div className="flex-1">
            {showHeader && <h2 className="text-xl font-extrabold">{profile.name}</h2>}
            {counted.length > 0 && (
              <div className="mt-1 flex items-center gap-3">
                <div
                  className="h-2.5 flex-1 overflow-hidden rounded-full bg-line"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={counted.length}
                  aria-valuenow={doneCount}
                  aria-label={t.tracking.progressOf(profile.name, doneCount, counted.length)}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${(doneCount / counted.length) * 100}%`,
                      backgroundColor: allDone ? 'var(--color-success-500)' : accent,
                    }}
                  />
                </div>
                <span className="text-sm font-bold whitespace-nowrap text-ink-soft">
                  {t.tracking.doneOf(doneCount, counted.length)}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {allDone && (
        <div className="flex items-center gap-3 rounded-card bg-success-50 p-4 font-bold text-success-600">
          <PartyPopper className="size-6 shrink-0" aria-hidden />
          {date === today
            ? t.tracking.allDoneToday(profile.name)
            : t.tracking.allDoneOn(formatDate(date, t))}
        </div>
      )}

      {due.length === 0 && goals.length === 0 ? (
        <Card className="p-5 text-center text-ink-soft">{t.tracking.nothingScheduled}</Card>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {due.map((habit) => {
            const rule = toRule(habit);
            const history = logsOf(logs, habit.id, profile.id);
            const status = statusOf(habit, date);
            return (
              <li key={habit.id}>
                <HabitCard
                  habit={habit}
                  status={status}
                  accent={accent}
                  streak={currentStreak(rule, history, date)}
                  week={
                    habit.kind === 'TIMES_PER_WEEK' ? weekProgress(rule, history, date) : undefined
                  }
                  onToggle={() => set(habit, date, status === 'DONE' ? null : 'DONE')}
                  onSkip={() => set(habit, date, status === 'SKIPPED' ? null : 'SKIPPED')}
                />
              </li>
            );
          })}
        </ul>
      )}

      {goals.length > 0 && (
        <div className="mt-1">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold tracking-wide text-ink-soft uppercase">
            <Target className="size-4" aria-hidden /> {t.tracking.monthlyGoals}
          </h3>
          <ul className="flex flex-col gap-2.5">
            {goals.map((goal) => {
              const first = startOfMonth(date);
              const status = statusOf(goal, first);
              return (
                <li key={goal.id}>
                  <HabitCard
                    habit={goal}
                    status={status}
                    accent={accent}
                    streak={0}
                    onToggle={() => set(goal, first, status === 'DONE' ? null : 'DONE')}
                    onSkip={() => undefined}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {canCreate && showHeader && (
        <Link
          to={`/habits/new?for=${profile.id}`}
          className={cn(
            'flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold text-ink-muted hover:bg-paper hover:text-ink',
          )}
        >
          <Plus className="size-4" aria-hidden /> {t.tracking.newHabitFor(profile.name)}
        </Link>
      )}
    </div>
  );
}

function EmptyState({ canCreate }: { canCreate: boolean }) {
  const t = useT();
  return (
    <Card className="flex flex-col items-center gap-4 p-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
        <Target className="size-7" aria-hidden />
      </span>
      <div>
        <h2 className="text-xl font-extrabold">{t.tracking.emptyTitle}</h2>
        <p className="mt-1 text-ink-soft">
          {canCreate ? t.tracking.emptyAdult : t.tracking.emptyChild}
        </p>
      </div>
      {canCreate && (
        <Link
          to="/habits"
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-500 px-5 font-bold text-white hover:bg-brand-600"
        >
          <Plus className="size-5" aria-hidden /> {t.tracking.chooseHabit}
        </Link>
      )}
    </Card>
  );
}
