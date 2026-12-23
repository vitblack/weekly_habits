# Lansare pe server

Un singur VPS (gândit pentru 2 vCPU, 4 GB RAM, 40 GB NVMe, AlmaLinux 10) găzduiește Weekly Habits și, alături, alte proiecte. Ansible pregătește serverul de la zero; `bin/ops` livrează aplicația.

## Ce rulează

```
internet ── 80/443 ── Caddy (HTTPS) ──┬── 127.0.0.1:18310  weekly-habits-web ── 18311 weekly-habits-api
                                      └── 127.0.0.1:…      alt proiect
                      PostgreSQL (127.0.0.1:5432), comun   ── 18312 weekly-habits-redis
```

| Ce                                    | Cine îl pornește                            | De unde vine                                        |
| ------------------------------------- | ------------------------------------------- | --------------------------------------------------- |
| Caddy, PostgreSQL 18                  | systemd, ca servicii ale serverului         | `ansible/server.yml`                                |
| `weekly-habits-api`, `-web`, `-redis` | userul `weekly-habits`, cu Podman fără root | `bin/ops deploy`, din `deploy/quadlet/`             |
| imaginile aplicației                  | GitHub Actions, după ce trec verificările   | `ghcr.io/vitblack/weekly-habits-{api,web}:<commit>` |

Fiecare proiect are userul lui Unix și nu vede fișierele, containerele sau baza de date ale celorlalte.

## Prima instalare

Ai nevoie, pe calculatorul tău, de Ansible (`brew install ansible`) și de cheia SSH pusă deja pe server.

1. **DNS**: înregistrarea A (și AAAA, dacă serverul are IPv6) a domeniului arată spre server.
2. **Token pentru imagini**: GitHub › Settings › Developer settings › Personal access tokens (classic), doar cu dreptul `read:packages`.
3. **Setările tale**:

   ```bash
   cd ansible
   cp inventory.example.yml inventory.yml   # git îl ignoră
   ```

   Completează adresa serverului, domeniul, adresa de contact și tokenul. Slack și bucket-ul pentru backup sunt opționale. Dacă cheia ta nu e `~/.ssh/id_ed25519.pub`, schimbă `ssh_public_keys` în `group_vars/all.yml`.

4. **Serverul**, tot din directorul `ansible/`:

   ```bash
   ansible-playbook bootstrap.yml   # o singură dată, ca root: userul admin și actualizările
   ansible-playbook server.yml      # restul; se poate rula oricând din nou
   ```

   Dacă furnizorul a pus cheia pe alt user decât root: `ansible-playbook bootstrap.yml -e bootstrap_user=almalinux`.

   După `server.yml`, root nu mai poate intra prin SSH. Intri cu `ssh admin@<server>` și folosești `sudo`.

5. **Aplicația**, din rădăcina repo-ului, după ce GitHub Actions a terminat pentru ultimul commit de pe `main`:

   ```bash
   cp .env.example .env   # pune DEPLOY_HOST
   bin/ops deploy
   ```

Certificatul HTTPS se obține singur, când domeniul arată spre server.

### Ce setează Ansible

- **SSH**: doar cu cheie, fără root, doar pentru grupul `ssh-users`, cu schimb de chei post-cuantic (OpenSSH 8.5 sau mai nou pe calculatorul tău). Adresele care tot greșesc sunt respinse temporar chiar de sshd, așa că nu e nevoie de fail2ban.
- **Firewall**: deschise doar SSH, 80 și 443. PostgreSQL, Redis și aplicațiile ascultă numai pe 127.0.0.1.
- **SELinux** activ (enforcing), containere fără privilegii și cu limite de memorie.
- **Actualizările de securitate** se instalează singure, zilnic. Serverul nu repornește niciodată singur; verificarea zilnică anunță când e nevoie.
- Swap de 2 GB, jurnal păstrat pe disc (cel mult 1 GB), ceas în UTC.

## Livrarea

| Comandă                   | Ce face                                             |
| ------------------------- | --------------------------------------------------- |
| `bin/ops deploy`          | livrează ultimul commit de pe `main`                |
| `bin/ops deploy <commit>` | livrează un anumit commit de pe `main`              |
| `bin/ops rollback`        | revine la versiunea dinainte                        |
| `bin/ops status`          | versiunea curentă, serviciile, memoria folosită     |
| `bin/ops logs [serviciu]` | jurnalul pentru `api` (implicit), `web` sau `redis` |

La un deploy, serverul descarcă imaginile, aplică migrațiile, apoi repornește aplicația. Cererile venite între timp așteaptă în proxy câteva secunde. Dacă migrațiile eșuează, nu se repornește nimic. Dacă versiunea nouă nu răspunde într-un minut, revine cea veche.

`rollback` nu anulează migrațiile. O migrație trebuie deci să meargă și cu versiunea dinainte: întâi adaugi coloana, iar pe cea veche o ștergi abia într-o versiune următoare.

## Baza de date

Un singur PostgreSQL pentru toate proiectele. Fiecare are un rol și o bază cu numele lui (`weekly-habits` → `weekly_habits`) și nu se poate conecta la bazele celorlalte. Parola se generează pe server, în `~/.config/<proiect>/database.env`.

```bash
ssh -t admin@<server> sudo podman exec -it postgres psql weekly_habits   # consolă, ca superuser
ssh weekly-habits@<server> cat .config/weekly-habits/database.env        # adresa și parola proiectului
ssh -NL 5433:127.0.0.1:5432 admin@<server>                               # tunel, pentru DataGrip: localhost:5433
```

Memoria și numărul de conexiuni se schimbă în `ansible/group_vars/all.yml`, apoi `ansible-playbook server.yml`. PostgreSQL repornește și proiectele se reconectează singure. O versiune minoră nouă (18.x) se instalează schimbând `postgres_image`; una majoră cere întâi mutarea datelor.

### Copii de siguranță

La fiecare 6 ore se salvează toate bazele în `/var/lib/postgres-backup` (ultimele 12 copii ale fiecăreia). **Fără un bucket, copiile se pierd odată cu serverul.** Completează `backup_*` în `inventory.yml` cu un bucket S3 sau R2 și pune pe el o regulă care șterge copiile vechi; serverul nu șterge nimic de acolo.

Salvează separat, într-un manager de parole, și `~/.config/weekly-habits/secrets.env`. Cu alte chei `VAPID_*`, abonamentele la notificări existente nu mai merg.

```bash
sudo systemctl start postgres-backup    # o copie acum
sudo ls -l /var/lib/postgres-backup
```

Restaurare într-o bază separată, fără să atingi producția:

```bash
sudo podman exec postgres createdb --owner=weekly_habits weekly_habits_restore
sudo cat /var/lib/postgres-backup/<copie>.dump | sudo podman exec -i postgres pg_restore --dbname=weekly_habits_restore
```

Ca s-o pui în locul celei din producție, oprește aplicația, schimbă numele bazelor și pornește-o:

```bash
ssh weekly-habits@<server> systemctl --user stop weekly-habits-api
# pe server, ca admin:
sudo podman exec postgres psql -c 'ALTER DATABASE weekly_habits RENAME TO weekly_habits_old'
sudo podman exec postgres psql -c 'ALTER DATABASE weekly_habits_restore RENAME TO weekly_habits'
sudo podman exec postgres psql -c 'REVOKE ALL ON DATABASE weekly_habits FROM PUBLIC'
ssh weekly-habits@<server> systemctl --user start weekly-habits-api
```

## Alt proiect pe același server

1. Adaugă-l la `projects` în `ansible/group_vars/all.yml`:

   ```yaml
   - name: alt-proiect
     database: true
     domains: [alt-proiect.example.org]
     port: 18320
   ```

2. Rulează `ansible-playbook server.yml`. Proiectul primește userul `alt-proiect`, baza `alt_proiect` și domeniul cu HTTPS.
3. Containerele lui rulează ca userul `alt-proiect`, cu `Network=host`, ascultă pe `127.0.0.1:18320` și citesc `DATABASE_URL` din `%h/.config/alt-proiect/database.env`. Unitățile din `deploy/quadlet/` și `bin/ops` sunt un bun punct de plecare.

Alege pentru fiecare serviciu un port nefolosit: toate proiectele împart 127.0.0.1. Memoria e limita serverului: PostgreSQL poate ajunge la 1 GB, iar Weekly Habits la circa 1,3 GB.

Un proiect scos din listă nu se șterge de pe server; userul, baza și `/etc/caddy/sites/<proiect>.caddy` se șterg de mână.

## Întreținere

- **Alerte**: cu `slack_webhook_url` completat, Slack primește eșecurile (backup, actualizări) și, o dată pe zi, ce așteaptă o decizie: o repornire sau un disc plin peste 80%. Fără el, aceleași mesaje sunt doar în jurnal: `sudo journalctl -u server-check -u 'server-notify-failure@*'`. Dacă serverul cade cu totul, nu anunță nimeni; pentru asta folosește un monitor extern pe `https://<domeniu>/api/health`.
- **Repornire**: `sudo systemctl reboot`. Totul pornește singur, în ordinea potrivită.
- **Restul actualizărilor**: `sudo dnf upgrade`. Caddy și PostgreSQL au versiunile fixate în `group_vars/all.yml`, iar Redis în `deploy/quadlet/weekly-habits-redis.container`.
- **Jurnale**: `sudo journalctl -u caddy` și `sudo journalctl -u postgres`.
- **Ceva e refuzat fără motiv vizibil**: `sudo ausearch --input-logs -m avc -ts recent` arată ce a blocat SELinux.
- **Secrete criptate în `inventory.yml`**: `ansible-vault encrypt_string '<valoare>' --name ghcr_token`, apoi rulează playbook-urile cu `--ask-vault-pass`.
- **Server ARM**: schimbă `platforms` și `runs-on` la jobul `images` din `.github/workflows/ci.yml`.

## Note

- Limitele de cereri se aplică pe adresa vizitatorului. `TRUST_PROXY=2` numără cele două proxy-uri din față: Caddy-ul serverului și cel din imaginea web.
- Fonturile foii A4 vin de la Google Fonts, și în PDF; serverul are nevoie de acces la internet.
