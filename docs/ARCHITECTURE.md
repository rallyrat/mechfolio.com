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
- Invitations create `user` role only; token stored as hash; single-use; resend invalidates prior. `sent_at` stays empty when the email failed, and the invitation can be sent again.
- Email addresses are stored and looked up in lower case.
- Every public endpoint has its own named rate limit (`AppServiceProvider`). Failed sign-ins are counted per email and internet address, with a wider limit per address, because a whole garage shares one.
- After signing in, people return to the page they asked for. Only this app's own pages are accepted (`pageAfterSignIn`).
- On the web, only requests that change something fetch a CSRF cookie first. The page asks who is signed in while the app is still downloading, and `apiRequest` takes that answer.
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

Conflict (optimistic lock): HTTP 409 with `code: "version_conflict"`. Editing, archiving, restoring and transferring all need the record's `version`.

## Domain aggregates

- Client → Vehicles (current) + OwnershipHistory
- Vehicle → Jobs, Attachments, ServiceSchedule, ReminderDeliveries
- Job → ChecklistItemSnapshots, Parts, Work Photos; client_id frozen at work time
- GarageSettings, ChecklistTemplates (developer-managed). Exactly one checklist is in use, which a unique index guards; a new one takes over when it is saved. Jobs already started keep their tasks.
- AuditEvent for amendments and sensitive changes: corrected mileage, ownership transfers, clients archived and restored

## Rules

- A completed job is changed only by amending it, and a cancelled job not at all. Every direct change goes through `WorkJobController::changeOpenJob`, which holds the same lock as completing.
- Anyone can archive a client; only a `developer` can restore one. An archived client gets no reminders, vehicles or jobs.
- Mileage is compared as distance, so miles and kilometres can be mixed. A vehicle keeps its own unit.

## Search

`RecordSearch` serves the search box, the pickers and the job list. Every word typed must be found, in any order, in the plate, make, model, VIN or names. Accents and apostrophes are ignored, and phone numbers match with or without the country code. This is done inside the query, so there is no search column to keep up to date and no database extension to install.

## Creating records

- Forms send an `Idempotency-Key`. `CreateOnce` keeps it with the new record for a week, so the same request sent twice returns the first record instead of creating a second.
- An email, phone number or VIN that is saved already gets a 422 with the code `possible_duplicate` and the `matches`. The same request with `accept_duplicate` saves it. Families share phones, so this only warns.
- A plate that is in use gets a 422 with the code `plate_taken` and the vehicle in `matches`. This can't be overridden.
- A VIN must have 17 valid characters. A check digit that doesn't match is returned as `vin_warning`, and only for regions where makers must use it.

## Reading a vehicle

`GET /vehicles/{id}` returns every open job, the five latest past jobs, `past_job_count` and the `ownerships`. The full job list and `GET /vehicles/{id}/job-files`, the files kept on the vehicle's jobs, come in pages.

## Reminder pipeline

1. A completed **service** job sets the next date in `service_schedules`.
2. `ReminderDispatchService::syncVehicle` keeps one waiting reminder per service, for the current owner and address. It runs when a service is completed or corrected, when a vehicle changes owner, and when a client's email, preference or archive state changes. `mechfolio:sync-reminders` repeats it for every vehicle each night.
3. Every hour, `mechfolio:dispatch-reminders` corrects and claims the reminders that are due, then sends each one while its row is locked. Two runs can't send the same reminder, and a run that is cut off is picked up by the next.
4. A failed email is tried again after 1, 6 and 24 hours. After that it stays `failed` until someone sends or dismisses it.
5. A reminder whose service date has passed is never sent automatically. It becomes `needs_attention`, for a phone call. The Overdue tab lists the vehicles themselves, by service date, whatever became of the email.
6. `accepted` means the mail server took the email. Nothing is called "delivered", because the app gets no delivery receipt.

The link in each reminder that stops further ones is signed and needs no account.

Sending is off unless `REMINDERS_SEND_ENABLED=true`. Until then reminders wait, and the app says that emails are off.
