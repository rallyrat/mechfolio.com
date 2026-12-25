# Known limitations

## By design

- One garage per installation. There is no multi-tenant mode.
- An internet connection is required. There is no offline mode.
- Clients don't have accounts, and staff can only join by invitation.
- Service reminders are off until `REMINDERS_SEND_ENABLED=true`.
- "Accepted" means the mail server took the message. It doesn't prove delivery.

## Current gaps

- **Photos must be JPEG, PNG or WebP, and documents PDF,** up to 15 MB. HEIC files are refused.
- **Only service jobs start with a checklist.** Repairs, inspections and other jobs start empty, and tasks can be added by hand. One checklist is in use at a time, for all services.
- **The web app needs the same origin as the API.** In development, use `npm run web`, which includes the proxy.
- **The first opening on a weak signal takes about 12 seconds.** Measured at 400 kbit/s with an empty cache; a note appears after 3 seconds. Later openings take about 2 seconds, until the next update of the app.
- **Search doesn't cover archived clients.** They have their own tab under Clients.

## Not tested yet

- Builds for the App Store and Google Play
- Many people working at the same time
