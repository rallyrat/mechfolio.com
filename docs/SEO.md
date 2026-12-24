# Mechfolio SEO

Mechfolio is a **private staff workspace**. Search visibility is intentionally blocked; document metadata still matters for bookmarks, install prompts, and invite-link previews.

## Policy

| Surface | Indexing |
|---------|----------|
| Staff web app (`apps/client`) | `noindex, nofollow` |
| Laravel API | `X-Robots-Tag: noindex, nofollow` + `robots.txt` `Disallow: /` |

Do **not** publish a sitemap that lists authenticated routes.

## Implemented

- Root HTML (`app/+html.tsx`): title, description, robots, theme-color, OG/Twitter, favicon, apple-touch-icon, web manifest
- Per-route titles via `SeoHead` (auth layout + app shell + 404)
- Static assets in `apps/client/public/`: `robots.txt`, `favicon.svg`, `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `og-image.png`, `manifest.webmanifest`
- API: `public/robots.txt`, `PreventSearchIndexing` middleware, plain `/` response

## Production notes

- Set `EXPO_PUBLIC_SITE_URL` to the public origin so canonical / OG absolute URLs resolve correctly.
- Serve the web app and API under HTTPS with stable hostnames before relying on social previews.
- Keep `noindex` unless you intentionally launch a public marketing site separate from this app.
