<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/client/assets/brand/logo-dark.svg">
    <img src="apps/client/assets/brand/logo-light.svg" alt="Mechfolio" width="280">
  </picture>
</p>

<p align="center">Workshop management for a single garage: vehicles, jobs, service history and reminders, on phone, tablet and desktop.</p>

<p align="center">
  <a href="https://github.com/rallyrat/mechfolio.com/actions/workflows/deploy.yml"><img src="https://github.com/rallyrat/mechfolio.com/actions/workflows/deploy.yml/badge.svg?branch=main" alt="Test and deploy"></a>
  <img src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white" alt="Laravel 13">
  <img src="https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo&logoColor=white" alt="Expo SDK 57">
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 17">
</p>

![The Mechfolio home screen on a desktop: vehicle search, open jobs and the next services due](docs/screenshots/desktop-home.png)

Mechfolio is a private tool for workshop staff. Mechanics use it on a phone next to the car, and the office uses it on a desktop. Clients don't have accounts, and there is no public sign-up.

## Features

- **Find any vehicle** by plate, client, phone number or VIN.
- **Run a job** from draft to completion, with a checklist, parts, mileage, notes and photos.
- **Keep the full history** of every vehicle, including changes of owner.
- **Store documents privately.** Files are only served to signed-in staff.
- **See which services are due**, and email clients before the next one.
- **Invite staff by email.** Developers manage the team, checklists and garage settings.
- **Avoid overwriting each other.** If two people edit the same record, the second is asked to reload.

<p align="center">
  <img src="docs/screenshots/phone-home.png" alt="Home screen on a phone" width="260">
  &nbsp;&nbsp;
  <img src="docs/screenshots/phone-job-dark.png" alt="A job checklist on a phone in dark mode" width="260">
</p>

The names, plates and contact details in the screenshots are demo data.

## How it fits together

```mermaid
flowchart LR
  web[Web app] -->|session cookie| api
  phone[iOS and Android] -->|access token| api
  api[Laravel API] --> db[(PostgreSQL)]
  api --> files[(Private files)]
  cron[Scheduler] --> api
  api -->|SMTP| mail[Invitations and reminders]
```

| Path | What it is |
|---|---|
| [apps/api](apps/api) | REST API: Laravel 13, PHP 8.4, Sanctum |
| [apps/client](apps/client) | Web, iOS and Android from one codebase: Expo SDK 57, Expo Router, TypeScript |
| [docs](docs) | Architecture, setup, deployment and operations |
| [DESIGN.md](DESIGN.md) | Brand and design system |

## Getting started

You need PHP 8.4, Composer 2, Node.js 22 and Docker.

```bash
git clone https://github.com/rallyrat/mechfolio.com.git
cd mechfolio.com
docker compose up -d                # PostgreSQL and a local mail catcher

cd apps/api
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed          # includes demo data
php artisan serve
```

In a second terminal:

```bash
cd apps/client
npm ci
npm run web                         # http://localhost:8081
```

[docs/SETUP.md](docs/SETUP.md) covers the demo sign-in, running without Docker, and phones.

## Tests

```bash
docker compose exec postgres createdb -U mechfolio mechfolio_test    # once
cd apps/api && php artisan test
cd apps/client && npx tsc --noEmit
```

Both run on GitHub for every push to `dev` and `main`, and for every pull request into `main`.

## Documentation

- [Setup](docs/SETUP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Operations](docs/OPERATIONS.md)
- [Known limitations](docs/LIMITATIONS.md)
- [Search engines and link previews](docs/SEO.md)
- [Design system](DESIGN.md)
- [Contributing](CONTRIBUTING.md)

## License

Copyright © 2026 Mechfolio. All rights reserved. The source is public to read, but no licence to use, copy or distribute it is granted. Third-party code keeps its own licence: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
