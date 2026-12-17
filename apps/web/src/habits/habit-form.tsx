import {
  createHabitSchema,
  todayInTimeZone,
  type CreateHabitInput,
  type HabitDto,
  type HabitKind,
} from '@weekly-habits/shared';
import { BellRing, Plus, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useMe } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Segmented, Stepper, Switch, Toggle } from '@/components/ui/controls';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { WEEKDAY_LETTER, WEEKDAY_LONG } from './describe';
import { DEFAULT_ICON, HABIT_ICONS } from './icons';
import { useSaveHabit } from './queries';
import type { HabitTemplate } from './templates';

const KIND_OPTIONS: { value: HabitKind; label: string }[] = [
  { value: 'DAILY', label: 'Zilnic' },
  { value: 'WEEKDAYS', label: 'Anumite zile' },
  { value: 'TIMES_PER_WEEK', label: 'De X ori / săpt.' },
  { value: 'MONTHLY_GOAL', label: 'Obiectiv lunar' },
];

type Errors = Partial<Record<keyof CreateHabitInput | 'form', string>>;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-5 first:border-t-0 first:pt-0">
      <h2 className="text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

interface HabitFormProps {
  habit?: HabitDto;
  template?: HabitTemplate;
  defaultAssigneeId?: string;
  onDone(): void;
}

export function HabitForm({ habit, template, defaultAssigneeId, onDone }: HabitFormProps) {
  const me = useMe();
  const save = useSaveHabit();
  const today = todayInTimeZone(me.user.timezone);
  const profiles = me.profiles;

  const [title, setTitle] = useState(habit?.title ?? template?.title ?? '');
  const [icon, setIcon] = useState(habit?.icon ?? template?.icon ?? DEFAULT_ICON);
  const [kind, setKind] = useState<HabitKind>(habit?.kind ?? template?.kind ?? 'DAILY');
  const [weekdays, setWeekdays] = useState<number[]>(
    habit?.weekdays ?? template?.weekdays ?? [0, 2, 4],
  );
  const [timesPerWeek, setTimesPerWeek] = useState(
    habit?.timesPerWeek ?? template?.timesPerWeek ?? 3,
  );
  const [assigneeIds, setAssigneeIds] = useState<string[]>(
    habit?.assigneeIds ?? [
      defaultAssigneeId ?? (profiles.length > 1 ? profiles[1]!.id : me.user.id),
    ],
  );
  const [startDate, setStartDate] = useState(habit?.startDate ?? today);
  const [endDate, setEndDate] = useState(habit?.endDate ?? '');
  const [optional, setOptional] = useState(habit?.optional ?? template?.optional ?? false);
  const [reminders, setReminders] = useState<string[]>(habit?.reminderTimes ?? []);
  const [errors, setErrors] = useState<Errors>({});

  const toggleIn = <T,>(list: T[], item: T, on: boolean) =>
    on ? [...list, item] : list.filter((x) => x !== item);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input: CreateHabitInput = {
      title,
      icon,
      kind,
      weekdays: kind === 'WEEKDAYS' ? [...weekdays].sort() : undefined,
      timesPerWeek: kind === 'TIMES_PER_WEEK' ? timesPerWeek : undefined,
      optional: kind === 'MONTHLY_GOAL' ? false : optional,
      startDate,
      endDate: endDate || undefined,
      assigneeIds,
      reminderTimes: kind === 'MONTHLY_GOAL' ? [] : reminders.filter(Boolean),
    };
    const parsed = createHabitSchema.safeParse(input);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues)
        next[(issue.path[0] as keyof Errors) ?? 'form'] ??= issue.message;
      setErrors(next);
      return;
    }
    setErrors({});
    try {
      await save.mutateAsync({
        id: habit?.id,
        input: habit ? { ...input, endDate: input.endDate ?? null } : input,
      });
      onDone();
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-6" noValidate>
      <FormError message={errors.form} />

      <Section title="Ce deprindere?">
        <Field label="Titlu" error={errors.title}>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ex. Îmi fac patul"
            maxLength={80}
          />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold text-ink-soft">Iconiță</legend>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
            {Object.entries(HABIT_ICONS).map(([key, Icon]) => (
              <label
                key={key}
                className={cn(
                  'flex aspect-square cursor-pointer items-center justify-center rounded-xl border-2 transition-colors has-focus-visible:ring-4 has-focus-visible:ring-brand-100',
                  icon === key
                    ? 'border-brand-500 bg-brand-50 text-brand-600'
                    : 'border-transparent bg-canvas text-ink-soft hover:text-ink',
                )}
              >
                <input
                  type="radio"
                  name="icon"
                  className="sr-only"
                  checked={icon === key}
                  onChange={() => setIcon(key)}
                  aria-label={key}
                />
                <Icon className="size-5" aria-hidden />
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      {profiles.length > 1 && (
        <Section title="Pentru cine?">
          <div className="flex flex-wrap gap-2">
            {profiles.map((p) => (
              <Toggle
                key={p.id}
                pressed={assigneeIds.includes(p.id)}
                onPressedChange={(on) => setAssigneeIds((ids) => toggleIn(ids, p.id, on))}
                className="pr-4 pl-1.5"
              >
                <Avatar name={p.name} color={p.accentColor} size="sm" />
                {p.id === me.user.id ? `${p.name} (eu)` : p.name}
              </Toggle>
            ))}
          </div>
          {errors.assigneeIds && <p className="text-sm text-danger-500">{errors.assigneeIds}</p>}
        </Section>
      )}

      <Section title="Cât de des?">
        <Segmented<HabitKind>
          label="Frecvența"
          value={kind}
          options={KIND_OPTIONS}
          onChange={setKind}
        />
        {kind === 'WEEKDAYS' && (
          <div>
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAY_LETTER.map((letter, day) => (
                <Toggle
                  key={day}
                  label={WEEKDAY_LONG[day]}
                  pressed={weekdays.includes(day)}
                  onPressedChange={(on) => setWeekdays((d) => toggleIn(d, day, on))}
                  className="h-12"
                >
                  {letter}
                </Toggle>
              ))}
            </div>
            {errors.weekdays && <p className="mt-1.5 text-sm text-danger-500">{errors.weekdays}</p>}
          </div>
        )}
        {kind === 'TIMES_PER_WEEK' && (
          <div className="flex items-center justify-between gap-4 rounded-2xl bg-canvas p-4">
            <span className="text-ink-soft">În orice zile, de câte ori pe săptămână?</span>
            <Stepper
              label="Ori pe săptămână"
              value={timesPerWeek}
              min={1}
              max={7}
              onChange={setTimesPerWeek}
            />
          </div>
        )}
        {kind === 'MONTHLY_GOAL' && (
          <p className="rounded-2xl bg-canvas p-4 text-ink-soft">
            Un obiectiv pentru toată luna, bifat o singură dată când e atins (ex. „Termin cartea”).
          </p>
        )}
        {kind !== 'MONTHLY_GOAL' && (
          <Switch
            checked={optional}
            onChange={setOptional}
            label="Doar dacă este nevoie"
            description="Se poate marca „nu a fost cazul”, fără să strice seria."
          />
        )}
      </Section>

      <Section title="Din ce zi începe?">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Începe pe" error={errors.startDate}>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </Field>
          <Field label="Se termină (opțional)" error={errors.endDate}>
            <Input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </Field>
        </div>
      </Section>

      {kind !== 'MONTHLY_GOAL' && (
        <Section title="Reamintiri">
          {reminders.map((time, i) => (
            <div key={i} className="flex items-center gap-2">
              <BellRing className="size-5 text-ink-muted" aria-hidden />
              <Input
                type="time"
                value={time}
                aria-label={`Reamintire ${i + 1}`}
                onChange={(e) =>
                  setReminders((r) => r.map((t, j) => (j === i ? e.target.value : t)))
                }
                className="w-36"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Șterge reamintirea"
                onClick={() => setReminders((r) => r.filter((_, j) => j !== i))}
              >
                <X className="size-5" aria-hidden />
              </Button>
            </div>
          ))}
          {errors.reminderTimes && (
            <p className="text-sm text-danger-500">{errors.reminderTimes}</p>
          )}
          {reminders.length < 6 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={() => setReminders((r) => [...r, r.length ? '20:00' : '08:00'])}
            >
              <Plus className="size-4" aria-hidden /> Adaugă o reamintire
            </Button>
          )}
        </Section>
      )}

      <div className="sticky bottom-0 -mx-1 flex gap-3 bg-gradient-to-t from-paper via-paper to-transparent px-1 pt-4 pb-1">
        <Button type="button" variant="secondary" className="flex-1" onClick={onDone}>
          Renunță
        </Button>
        <Button type="submit" className="flex-1" loading={save.isPending}>
          {habit ? 'Salvează' : 'Creează'}
        </Button>
      </div>
    </form>
  );
}
