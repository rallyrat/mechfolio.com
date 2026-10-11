# Mechfolio limitations (tested)

Probe dates: **2026-10-11**. Evidence: `docs/LIMITATIONS_TEST_LOG.md`, `docs/STRESS_TEST_LOG.md` (latest stress: **45 passed / 0 failed**).

Stack under test: native macOS (not Docker) — Postgres `:5433`, API `:8000`, web proxy `:8081`, Mailpit `:8025`.

---

## Works as specified

| Area | Result |
|------|--------|
| No public signup | `POST /api/auth/register` → **404** |
| Role gates | Regular user invite / users / garage settings → **403** |
| Role escalation | `PATCH /account` with `role=developer` does **not** change role (stays `user`) |
| Invitation single-use | Second accept of same token → **422** |
| Invalid invite | Show unknown token → **404** |
| Deactivation | Old token → **401**; login → **403** “Account is deactivated.” |
| Plate search normalize | `lm-55` finds `LM 55` |
| Optimistic concurrency | Stale `version` → **409** `version_conflict` |
| Pending checklist gate | Complete blocked until resolve or acknowledge + reason (when template seeded items) |
| Decreasing mileage | Blocked unless `mileage_correction_reason` |
| Backdated higher mileage | Blocked |
| Completed job edit | Casual PATCH → **422**; amend as user → **403**; amend as developer → **200** |
| Attachments | EXE / fake JPEG / HEIC → **422**; >15MB → **413**; download unauth → **401**, auth → **200** |
| Reminder send gate | With `REMINDERS_SEND_ENABLED=false`, dispatch claims row → status `needs_attention` |
| Client contact required | No email **and** phone → **422** |
| Duplicate active plate | → **422** field error |
| Search enrichment | mileage, next service, active job |
| Logout (bearer) | Revokes personal access token → subsequent `/account` **401** |
| Logout (cookie/SPA) | Clears session without calling `TransientToken::delete()` → **200** |
| SEO private-by-default | Web `robots` noindex; API `X-Robots-Tag` + `Disallow: /`; favicon/manifest/OG present |
| Last active checklist template | Cannot deactivate the only active template → **422** |

---

## Remaining product / UX gaps

### API / domain

1. **Checklist template create UI**  
   More → Checklist templates can toggle active/inactive; create flow not in app routes (API `POST` exists).

2. **Inactive templates skip checklist gate**  
   If no active template exists, new jobs seed **0** checklist items and can complete without the pending-item gate. Mitigated: API blocks deactivating the last active template.

3. **Pagination**  
   List screens generally use first page of API paginator only.

4. **Queue worker**  
   Production still needs `queue:work` / scheduler for queued mail and reminders.

5. **Attachment size error shape**  
   Oversized upload may return bare **413**, not always JSON app message.

6. **MIME checks**  
   JPEG/PNG/WebP/PDF only. No HEIC→JPEG conversion.

7. **Login rate limit**  
   `throttle:10,1` + IP login limiter → **429** after burst (including automated probes). Clear cache / wait before retesting.

### Web / platforms

8. **Web CSRF requires same-origin proxy**  
   Use `npm run web` (`:8081`). Direct Expo web → `:8000` causes CSRF mismatch.

9. **Native iOS / Android**  
   Not run in this environment.

10. **Account PATCH accepts ignored fields quietly**  
    e.g. `role` ignored while returning `updated:true`.

### Ops / defaults

11. **Reminder SMTP off by default** — set `REMINDERS_SEND_ENABLED=true` only after Mailpit/SMTP review.

12. **Demo credentials** — local only; prefer `php artisan mechfolio:create-developer`.

13. **Not Docker** — Homebrew/native; local Postgres **:5433** vs compose **:5432**.

---

## Fixed this session

1. Cookie/SPA logout crash (`TransientToken::delete()`).  
2. SEO baseline for private staff app (meta, robots, manifest, OG, API headers).  
3. Guard against deactivating the last active checklist template.

---

## SEO note

This product should stay **noindex**. See `docs/SEO.md`. Set `EXPO_PUBLIC_SITE_URL` in production for absolute canonical/OG URLs.

---

## Not tested here

- Physical camera capture on device  
- Offline / flaky network UX beyond basic errors  
- Exact-once email delivery / SMTP DSN labelling  
- Production HTTPS / multi-host cookie domains  
- Load / many concurrent staff  
- EAS / store builds  
