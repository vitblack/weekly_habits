import type { Locale } from '@weekly-habits/shared';

/** Romanian: "2 deprinderi" but "20 de deprinderi". */
const roCount = (n: number, many: string) =>
  `${n} ${n % 100 === 0 || n % 100 >= 20 ? 'de ' : ''}${many}`;

/** Texts the server writes itself: notifications and default names. */
const MESSAGES = {
  ro: {
    familyName: (name: string) => `Familia ${name}`,
    list: (titles: string[], max = 3) =>
      titles.length <= max
        ? titles.length > 1
          ? `${titles.slice(0, -1).join(', ')} și ${titles.at(-1)}`
          : (titles[0] ?? '')
        : `${titles.slice(0, max).join(', ')} și încă ${titles.length - max}`,
    reminderBody: 'E momentul pentru această deprindere. Bifeaz-o când e gata.',
    done: 'Făcut',
    remindersTitle: (n: number) => `Ai ${roCount(n, 'deprinderi')} de făcut`,
    summaryTitle: 'Ce a mai rămas azi',
    you: 'Tu',
    allDone: 'gata tot',
    testTitle: 'Notificările funcționează',
    testBody: 'Așa vor arăta reamintirile pentru deprinderi.',
  },
  en: {
    familyName: (name: string) => `${name}'s family`,
    list: (titles: string[], max = 3) =>
      titles.length <= max
        ? titles.length > 1
          ? `${titles.slice(0, -1).join(', ')} and ${titles.at(-1)}`
          : (titles[0] ?? '')
        : `${titles.slice(0, max).join(', ')} and ${titles.length - max} more`,
    reminderBody: 'Time for this habit. Tick it when it is done.',
    done: 'Done',
    remindersTitle: (n: number) => `You have ${n} habits to do`,
    summaryTitle: 'Still to do today',
    you: 'You',
    allDone: 'all done',
    testTitle: 'Notifications work',
    testBody: 'This is how habit reminders will look.',
  },
} satisfies Record<Locale, unknown>;

export type ServerMessages = (typeof MESSAGES)['ro'];

/** Messages in a stored locale; anything unknown falls back to Romanian. */
export function messagesFor(locale: string | null | undefined): ServerMessages {
  return locale === 'en' ? MESSAGES.en : MESSAGES.ro;
}
