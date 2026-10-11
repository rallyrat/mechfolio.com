# Mechfolio Architecture

## Layout

```
apps/api      Laravel 13 REST API (Sanctum, queues, mail, scheduler)
apps/client   Expo (React Native) + Expo Router (Android, iOS, web)
docs/         Architecture, setup, operations
DESIGN.md     Product visual system / tokens
docker-compose.yml  Postgres + Mailpit (optional; local Postgres also supported)
```

## Stack

| Layer | Choice |
|-------|--------|
| Mobile/Web | Expo SDK 57, React Native, TypeScript, Expo Router |
| API | Laravel 13, PHP 8.4+ |
| Auth | Sanctum — cookie/CSRF sessions (web), personal access tokens (mobile) |
| DB | PostgreSQL 17 |
| Queue | Database driver |
| Mail | SMTP (Mailpit in development) |
| Files | Private local disk; optional S3-compatible disk |
| Timezone | UTC storage; Europe/Malta for scheduling |

## Auth model

- Roles: `developer`, `user` (enum on users; never accepted from client on create/update of self).
- No public registration. First developer via `php artisan mechfolio:create-developer`.
- Invitations create `user` role only; token stored as hash; single-use; resend invalidates prior.
- Deactivation revokes Sanctum tokens and blocks middleware.

## API response envelope

Success:

```json
{ "data": { }, "meta": { } }
```

Error:

```json
{
  "message": "Human-readable summary",
  "errors": { "field": ["…"] },
  "code": "optional_machine_code"
}
```

Conflict (optimistic lock): HTTP 409 with `code: "version_conflict"`.

## Domain aggregates

- Client → Vehicles (current) + OwnershipHistory
- Vehicle → Jobs, Attachments, ServiceSchedule, ReminderDeliveries
- Job → ChecklistItemSnapshots, Parts, Work Photos; client_id frozen at work time
- GarageSettings, ChecklistTemplates (developer-managed)
- AuditEvent for amendments and sensitive changes

## Reminder pipeline

1. Qualifying completed **service** job updates `service_schedules`.
2. Scheduler dispatches due reminder claims (atomic row claim).
3. Queue worker re-validates owner/email/preference/archive before send.
4. Outcomes: `accepted` (SMTP accepted), `failed`, `needs_attention` — never claim “delivered” without DSN.

Automatic sending gated by `REMINDERS_SEND_ENABLED` (default false).
