# Known limitations

## By design

- One garage per installation. There is no multi-tenant mode.
- An internet connection is required. There is no offline mode.
- Clients don't have accounts, and staff can only join by invitation.
- Service reminders are off until `REMINDERS_SEND_ENABLED=true`.
- "Accepted" means the mail server took the message. It doesn't prove delivery.

## Current gaps

- **Reminder tabs only count loaded entries.** The app loads 25 reminders at a time and sorts them into tabs itself, so the counts can be too low until "Show more" has loaded the rest.
- **Photos must be JPEG, PNG or WebP, and documents PDF,** up to 15 MB. HEIC files are refused.
- **No active checklist means no checklist check.** Jobs created without an active template can be completed straight away. The API refuses to turn off the last active template.
- **The web app needs the same origin as the API.** In development, use `npm run web`, which includes the proxy.

## Not tested yet

- Builds for the App Store and Google Play
- Many people working at the same time
