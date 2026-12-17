import type { HabitDto, UserDto } from '@weekly-habits/shared';
import { describe, expect, it } from 'vitest';
import { renderSheetsDocument } from './server.js';

const profile = (name: string, id: string): UserDto => ({
  id,
  kind: 'CHILD',
  name,
  email: null,
  avatar: null,
  accentColor: '#2b5fb0',
  birthYear: 2015,
  timezone: 'Europe/Chisinau',
  locale: 'ro',
});
const habit = (title: string, over: Partial<HabitDto>): HabitDto => ({
  id: title,
  title,
  description: null,
  icon: null,
  color: null,
  kind: 'DAILY',
  weekdays: [],
  timesPerWeek: null,
  optional: false,
  startDate: '2026-12-01',
  endDate: null,
  status: 'ACTIVE',
  endedOn: null,
  assigneeIds: ['a'],
  reminderTimes: [],
  createdById: 'p',
  createdAt: '2026-12-01T00:00:00Z',
  ...over,
});

describe('renderSheetsDocument', () => {
  const input = {
    profiles: [profile('Alex', 'a'), profile('Max <3', 'm')],
    habits: [
      habit('Îmi fac patul', {}),
      habit('Exerciții fizice', { kind: 'WEEKDAYS', weekdays: [0, 2, 4] }),
    ],
    logs: [{ habitId: 'Îmi fac patul', userId: 'a', date: '2026-12-14', status: 'DONE' as const }],
    monday: '2026-12-14',
  };

  it('renders one page per profile with the sheet styles', () => {
    const html = renderSheetsDocument({ ...input, filled: false });
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('@page');
    expect(html.match(/class="page"/g)).toHaveLength(2);
    expect(html).toContain('Îmi fac patul');
    expect(html).toContain('Decembrie 2026');
    // Names are escaped.
    expect(html).toContain('Max &lt;3');
    expect(html).not.toContain('cbx done');
  });

  it('fills in ticks when asked', () => {
    const html = renderSheetsDocument({ ...input, filled: true });
    expect(html.match(/cbx done/g)).toHaveLength(1);
  });

  it('prints in English when asked', () => {
    const html = renderSheetsDocument({ ...input, filled: false, locale: 'en' });
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('My daily habits');
    expect(html).toContain('December 2026');
    expect(html).not.toContain('Obiectivele');
  });
});
