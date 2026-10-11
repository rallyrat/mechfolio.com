# Mechfolio stress probe

Date: 2026-10-11T18:36:57Z
API: http://127.0.0.1:8000 · Web: http://127.0.0.1:8081

## SEO
- PASS GET http://127.0.0.1:8081/robots.txt → 200
- PASS GET http://127.0.0.1:8081/favicon.png → 200
- PASS GET http://127.0.0.1:8081/manifest.webmanifest → 200
- PASS GET http://127.0.0.1:8081/og-image.png → 200
- PASS GET http://127.0.0.1:8081/apple-touch-icon.png → 200
- PASS GET http://127.0.0.1:8000/robots.txt → 200
- PASS Web HTML has robots noindex
- PASS Web HTML has meta description
- PASS Web HTML has og:title
- PASS Web HTML links manifest
- PASS API robots Disallow: /
- PASS API X-Robots-Tag noindex

## Auth & session
- PASS Login bearer token
- PASS No public register (404)
- PASS GET /account
- PASS POST /auth/logout (bearer)
- PASS Token revoked after logout (401)
- PASS Cookie/SPA login
- PASS Cookie/SPA logout (TransientToken path) → 200

## Clients / vehicles / search
- PASS Create client id=15
- PASS Client without contact → 422
- PASS Create vehicle id=12
- PASS Duplicate plate → 422
- PASS Search enrichment fields present
- PASS GET vehicle
- PASS PATCH vehicle

## Jobs / checklist / complete
- PASS Create job id=17 checklist_items=11
- PASS Job seeded checklist (11 items)
- PASS Complete blocked on pending checklist
- PASS Complete with acknowledge
- PASS Casual edit of completed job blocked
- PASS Developer amend completed job
- PASS Second open job allowed (201)

## Attachments
- PASS Upload attachment id=6
- PASS Download attachment auth
- PASS Download unauth → 401

## Lists & reminders
- PASS GET /api/work-jobs
- PASS GET /api/reminders
- PASS GET /api/clients
- PASS GET /api/checklist-templates
- PASS GET /api/users
- PASS GET /api/invitations
- PASS GET /api/garage-settings

## Edge / abuse
- PASS Bad login rejected (422)
- PASS Missing vehicle → 404

## Summary

Passed: **45** · Failed: **0** · Warnings: **0**

## iOS Simulator UI (Maestro) — 2026-10-11

Device: iPhone 17 (iOS 27.0) via Expo Go · flow `.maestro/ios-smoke.yaml`

- PASS Sign in (developer seed)
- PASS Search home
- PASS Jobs tab
- PASS Reminders tab
- PASS More tab (Account / Sign out visible)
- PASS Add client → saved “Sim Tester”
- PASS Open Add vehicle form + Cancel

API concurrently: phpunit 22 passed · stress-probe 45/0
