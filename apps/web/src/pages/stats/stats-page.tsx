import { useQuery } from '@tanstack/react-query';
import { addScores, diffDays, percent, ZERO_SCORE, type StatsDto } from '@weekly-habits/shared';
import { Award, Flame } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { useMe } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Toggle } from '@/components/ui/controls';
import { countLabel, formatDate } from '@/habits/describe';
import { habitIcon } from '@/habits/icons';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { WeeklyChart } from './weekly-chart';

const WEEKS = 12;

export function StatsPage() {
  const me = useMe();
  const [params, setParams] = useSearchParams();
  const children = me.profiles.slice(1);
  const profileId =
    me.profiles.find((p) => p.id === params.get('profile'))?.id ??
    (children[0] ?? me.profiles[0]!).id;
  const profile = me.profiles.find((p) => p.id === profileId)!;

  const stats = useQuery({
    queryKey: ['stats', profileId, WEEKS],
    queryFn: () => api<StatsDto>(`/stats?profileId=${profileId}&weeks=${WEEKS}`),
  });

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-5">
      <h1 className="text-3xl font-extrabold">Progres</h1>

      {me.profiles.length > 1 && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label="Arată pentru"
        >
          {me.profiles.map((p) => (
            <Toggle
              key={p.id}
              pressed={p.id === profileId}
              onPressedChange={() => setParams({ profile: p.id }, { replace: true })}
              className="shrink-0 pr-4 pl-1.5"
            >
              <Avatar name={p.name} color={p.accentColor} size="sm" />
              {p.name}
            </Toggle>
          ))}
        </div>
      )}

      <FormError message={stats.error ? errorMessage(stats.error) : null} />

      {stats.isPending ? (
        <div className="flex flex-col gap-3" aria-hidden>
          <div className="h-24 animate-pulse rounded-card bg-line/60" />
          <div className="h-64 animate-pulse rounded-card bg-line/60" />
        </div>
      ) : stats.data ? (
        // Refetching keeps the previous render, dimmed, instead of flashing a skeleton.
        <div className={stats.isFetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <StatsBody stats={stats.data} name={profile.name} />
        </div>
      ) : null}
    </section>
  );
}

function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <span className="text-sm font-bold text-ink-soft">{label}</span>
      <span className="font-sans text-3xl font-extrabold">{value}</span>
      {note && <span className="text-xs text-ink-muted">{note}</span>}
    </Card>
  );
}

function StatsBody({ stats, name }: { stats: StatsDto; name: string }) {
  const thisWeek = stats.weeks.at(-1) ?? ZERO_SCORE;
  const recent = stats.weeks.slice(-4).reduce(addScores, ZERO_SCORE);
  const show = (score: { done: number; total: number }) => {
    const p = percent(score);
    return p === null ? '—' : `${p}%`;
  };
  const nothingYet = stats.weeks.every((w) => !w.total) && !stats.established.length;

  if (nothingYet) {
    return (
      <Card className="p-6 text-center text-ink-soft">
        Încă nu sunt date pentru {name}. Progresul apare după primele bifări.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Săptămâna aceasta" value={show(thisWeek)} note="în curs" />
        <StatTile label="Ultimele 4 săptămâni" value={show(recent)} />
        <StatTile label="Bifări în total" value={stats.totalDone.toLocaleString('ro-RO')} />
        <StatTile label="Deprinderi formate" value={String(stats.established.length)} />
      </div>

      <Card className="p-5">
        <h2 className="text-lg font-extrabold">Cât s-a făcut în fiecare săptămână</h2>
        <p className="mb-5 text-sm text-ink-soft">
          Ultimele {stats.weeks.length} săptămâni. Coloana deschisă e săptămâna în curs.
        </p>
        <WeeklyChart weeks={stats.weeks} />
      </Card>

      {stats.habits.length > 0 && (
        <Card className="p-5">
          <h2 className="text-lg font-extrabold">Pe deprinderi</h2>
          <p className="mb-4 text-sm text-ink-soft">Ultimele 4 săptămâni.</p>
          <ul className="flex flex-col gap-4">
            {[...stats.habits]
              .sort((a, b) => (percent(b) ?? 0) - (percent(a) ?? 0))
              .map((habit) => {
                const Icon = habitIcon(habit.icon);
                const p = percent(habit) ?? 0;
                return (
                  <li key={habit.id} className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-soft">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate font-bold">{habit.title}</span>
                        <span className="shrink-0 font-extrabold tabular-nums">{p}%</span>
                      </div>
                      <div
                        className="mt-1.5 h-2 overflow-hidden rounded-full bg-success-50"
                        role="meter"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={p}
                        aria-label={`${habit.title}: ${habit.done} din ${habit.total}`}
                      >
                        <div
                          className="h-full rounded-full bg-success-500"
                          style={{ width: `${p}%` }}
                        />
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-ink-muted">
                        <span>
                          {habit.done} din {habit.total}
                        </span>
                        {habit.streak > 1 && (
                          <span className="flex items-center gap-1 font-bold text-amber-700">
                            <Flame className="size-3.5" aria-hidden />
                            {habit.kind === 'TIMES_PER_WEEK'
                              ? countLabel(habit.streak, 'săptămână', 'săptămâni')
                              : countLabel(habit.streak, 'zi', 'zile')}{' '}
                            la rând
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
          </ul>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="text-lg font-extrabold">Deprinderi formate</h2>
        {stats.established.length === 0 ? (
          <p className="mt-1 text-sm text-ink-soft">
            Când o deprindere devine obișnuință, marcheaz-o „formată” din lista de deprinderi. Va
            apărea aici.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {stats.established.map((habit) => {
              const Icon = habitIcon(habit.icon);
              const days = diffDays(habit.startDate, habit.endedOn);
              return (
                <li
                  key={habit.id}
                  className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3"
                >
                  <span className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-paper text-amber-700">
                    <Icon className="size-6" aria-hidden />
                    <Award
                      className="absolute -right-1.5 -bottom-1.5 size-5 rounded-full bg-amber-500 p-0.5 text-white"
                      aria-hidden
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold">{habit.title}</p>
                    <p className="text-sm text-ink-soft">
                      Formată pe {formatDate(habit.endedOn)}
                      {days > 0 && ` · după ${countLabel(days, 'zi', 'zile')}`}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
