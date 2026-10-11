/**
 * Same-origin reverse proxy for local Expo web + Laravel Sanctum cookies.
 * Frontend: http://localhost:8081
 * Proxies /api and /sanctum to Laravel at API_ORIGIN (default http://127.0.0.1:8000)
 */
import http from 'node:http';
import httpProxy from 'http-proxy';
import { spawn } from 'node:child_process';

const WEB_PORT = Number(process.env.WEB_PORT || 8081);
const EXPO_PORT = Number(process.env.EXPO_INTERNAL_PORT || 8082);
const API_ORIGIN = (process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

const proxy = httpProxy.createProxyServer({ changeOrigin: true, xfwd: true });

proxy.on('error', (err, _req, res) => {
  console.error('[proxy]', err.message);
  if (res && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Bad gateway');
  }
});

const server = http.createServer((req, res) => {
  const url = req.url || '/';
  if (url.startsWith('/api') || url.startsWith('/sanctum') || url.startsWith('/storage')) {
    proxy.web(req, res, { target: API_ORIGIN });
    return;
  }
  proxy.web(req, res, { target: `http://127.0.0.1:${EXPO_PORT}` });
});

server.on('upgrade', (req, socket, head) => {
  proxy.ws(req, socket, head, { target: `http://127.0.0.1:${EXPO_PORT}` });
});

server.listen(WEB_PORT, () => {
  console.log(`[mechfolio] web proxy http://localhost:${WEB_PORT} → Expo :${EXPO_PORT}, API ${API_ORIGIN}`);
});

const expo = spawn(
  'npx',
  ['expo', 'start', '--web', '--port', String(EXPO_PORT)],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      EXPO_PUBLIC_API_URL: `http://localhost:${WEB_PORT}`,
      BROWSER: 'none',
    },
    shell: true,
  },
);

expo.on('exit', (code) => process.exit(code ?? 0));
process.on('SIGINT', () => {
  expo.kill('SIGINT');
  process.exit(0);
});
