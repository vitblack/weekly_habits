import { section } from '../section';

export const settings = section({
  ro: {
    title: 'Setări',
    profile: 'Profilul meu',
    childName: (name: string) => `Numele tău este ${name}. Doar un părinte îl poate schimba.`,
    name: 'Nume',
    myColor: 'Culoarea mea',
    timezone: 'Fus orar',
    timezoneHint: 'Ziua de azi, reamintirile și rezumatul serii se calculează după el.',
    deviceTimezone: (zone: string) => `Dispozitivul acesta e pe ${zone}.`,
    useIt: 'Folosește-l',
    language: 'Limba',
    profileSaved: 'Am salvat profilul.',
    password: 'Parola',
    currentPassword: 'Parola actuală',
    newPassword: 'Parola nouă',
    newPasswordHint: 'Cel puțin 8 caractere. Vei rămâne conectat doar pe acest dispozitiv.',
    changePassword: 'Schimbă parola',
    passwordChanged: 'Parola a fost schimbată. Celelalte dispozitive au fost deconectate.',
    myData: 'Datele mele',
    exportBody: (withChildren: boolean) =>
      `Descarcă o copie cu tot ce păstrăm despre cont${withChildren ? ' și despre copii' : ''}: profiluri, deprinderi și bifări.`,
    exportButton: 'Descarcă datele (JSON)',
    deleteBody: 'Ștergerea contului este definitivă și nu poate fi anulată.',
    deleteAccount: 'Șterge contul',
    deleteTitle: 'Ștergi contul?',
    deleteWhat: 'Se șterg definitiv contul tău, deprinderile și toate bifările.',
    deleteChildren: (names: string, count: number) =>
      count === 1
        ? `Se șterge și profilul lui ${names}, cu tot istoricul.`
        : `Se șterg și profilurile: ${names}, cu tot istoricul.`,
    downloadFirst: 'Dacă vrei o copie, descarc-o înainte.',
    confirmPassword: 'Parola, ca să confirmi',
    deleteForever: 'Șterge definitiv',
  },
  en: {
    title: 'Settings',
    profile: 'My profile',
    childName: (name: string) => `Your name is ${name}. Only a parent can change it.`,
    name: 'Name',
    myColor: 'My colour',
    timezone: 'Time zone',
    timezoneHint: 'Today, reminders and the evening summary follow it.',
    deviceTimezone: (zone: string) => `This device is on ${zone}.`,
    useIt: 'Use it',
    language: 'Language',
    profileSaved: 'Profile saved.',
    password: 'Password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    newPasswordHint: 'At least 8 characters. You stay signed in on this device only.',
    changePassword: 'Change password',
    passwordChanged: 'Password changed. Your other devices were signed out.',
    myData: 'My data',
    exportBody: (withChildren: boolean) =>
      `Download a copy of everything we keep about the account${withChildren ? ' and the children' : ''}: profiles, habits and check-ins.`,
    exportButton: 'Download my data (JSON)',
    deleteBody: 'Deleting the account is permanent and cannot be undone.',
    deleteAccount: 'Delete account',
    deleteTitle: 'Delete your account?',
    deleteWhat: 'Your account, habits and all check-ins will be deleted for good.',
    deleteChildren: (names: string, count: number) =>
      count === 1
        ? `${names}'s profile and history will be deleted too.`
        : `These profiles and their history will be deleted too: ${names}.`,
    downloadFirst: 'If you want a copy, download it first.',
    confirmPassword: 'Your password, to confirm',
    deleteForever: 'Delete for good',
  },
});
