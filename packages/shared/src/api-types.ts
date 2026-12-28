import type { LocalDate } from './dates.js';
import type { FamilyRole, Locale, UserKind } from './account.js';
import type { HabitKind, HabitStatus, LogStatus } from './habit.js';
import type { NotificationSettings } from './notifications.js';

/** Response shapes shared by the API and its clients. */

export interface UserDto {
  id: string;
  kind: UserKind;
  name: string;
  email: string | null;
  avatar: string | null;
  accentColor: string;
  birthYear: number | null;
  timezone: string;
  locale: Locale;
}

export interface FamilyMemberDto extends UserDto {
  role: FamilyRole;
}

export interface FamilyDto {
  id: string;
  name: string;
  code: string;
  members: FamilyMemberDto[];
}

/** A link for the family's other parent. The token in it cannot be read again later. */
export interface FamilyInviteDto {
  url: string;
  expiresAt: string;
}

/** What an invitation says before it is accepted. */
export interface FamilyInvitePreviewDto {
  familyId: string;
  familyName: string;
  invitedBy: string;
}

export interface MeDto {
  user: UserDto;
  family: FamilyDto | null;
  /** The people this user may track habits for: themself, plus children for a parent. */
  profiles: UserDto[];
  notifications: NotificationSettings;
}

export interface AuthResponse {
  accessToken: string;
  me: MeDto;
}

export interface HabitDto {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  kind: HabitKind;
  weekdays: number[];
  timesPerWeek: number | null;
  optional: boolean;
  startDate: LocalDate;
  endDate: LocalDate | null;
  status: HabitStatus;
  endedOn: LocalDate | null;
  assigneeIds: string[];
  reminderTimes: string[];
  createdById: string;
  createdAt: string;
}

export interface HabitLogDto {
  habitId: string;
  userId: string;
  date: LocalDate;
  status: LogStatus;
}

export interface TrackerDto {
  habits: HabitDto[];
  logs: HabitLogDto[];
}

export interface StatsDto {
  profileId: string;
  today: LocalDate;
  /** Oldest first; the last one is the current week, still in progress. */
  weeks: { monday: LocalDate; done: number; total: number }[];
  /** Active habits only. */
  habits: {
    id: string;
    title: string;
    icon: string | null;
    kind: HabitKind;
    /** The last four weeks, this one included. */
    done: number;
    total: number;
    streak: number;
  }[];
  established: {
    id: string;
    title: string;
    icon: string | null;
    startDate: LocalDate;
    endedOn: LocalDate;
  }[];
  /** All check-ins marked done, ever. */
  totalDone: number;
}
