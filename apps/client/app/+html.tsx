import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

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
        <meta name="theme-color" content="#166534" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#111315" media="(prefers-color-scheme: dark)" />
        <meta name="color-scheme" content="light dark" />
        <link rel="icon" type="image/png" href="/favicon.png" />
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
        <meta name="twitter:card" content="summary" />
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

        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
body {
  background-color: #F4F6F5;
}
@media (prefers-color-scheme: dark) {
  body {
    background-color: #111315;
  }
}`;
