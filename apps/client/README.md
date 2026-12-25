# Mechfolio client

Web, iOS and Android from one codebase. Expo SDK 57, Expo Router, TypeScript.

```bash
npm ci
npm run web        # http://localhost:8081, with a proxy to the API on :8000
npm run ios
npm run android
npx tsc --noEmit   # type check
```

| Path | What it holds |
|---|---|
| `app` | Screens. The file path is the route |
| `src/api` | API client and types |
| `src/components` | Shared interface components |
| `src/features` | Larger pieces used by several screens |
| `src/theme` | Colours, type and spacing |
| `assets/brand` | Logo files |
| `public` | Files the web server gives out as they are, including the web fonts |
| `scripts` | `icon-paths.mjs` adds an icon, `subset-fonts.mjs` makes the web fonts |

Read the [design system](../../DESIGN.md) before changing anything visible, and [Setup](../../docs/SETUP.md) for running on a phone.
