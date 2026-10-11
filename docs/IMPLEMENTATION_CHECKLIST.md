# Mechfolio Implementation Checklist

Last updated: 2026-10-11

## Product assumptions

- Single garage; all staff share one tenant (no multi-tenant SaaS).
- Clients never log in; staff-only application.
- Timezone for scheduling display/calculation: Europe/Malta; store timestamps UTC.
- Default odometer unit: kilometres; dates display as DD/MM/YYYY.
- Automatic reminder email sending stays disabled until `REMINDERS_SEND_ENABLED=true`.
- Invitation expiry: 7 days; single-use hashed tokens.
- File upload limit: 15 MB; private disk; JPEG/PNG/WebP/PDF.
- Concurrent edits use optimistic `version` columns.

## Phase status

| Phase | Description | Status |
|-------|-------------|--------|
| 1 | Scaffold API, Expo client, Docker/local deps, DESIGN.md | Complete |
| 2 | Auth, roles, developer CLI, invitations | Complete |
| 3 | Clients, vehicles, search | Complete |
| 4 | Jobs, checklists, completion, amendments | Complete |
| 5 | Protected uploads | Complete |
| 6 | Reminders, queue, scheduler | Complete (send gated by `REMINDERS_SEND_ENABLED`) |
| 7 | Responsive layouts, a11y, save/connection UX | Complete (core layouts + states; polish remains) |
| 8 | Tests, seeds, operational docs | Complete |

## Core flow verification

- [x] Developer invites user
- [x] User accepts invitation and logs in
- [x] Creates client
- [x] Adds vehicle
- [x] Uploads document
- [x] Starts job
- [x] Records work (checklist + parts)
- [x] Completes service
- [x] Views history and reminder

## Test results

**2026-10-11 — API (`apps/api`)**

```
php artisan test — 22 passed (PostgreSQL mechfolio_test @ 127.0.0.1:5433)
```
Coverage: client email-or-phone, duplicate plate → 422, search enrichment, session + token logout.

**2026-10-11 — Stress + SEO**

```
bash scripts/stress-probe.sh — 45 passed / 0 failed (see docs/STRESS_TEST_LOG.md)
```
SEO private baseline: `docs/SEO.md` (noindex, robots, OG, manifest, API X-Robots-Tag).

**2026-10-11 — Client (`apps/client`)**

```
npx tsc --noEmit — clean
```

**2026-10-11 — Manual API e2e**

Invite → accept → login → client → vehicle → private upload (401 without auth, 200 with) → job with 11 checklist items → complete → next due +1 year → reminder row created.

Coverage highlights: no public signup, roles/invitations/deactivation, plate search normalization, attachment auth/MIME, checklist snapshots, job complete/amend, mileage rules, leap-year schedule, reminder dedupe/claim, ownership transfer, optimistic version conflict, `mechfolio:create-developer`.

## Not verified in this environment

- Physical iOS/Android devices or simulators
- Production SMTP delivery
- EAS/store builds
