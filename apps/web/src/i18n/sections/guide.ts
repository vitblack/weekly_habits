import { section } from '../section';
import { auth } from './auth';
import { family } from './family';
import { habits } from './habits';
import { nav } from './nav';
import { parents } from './parents';
import { print } from './print';
import { push } from './push';
import { settings } from './settings';

// Buttons and pages are named with their own texts, so the guide always matches the screen.
const ro = (label: string) => `„${label}”`;
const en = (label: string) => `“${label}”`;

/** The guide for families: from an account to the first week, in the order one needs it. */
export const guide = section({
  ro: {
    link: 'Ghid',
    title: 'Ghid pentru familii',
    intro:
      'Tot ce ai nevoie ca să începeți: un cont, profilurile copiilor și primele deprinderi. Fă pașii 1–3 pe telefonul tău, apoi ia și dispozitivul copilului.',
    createAccount: 'Creează un cont',
    step: (n: number) => `Pasul ${n}`,
    steps: (host: string) => ({
      account: {
        title: 'Fă-ți un cont',
        list: {
          open: `Deschide ${host} și apasă ${ro(auth.ro.createFree)}.`,
          type: `La întrebarea ${ro(auth.ro.accountFor)} alege ${ro(auth.ro.familyTitle)}.`,
        },
      },
      children: {
        title: 'Adaugă copiii',
        list: {
          add: `În pagina ${ro(nav.ro.family)} apasă ${ro(family.ro.addChild)}. Ai nevoie doar de prenume și de un PIN de 4–6 cifre, pe care copilul să-l țină minte.`,
          parent: `Vrei să participe și celălalt părinte? În aceeași pagină apasă ${ro(parents.ro.createLink)} și trimite-i linkul.`,
        },
      },
      habits: {
        title: 'Alegeți primele deprinderi',
        list: {
          create: `În pagina ${ro(nav.ro.habits)} pornește de la un exemplu sau apasă ${ro(habits.ro.newHabit)}.`,
          few: 'Începeți cu două sau trei, alese împreună cu copilul. Pe următoarele le adăugați când acestea merg de la sine.',
          reminder: 'Poți alege și o oră de reamintire pentru fiecare.',
        },
      },
      child: {
        title: 'Conectează-l pe copil',
        list: {
          open: `Pe telefonul sau tableta copilului deschide ${host}/child.`,
          code: `Scrie codul din pagina ${ro(nav.ro.family)}. Copilul își alege numele și scrie PIN-ul.`,
          none: 'Copilul nu are dispozitiv? Bifați împreună pe telefonul tău sau pe foaia printată de la pasul 7.',
        },
      },
      daily: {
        title: 'Bifați în fiecare zi',
        list: {
          tap: `În pagina ${ro(nav.ro.today)} apasă pe o deprindere când e gata. Încă o apăsare anulează.`,
          past: 'Ați uitat ieri? Cu săgețile de sus vă întoarceți până la 6 zile în urmă.',
          formed: `Când o deprindere merge fără să i-o mai amintești copilului, apasă pe medalia de lângă ea, în pagina ${ro(nav.ro.habits)}. Rămâne în lista celor formate.`,
        },
      },
      notifications: {
        title: 'Pornește notificările',
        list: {
          each: 'Se pornesc separat pe fiecare dispozitiv. Copilul primește reamintirile lui, iar tu, seara, un rezumat cu ce a rămas nebifat.',
          android: `Pe Android și pe calculator: în ${ro(nav.ro.settings)} apasă ${ro(push.ro.turnOnLong)} și acceptă întrebarea browserului.`,
          iphone: `Pe iPhone și iPad: deschide întâi site-ul în Safari, apasă butonul de distribuire (pătratul cu săgeată în sus) și adaugă aplicația pe ecranul principal. Deschide-o de acolo, intră în cont, apoi pornește notificările din ${ro(nav.ro.settings)}.`,
        },
      },
      print: {
        title: 'Printează săptămâna',
        list: {
          open: `În pagina ${ro(nav.ro.week)} apasă butonul cu imprimantă, alege copiii, apoi ${ro(print.ro.print)} sau ${ro(print.ro.pdf)}. Iese o foaie A4 pe lat, bună de pus pe frigider.`,
          filled: `Foaia iese goală, ca să bifați cu pixul. Cu ${ro(print.ro.filled)} apare și ce ați bifat deja.`,
        },
      },
    }),
    helpTitle: 'Dacă ceva nu merge',
    help: {
      pin: `Copilul a uitat PIN-ul sau l-a greșit de 5 ori: în pagina ${ro(nav.ro.family)} apasă pe creionul de lângă numele lui și pune un PIN nou.`,
      password: `Ai uitat parola: pe pagina de intrare apasă ${ro(auth.ro.forgotPassword)}. Emailul poate ajunge și în Spam.`,
      notifications: `Nu vin notificările: apasă ${ro(push.ro.sendTest)} în ${ro(nav.ro.settings)}. Verifică și dacă telefonul nu e pe „Nu deranja”.`,
    },
    feedbackTitle: 'Spune-ne cum a fost',
    feedback: `Aplicația e la început, iar părerea ta decide ce schimbăm. Ne ajută cel mai mult să știm unde v-ați încurcat, ce a ignorat copilul și ce v-a lipsit. Scrie-ne din ${ro(nav.ro.settings)}, cu ${ro(settings.ro.feedbackButton)}, sau la`,
  },
  en: {
    link: 'Guide',
    title: 'Guide for families',
    intro:
      "Everything you need to start: an account, the children's profiles and the first habits. Do steps 1–3 on your phone, then take the child's device too.",
    createAccount: 'Create an account',
    step: (n: number) => `Step ${n}`,
    steps: (host: string) => ({
      account: {
        title: 'Create an account',
        list: {
          open: `Open ${host} and tap ${en(auth.en.createFree)}.`,
          type: `When asked ${en(auth.en.accountFor)}, choose ${en(auth.en.familyTitle)}.`,
        },
      },
      children: {
        title: 'Add the children',
        list: {
          add: `On the ${en(nav.en.family)} page, tap ${en(family.en.addChild)}. You only need a first name and a PIN of 4–6 digits that the child can remember.`,
          parent: `Should the other parent take part too? On the same page, tap ${en(parents.en.createLink)} and send them the link.`,
        },
      },
      habits: {
        title: 'Choose the first habits',
        list: {
          create: `On the ${en(nav.en.habits)} page, start from an example or tap ${en(habits.en.newHabit)}.`,
          few: 'Start with two or three, chosen together with the child. Add more once these come naturally.',
          reminder: 'You can also set a reminder time for each one.',
        },
      },
      child: {
        title: 'Sign the child in',
        list: {
          open: `On the child's phone or tablet, open ${host}/child.`,
          code: `Type the code from the ${en(nav.en.family)} page. The child picks their name and types the PIN.`,
          none: 'No device for the child? Tick the habits together on your phone, or on the printed sheet from step 7.',
        },
      },
      daily: {
        title: 'Tick the habits every day',
        list: {
          tap: `On the ${en(nav.en.today)} page, tap a habit when it is done. Tap again to undo.`,
          past: 'Forgot yesterday? The arrows at the top take you back up to 6 days.',
          formed: `When a habit no longer needs reminding, tap the medal next to it on the ${en(nav.en.habits)} page. It stays in the list of formed habits.`,
        },
      },
      notifications: {
        title: 'Turn on notifications',
        list: {
          each: 'They are turned on separately on each device. The child gets their own reminders, and in the evening you get a summary of what is still unticked.',
          android: `On Android and computers: in ${en(nav.en.settings)}, tap ${en(push.en.turnOnLong)} and accept the browser's question.`,
          iphone: `On iPhone and iPad: first open the site in Safari, tap the share button (the square with an arrow pointing up) and add the app to the Home Screen. Open it from there, sign in, then turn on notifications in ${en(nav.en.settings)}.`,
        },
      },
      print: {
        title: 'Print the week',
        list: {
          open: `On the ${en(nav.en.week)} page, tap the printer button, choose the children, then ${en(print.en.print)} or ${en(print.en.pdf)}. You get a landscape A4 sheet, ready for the fridge.`,
          filled: `The sheet comes out empty, to tick with a pen. With ${en(print.en.filled)}, it also shows what you have already ticked.`,
        },
      },
    }),
    helpTitle: 'If something does not work',
    help: {
      pin: `The child forgot the PIN or got it wrong 5 times: on the ${en(nav.en.family)} page, tap the pencil next to their name and set a new PIN.`,
      password: `You forgot your password: on the sign-in page, tap ${en(auth.en.forgotPassword)} The email may land in your spam folder.`,
      notifications: `Notifications do not arrive: tap ${en(push.en.sendTest)} in ${en(nav.en.settings)}. Also check that the phone is not on “Do Not Disturb”.`,
    },
    feedbackTitle: 'Tell us how it went',
    feedback: `The app is new, and your feedback decides what we change. It helps most to know where you got stuck, what the child ignored and what was missing. Write to us from ${en(nav.en.settings)}, with ${en(settings.en.feedbackButton)}, or at`,
  },
});
