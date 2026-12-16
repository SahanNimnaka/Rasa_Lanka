# Free hosting: Vercel + Supabase + Oracle Cloud Always Free

Hosting RasaLanka at no cost, with no domain name needed.

| Part | Where | Free-plan limits that matter |
|---|---|---|
| Customer app, admin app | Vercel Hobby, two projects | Non-commercial use only |
| PostgreSQL | Supabase Free | 500 MB database; the project pauses after 7 days with no activity |
| Uploaded photos | Supabase Storage (S3 protocol) | 1 GB |
| Laravel API, scheduler, recognition (YOLO11s) | Oracle Cloud Always Free, one Ampere A1 VM | 2 OCPU and 12 GB RAM in total (since June 2026); idle VMs can be reclaimed |
| Email | Brevo Free | 300 emails a day |

YOLO11s fits easily: the whole API stack uses about 2 GB of the VM's 12 GB.

## How logins work without a domain

Sign-in uses Sanctum session cookies, which browsers only send when the app
and the API share a site. `*.vercel.app` and the VM's address are different
sites, so each web app's `vercel.json` proxies `/api/*` and `/sanctum/*` to
the VM. The browser only ever talks to the app's own Vercel address, so the
cookies are first-party there. Each app gets its own session, so signing in
to the admin app no longer signs you out of the customer app.

The VM gets free HTTPS from Caddy and Let's Encrypt on an
[sslip.io](https://sslip.io) hostname built from its IP
(`140.238.1.2` → `140-238-1-2.sslip.io`).

If you buy a domain later, you can point `api.` at the VM, set
`API_HOST` to it and re-run `deploy/set-api-host.sh`. Nothing else changes.

## 1. Supabase (database and storage)

1. Create a project in the region closest to your users (Singapore:
   `ap-southeast-1`). Save the database password.
2. **Connect → Session pooler**: copy the URI and add `?sslmode=require`.
   This is `DB_URL` and `DB_MIGRATION_URL`. (The direct connection is
   IPv6-only; the session pooler works over IPv4.)
3. **Storage → New bucket**, private, e.g. `rasalanka-media`.
4. **Storage → S3 Configuration**: note the endpoint
   (`https://<ref>.storage.supabase.co/storage/v1/s3`) and region, and create
   an access key. These are the `AWS_*` values.

## 2. Oracle Cloud VM (API, scheduler, recognition)

1. Create an **Always Free** instance in your home region: image Ubuntu 24.04,
   shape `VM.Standard.A1.Flex` with 2 OCPU and 12 GB (or 1 OCPU and 6 GB).
   Add your SSH key. If the region says "out of capacity", retry later.
2. In the instance's VCN **security list**, add ingress rules for TCP 80 and
   443 (and UDP 443) from `0.0.0.0/0`.
3. SSH in and run:

   ```sh
   git clone https://github.com/SahanNimnaka/Rasa_Lanka.git
   cd Rasa_Lanka && bash deploy/oracle/setup-vm.sh
   ```

   The repository is private: use a GitHub personal access token as the
   password, or a deploy key. Log out and back in afterwards.
4. Copy the model files from your PC into `deploy/oracle/models/`:

   ```sh
   scp best.pt ubuntu@<vm-ip>:Rasa_Lanka/deploy/oracle/models/rasalanka6_yolo11s_v2_best.pt
   scp thresholds_image.json ubuntu@<vm-ip>:Rasa_Lanka/deploy/oracle/models/thresholds_v2.json
   ```

## 3. Start the stack

```sh
cd ~/Rasa_Lanka/deploy/oracle
cp .env.example .env                          # API_HOST=<ip-with-dashes>.sslip.io
cp api.env.example api.env
cp recognition.env.example recognition.env
docker compose build                          # first build takes 10-20 minutes
docker run --rm --entrypoint php rasalanka-api:latest artisan key:generate --show   # -> APP_KEY
openssl rand -hex 32                          # -> RECOGNITION_API_KEY in both env files
# fill in every value in api.env and recognition.env, then:
docker compose up -d
docker compose exec api php artisan admin:create you@example.com
docker compose exec api php artisan recipes:import --publish
```

Never run `php artisan db:seed` in production: the seeder creates a test user.

Check: `https://<API_HOST>/up` returns 200, and
`docker compose logs recognition` shows no "model not found" error.

## 4. Vercel (the two web apps)

1. Run `bash deploy/set-api-host.sh <API_HOST>` and push to `main`, so both
   `vercel.json` files proxy to your VM.
2. Import the repository into Vercel twice:
   - Root directory `apps/customer`, env `VITE_API_URL=https://<customer>.vercel.app`
     and `VITE_RECOGNITION_ENABLED=true`.
   - Root directory `apps/admin`, env `VITE_API_URL=https://<admin>.vercel.app`.

   `VITE_API_URL` is the app's **own** address, because the API is reached
   through its proxy. Node 24 is picked up from `package.json`.
3. Put the two Vercel hosts into `api.env` (`FRONTEND_URL`,
   `CORS_ALLOWED_ORIGINS`, `SANCTUM_STATEFUL_DOMAINS`) and run
   `docker compose up -d` again.

## Updating

```sh
cd ~/Rasa_Lanka && git pull && cd deploy/oracle && docker compose up -d --build
```

Vercel redeploys the apps on every push to `main`.

## Keeping it free and running

- **Oracle idle reclaim.** Oracle can reclaim an Always Free VM when, over
  7 days, CPU (95th percentile), network and memory use are all under 20%.
  A quiet student project can hit that. Upgrading the account to
  Pay As You Go keeps Always Free resources free and stops reclaiming. Keep
  a budget alert at 0 to be safe.
- **Supabase pause.** Free projects pause after 7 days without activity;
  restore them from the dashboard. Visiting the app counts as activity.
- **Backups.** Neither free plan backs up for you. Run `pg_dump` against the
  session pooler URI from your PC now and then.
- **Large uploads.** Test a 5 MB photo upload through the Vercel proxy once
  after go-live.
