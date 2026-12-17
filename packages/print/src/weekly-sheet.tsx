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

const MONTHS = [
  'ianuarie',
  'februarie',
  'martie',
  'aprilie',
  'mai',
  'iunie',
  'iulie',
  'august',
  'septembrie',
  'octombrie',
  'noiembrie',
  'decembrie',
];
const WEEKDAY_LONG = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
const WEEKDAY_LETTER = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTHS_SHORT = [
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
];
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const monthOf = (d: LocalDate) => Number(d.slice(5, 7)) - 1;

/** "Decembrie 2026", or "Decembrie/Ianuarie 2027" when the week spans two months. */
export function weekMonthLabel(monday: LocalDate): string {
  const sunday = addDays(monday, 6);
  const first = capitalize(MONTHS[monthOf(monday)]!);
  if (monthOf(monday) === monthOf(sunday)) return `${first} ${monday.slice(0, 4)}`;
  return `${first}/${capitalize(MONTHS[monthOf(sunday)]!)} ${sunday.slice(0, 4)}`;
}

interface WeeklySheetProps {
  profile: UserDto;
  habits: HabitDto[];
  logs: LogIndex;
  monday: LocalDate;
  /** Fill in the boxes already ticked in the app; otherwise a blank sheet to tick by hand. */
  filled: boolean;
}

/** One A4 landscape page: the printed weekly calendar for one person. */
export function WeeklySheet({ profile, habits, logs, monday, filled }: WeeklySheetProps) {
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
          <div className="head-eyebrow">Calendar săptămânal</div>
          <h1>{profile.name}</h1>
          {age !== null && <div className="age">{age} ani</div>}
        </div>
        <div className="head-meta">
          <div className="head-title">Sarcinile mele ale săptămânii</div>
          <div className="head-fields">
            <div className="field">
              <span>Luna</span>
              <span className="filled">{weekMonthLabel(monday)}</span>
            </div>
            <div className="field week">
              <span>Săptămâna</span>
              <span className="filled">nr. {isoWeek(monday).week}</span>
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
                  <div className="dn">{WEEKDAY_LONG[i]}</div>
                  <div className="dd">
                    {Number(date.slice(8))} {MONTHS_SHORT[monthOf(date)]}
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
            <div className="ge">Țintește sus</div>
            <div className="gt">Obiectivele lunii</div>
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
          <div className="dailies-title">Dailies</div>
          <table className="dtbl">
            <colgroup>
              <col className="c-name" />
              {days.map((d) => (
                <col key={d} className="c-day" />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th className="h-name">Obiceiurile mele zilnice</th>
                {WEEKDAY_LETTER.map((letter, i) => (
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
                      <span className="opt"> ({h.timesPerWeek}× pe săpt.)</span>
                    )}
                    {h.optional && <span className="opt"> (dacă este nevoie)</span>}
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

      <div className="foot">★ sarcină specială • bifează fiecare căsuță când termini</div>
    </div>
  );
}
