# Mechfolio API

The REST API behind the Mechfolio web and phone apps. Laravel 13, PHP 8.4, PostgreSQL 17, Sanctum.

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

| Path | What it holds |
|---|---|
| `app/Http/Controllers/Api` | Endpoints, listed in `routes/api.php` |
| `app/Services` | Business rules: jobs, mileage, service schedules, reminders, attachments |
| `app/Policies` | Who may do what |
| `app/Console/Commands` | `mechfolio:create-developer`, `mechfolio:dispatch-reminders` and `mechfolio:sync-reminders` |
| `tests/Feature` | API tests. They need a PostgreSQL database named `mechfolio_test` |

```bash
php artisan test
vendor/bin/pint --dirty
```

See [Setup](../../docs/SETUP.md) and [Architecture](../../docs/ARCHITECTURE.md).
