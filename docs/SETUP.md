# Mechfolio local setup

## Prerequisites

- PHP 8.4+ with pgsql, mbstring, openssl, tokenizer, xml, ctype, json, fileinfo, bcmath
- Composer 2
- Node.js 22+ and npm
- PostgreSQL 17
- Mailpit (or any SMTP catcher on port 1025)

On macOS with Homebrew (example):

```bash
brew install php@8.4 composer node@22 postgresql@17 mailpit
export PATH="/opt/homebrew/opt/php@8.4/bin:/opt/homebrew/opt/php@8.4/sbin:/opt/homebrew/opt/node@22/bin:/opt/homebrew/opt/postgresql@17/bin:/opt/homebrew/bin:$PATH"
```

## Database options

### A) Project-local Postgres (used during development here)

```bash
cd "/path/to/mechfolio. app"
mkdir -p .data/postgres
initdb -D .data/postgres --locale=en_US.UTF-8 -E UTF-8 --auth=trust   # once
pg_ctl -D .data/postgres -l .data/postgres/logfile -o "-p 5433" start
createdb -p 5433 mechfolio
createdb -p 5433 mechfolio_test
```

API `.env` defaults: `DB_HOST=127.0.0.1`, `DB_PORT=5433`, `DB_DATABASE=mechfolio`, `DB_USERNAME=<your OS user>`, empty password.

### B) Docker Compose

```bash
docker compose up -d
```

Compose exposes Postgres on **5432** and Mailpit UI on **8025** (SMTP **1025**). Point `.env` `DB_PORT=5432`, `DB_USERNAME=mechfolio`, `DB_PASSWORD=mechfolio`.

## API

```bash
cd apps/api
cp .env.example .env   # if needed
php artisan key:generate
php artisan migrate --seed
php artisan mechfolio:create-developer   # interactive; preferred over seed credentials
php artisan serve                        # http://127.0.0.1:8000
```

In another terminal:

```bash
cd apps/api
php artisan queue:work database --tries=3
php artisan schedule:work                # or system cron: * * * * * php artisan schedule:run
```

Mailpit: `brew services start mailpit` → UI http://127.0.0.1:8025

### Seeded demo (development only)

`DatabaseSeeder` may create `developer@mechfolio.local` / `ChangeMeNow123!` for local demos. Prefer `mechfolio:create-developer` for real environments. Never reuse seed passwords in production.

## Client (Expo)

```bash
cd apps/client
cp .env.example .env   # optional
npm install
npm run web            # same-origin proxy on :8081 → Expo + Laravel (/api, /sanctum)
# or: npm start / npm run ios / npm run android with EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
```

- **Web:** `npm run web` starts a same-origin reverse proxy so Sanctum session cookies + CSRF work (Expo alone on a different port cannot read the API’s `XSRF-TOKEN` cookie). Direct Expo web without the proxy (`npm run web:direct`) will hit CSRF errors unless you put API and SPA on the same site.
- **Native:** login with `device_name`; token stored in Secure Store (never web `localStorage`).

## Tests

```bash
cd apps/api
php artisan test

cd ../client
npx tsc --noEmit
```

## Reminder sending

Automatic client emails stay off until:

```env
REMINDERS_SEND_ENABLED=true
```

Even then, review Mailpit/SMTP configuration first. Dispatch: `php artisan mechfolio:dispatch-reminders` (also registered on the hourly schedule in `Europe/Malta`).
