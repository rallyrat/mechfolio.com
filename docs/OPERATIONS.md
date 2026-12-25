# Operations

Paths and names below are examples. Use the ones from your own installation.

## Background processes

| Process | Command | Purpose |
|---|---|---|
| Scheduler | cron: `* * * * * cd /path/to/apps/api && php artisan schedule:run` | Sends due reminders every hour and checks all waiting ones each night |
| Queue worker | `php artisan queue:work database --tries=3` | Ready for queued jobs. Nothing is queued yet |

Invitations and password resets are sent during the request. If the mail server fails, the invitation is listed as "Not sent" and can be sent again. Reminders are sent by the scheduled command `mechfolio:dispatch-reminders`, and only when `REMINDERS_SEND_ENABLED=true`.

Before switching reminders on, run `php artisan mechfolio:sync-reminders`, which sends nothing, and look through the Reminders screen. Every reminder that is due and whose service date is still ahead goes out in the next hourly runs, 50 at a time.

`APP_URL` and `APP_KEY` are used for the link in each email that stops reminders. Changing the key breaks the links in emails already sent.

## First account

```bash
cd apps/api
php artisan mechfolio:create-developer
```

It asks for a name, email and password. There is no web page that creates developers, and invitations always create normal users.

## Backup and restore

Back up the database and the uploaded files together, so that they match.

```bash
# Backup
pg_dump -Fc mechfolio > mechfolio-$(date +%Y%m%d).dump
tar -czf uploads-$(date +%Y%m%d).tar.gz -C apps/api/storage/app private

# Restore: this replaces what is there now
pg_restore -d mechfolio --clean --if-exists mechfolio-YYYYMMDD.dump
tar -xzf uploads-YYYYMMDD.tar.gz -C apps/api/storage/app
```

Keep a copy off the server, and test a restore into an empty database from time to time. Also keep a safe copy of `APP_KEY`: encrypted values can't be read without it.

## Phone builds

```bash
cd apps/client
npx expo run:android
npx expo run:ios
```

Store builds with EAS are not set up yet. For the web build, see [Deployment](DEPLOYMENT.md).

## Security

- There is no public registration.
- Deactivating a user revokes their access tokens and blocks their next request.
- Downloads need a signed-in user. Files are stored under random names on a private disk.
- Sign-in, password reset and invitation endpoints are rate limited, each with its own counter. After ten wrong passwords a person waits up to a minute; colleagues can still sign in.
