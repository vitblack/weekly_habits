# Lansare pe un server

Ghid pentru o versiune beta pe un singur server (VPS cu Docker), cu HTTPS automat.

## Ce rulează

| Serviciu   | Imagine                       | Rol                                                        |
| ---------- | ----------------------------- | ---------------------------------------------------------- |
| `web`      | `apps/web/Dockerfile` (Caddy) | aplicația web, proxy spre `/api`, certificat HTTPS automat |
| `api`      | `apps/api/Dockerfile`         | API NestJS, migrații la pornire, Chromium pentru PDF       |
| `postgres` | `postgres:18`                 | datele                                                     |
| `redis`    | `redis:7.4`                   | programarea notificărilor (BullMQ)                         |

Doar `web` are porturi deschise (80 și 443).

## Pași

1. Un server cu Docker și un domeniu al cărui DNS (înregistrare A/AAAA) arată spre server.
2. Pe server, în copia repo-ului:

   ```bash
   cp .env.prod.example .env.prod   # completează-l; nu intră niciodată în git
   docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
   ```

   - `SITE_ADDRESS`: domeniul, de exemplu `deprinderi.example.org`.
   - `POSTGRES_PASSWORD`: `openssl rand -base64 32`.
   - `JWT_ACCESS_SECRET`: `openssl rand -base64 48`.
   - `VAPID_*`: `pnpm --filter @weekly-habits/api vapid` (pe orice calculator cu proiectul instalat).
   - `VAPID_SUBJECT`: o adresă de contact reală (`mailto:...`). Apple respinge notificările cu adrese de test.

3. Deschide `https://<domeniu>`. Caddy obține singur certificatul la prima cerere.

## Actualizare

```bash
git pull
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
```

API-ul aplică migrațiile noi la pornire (`prisma migrate deploy`). Migrațiile nu șterg date.

## Copii de siguranță

Baza de date e singurul lucru de salvat. De exemplu, zilnic, cu cron:

```bash
docker compose -f docker-compose.prod.yml exec -T postgres pg_dump -U habits habits | gzip > backup-$(date +%F).sql.gz
```

Păstrează copiile pe alt server și verifică din când în când că se pot restaura.

## Note

- Limitele de cereri se aplică pe adresa IP a vizitatorului: `TRUST_PROXY=1` ia adresa din antetul trimis de Caddy. Nu seta `TRUST_PROXY` dacă API-ul e expus direct.
- Fonturile foii A4 vin de la Google Fonts, și în PDF; serverul are nevoie de acces la internet.
- Mai multe instanțe de API: pornește programatorul de notificări pe una singură (`NOTIFICATIONS_SCHEDULER=false` pe celelalte); oricum, fiecare notificare are un ID unic și nu pleacă de două ori.
