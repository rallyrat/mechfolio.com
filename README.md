# Mechfolio

Internal mechanic workshop management for one garage — Android, iOS, and web clients on a shared Laravel API and PostgreSQL database.

Clients do not have accounts. Staff search vehicles, record jobs, store private documents, and schedule annual service reminder emails.

## Repository layout

| Path | Purpose |
|------|---------|
| `apps/api` | Laravel 13 REST API (Sanctum, queues, mail, scheduler) |
| `apps/client` | Expo SDK 57 + Expo Router (TypeScript) |
| `docs/` | Architecture, setup, operations, checklist |
| `DESIGN.md` | Visual system and tokens |
| `docker-compose.yml` | Optional Postgres + Mailpit |

## Quick start

See [docs/SETUP.md](docs/SETUP.md) for exact commands.

```bash
# API
cd apps/api && php artisan migrate --seed && php artisan serve

# Queue + scheduler (separate terminals)
php artisan queue:work database
php artisan schedule:work

# Client
cd apps/client && EXPO_PUBLIC_API_URL=http://127.0.0.1:8000 npm run web
```

Create the first developer with `php artisan mechfolio:create-developer` (do not rely on seed passwords outside local demos).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Setup](docs/SETUP.md)
- [Operations](docs/OPERATIONS.md) — queues, backups, builds
- [Implementation checklist](docs/IMPLEMENTATION_CHECKLIST.md)
- [Design system](DESIGN.md)

## Assumptions

- Single garage / single tenant
- Internet required (no full offline sync)
- Europe/Malta for scheduling display; UTC storage
- Reminder SMTP sending disabled until `REMINDERS_SEND_ENABLED=true`
- Default odometer unit: kilometres; dates shown as DD/MM/YYYY
