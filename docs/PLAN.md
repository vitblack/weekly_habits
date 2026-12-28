# Weekly Habits — Plan de proiect

## Stare implementare

Actualizat: 28 decembrie 2026.

| Etapă                                                           | Stare      |
| --------------------------------------------------------------- | ---------- |
| 0. Fundație (monorepo, CI, DB, design tokens)                   | ✅ gata    |
| 1. Autentificare și conturi (părinte, personal, copii cu PIN)   | ✅ gata    |
| 2. Deprinderi (CRUD, frecvențe, data de început, șabloane)      | ✅ gata    |
| 3. Urmărire (Azi, Săptămâna, bifare un click, „formată”, serii) | ✅ gata    |
| 4. Print A4 (din browser și PDF generat pe server)              | ✅ gata    |
| 5. Notificări (Web Push, PWA, reamintiri programate)            | ✅ gata    |
| 6. Finisare și lansare                                          | ✅ gata    |
| Pregătirea serverului (Ansible, Podman, `docs/DEPLOY.md`)       | ✅ gata    |
| Aplicația e live pe server                                      | ✅ gata    |
| Resetarea parolei prin email (Resend)                           | ✅ gata    |
| Beta cu 5–10 familii (pe un server, vezi `docs/DEPLOY.md`)      | ⏳ urmează |
| Faza 2 — iOS, Faza 3 — Android                                  | ⏳         |

Abateri de la planul inițial:

- Rolurile din model sunt `User.kind` = `ADULT` / `CHILD` plus rolul în familie (`OWNER` / `PARENT` / `CHILD`); contul „Părinte” = adult cu familie, contul „Personal” = adult fără familie (se poate transforma oricând în cont de familie).
- Iconițele deprinderilor sunt SVG (Lucide), nu emoji, ca să arate la fel pe orice dispozitiv.
- Print: foaia A4 e o singură componentă React (pachetul `packages/print`), folosită în browser și randată pe server de Chromium pentru PDF. PDF-ul e generat pe loc, nu prin coadă BullMQ: durează sub o secundă.
- Notificări:
  - Reamintirile merg pe dispozitivele persoanei căreia îi e atribuită deprinderea; copilul le primește pe telefonul sau tableta lui. Reamintirile programate la aceeași oră se strâng într-o singură notificare și nu pleacă dacă deprinderea e deja bifată.
  - Butonul „Făcut” apare doar când notificarea e despre o singură deprindere. Folosește un token semnat, valabil 36 de ore, care nu poate fi folosit ca token de acces.
  - Rezumatul serii merge la adulți, la ora aleasă (implicit 20:00). Pleacă doar dacă a rămas ceva nebifat, la ei sau la copii.
  - Orele de liniște se aplică la toate notificările.
  - Service worker-ul nu păstrează încă nimic în cache pentru folosire offline.
- Etapa 6:
  - Statistici: pagina „Progres” (procent pe săptămână, pe deprinderi, serii, galeria deprinderilor formate).
  - Limbi: română și engleză. Mesajele de validare circulă ca chei și se traduc pe client; notificările și PDF-ul folosesc limba contului.
  - Securitate: PIN-ul copilului se blochează 15 minute după 5 încercări greșite; parola se poate schimba (deconectează celelalte dispozitive); antete de securitate (helmet).
  - GDPR: export JSON al tuturor datelor și ștergerea contului (ultimul părinte șterge și profilurile copiilor).
  - Accesibilitate: fiecare ecran trece verificarea automată WCAG 2.1 AA (axe-core) în testele de browser.
  - Parola uitată se resetează cu un link trimis prin email, valabil o oră și o singură dată. Nu era în planul inițial. Emailurile pleacă prin Resend, de pe domeniul aplicației.
  - Pregătiri pentru beta: politica de confidențialitate (`/privacy`, în română și engleză, cu link la înregistrare și la adăugarea unui copil) și „Trimite o părere” în Setări, un email către `contact@bordeianu.md`. Ghidul pentru familii e la `/guide`, public, în ambele limbi. Cât ține beta, `robots.txt` (`apps/web/public/`) oprește toate motoarele de căutare; de deschis la lansare. `bin/ops stats` arată cum e folosită aplicația, doar în totaluri: câte familii mai bifează în primele 4 săptămâni și câți copii intră singuri. Printările nu se înregistrează.
  - Al doilea părinte: intră în familie cu un link pe care îl trimite primul (valabil 3 zile, o singură dată). Familia are cel mult doi părinți. Fiecare gestionează copiii, dar nu vede deprinderile care sunt doar ale celuilalt. Oricare poate ieși din familie, iar proprietarul îl poate scoate pe celălalt; copiii rămân la cel rămas.
  - Nu s-a făcut încă: tema întunecată și folosirea offline.

Aplicație pentru formarea deprinderilor (habits), pentru familii și pentru uz personal.
Punctul de plecare este calendarul existent `Calendar Saptamanal.html` (A4 landscape, Alex & Max), care definește deja modelul de bază:

| În calendarul actual                                           | În aplicație                                                   |
| -------------------------------------------------------------- | -------------------------------------------------------------- |
| **Dailies** – „Obiceiurile mele zilnice” (tabel L–D cu căsuțe) | Deprindere zilnică                                             |
| **Sarcini regulate ★** – ex. „Exerciții fizice” Lun/Mie/Vin    | Deprindere în anumite zile ale săptămânii                      |
| **Obiectivele lunii** – „Țintește sus”                         | Obiectiv lunar (bifat o singură dată)                          |
| `DAILY_COMMON` + `DAILY_BY[copil]`                             | Deprinderi atribuite mai multor profiluri / unui singur profil |
| Culoare per copil (albastru / portocaliu)                      | Culoare de accent per profil                                   |

Ordinea livrării: **Web → iOS → Android**.

---

## 1. Funcționalități

### 1.1 Conturi

- **Cont Părinte**
  - Creează și gestionează **subconturi** (copii): nume, vârstă, avatar, culoare de accent.
  - Creează deprinderi pentru unul sau mai mulți copii (echivalentul `DAILY_COMMON` / `DAILY_BY`).
  - Vede progresul fiecărui copil; poate bifa în numele copilului.
  - Setează ce are voie copilul: doar bifează / își poate propune deprinderi (aprobate de părinte).
  - Poate invita un al doilea părinte în aceeași familie.
- **Cont Personal**
  - Își gestionează propriile deprinderi.
  - Un cont părinte își poate urmări și propriile deprinderi (un părinte este și „profil personal”).
- **Subcont copil**
  - Autentificare fără email: cod familie + nume + PIN (sau QR scanat de pe telefonul părintelui).
  - Interfață simplificată: doar ecranul „Azi” și calendarul săptămânii.

### 1.2 Deprinderi

- Creare: titlu, icon/emoji, culoare, descriere opțională.
- **Data de început** (din ce zi începe implementarea) și opțional data de sfârșit.
- Frecvență: zilnic / anumite zile ale săptămânii / de X ori pe săptămână / obiectiv lunar.
- Oră de reamintire (opțional, mai multe pe zi — ex. „apă salină dimineața și seara”).
- Condiții opționale („dacă este nevoie”) – deprinderea poate fi marcată „nu a fost cazul” fără a strica seria.
- Stări: **Activă → Formată (finalizată) → Arhivată**.

### 1.3 Urmărire

- **Un click = făcut azi** (cu anulare imediată / undo).
- **Un click = deprinderea a fost implementată** (marcată „Formată”): iese din lista zilnică și intră în secțiunea „Deprinderi formate” (galerie de realizări). Se poate reactiva.
- Serii (streak), procent pe săptămână / lună, confetti discret la bifare (bucurie pentru copii).

### 1.4 Notificări

- Reamintire la ora setată pentru deprinderea curentă, cu acțiune „Făcut” direct din notificare (pe mobil).
- Rezumat seara pentru părinte: ce a rămas nebifat la copii.
- Ore de liniște; fusul orar al utilizatorului.

### 1.5 Print A4 – calendar săptămânal

- Reproduce designul actual: antet cu nume/vârstă/lună/săptămâna ISO, 7 coloane cu sarcinile regulate ★, coloana „Obiectivele lunii”, tabelul Dailies.
- Selectare săptămână + profil(uri); **un copil pe pagină**, toți copiii într-un singur print.
- Variante: gol (de completat de mână) sau cu bifările deja făcute în aplicație.
- Export PDF.

### 1.6 Interfață

- Clar, intuitiv, modern: ecranul principal „Azi” = o listă de carduri mari, bifabile dintr-un atingere.
- Mobile-first, responsive, temă luminoasă/întunecată, accesibilitate (contrast, ținte mari de atingere, tastatură).
- Limbi: română (implicit), engleză; ușor de adăugat altele.

---

## 2. Arhitectură și tehnologii

### 2.1 Monorepo

```
weekly-habits/
  apps/
    api/        NestJS
    web/        React (Vite)
    mobile/     React Native (Expo)  ← faza 2
  packages/
    shared/     tipuri TS, scheme Zod, logica de recurență/date, i18n
    api-client/ client generat din OpenAPI + hooks TanStack Query
    ui-tokens/  culori, spațieri, tipografie comune web + mobil
```

Unelte: **pnpm workspaces + Turborepo**, TypeScript strict peste tot, ESLint + Prettier, GitHub Actions (lint, test, build).

### 2.2 Backend – NestJS

- **PostgreSQL + Prisma** (migrații, tipuri generate).
- Auth: JWT access token scurt + refresh token rotativ (cookie httpOnly pe web), parole cu argon2; login Google + **Sign in with Apple** (obligatoriu în App Store dacă oferim login social).
- Autorizare pe roluri: `PARENT`, `PERSONAL`, `CHILD` + verificare de apartenență la familie (guard NestJS).
- **Redis + BullMQ** pentru programarea notificărilor și job-uri (rezumat seară, generare PDF).
- Notificări: Web Push (VAPID) acum; Expo Push (APNs/FCM) pentru mobil.
- PDF: **Playwright/Chromium** randează pagina de print → PDF (aceeași sursă HTML/CSS ca în browser).
- OpenAPI (Swagger) → client tipizat pentru web și mobil.
- Validare cu Zod (scheme partajate cu frontend-ul), rate limiting, Helmet, logging (pino), Sentry.

### 2.3 Web – React

- **Vite + React + TypeScript**, React Router.
- **TanStack Query** (cache + update optimist pentru bifare instant), Zustand pentru starea UI.
- **Tailwind CSS + shadcn/ui** (Radix – accesibil), icoane Lucide, animații Framer Motion.
- React Hook Form + Zod; date-fns pentru date (săptămâna ISO, luni ca prima zi).
- PWA: instalabilă pe telefon, service worker pentru Web Push — acoperă utilizatorii de mobil până apar aplicațiile native.
- Pagina de print: componentă React cu `@page { size: A4 landscape }`, portată din `Calendar Saptamanal.html`.

### 2.4 Mobil – recomandare: **React Native cu Expo**

De ce:

- Același limbaj (TypeScript) și aceeași echipă ca pe web; refolosim `shared`, `api-client`, logica de recurență, i18n, validările.
- **Un singur cod pentru iOS și Android** – faza Android devine în mare parte testare, ajustări și publicare.
- Expo: build-uri în cloud (EAS Build) fără a depinde de configurarea locală, actualizări OTA (EAS Update), `expo-notifications` cu acțiuni în notificare.
- Navigare: Expo Router. Stil: NativeWind (Tailwind pe mobil → aceleași token-uri ca pe web).
- Stocare offline: TanStack Query persistat + coadă de bifări trimise la revenirea conexiunii.
- Ulterior: widget iOS „Azi” (necesită un mic modul nativ Swift/WidgetKit).

Alternative analizate: Flutter (bun, dar alt limbaj, zero cod partajat cu React), Swift + Kotlin nativ (dublu efort) — nerecomandate pentru acest proiect.

### 2.5 Infrastructură

- Web: Vercel sau Cloudflare Pages.
- API + Redis + worker: Railway / Render / Fly.io (sau un VPS cu Docker Compose).
- Postgres gestionat (Neon / Supabase / Railway) cu backup zilnic.
- Medii: `dev`, `staging`, `production`. Monitorizare: Sentry + uptime check.

---

## 3. Modelul de date (schiță)

```
User           id, email?, passwordHash?, name, role(PARENT|PERSONAL|CHILD),
               timezone, locale, familyId?, pinHash? (copii), avatar, accentColor, birthYear?
Family         id, name, inviteCode
FamilyMember   familyId, userId, role(OWNER|PARENT|CHILD)

Habit          id, ownerId (cine a creat), title, icon, color, description,
               kind(DAILY|WEEKDAYS|TIMES_PER_WEEK|MONTHLY_GOAL),
               weekdays (bitmask L..D), timesPerWeek?, optional (dacă este nevoie),
               startDate, endDate?, status(ACTIVE|ESTABLISHED|ARCHIVED),
               establishedAt?, sortOrder
HabitAssignee  habitId, userId          ← aceeași deprindere pentru mai mulți copii
Reminder       habitId, userId, time (HH:mm), weekdays
HabitLog       habitId, userId, date (YYYY-MM-DD, local), status(DONE|SKIPPED),
               loggedById, loggedAt     ← unic pe (habitId, userId, date)
PushSubscription userId, platform(WEB|IOS|ANDROID), token/endpoint
```

Regulă importantă: data unei bifări se stochează ca **dată locală** a utilizatorului (nu timestamp UTC), ca bifarea de la 23:30 să nu ajungă în ziua următoare.

---

## 4. Ecrane

**Web și mobil**

1. Onboarding: înregistrare → alegere tip cont (Familie / Personal) → adăugare copii → prima deprindere din șabloane („Îmi fac patul”, „Citesc 30 min”…).
2. **Azi** – carduri mari cu bifare dintr-un click; selector de profil (pentru părinte); progres zilnic.
3. **Săptămâna** – grilă 7 zile identică vizual cu calendarul tipărit; bifare direct în grilă.
4. **Deprinderi** – listă, creare/editare (pași simpli: ce? → cât de des? → din ce zi? → reamintire?).
5. **Deprinderi formate** – galerie de realizări.
6. **Familie** – gestionare copii, PIN-uri, permisiuni, al doilea părinte.
7. **Print** – alegere săptămână + profiluri + variantă (goală / cu bifări) → previzualizare → Print / PDF.
8. **Setări** – notificări, ore de liniște, limbă, temă, fus orar, export/ștergere date.

---

## 5. Etape și estimări (1 dezvoltator full-stack, orientativ)

### Faza 1 — Web (≈ 10–12 săptămâni)

| #   | Etapă                    | Durată    | Rezultat                                                                                                     |
| --- | ------------------------ | --------- | ------------------------------------------------------------------------------------------------------------ |
| 0   | Fundație                 | 1 săpt.   | Monorepo, CI, Postgres/Prisma, design system (tokens, componente), wireframe-uri                             |
| 1   | Autentificare și conturi | 1,5 săpt. | Înregistrare/login, părinte + subconturi copii (PIN), cont personal, familie                                 |
| 2   | Deprinderi               | 2 săpt.   | CRUD, frecvențe, data de început, atribuire mai multor copii, șabloane                                       |
| 3   | Urmărire                 | 1,5 săpt. | Ecran Azi, bifare un click (optimist + undo), „Formată”, serii, vizualizare Săptămână                        |
| 4   | Print A4                 | 1 săpt.   | Pagină de print portată din calendarul existent, multi-profil, PDF pe server                                 |
| 5   | Notificări               | 1 săpt.   | Web Push + PWA, reamintiri programate (BullMQ), rezumat seară părinte                                        |
| 6   | Finisare și lansare      | 2 săpt.   | Statistici, i18n RO/EN, accesibilitate, teste E2E (Playwright), GDPR (export/ștergere), beta cu 5–10 familii |

### Faza 2 — iOS (≈ 5–6 săptămâni)

- Aplicația Expo: auth, Azi, Săptămâna, deprinderi, familie (refolosind `shared` + `api-client`).
- Notificări push native cu acțiunea „Făcut” din notificare; mod offline.
- Sign in with Apple, ecran de ștergere cont (cerințe App Store), politică de confidențialitate, TestFlight → App Store.
- Atenție: aplicația se publică ca aplicație de **familie/productivitate pentru părinți**, nu în categoria „Kids” (reguli mult mai stricte).

### Faza 3 — Android (≈ 2 săptămâni)

- Același cod; testare pe dispozitive, canale de notificare, permisiunea de notificări (Android 13+), icon adaptiv.
- Google Play: Data Safety form, testare închisă (obligatorie pentru conturi noi de dezvoltator) → lansare.

### Ulterior (backlog)

Widget-uri iOS/Android, recompense/puncte pentru copii, sincronizare cu calendar, deprinderi cu cantitate (ex. „2 litri apă”), abonament premium.

---

## 6. Calitate și securitate

- Teste: unitare pentru logica de recurență și serii (cea mai expusă la bug-uri: fusuri orare, schimbarea orei, săptămâna ISO), integrare pe API, E2E pe fluxurile principale.
- Date ale copiilor: minime (prenume, an naștere opțional), fără email pentru copii, contul e creat de părinte (consimțământ parental – GDPR).
- Copilul nu poate vedea/modifica datele altor familii; toate interogările filtrate pe `familyId`.

---

## 7. Întrebări deschise

1. Copiii folosesc propriul dispozitiv sau doar dispozitivul părintelui?
2. Copilul își poate crea singur deprinderi sau doar părintele?
3. Este nevoie de mai mulți părinți / bunici în aceeași familie din prima versiune?
4. Model de business: gratuit, freemium sau abonament? (influențează arhitectura din etapa 1)
5. Limbi la lansare: doar română sau și engleză / rusă?
6. Secțiunile din calendarul tipărit (zile libere cu linii de scris, Obiectivele lunii) rămân fixe sau devin configurabile?
