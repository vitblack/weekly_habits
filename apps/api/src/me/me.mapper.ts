import type {
  FamilyDto,
  Locale,
  MeDto,
  NotificationSettings,
  UserDto,
} from '@weekly-habits/shared';
import type { FamilyRole, User } from '../generated/prisma/client.js';

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    kind: user.kind,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    accentColor: user.accentColor,
    birthYear: user.birthYear,
    timezone: user.timezone,
    locale: user.locale as Locale,
  };
}

interface FamilyWithMembers {
  id: string;
  name: string;
  code: string;
  members: { role: FamilyRole; user: User }[];
}

const ROLE_ORDER: Record<FamilyRole, number> = { OWNER: 0, PARENT: 1, CHILD: 2 };

export function toMeDto(user: User, family: FamilyWithMembers | null): MeDto {
  const members = [...(family?.members ?? [])].sort(
    (a, b) =>
      ROLE_ORDER[a.role] - ROLE_ORDER[b.role] ||
      a.user.createdAt.getTime() - b.user.createdAt.getTime(),
  );
  const familyDto: FamilyDto | null = family && {
    id: family.id,
    name: family.name,
    code: family.code,
    members: members.map((m) => ({ ...toUserDto(m.user), role: m.role })),
  };
  const myRole = members.find((m) => m.user.id === user.id)?.role;
  const isParent = myRole === 'OWNER' || myRole === 'PARENT';
  const children = isParent
    ? members.filter((m) => m.role === 'CHILD').map((m) => toUserDto(m.user))
    : [];

  return {
    user: toUserDto(user),
    family: familyDto,
    profiles: [toUserDto(user), ...children],
    notifications: toNotificationSettings(user),
  };
}

export function toNotificationSettings(user: User): NotificationSettings {
  return {
    remindersEnabled: user.remindersEnabled,
    summaryEnabled: user.summaryEnabled,
    summaryTime: user.summaryTime,
    quietHours:
      user.quietStart && user.quietEnd ? { start: user.quietStart, end: user.quietEnd } : null,
  };
}
