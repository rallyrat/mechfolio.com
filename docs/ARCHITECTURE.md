# Architecture

## Layout

```
apps/api      Laravel 13 REST API (Sanctum, mail, scheduler)
apps/client   Expo (React Native) + Expo Router (Android, iOS, web)
docs/         Architecture, setup, deployment, operations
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
| Queue | Database driver. Nothing is queued yet: email is sent during the request or command |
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
2. Every hour, `mechfolio:dispatch-reminders` claims the reminders that are due. Each row is claimed once, so two runs can't send the same reminder.
3. The same command checks the owner, email address, email preference and archive state again, then sends.
4. The outcome is stored: `accepted` (the mail server took it), `failed` or `needs_attention`. Nothing is called "delivered", because the app gets no delivery receipt.

Sending is off unless `REMINDERS_SEND_ENABLED=true`.
