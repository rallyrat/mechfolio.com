# Staging VPS deploy (quick start)

Repo: https://github.com/rallyrat/mechfolio.app (private)

## Clone

```bash
git clone https://github.com/rallyrat/mechfolio.app.git
cd mechfolio.app
```

## API (`apps/api`)

```bash
cd apps/api
composer install --no-dev --optimize-autoloader
cp .env.example .env
php artisan key:generate
# Edit .env: APP_ENV=staging, APP_DEBUG=false, APP_URL, DB_*, MAIL_*,
# SANCTUM_STATEFUL_DOMAINS=<your-staging-host>, SESSION_SECURE_COOKIE=true (if HTTPS)
php artisan migrate --force
php artisan mechfolio:create-developer
php artisan storage:link   # if using public disk later; uploads are private by default
```

Run under PHP-FPM + Nginx/Caddy (or `php artisan serve` only for smoke tests).

Also run continuously:

```bash
php artisan queue:work database --tries=3
php artisan schedule:work
# or cron: * * * * * cd /path/to/apps/api && php artisan schedule:run
```

Keep `REMINDERS_SEND_ENABLED=false` until SMTP is verified.

## Web client (`apps/client`)

Serve the Expo **web** build behind the **same origin** as the API (or a reverse proxy that mounts `/api` + `/sanctum` to Laravel). Cookie/CSRF auth requires same-site.

```bash
cd apps/client
npm ci
# EXPO_PUBLIC_API_URL=https://staging.example.com
# EXPO_PUBLIC_SITE_URL=https://staging.example.com
npx expo export --platform web
# Serve dist/ from the same host as the API, or proxy like local npm run web
```

## Checklist before live testing

- [ ] HTTPS + secure cookies  
- [ ] Real Postgres (not the laptop `.data/postgres` folder)  
- [ ] Strong developer password (not seed demo creds)  
- [ ] Mailpit or real SMTP; confirm invites in inbox  
- [ ] Queue + scheduler running  
- [ ] Backups for DB + `storage/app`  
