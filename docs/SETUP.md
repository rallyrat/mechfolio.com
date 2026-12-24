# Local setup

## You need

- PHP 8.4.1 or newer with the extensions `pdo_pgsql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `fileinfo` and `bcmath`. The tests also need `gd`.
- Composer 2
- Node.js 22 and npm
- Docker, or your own PostgreSQL 17 and Mailpit

## 1. Database and mail

With Docker, from the root of the repository:

```bash
docker compose up -d
docker compose exec postgres createdb -U mechfolio mechfolio_test   # once, for the tests
```

This starts PostgreSQL on port 5433 and Mailpit, which catches every email the app sends: http://localhost:8025.

<details>
<summary>Without Docker (macOS with Homebrew)</summary>

```bash
brew install php@8.4 composer node@22 postgresql@17 mailpit
export PATH="$(brew --prefix php@8.4)/bin:$(brew --prefix node@22)/bin:$(brew --prefix postgresql@17)/bin:$PATH"

initdb -D .data/postgres --locale=en_US.UTF-8 -E UTF-8 --auth=trust
pg_ctl -D .data/postgres -l .data/postgres/logfile -o "-p 5433" start
createuser -p 5433 -s mechfolio
createdb -p 5433 -O mechfolio mechfolio
createdb -p 5433 -O mechfolio mechfolio_test
brew services start mailpit
```

</details>

## 2. API

```bash
cd apps/api
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve                    # http://localhost:8000
```

The seeder adds demo data and an account for local use: `developer@mechfolio.local` with the password `ChangeMeNow123!`. Never run it on a real server.

## 3. Client

```bash
cd apps/client
npm ci
npm run web                          # http://localhost:8081
```

`npm run web` puts the app and the API on one address, which cookie sign-in needs. `npm run web:direct` skips that, so signing in fails with a CSRF error.

For a phone or simulator, copy `.env.example` to `.env`, set `EXPO_PUBLIC_API_URL`, and run `npm run ios` or `npm run android`. A real phone can't reach `127.0.0.1` on your computer: use your computer's network address and start the API with `php artisan serve --host=0.0.0.0`.

## Tests

```bash
cd apps/api && php artisan test
cd apps/client && npx tsc --noEmit
```

## Reminders

Reminder emails are off by default. To try them, set `REMINDERS_SEND_ENABLED=true` in `apps/api/.env`, run `php artisan mechfolio:dispatch-reminders`, and look in Mailpit.
