# Mechfolio operations

## Queue and scheduler

| Process | Command | Purpose |
|---------|---------|---------|
| Queue worker | `php artisan queue:work database --tries=3` | Invitation/reminder mail and async work |
| Scheduler | `php artisan schedule:work` (dev) or cron `* * * * * cd /path/apps/api && php artisan schedule:run` | Claims due reminders hourly |

Reminder send is gated by `REMINDERS_SEND_ENABLED` (default `false`). Outcomes are stored as `accepted` (SMTP accepted), `failed`, or `needs_attention` — never labelled “delivered” without a delivery receipt.

## Secure first developer

```bash
cd apps/api
php artisan mechfolio:create-developer
```

Interactive prompts for name, email, and password. No web endpoint creates developers. Invitations always create `user` role.

## Backup and restore

### Database

```bash
# Backup
pg_dump -p 5433 -Fc mechfolio > backups/mechfolio-$(date +%Y%m%d).dump

# Restore
pg_restore -p 5433 -d mechfolio --clean --if-exists backups/mechfolio-YYYYMMDD.dump
```

Adjust host/port/user for Docker Compose (`-p 5432 -U mechfolio`).

### Private uploads

Files live on the `private` disk (`apps/api/storage/app/private` by default).

```bash
tar -czf backups/uploads-$(date +%Y%m%d).tar.gz -C apps/api/storage/app private
# Restore
tar -xzf backups/uploads-YYYYMMDD.tar.gz -C apps/api/storage/app
```

If using S3-compatible storage, use your provider’s snapshot/versioning tools and keep DB + object store backups time-aligned.

## Build instructions

### Web

```bash
cd apps/client
npx expo export --platform web
```

Serve the export with HTTPS behind your reverse proxy; API remains separate.

### Android / iOS

```bash
cd apps/client
npx expo prebuild   # if using native projects
npx expo run:android
npx expo run:ios
# or EAS Build when configured (not set up in this repo by default)
```

Native simulators/devices were not required for API verification; see limitations.

## Security notes

- No public registration.
- Deactivation revokes Sanctum tokens and blocks the `active` middleware.
- Attachment download requires auth; files use random storage names on a private disk.
- Rate limits apply to login, password reset, and invitation endpoints.
