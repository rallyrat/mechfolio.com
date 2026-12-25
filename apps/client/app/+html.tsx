import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

import { MARK_POSTS, MARK_TAB } from '@/src/components/brand/Logo';
import { webFonts } from '@/src/theme/webFonts';

// This file is web-only and used to configure the root HTML for every
// web page during static rendering.
// The contents of this function only run in Node.js environments and
// do not have access to the DOM or browser APIs.
export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <title>Mechfolio</title>
        <meta
          name="description"
          content="Garage workshop workspace for staff — find vehicles, run jobs, and manage service reminders."
        />
        {/* Private staff product: keep out of search indexes by default. */}
        <meta name="robots" content="noindex, nofollow" />
        <meta name="googlebot" content="noindex, nofollow" />
        <meta name="application-name" content="Mechfolio" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Mechfolio" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="theme-color" content="#F4F5F6" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0F1113" media="(prefers-color-scheme: dark)" />
        <meta name="color-scheme" content="light dark" />
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon.png" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Mechfolio" />
        <meta property="og:title" content="Mechfolio" />
        <meta
          property="og:description"
          content="Garage workshop workspace for staff — find vehicles, run jobs, and manage service reminders."
        />
        <meta property="og:image" content="/og-image.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Mechfolio" />
        <meta
          name="twitter:description"
          content="Garage workshop workspace for staff — find vehicles, run jobs, and manage service reminders."
        />
        <meta name="twitter:image" content="/og-image.png" />

        {/*
          Disable body scrolling on web. This makes ScrollView components work closer to how they do on native.
          However, body scrolling is often nice to have for mobile web. If you want to enable it, remove this line.
        */}
        <ScrollViewStyleReset />

        <script dangerouslySetInnerHTML={{ __html: themeBoot + earlyAccount }} />
        <style dangerouslySetInnerHTML={{ __html: baseStyles }} />
      </head>
      <body>
        {/* Shown until the app has started, in the same place and size as BootScreen. */}
        <div id="boot">
          <svg width="72" height="72" viewBox="0 0 48 48" aria-hidden="true">
            <path d={MARK_POSTS} fill="var(--mark)" />
            <path d={MARK_TAB} fill="var(--tab)" />
          </svg>
          <div id="boot-note" role="status" />
        </div>
        <script dangerouslySetInnerHTML={{ __html: slowNote }} />
        {children}
        <noscript>Mechfolio needs JavaScript. Turn it on in your browser settings and reload the page.</noscript>
      </body>
    </html>
  );
}

// Applies a saved theme before the first paint. Key matches THEME_STORAGE_KEY in ThemeProvider.
const themeBoot = `try{var t=localStorage.getItem('mechfolio.theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;

// Asks who is signed in while the app itself is still downloading. src/api/client.ts takes the answer.
const apiOrigin = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const earlyAccount = apiOrigin
  ? `window.__account=fetch(${JSON.stringify(`${apiOrigin}/api/account`)},{credentials:'include',headers:{Accept:'application/json'}}).catch(function(){return null});`
  : '';

// On a weak signal the download takes several seconds. Say so, instead of a screen that looks stuck.
const slowNote = `setTimeout(function(){var r=document.documentElement;if(r.dataset.ready!==undefined)return;r.dataset.slow='';document.getElementById('boot-note').textContent='Still loading. The connection is slow.'},3000);`;

const baseStyles = `${webFonts}
html { --bg: #F4F5F6; --focus: #15171A; --mark: #17191C; --tab: #E2470F; --line: #DEE1E5; color-scheme: light; }
html[data-theme="dark"] { --bg: #0F1113; --focus: #F2F3F4; --mark: #FFFFFF; --tab: #FF6B2C; --line: #2A2E33; color-scheme: dark; }
body { background-color: var(--bg); -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
#boot { position: fixed; inset: 0; z-index: 10; display: flex; align-items: center; justify-content: center; background: var(--bg); pointer-events: none; }
#boot-note { position: absolute; top: calc(50% + 60px); left: 24px; right: 24px; text-align: center; font: 16px/24px system-ui, sans-serif; color: var(--focus); }
html[data-slow] #boot-note::before { content: ''; display: block; width: 96px; height: 4px; margin: 0 auto 16px; border-radius: 2px; background: linear-gradient(var(--tab), var(--tab)) no-repeat 0 0 / 32px 4px var(--line); animation: boot 1.4s ease-in-out infinite alternate; }
@keyframes boot { to { background-position: 64px 0; } }
html[data-ready] #boot { display: none; }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
[data-edge] :focus-visible { outline-offset: -2px; border-radius: 8px; }
input:focus-visible, textarea:focus-visible, h1:focus, h2:focus, [role="dialog"]:focus { outline: none; }
input:-webkit-autofill { -webkit-text-fill-color: var(--focus); box-shadow: 0 0 0 1000px var(--bg) inset; }
a { color: inherit; text-decoration: none; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
  #boot-note::before { animation: none !important; }
}`;
