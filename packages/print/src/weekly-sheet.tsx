import {
  addDays,
  isLoggableOn,
  isoWeek,
  isScheduledOn,
  isWithinRange,
  logsOf,
  startOfMonth,
  toRule,
  weekDates,
  type HabitDto,
  type LocalDate,
  type LogIndex,
  type LogStatus,
  type UserDto,
} from '@weekly-habits/shared';
import type { CSSProperties } from 'react';

export type SheetLocale = 'ro' | 'en';

const LABELS = {
  ro: {
    months: [
      'Ianuarie',
      'Februarie',
      'Martie',
      'Aprilie',
      'Mai',
      'Iunie',
      'Iulie',
      'August',
      'Septembrie',
      'Octombrie',
      'Noiembrie',
      'Decembrie',
    ],
    monthsShort: [
      'ian.',
      'feb.',
      'mar.',
      'apr.',
      'mai',
      'iun.',
      'iul.',
      'aug.',
      'sep.',
      'oct.',
      'nov.',
      'dec.',
    ],
    weekdays: ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'],
    weekdayLetters: ['L', 'M', 'M', 'J', 'V', 'S', 'D'],
    dayMonth: (day: number, month: string) => `${day} ${month}`,
    eyebrow: 'Calendar săptămânal',
    title: 'Sarcinile mele ale săptămânii',
    month: 'Luna',
    week: 'Săptămâna',
    weekNumber: (n: number) => `nr. ${n}`,
    age: (n: number) => `${n} ani`,
    goalsEyebrow: 'Țintește sus',
    goals: 'Obiectivele lunii',
    dailies: 'Dailies',
    dailiesHead: 'Obiceiurile mele zilnice',
    timesPerWeek: (n: number) => ` (${n}× pe săpt.)`,
    ifNeeded: ' (dacă este nevoie)',
    foot: '★ sarcină specială • bifează fiecare căsuță când termini',
  },
  en: {
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    monthsShort: [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ],
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    weekdayLetters: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    dayMonth: (day: number, month: string) => `${month} ${day}`,
    eyebrow: 'Weekly planner',
    title: 'My tasks this week',
    month: 'Month',
    week: 'Week',
    weekNumber: (n: number) => `no. ${n}`,
    age: (n: number) => `${n} years old`,
    goalsEyebrow: 'Aim high',
    goals: 'Goals for the month',
    dailies: 'Dailies',
    dailiesHead: 'My daily habits',
    timesPerWeek: (n: number) => ` (${n}× a week)`,
    ifNeeded: ' (if needed)',
    foot: '★ special task • tick each box when you finish',
  },
} satisfies Record<SheetLocale, unknown>;

const monthOf = (d: LocalDate) => Number(d.slice(5, 7)) - 1;

/** "Decembrie 2026", or "Decembrie/Ianuarie 2027" when the week spans two months. */
export function weekMonthLabel(monday: LocalDate, locale: SheetLocale = 'ro'): string {
  const { months } = LABELS[locale];
  const sunday = addDays(monday, 6);
  const first = months[monthOf(monday)]!;
  if (monthOf(monday) === monthOf(sunday)) return `${first} ${monday.slice(0, 4)}`;
  return `${first}/${months[monthOf(sunday)]!} ${sunday.slice(0, 4)}`;
}

interface WeeklySheetProps {
  profile: UserDto;
  habits: HabitDto[];
  logs: LogIndex;
  monday: LocalDate;
  /** Fill in the boxes already ticked in the app; otherwise a blank sheet to tick by hand. */
  filled: boolean;
  locale?: SheetLocale;
}

/** One A4 landscape page: the printed weekly calendar for one person. */
export function WeeklySheet({
  profile,
  habits,
  logs,
  monday,
  filled,
  locale = 'ro',
}: WeeklySheetProps) {
  const L = LABELS[locale];
  const days = weekDates(monday);
  const mine = habits.filter((h) => h.assigneeIds.includes(profile.id));
  const activeInWeek = (h: HabitDto) => days.some((d) => isWithinRange(toRule(h), d));
  const status = (h: HabitDto, date: LocalDate): LogStatus | undefined =>
    filled ? logsOf(logs, h.id, profile.id).get(date) : undefined;

  const regular = mine.filter((h) => h.kind === 'WEEKDAYS' && activeInWeek(h));
  const dailies = mine.filter(
    (h) => (h.kind === 'DAILY' || h.kind === 'TIMES_PER_WEEK') && activeInWeek(h),
  );
  const goalMonths = [...new Set([startOfMonth(monday), startOfMonth(days[6]!)])];
  const goals = mine
    .filter((h) => h.kind === 'MONTHLY_GOAL')
    .flatMap((h) =>
      goalMonths
        .filter((m) => isLoggableOn(toRule(h), m))
        .slice(0, 1)
        .map((m) => ({ habit: h, month: m })),
    );

  const age = profile.birthYear ? new Date(monday).getFullYear() - profile.birthYear : null;
  const rowHeight =
    dailies.length > 9 ? `${Math.max(16, Math.floor(234 / dailies.length))}px` : undefined;
  const style = { '--accent': profile.accentColor, '--dl-row': rowHeight } as CSSProperties;

  const box = (s: LogStatus | undefined) => (
    <span className={`cbx${s === 'DONE' ? ' done' : s === 'SKIPPED' ? ' skip' : ''}`} />
  );

  return (
    <div className="page" style={style} data-profile={profile.name}>
      <div className="head">
        <div className="head-name">
          <div className="head-eyebrow">{L.eyebrow}</div>
          <h1>{profile.name}</h1>
          {age !== null && <div className="age">{L.age(age)}</div>}
        </div>
        <div className="head-meta">
          <div className="head-title">{L.title}</div>
          <div className="head-fields">
            <div className="field">
              <span>{L.month}</span>
              <span className="filled">{weekMonthLabel(monday, locale)}</span>
            </div>
            <div className="field week">
              <span>{L.week}</span>
              <span className="filled">{L.weekNumber(isoWeek(monday).week)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="body">
        <div className="days">
          {days.map((date, i) => {
            const tasks = regular.filter((h) => isScheduledOn(toRule(h), date));
            return (
              <div key={date} className={`day${i >= 5 ? ' weekend' : ''}`}>
                <div className="day-head">
                  <div className="dn">{L.weekdays[i]}</div>
                  <div className="dd">
                    {L.dayMonth(Number(date.slice(8)), L.monthsShort[monthOf(date)]!)}
                  </div>
                </div>
                {tasks.length > 0 && (
                  <ul className="tasks">
                    {tasks.map((h) => (
                      <li key={h.id} className="task regular">
                        {box(status(h, date))}
                        <span className="tl">{h.title}</span>
                        <span className="star">★</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="day-free">
                  {Array.from({ length: Math.max(2, 6 - tasks.length) }, (_, k) => (
                    <div key={k} className="wl" />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="goals">
          <div className="goals-head">
            <div className="ge">{L.goalsEyebrow}</div>
            <div className="gt">{L.goals}</div>
          </div>
          <ul className="goals-list">
            {goals.map(({ habit, month }) => (
              <li key={habit.id} className="goal">
                {box(status(habit, month))}
                <span>{habit.title}</span>
              </li>
            ))}
            {/* Blank rows to write goals by hand. */}
            {Array.from({ length: Math.max(0, 6 - goals.length) }, (_, k) => (
              <li key={`blank-${k}`} className="goal">
                <span className="cbx" />
                <span>&nbsp;</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {dailies.length > 0 && (
        <div className="dailies">
          <div className="dailies-title">{L.dailies}</div>
          <table className="dtbl">
            <colgroup>
              <col className="c-name" />
              {days.map((d) => (
                <col key={d} className="c-day" />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th className="h-name">{L.dailiesHead}</th>
                {L.weekdayLetters.map((letter, i) => (
                  <th key={i} className={`h-day${i >= 5 ? ' weekend' : ''}`}>
                    {letter}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dailies.map((h) => (
                <tr key={h.id}>
                  <td className="t-name">
                    {h.title}
                    {h.kind === 'TIMES_PER_WEEK' && (
                      <span className="opt">{L.timesPerWeek(h.timesPerWeek ?? 1)}</span>
                    )}
                    {h.optional && <span className="opt">{L.ifNeeded}</span>}
                  </td>
                  {days.map((date, i) => {
                    const due = isScheduledOn(toRule(h), date);
                    return (
                      <td
                        key={date}
                        className={`t-box${i >= 5 ? ' weekend' : ''}${due ? '' : ' off'}`}
                      >
                        {box(due ? status(h, date) : undefined)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="foot">{L.foot}</div>
    </div>
  );
}
