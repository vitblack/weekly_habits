import { addDays, percent, type StatsDto } from '@weekly-habits/shared';
import { useState } from 'react';
import { useT, type Messages } from '@/i18n';
import { cn } from '@/lib/cn';

type Week = StatsDto['weeks'][number];

const shortDate = (date: string, t: Messages) => {
  const [, m, d] = date.split('-').map(Number) as [number, number, number];
  return t.dates.dayMonth(d, t.dates.months[m - 1]!.slice(0, 3));
};
const weekRange = (monday: string, t: Messages) =>
  `${shortDate(monday, t)} – ${shortDate(addDays(monday, 6), t)}`;
const describe = (week: Week, current: boolean, t: Messages) => {
  const p = percent(week);
  const value =
    p === null ? t.stats.nothingDue : `${p}% (${t.stats.doneOf(week.done, week.total)})`;
  return `${current ? t.stats.thisWeek : weekRange(week.monday, t)}: ${value}`;
};

/**
 * Share of habits done per week, one column per week. Single series, so no legend:
 * the title says what is plotted. Hover or focus a column for its numbers; the table
 * below carries every value without hovering.
 */
export function WeeklyChart({ weeks }: { weeks: Week[] }) {
  const t = useT();
  const [active, setActive] = useState<number | null>(null);
  const last = weeks.length - 1;
  const shown = active ?? null;

  return (
    <div>
      <div className="relative flex h-48 gap-2 pl-10">
        {/* Gridlines: hairline, recessive. */}
        {[100, 50, 0].map((tick) => (
          <div
            key={tick}
            className="pointer-events-none absolute inset-x-0 flex items-center gap-2"
            style={{ bottom: `${tick}%`, transform: 'translateY(50%)' }}
            aria-hidden
          >
            <span className="w-8 text-right text-xs text-ink-muted tabular-nums">{tick}%</span>
            <span className={cn('h-px flex-1', tick === 0 ? 'bg-line-strong' : 'bg-line')} />
          </div>
        ))}
        {weeks.map((week, i) => {
          const p = percent(week);
          const current = i === last;
          return (
            <button
              key={week.monday}
              type="button"
              className="group relative flex h-full flex-1 cursor-default items-end justify-center outline-none"
              aria-label={describe(week, current, t)}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              {p !== null && (
                <span
                  className={cn(
                    'w-full max-w-6 rounded-t-[4px] bg-success-500 transition-[filter]',
                    current && 'bg-success-500/45',
                    shown === i && 'brightness-110',
                    'group-focus-visible:ring-4 group-focus-visible:ring-brand-100',
                  )}
                  // A sliver for 0% so the week still reads as "scored".
                  style={{ height: p === 0 ? '2px' : `${p}%` }}
                />
              )}
              {shown === i && (
                <span
                  role="tooltip"
                  className="absolute bottom-full left-1/2 z-10 mb-2 w-max max-w-44 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-left text-white shadow-lg"
                >
                  <span className="block text-base font-extrabold">
                    {p === null ? '—' : `${p}%`}
                  </span>
                  <span className="block text-xs text-white/80">
                    {current ? t.stats.thisWeek : weekRange(week.monday, t)}
                    {p !== null && ` · ${t.stats.doneOf(week.done, week.total)}`}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 pl-10" aria-hidden>
        {weeks.map((week, i) => {
          const back = last - i;
          return (
            <span key={week.monday} className="relative h-4 flex-1">
              {/* Every 4th week on phones, every 2nd on wider screens, so labels never collide. */}
              <span
                className={cn(
                  'absolute left-1/2 -translate-x-1/2 text-xs whitespace-nowrap text-ink-muted',
                  back % 2 === 1 && 'hidden',
                  back % 4 === 2 && 'max-sm:hidden',
                )}
              >
                {i === last ? t.stats.now : shortDate(week.monday, t)}
              </span>
            </span>
          );
        })}
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-bold text-brand-600">{t.stats.tableToggle}</summary>
        <table className="mt-3 w-full text-left">
          <thead className="text-ink-soft">
            <tr>
              <th className="py-1 font-bold">{t.stats.tableWeek}</th>
              <th className="py-1 text-right font-bold">{t.stats.tableDone}</th>
              <th className="py-1 text-right font-bold">%</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {weeks.map((week, i) => (
              <tr key={week.monday} className="border-t border-line">
                <td className="py-1.5">
                  {i === last ? t.stats.thisWeek : weekRange(week.monday, t)}
                </td>
                <td className="py-1.5 text-right">
                  {week.total ? t.stats.doneOf(week.done, week.total) : '—'}
                </td>
                <td className="py-1.5 text-right">{percent(week) ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
