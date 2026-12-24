# Deployment

| Branch | Site | Database migrations |
|---|---|---|
| `dev` | https://staging.mechfolio.com | Run automatically |
| `main` | https://mechfolio.com | Run by hand, after a backup |

## What happens on a push

1. [GitHub Actions](../.github/workflows/deploy.yml) runs the API tests and the client type check.
2. The server checks every minute for a new commit whose tests passed. It pulls the code; GitHub has no access to the server.
3. It builds the release in a new folder, then switches to it in one step. Visitors stay on the old release until then.
4. If the health check at `/up` fails, it switches back to the previous release.
5. The GitHub run waits for `/deploy-status.txt` on the site and shows the result.

A live release with a pending migration stops before the switch and leaves the site as it was. An operator then backs up the database and runs the migration.

`main` is protected: changes need a pull request with both test jobs passing, and only merge commits are allowed.

## Server requirements

- PHP 8.4.1 or newer with FPM and the extensions listed in [Setup](SETUP.md)
- PostgreSQL 17, Nginx, Composer 2, Node.js 22
- A process manager for the queue worker, and cron for the scheduler (see [Operations](OPERATIONS.md))
- About 1 GB of free memory for the web build

The web app and the API must share one origin, because the web app signs in with a cookie. Nginx serves the static export from `apps/client/dist` and sends `/api`, `/sanctum` and `/up` to Laravel. Dynamic pages are exported as templates such as `clients/[id]/index.html`, so they need a matching rule.

## Building the web app

```bash
cd apps/client
npm ci
EXPO_PUBLIC_API_URL=https://example.com EXPO_PUBLIC_SITE_URL=https://example.com \
  npx expo export --platform web --clear
```

The addresses are fixed at build time, so each site needs its own build. Keep `--clear`: a reused cache can carry over the address of another build.

## Production settings

Start from `apps/api/.env.example` and change at least:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://example.com
FRONTEND_URL=https://example.com
CORS_ALLOWED_ORIGINS=https://example.com
SANCTUM_STATEFUL_DOMAINS=example.com
SESSION_DOMAIN=null
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
```

Run `php artisan config:cache` after every change. Never run the database seeder in production: it adds demo data and an account with a known password. Create the first account with `php artisan mechfolio:create-developer`.
