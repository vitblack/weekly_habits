import type { HabitDto, LogStatus } from '@weekly-habits/shared';
import { Check, Flame } from 'lucide-react';
import { habitIcon } from '@/habits/icons';
import { cn } from '@/lib/cn';
import { useT } from '@/i18n';

interface HabitCardProps {
  habit: HabitDto;
  status: LogStatus | undefined;
  streak: number;
  /** For N-times-a-week habits: done / target this week. */
  week?: { done: number; target: number };
  accent: string;
  onToggle(): void;
  onSkip(): void;
}

/** The whole card is one big button: tap to tick, tap again to untick. */
export function HabitCard({
  habit,
  status,
  streak,
  week,
  accent,
  onToggle,
  onSkip,
}: HabitCardProps) {
  const Icon = habitIcon(habit.icon);
  const t = useT();
  const done = status === 'DONE';
  const skipped = status === 'SKIPPED';
  const weekMet = week && week.done >= week.target && !done;

  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 rounded-card border-2 bg-paper p-3 transition-colors sm:p-4',
        done ? 'border-success-500/40 bg-success-50' : 'border-line',
        (skipped || weekMet) && 'opacity-60',
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={done}
        className="absolute inset-0 cursor-pointer rounded-card"
        aria-label={t.tracking.cardLabel(habit.title, done)}
      />
      <span
        className="pointer-events-none flex size-12 shrink-0 items-center justify-center rounded-2xl"
        style={{
          backgroundColor: done ? 'var(--color-success-500)' : `${accent}1a`,
          color: done ? '#fff' : accent,
        }}
      >
        <Icon className="size-6" aria-hidden />
      </span>
      <span className="pointer-events-none min-w-0 flex-1">
        <span className={cn('block font-bold', done && 'text-success-600')}>{habit.title}</span>
        <span className="flex flex-wrap items-center gap-x-3 text-sm text-ink-soft">
          {streak > 1 && (
            <span className="inline-flex items-center gap-1 font-bold text-amber-600">
              <Flame className="size-4" aria-hidden />
              {habit.kind === 'TIMES_PER_WEEK'
                ? t.tracking.streakWeeks(streak)
                : t.tracking.streakDays(streak)}
            </span>
          )}
          {week && <span>{t.tracking.thisWeek(week.done, week.target)}</span>}
          {skipped && <span>{t.tracking.skipped}</span>}
        </span>
      </span>
      {habit.optional && !done && (
        <button
          type="button"
          onClick={onSkip}
          className="relative z-10 h-9 cursor-pointer rounded-lg px-2.5 text-xs font-bold text-ink-soft hover:bg-canvas"
        >
          {skipped ? t.common.undo : t.tracking.skip}
        </button>
      )}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-all',
          done
            ? 'scale-100 border-success-500 bg-success-500 text-white'
            : 'border-line-strong text-transparent group-hover:border-success-500',
        )}
      >
        <Check className="size-6" strokeWidth={3} />
      </span>
    </div>
  );
}
