# Known limitations

## By design

- One garage per installation. There is no multi-tenant mode.
- An internet connection is required. There is no offline mode.
- Clients don't have accounts, and staff can only join by invitation.
- Service reminders are off until `REMINDERS_SEND_ENABLED=true`.
- "Accepted" means the mail server took the message. It doesn't prove delivery.

## Current gaps

- **Long lists show the first 25 entries.** Clients, vehicles, jobs and reminders are paged by the API, but the app only loads the first page. Search covers everything.
- **Photos must be JPEG, PNG or WebP, and documents PDF,** up to 15 MB. HEIC files are refused.
- **No active checklist means no checklist check.** Jobs created without an active template can be completed straight away. The API refuses to turn off the last active template.
- **The web app needs the same origin as the API.** In development, use `npm run web`, which includes the proxy.

## Not tested yet

- Builds for the App Store and Google Play
- Many people working at the same time
