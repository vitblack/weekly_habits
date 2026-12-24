import type { Locale } from '@weekly-habits/shared';

/** Romanian: "2 deprinderi" but "20 de deprinderi". */
const roCount = (n: number, many: string) =>
  `${n} ${n % 100 === 0 || n % 100 >= 20 ? 'de ' : ''}${many}`;

/** Texts the server writes itself: notifications, emails and default names. */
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
    resetSubject: 'Alege o parolă nouă',
    resetIntro:
      'Am primit o cerere de resetare a parolei pentru contul tău din Deprinderi. Alege o parolă nouă de aici:',
    resetButton: 'Alege parola nouă',
    resetExpiry: 'Linkul e valabil o oră și poate fi folosit o singură dată.',
    resetIgnore: 'Dacă nu ai cerut tu resetarea, ignoră acest email. Parola ta rămâne aceeași.',
    resetFallback: 'Dacă butonul nu merge, copiază acest link în browser:',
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
    resetSubject: 'Choose a new password',
    resetIntro:
      'We received a request to reset the password of your Deprinderi account. Choose a new password here:',
    resetButton: 'Choose a new password',
    resetExpiry: 'The link works for one hour and can be used once.',
    resetIgnore: 'If you did not ask for this, ignore this email. Your password stays the same.',
    resetFallback: 'If the button does not work, copy this link into your browser:',
  },
} satisfies Record<Locale, unknown>;

export type ServerMessages = (typeof MESSAGES)['ro'];

/** Messages in a stored locale; anything unknown falls back to Romanian. */
export function messagesFor(locale: string | null | undefined): ServerMessages {
  return locale === 'en' ? MESSAGES.en : MESSAGES.ro;
}
