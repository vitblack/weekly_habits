import { section } from '../section';

export const print = section({
  ro: {
    back: 'Înapoi',
    weekShort: (n: number, month: string) => `Săpt. ${n} · ${month}`,
    documentTitle: (n: number) => `Calendar săptămânal — săpt. ${n}`,
    forWhom: 'Pentru cine',
    filled: 'Cu bifările din aplicație',
    print: 'Printează',
    pdf: 'PDF',
    chooseSomeone: 'Alege cel puțin o persoană.',
  },
  en: {
    back: 'Back',
    weekShort: (n: number, month: string) => `Wk ${n} · ${month}`,
    documentTitle: (n: number) => `Weekly planner — week ${n}`,
    forWhom: 'For whom',
    filled: 'With the ticks from the app',
    print: 'Print',
    pdf: 'PDF',
    chooseSomeone: 'Choose at least one person.',
  },
});
