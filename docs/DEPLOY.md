# Deploying to a server

A single VPS (sized for 2 vCPUs, 4 GB of RAM, 40 GB NVMe, AlmaLinux 10) hosts Weekly Habits alongside other projects. Ansible sets the server up from scratch; `bin/ops` deploys the app.

## What runs

```
internet ── 80/443 ── Caddy (HTTPS) ──┬── 127.0.0.1:18310  weekly-habits-web ── 18311 weekly-habits-api
                                      └── 127.0.0.1:…      another project
                      PostgreSQL (127.0.0.1:5432), shared  ── 18312 weekly-habits-redis
```

| What                                  | Started by                                     | Comes from                                          |
| ------------------------------------- | ---------------------------------------------- | --------------------------------------------------- |
| Caddy, PostgreSQL 18                  | systemd, as system services                    | `ansible/server.yml`                                |
| `weekly-habits-api`, `-web`, `-redis` | the `weekly-habits` user, with rootless Podman | `bin/ops deploy`, from `deploy/quadlet/`            |
| the app's images                      | GitHub Actions, once the checks pass           | `ghcr.io/vitblack/weekly-habits-{api,web}:<commit>` |

Each project has its own Unix user and cannot see the files, containers or database of the others.

## First installation

On your computer you need Ansible (`brew install ansible`) and an SSH key that is already on the server.

1. **DNS**: the domain's A record (and AAAA, if the server has IPv6) points to the server.
2. **Token for the images**: GitHub › Settings › Developer settings › Personal access tokens (classic), with only the `read:packages` scope.
3. **Your settings**:

   ```bash
   cd ansible
   cp inventory.example.yml inventory.yml   # git ignores it
   ```

   Fill in the server's address, the domain, the contact address, the token and the Resend key (see [Emails](#emails)). Slack and the backup bucket are optional. If your key is not `~/.ssh/id_ed25519.pub`, change `ssh_public_keys` in `group_vars/all.yml`.

4. **The server**, still from the `ansible/` directory:

   ```bash
   ansible-playbook bootstrap.yml   # once, as root: the admin user and the updates
   ansible-playbook server.yml      # everything else; safe to run again at any time
   ```

   If the provider put the key on a user other than root: `ansible-playbook bootstrap.yml -e bootstrap_user=almalinux`.

   After `server.yml`, root can no longer log in over SSH. Log in with `ssh admin@<server>` and use `sudo`.

5. **The app**, from the root of the repository, once GitHub Actions has finished for the latest commit on `main`:

   ```bash
   cp .env.example .env   # set DEPLOY_HOST
   bin/ops deploy
   ```

The HTTPS certificate is obtained automatically once the domain points to the server.

### What Ansible sets up

- **SSH**: keys only, no root, only for the `ssh-users` group, with post-quantum key exchange (OpenSSH 8.5 or later on your computer). sshd itself temporarily rejects addresses that keep failing, so fail2ban is not needed.
- **Firewall**: only SSH, 80 and 443 are open. PostgreSQL, Redis and the apps listen on 127.0.0.1 only.
- **SELinux** enforcing, and containers without privileges and with memory limits.
- **Security updates** install themselves every day. The server never reboots on its own; the daily check reports when a reboot is needed.
- 2 GB of swap, a journal kept on disk (1 GB at most), and the clock in UTC.

## Releases

| Command                   | What it does                                       |
| ------------------------- | -------------------------------------------------- |
| `bin/ops deploy`          | deploys the latest commit on `main`                |
| `bin/ops deploy <commit>` | deploys a specific commit on `main`                |
| `bin/ops rollback`        | returns to the previous release                    |
| `bin/ops status`          | the current release, the services, the memory used |
| `bin/ops logs [service]`  | the logs of `api` (default), `web` or `redis`      |
| `bin/ops stats [since]`   | how families use the app, see [Usage](#usage)      |

On a deploy, the server pulls the images, applies the migrations, then restarts the app. Requests that arrive in the meantime wait in the proxy for a few seconds. If the migrations fail, nothing is restarted. If the new release does not answer within a minute, the old one is restored.

`rollback` does not undo migrations. A migration must therefore also work with the previous release: add the new column first, and drop the old one only in a later release.

## Usage

`bin/ops stats` counts how the app is used: the families, how many of them still check habits in each of the first 4 weeks after they sign up, and how many children use it themselves. `bin/ops stats 2027-01-10` counts only the families and accounts created since that day (UTC), which leaves out older test accounts.

- It prints only totals, no names, emails or habits.
- A family counts for a week only once that week is over: `5 of 6` means that 6 families have been here that long and 5 of them checked something then. `too early` means none has.
- Deleted accounts leave nothing behind, so a family that gave up and deleted its account is not in any figure.
- Printing is not recorded.

## Database

One PostgreSQL serves all the projects. Each has a role and a database named after it (`weekly-habits` → `weekly_habits`) and cannot connect to the databases of the others. The password is generated on the server, in `~/.config/<project>/database.env`.

```bash
ssh -t admin@<server> sudo podman exec -it postgres psql weekly_habits   # console, as superuser
ssh weekly-habits@<server> cat .config/weekly-habits/database.env        # the project's address and password
ssh -NL 5433:127.0.0.1:5432 admin@<server>                               # tunnel, for DataGrip: localhost:5433
```

To change the memory and the number of connections, edit `ansible/group_vars/all.yml`, then run `ansible-playbook server.yml`. PostgreSQL restarts and the projects reconnect by themselves. To install a new minor version (18.x), change `postgres_image`; a major version needs the data migrated first.

### Backups

Every 6 hours all the databases are dumped to `/var/lib/postgres-backup` (the last 12 dumps of each). **Without a bucket, the backups are lost along with the server.** Fill in `backup_*` in `inventory.yml` with an S3 or R2 bucket, and give the bucket a lifecycle rule that deletes old dumps; the server deletes nothing there.

Also save `~/.config/weekly-habits/secrets.env` separately, in a password manager. With different `VAPID_*` keys, the existing notification subscriptions stop working.

```bash
sudo systemctl start postgres-backup    # back up now
sudo ls -l /var/lib/postgres-backup
```

To restore into a separate database, without touching production:

```bash
sudo podman exec postgres createdb --owner=weekly_habits weekly_habits_restore
sudo cat /var/lib/postgres-backup/<backup>.dump | sudo podman exec -i postgres pg_restore --dbname=weekly_habits_restore
```

To put it in place of the production one, stop the app, rename the databases and start the app again:

```bash
ssh weekly-habits@<server> systemctl --user stop weekly-habits-api
# on the server, as admin:
sudo podman exec postgres psql -c 'ALTER DATABASE weekly_habits RENAME TO weekly_habits_old'
sudo podman exec postgres psql -c 'ALTER DATABASE weekly_habits_restore RENAME TO weekly_habits'
sudo podman exec postgres psql -c 'REVOKE ALL ON DATABASE weekly_habits FROM PUBLIC'
ssh weekly-habits@<server> systemctl --user start weekly-habits-api
```

## Emails

The password reset emails go through [resend.com](https://resend.com). Without a key the app runs, but "Forgot your password?" answers that emails cannot be sent.

1. In Resend, add the app's domain and copy the DNS records it shows (DKIM, SPF and MX) to the DNS provider. In Cloudflare they must be "DNS only". Leave click and open tracking off: they would rewrite the reset links.
2. Once the domain is verified, create an API key with only "Sending access", limited to that domain.
3. Put it in `resend_api_key` in `inventory.yml` and run `ansible-playbook server.yml`. The API restarts by itself.

The emails come from `no-reply@<domain>`; set `mail_from` to change that. A failed email is in the API's log (`bin/ops logs`): `Password reset email failed`.

## Another project on the same server

1. Add it to `projects` in `ansible/group_vars/all.yml`:

   ```yaml
   - name: other-project
     database: true
     domains: [other-project.example.org]
     port: 18320
   ```

2. Run `ansible-playbook server.yml`. The project gets the user `other-project`, the database `other_project` and the domain with HTTPS.
3. Its containers run as the `other-project` user, with `Network=host`, listen on `127.0.0.1:18320` and read `DATABASE_URL` from `%h/.config/other-project/database.env`. The units in `deploy/quadlet/` and `bin/ops` are a good starting point.

Choose an unused port for each service: all the projects share 127.0.0.1. Memory is the server's limit: PostgreSQL can grow to 1 GB, and Weekly Habits to about 1.3 GB.

A project removed from the list is not deleted from the server; delete its user, its database and `/etc/caddy/sites/<project>.caddy` by hand.

## Maintenance

- **Alerts**: with `slack_webhook_url` set, Slack gets the failures (backup, updates) and, once a day, whatever is waiting for a decision: a reboot, or a disk more than 80% full. Without it, the same messages are only in the journal: `sudo journalctl -u server-check -u 'server-notify-failure@*'`. If the whole server goes down, nothing reports it; for that, use an external monitor on `https://<domain>/api/health`.
- **Reboot**: `sudo systemctl reboot`. Everything starts by itself, in the right order.
- **Other updates**: `sudo dnf upgrade`. The versions of Caddy and PostgreSQL are pinned in `group_vars/all.yml`, and that of Redis in `deploy/quadlet/weekly-habits-redis.container`.
- **Logs**: `sudo journalctl -u caddy` and `sudo journalctl -u postgres`.
- **Something is denied for no visible reason**: `sudo ausearch --input-logs -m avc -ts recent` shows what SELinux blocked.
- **Encrypted secrets in `inventory.yml`**: `ansible-vault encrypt_string '<value>' --name ghcr_token`, then run the playbooks with `--ask-vault-pass`.
- **ARM server**: change `platforms` and `runs-on` in the `images` job of `.github/workflows/ci.yml`.

## Notes

- Rate limits apply per visitor address. `TRUST_PROXY=2` counts the two proxies in front: the server's Caddy and the one in the web image.
- The fonts of the A4 sheet come from Google Fonts, in the PDF too, so the server needs internet access.
