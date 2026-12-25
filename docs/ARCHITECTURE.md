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

1. A completed **service** job sets the next date in `service_schedules`.
2. `ReminderDispatchService::syncVehicle` keeps one waiting reminder per service, for the current owner and address. It runs when a service is completed or corrected, when a vehicle changes owner, and when a client's email, preference or archive state changes. `mechfolio:sync-reminders` repeats it for every vehicle each night.
3. Every hour, `mechfolio:dispatch-reminders` corrects and claims the reminders that are due, then sends each one while its row is locked. Two runs can't send the same reminder, and a run that is cut off is picked up by the next.
4. A failed email is tried again after 1, 6 and 24 hours. After that it stays `failed` until someone sends or dismisses it.
5. A reminder whose service date has passed is never sent automatically. It becomes `needs_attention`, for a phone call.
6. `accepted` means the mail server took the email. Nothing is called "delivered", because the app gets no delivery receipt.

The link in each reminder that stops further ones is signed and needs no account.

Sending is off unless `REMINDERS_SEND_ENABLED=true`. Until then reminders wait, and the app says that emails are off.
