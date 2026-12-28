import type { HabitDto, HabitStatus } from '@weekly-habits/shared';
import {
  Archive,
  Award,
  EllipsisVertical,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMe } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Toggle } from '@/components/ui/controls';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { describeSchedule, formatDate } from '@/habits/describe';
import { habitIcon } from '@/habits/icons';
import { useDeleteHabit, useHabits, useSetHabitStatus } from '@/habits/queries';
import { HABIT_TEMPLATES } from '@/habits/templates';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { useT } from '@/i18n';

const TABS: HabitStatus[] = ['ACTIVE', 'ESTABLISHED', 'ARCHIVED'];

export function HabitsPage() {
  const me = useMe();
  const { data: habits, isPending, error } = useHabits();
  const [tab, setTab] = useState<HabitStatus>('ACTIVE');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<HabitDto | null>(null);
  const [deleting, setDeleting] = useState<HabitDto | null>(null);
  const setStatus = useSetHabitStatus();
  const remove = useDeleteHabit();
  const toast = useToast();
  const navigate = useNavigate();
  const t = useT();

  const profilesById = useMemo(() => new Map(me.profiles.map((p) => [p.id, p])), [me.profiles]);
  /** The other parent, when a habit is theirs too: then only they can change it. */
  const sharedWith = (habit: HabitDto) => {
    const other = habit.assigneeIds.find((id) => !profilesById.has(id));
    return other && me.family?.members.find((m) => m.id === other)?.name;
  };
  const all = habits ?? [];
  const filtered = all.filter(
    (h) => h.status === tab && (!profileId || h.assigneeIds.includes(profileId)),
  );
  const countOf = (status: HabitStatus) => all.filter((h) => h.status === status).length;

  /** One click; the toast offers to undo it. */
  const changeStatus = (habit: HabitDto, status: HabitStatus) => {
    setMenuFor(null);
    const previous = habit.status;
    setStatus.mutate(
      { id: habit.id, status },
      {
        onSuccess: () =>
          toast({
            message: t.habits.statusChanged[status](habit.title),
            action: {
              label: t.common.undo,
              onClick: () => setStatus.mutate({ id: habit.id, status: previous }),
            },
          }),
        onError: (e) => toast({ message: errorMessage(e) }),
      },
    );
  };

  const confirmDelete = () => {
    if (!deleting) return;
    const { id, title } = deleting;
    remove.mutate(id, {
      onSuccess: () => toast({ message: t.habits.deleted(title) }),
      onError: (e) => toast({ message: errorMessage(e) }),
    });
    setDeleting(null);
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">{t.habits.title}</h1>
        <Button onClick={() => navigate('/habits/new')}>
          <Plus className="size-5" aria-hidden />
          {t.habits.newHabit}
        </Button>
      </div>

      {me.profiles.length > 1 && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label={t.habits.filterByPerson}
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

      <div
        role="tablist"
        aria-label={t.habits.statusTabs}
        className="flex gap-1 border-b border-line"
      >
        {TABS.map((status) => (
          <button
            key={status}
            role="tab"
            aria-selected={tab === status}
            onClick={() => setTab(status)}
            className={cn(
              '-mb-px flex h-11 cursor-pointer items-center gap-2 border-b-2 px-3 font-bold transition-colors',
              tab === status
                ? 'border-brand-500 text-brand-600'
                : 'border-transparent text-ink-muted hover:text-ink',
            )}
          >
            {t.habits.tabs[status]}
            <span className="rounded-full bg-canvas px-2 text-xs">{countOf(status)}</span>
          </button>
        ))}
      </div>

      <FormError message={error ? errorMessage(error) : null} />

      {isPending ? (
        <div className="flex flex-col gap-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-card bg-line/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        tab === 'ACTIVE' && all.length === 0 ? (
          <Templates />
        ) : (
          <Card className="p-8 text-center text-ink-soft">
            {tab === 'ESTABLISHED'
              ? t.habits.emptyEstablished
              : tab === 'ARCHIVED'
                ? t.habits.emptyArchived
                : t.habits.emptyActive}
          </Card>
        )
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((habit) => {
            const Icon = habitIcon(habit.icon);
            const other = sharedWith(habit);
            const about = (
              <>
                <p className="truncate font-bold">{habit.title}</p>
                <p className="truncate text-sm text-ink-soft">
                  {describeSchedule(habit, t)}
                  {habit.optional && ` · ${t.habits.ifNeeded}`}
                  {habit.status === 'ACTIVE'
                    ? ` · ${t.habits.since(formatDate(habit.startDate, t))}`
                    : habit.endedOn && ` · ${t.habits.until(formatDate(habit.endedOn, t))}`}
                </p>
                {other && <p className="text-sm text-ink-muted">{t.parents.sharedHabit(other)}</p>}
              </>
            );
            return (
              <li key={habit.id}>
                <Card className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  {other ? (
                    <div className="min-w-0 flex-1">{about}</div>
                  ) : (
                    <Link to={`/habits/${habit.id}/edit`} className="min-w-0 flex-1">
                      {about}
                    </Link>
                  )}
                  <div className="hidden -space-x-2 sm:flex">
                    {habit.assigneeIds.map((id) => {
                      const p = profilesById.get(id);
                      return p ? (
                        <Avatar
                          key={id}
                          name={p.name}
                          color={p.accentColor}
                          size="sm"
                          className="ring-2 ring-paper"
                        />
                      ) : null;
                    })}
                  </div>
                  {!other && habit.status === 'ACTIVE' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => changeStatus(habit, 'ESTABLISHED')}
                      aria-label={t.habits.markEstablished(habit.title)}
                      title={t.habits.established}
                      className="text-amber-600 hover:bg-amber-50"
                    >
                      <Award className="size-6" aria-hidden />
                    </Button>
                  )}
                  {!other && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setMenuFor(habit)}
                      aria-label={t.habits.moreFor(habit.title)}
                    >
                      <EllipsisVertical className="size-5" aria-hidden />
                    </Button>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={menuFor !== null} onClose={() => setMenuFor(null)} title={menuFor?.title ?? ''}>
        {menuFor && (
          <div className="flex flex-col gap-1">
            <ActionButton icon={Pencil} onClick={() => navigate(`/habits/${menuFor.id}/edit`)}>
              {t.habits.edit}
            </ActionButton>
            {menuFor.status === 'ACTIVE' ? (
              <>
                <ActionButton icon={Award} onClick={() => changeStatus(menuFor, 'ESTABLISHED')}>
                  {t.habits.established}
                </ActionButton>
                <ActionButton icon={Archive} onClick={() => changeStatus(menuFor, 'ARCHIVED')}>
                  {t.habits.archive}
                </ActionButton>
              </>
            ) : (
              <ActionButton icon={RotateCcw} onClick={() => changeStatus(menuFor, 'ACTIVE')}>
                {t.habits.reactivate}
              </ActionButton>
            )}
            <ActionButton
              icon={Trash2}
              danger
              onClick={() => {
                setDeleting(menuFor);
                setMenuFor(null);
              }}
            >
              {t.common.delete}
            </ActionButton>
          </div>
        )}
      </Dialog>

      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={t.habits.deleteTitle}
      >
        {deleting && (
          <div className="flex flex-col gap-5">
            <p className="text-ink-soft">{t.habits.deleteBody(deleting.title)}</p>
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setDeleting(null)}>
                {t.common.cancel}
              </Button>
              <Button variant="danger" className="flex-1" onClick={confirmDelete}>
                {t.common.delete}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </section>
  );
}

function ActionButton({
  icon: Icon,
  children,
  onClick,
  danger,
}: {
  icon: LucideIcon;
  children: string;
  onClick(): void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-13 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left font-bold hover:bg-canvas',
        danger && 'text-danger-500',
      )}
    >
      <Icon className="size-5" aria-hidden />
      {children}
    </button>
  );
}

function Templates() {
  const t = useT();
  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="text-xl font-extrabold">{t.habits.templatesTitle}</h2>
        <p className="text-ink-soft">{t.habits.templatesSubtitle}</p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {HABIT_TEMPLATES.map((template, i) => {
          const Icon = habitIcon(template.icon);
          return (
            <li key={template.key}>
              <Link
                to={`/habits/new?template=${i}`}
                className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-paper p-3 transition-colors hover:border-brand-200 hover:bg-brand-50"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-canvas text-brand-600">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="flex-1">
                  <span className="block font-bold">{t.habits.templates[template.key]}</span>
                  <span className="text-sm text-ink-soft">
                    {describeSchedule(
                      {
                        kind: template.kind,
                        weekdays: template.weekdays ?? [],
                        timesPerWeek: template.timesPerWeek ?? null,
                      },
                      t,
                    )}
                  </span>
                </span>
                <Plus className="size-5 text-ink-muted" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
