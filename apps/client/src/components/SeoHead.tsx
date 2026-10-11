import Head from 'expo-router/head';
import React from 'react';

type Props = {
  title?: string;
  description?: string;
  path?: string;
  noIndex?: boolean;
};

const SITE_NAME = 'Mechfolio';
const DEFAULT_DESCRIPTION =
  'Garage workshop workspace for staff — find vehicles, run jobs, and manage service reminders.';
const DEFAULT_ORIGIN = 'https://mechfolio.app';

/**
 * Document head for web. Staff app defaults to noindex; public auth screens may opt in.
 */
export function SeoHead({
  title,
  description = DEFAULT_DESCRIPTION,
  path = '/',
  noIndex = true,
}: Props) {
  const fullTitle = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
  const origin = process.env.EXPO_PUBLIC_SITE_URL?.replace(/\/$/, '') || DEFAULT_ORIGIN;
  const url = `${origin}${path.startsWith('/') ? path : `/${path}`}`;
  const robots = noIndex ? 'noindex, nofollow' : 'index, follow';

  return (
    <Head>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />
      <meta name="googlebot" content={robots} />
      <meta name="application-name" content={SITE_NAME} />
      <meta name="apple-mobile-web-app-title" content={SITE_NAME} />
      <meta name="theme-color" content="#166534" />
      <meta name="color-scheme" content="light dark" />
      <link rel="canonical" href={url} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={`${origin}/og-image.png`} />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={`${origin}/og-image.png`} />
    </Head>
  );
}
