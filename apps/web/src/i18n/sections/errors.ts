import { section } from '../section';

export const errors = section({
  ro: {
    codes: {
      EMAIL_TAKEN: 'Există deja un cont cu acest email.',
      INVALID_CREDENTIALS: 'Email sau parolă greșită.',
      PDF_UNAVAILABLE: 'PDF-ul nu poate fi generat acum. Folosește butonul Printează.',
      EMAIL_UNAVAILABLE: 'Nu putem trimite emailuri acum. Încearcă mai târziu.',
      WRONG_PASSWORD: 'Parola actuală nu este corectă.',
      INVALID_PIN: 'PIN greșit. Mai încearcă o dată.',
      PIN_LOCKED:
        'Prea multe încercări greșite. Încearcă din nou peste 15 minute sau roagă un părinte să-ți schimbe PIN-ul.',
      FAMILY_CODE_INVALID: 'Nu am găsit nicio familie cu acest cod.',
      PARENT_ONLY: 'Doar un părinte poate face asta.',
      PROFILE_FORBIDDEN: 'Nu ai acces la acest profil.',
      CHILD_NOT_FOUND: 'Copilul nu a fost găsit.',
      ALREADY_IN_FAMILY: 'Faci deja parte dintr-o familie.',
      HTTP_429: 'Prea multe încercări. Așteaptă un minut și încearcă din nou.',
    } as Record<string, string>,
    server: 'A apărut o problemă pe server. Încearcă din nou.',
    offline: 'Nu există conexiune la server.',
    unknown: 'Ceva n-a mers bine.',
  },
  en: {
    codes: {
      EMAIL_TAKEN: 'There is already an account with this email.',
      INVALID_CREDENTIALS: 'Wrong email or password.',
      PDF_UNAVAILABLE: 'The PDF cannot be made right now. Use the Print button.',
      EMAIL_UNAVAILABLE: 'We cannot send emails right now. Try again later.',
      WRONG_PASSWORD: 'Your current password is not right.',
      INVALID_PIN: 'Wrong PIN. Try again.',
      PIN_LOCKED: 'Too many wrong tries. Try again in 15 minutes or ask a parent for a new PIN.',
      FAMILY_CODE_INVALID: 'No family has this code.',
      PARENT_ONLY: 'Only a parent can do this.',
      PROFILE_FORBIDDEN: 'You cannot access this profile.',
      CHILD_NOT_FOUND: 'Child not found.',
      ALREADY_IN_FAMILY: 'You are already in a family.',
      HTTP_429: 'Too many tries. Wait a minute and try again.',
    },
    server: 'Something went wrong on the server. Try again.',
    offline: 'Cannot reach the server.',
    unknown: 'Something went wrong.',
  },
});
