import { section } from '../section';

/**
 * The privacy policy. It describes what the app and its server really do, so it changes
 * together with them: what is stored, where, for how long, and which services get any of it.
 */
export const privacy = section({
  ro: {
    link: 'Confidențialitate',
    policy: 'politica de confidențialitate',
    registerNotice: 'Creând contul, confirmi că ai citit',
    childNotice:
      'Adăugând profilul, confirmi că ești părintele sau tutorele copilului și ești de acord să îi păstrăm datele, așa cum scrie în',
    title: 'Politica de confidențialitate',
    updated: 'Actualizată la 28 decembrie 2026',
    intro:
      'Deprinderi ajută familiile să-și urmărească deprinderile. Păstrăm doar datele de care e nevoie pentru asta. Nu avem reclame, nu urmărim ce faci pe internet și nu vindem date nimănui.',
    sections: {
      stored: {
        title: 'Ce date păstrăm',
        list: {
          account:
            'Despre tine: numele, emailul, limba, fusul orar, culoarea aleasă și setările de notificări. Parola e transformată ireversibil (hash), așa că nu o poate citi nimeni, nici noi.',
          children:
            'Despre copii: prenumele, culoarea, PIN-ul (transformat la fel ca parola) și, dacă vrei, anul nașterii. Nu cerem emailul, fotografia sau școala copilului.',
          habits: 'Deprinderile, reamintirile și bifările: ce s-a bifat, când și de către cine.',
          devices:
            'Dacă pornești notificările: adresa la care le primește dispozitivul și tipul browserului.',
          sessions: 'Data fiecărei conectări, ca să rămâi conectat pe dispozitivele tale.',
          technical:
            'Adresa IP, ca să oprim încercările repetate de a ghici o parolă. Poate apărea și în jurnalul serverului, când o cerere eșuează.',
        },
        note: 'Titlurile și descrierile deprinderilor le scrii tu. Te rugăm să nu treci în ele date medicale sau alte lucruri sensibile.',
      },
      children: {
        title: 'Datele copiilor',
        list: {
          consent:
            'Conturile le creează adulții, iar profilul unui copil îl face părintele sau tutorele. Folosim datele copilului cu acordul tău, dat când îi adaugi profilul. Îl poți retrage oricând: șterge profilul din pagina Familia.',
          access:
            'Copilul intră cu codul familiei și cu PIN-ul lui și își vede doar propriile deprinderi.',
          parents:
            'Dacă inviți al doilea părinte, acesta vede și poate schimba tot ce ține de copii și îți vede numele și emailul. Deprinderile care sunt doar ale tale nu le vede. Dacă unul dintre voi iese din familie, datele copiilor rămân la celălalt.',
          code: 'Cine are codul familiei poate vedea prenumele copiilor, așa că nu îl da altcuiva. Poți genera oricând un cod nou.',
        },
      },
      purpose: {
        title: 'De ce le folosim',
        list: {
          service:
            'Datele contului și ale deprinderilor: ca să-ți oferim aplicația pentru care ți-ai făcut cont, adică pentru contractul dintre noi.',
          email:
            'Emailul: pentru conectare, pentru resetarea parolei și pentru anunțuri importante despre cont. Nu trimitem publicitate.',
          security:
            'Datele tehnice: ca să protejăm conturile, un interes legitim al nostru și al tău.',
          usage:
            'Totaluri fără nume, de exemplu câte familii mai bifează după o lună: ca să vedem dacă aplicația e de folos, un interes legitim al nostru.',
        },
      },
      recipients: {
        title: 'Cine mai primește date',
        intro: 'Doar serviciile pe care se bazează aplicația:',
        list: {
          hosting: 'Hetzner (Germania) găzduiește serverul și baza de date.',
          email:
            'Resend (SUA) trimite emailurile de resetare a parolei. Primește adresa ta și textul mesajului și le păstrează 30 de zile. Transferul în SUA se face pe baza clauzelor contractuale standard ale Uniunii Europene.',
          push: 'Serviciul de notificări al browserului tău (Google, Apple, Mozilla sau Microsoft) livrează notificările. Textul lor e criptat, așa că serviciul nu îl poate citi.',
          fonts:
            'Google Fonts: browserul ia de acolo fonturile paginii, deci Google îți vede adresa IP. Nu primește numele, emailul sau deprinderile.',
          mailbox: 'Migadu găzduiește căsuța noastră de email, dacă ne scrii.',
        },
      },
      retention: {
        title: 'Cât timp le păstrăm',
        list: {
          account: 'Contul, profilurile și istoricul: până le ștergi.',
          backups:
            'Copiile de siguranță ale bazei de date: aproximativ 3 zile. Atât mai durează până când datele șterse dispar și de acolo.',
          queue: 'Notificările trimise: cel mult 7 zile.',
          logs: 'Jurnalul serverului: are o mărime limitată, iar intrările vechi se șterg automat.',
        },
      },
      browser: {
        title: 'Ce păstrăm în browserul tău',
        list: {
          cookie:
            'Un singur cookie, strict necesar, care te ține conectat. Expiră după 30 de zile în care nu folosești aplicația.',
          preferences:
            'Câteva preferințe: limba, codul familiei pe dispozitivul copilului și dacă ai închis mesajul despre notificări.',
        },
        note: 'Nu folosim cookie-uri de urmărire sau de publicitate.',
      },
      rights: {
        title: 'Drepturile tale',
        intro:
          'Le ai prin Legea nr. 195/2024 a Republicii Moldova și prin GDPR, pentru datele tale și ale copiilor tăi:',
        list: {
          access: 'Să primești o copie a datelor: Setări → Datele mele → Descarcă datele.',
          rectify: 'Să le corectezi: din Setări și din pagina Familia.',
          erase:
            'Să le ștergi: Setări → Datele mele → Șterge contul. Dacă ești singurul părinte din familie, se șterg și profilurile copiilor.',
          object:
            'Să ceri limitarea folosirii lor sau să te opui. Scrie-ne și îți răspundem în cel mult o lună.',
          complain:
            'Să depui o plângere la Centrul Național pentru Protecția Datelor cu Caracter Personal (datepersonale.md) sau la autoritatea din țara ta.',
        },
      },
      changes: {
        title: 'Dacă politica se schimbă',
        note: 'Schimbăm și data de la începutul paginii. Despre schimbările importante te anunțăm înainte.',
      },
    },
    contactTitle: 'Cine răspunde de date',
    contact: (operator: string) =>
      `${operator} administrează aplicația și răspunde de datele tale. Pentru orice întrebare sau cerere, scrie la`,
  },
  en: {
    link: 'Privacy',
    policy: 'privacy policy',
    registerNotice: 'By creating the account, you confirm that you have read the',
    childNotice:
      "By adding the profile, you confirm that you are the child's parent or guardian and agree that we keep their data as described in the",
    title: 'Privacy policy',
    updated: 'Updated on 28 December 2026',
    intro:
      'Deprinderi helps families keep track of their habits. We keep only the data this needs. There are no ads, we do not follow what you do on the internet, and we sell no data to anyone.',
    sections: {
      stored: {
        title: 'What we keep',
        list: {
          account:
            'About you: your name, email, language, time zone, chosen colour and notification settings. Your password is transformed irreversibly (hashed), so nobody can read it, including us.',
          children:
            "About children: their first name, colour, PIN (transformed like the password) and, if you wish, year of birth. We do not ask for a child's email, photo or school.",
          habits: 'Habits, reminders and check-ins: what was checked, when and by whom.',
          devices:
            'If you turn on notifications: the address where the device receives them and the type of browser.',
          sessions: 'The date of each sign-in, so that you stay signed in on your devices.',
          technical:
            "Your IP address, to stop repeated attempts to guess a password. It may also appear in the server's log when a request fails.",
        },
        note: 'You write the titles and descriptions of the habits yourself. Please leave out medical data and other sensitive details.',
      },
      children: {
        title: "Children's data",
        list: {
          consent:
            "Accounts are created by adults, and a child's profile by their parent or guardian. We use the child's data with your consent, given when you add the profile. You can withdraw it at any time by deleting the profile on the Family page.",
          access:
            'Children sign in with the family code and their own PIN, and see only their own habits.',
          parents:
            "If you invite the other parent, they see and can change everything about the children, and they see your name and email. They do not see the habits that are only yours. If one of you leaves the family, the children's data stays with the other.",
          code: "Anyone who has the family code can see the children's first names, so do not share it with others. You can make a new code at any time.",
        },
      },
      purpose: {
        title: 'Why we use it',
        list: {
          service:
            'Account and habit data: to provide the app you signed up for, which is our contract with you.',
          email:
            'Your email: to sign in, to reset your password and for important news about your account. We send no advertising.',
          security:
            'Technical data: to protect the accounts, a legitimate interest of ours and yours.',
          usage:
            'Totals without names, such as how many families still check habits after a month: to see whether the app is useful, a legitimate interest of ours.',
        },
      },
      recipients: {
        title: 'Who else receives data',
        intro: 'Only the services that the app relies on:',
        list: {
          hosting: 'Hetzner (Germany) hosts the server and the database.',
          email:
            'Resend (USA) sends the password reset emails. It receives your address and the text of the message, and keeps them for 30 days. The transfer to the USA relies on the standard contractual clauses of the European Union.',
          push: "Your browser's notification service (Google, Apple, Mozilla or Microsoft) delivers the notifications. Their text is encrypted, so the service cannot read it.",
          fonts:
            "Google Fonts: your browser gets the page's fonts from there, so Google sees your IP address. It does not receive your name, email or habits.",
          mailbox: 'Migadu hosts our mailbox, if you write to us.',
        },
      },
      retention: {
        title: 'How long we keep it',
        list: {
          account: 'The account, the profiles and the history: until you delete them.',
          backups:
            'Backups of the database: about 3 days. That is how much longer deleted data takes to disappear from them too.',
          queue: 'Notifications that were sent: 7 days at most.',
          logs: "The server's log: its size is limited, and old entries are deleted automatically.",
        },
      },
      browser: {
        title: 'What we keep in your browser',
        list: {
          cookie:
            'One strictly necessary cookie, which keeps you signed in. It expires after 30 days without using the app.',
          preferences:
            "A few preferences: the language, the family code on a child's device and whether you closed the message about notifications.",
        },
        note: 'We use no tracking or advertising cookies.',
      },
      rights: {
        title: 'Your rights',
        intro:
          "Law no. 195/2024 of the Republic of Moldova and the GDPR give you these rights, for your data and your children's:",
        list: {
          access: 'To get a copy of the data: Settings → My data → Download my data.',
          rectify: 'To correct it: in Settings and on the Family page.',
          erase:
            "To delete it: Settings → My data → Delete account. If you are the family's only parent, the children's profiles are deleted too.",
          object:
            'To ask us to limit its use, or to object to it. Write to us and we will answer within one month.',
          complain:
            'To complain to the National Center for Personal Data Protection of Moldova (datepersonale.md) or to the authority in your country.',
        },
      },
      changes: {
        title: 'If this policy changes',
        note: 'We also change the date at the top of the page. We announce important changes in advance.',
      },
    },
    contactTitle: 'Who is responsible for the data',
    contact: (operator: string) =>
      `${operator} runs the app and is responsible for your data. For any question or request, write to`,
  },
});
