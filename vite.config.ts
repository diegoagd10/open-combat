import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const OLD_PAGES: Record<string, string> = {
  '/mapa.html': '/map.html',
  '/partida.html': '/match.html',
  '/efectos.html': '/effects.html',
};

function rewritten(url: string) {
  const parsed = new URL(url, 'http://open-combat.local');
  const path = OLD_PAGES[parsed.pathname] ?? parsed.pathname;
  let changed = path !== parsed.pathname;
  if (parsed.searchParams.has('prueba')) {
    parsed.searchParams.delete('prueba');
    if (!parsed.searchParams.has('test')) parsed.searchParams.set('test', '');
    changed = true;
  }
  if (!changed) return null;
  const query = parsed.searchParams.toString();
  return path + (query ? `?${query}` : '');
}

function redirectPage(to: string) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Redirect</title>
  <script>
    const next = new URL(${JSON.stringify(to)}, location.href);
    const query = new URLSearchParams(location.search);
    if (query.has('prueba')) {
      query.delete('prueba');
      query.set('test', '');
    }
    next.search = query.toString();
    location.replace(next.pathname + next.search + location.hash);
  </script>
</head>
<body>
  <p><a href="${to}">Continue</a></p>
</body>
</html>
`;
}

function oldPageRedirects(): Plugin {
  let outDir = 'dist';
  const send = (
    req: { url?: string },
    res: { statusCode: number; setHeader: (name: string, value: string) => void; end: () => void },
    next: () => void,
  ) => {
    const dest = req.url ? rewritten(req.url) : null;
    if (!dest) return next();
    res.statusCode = 302;
    res.setHeader('Location', dest);
    res.end();
  };
  return {
    name: 'old-page-redirects',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use(send);
    },
    configurePreviewServer(server) {
      server.middlewares.use(send);
    },
    closeBundle() {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(resolve(outDir, 'mapa.html'), redirectPage('./map.html'));
      writeFileSync(resolve(outDir, 'partida.html'), redirectPage('./match.html'));
      writeFileSync(resolve(outDir, 'efectos.html'), redirectPage('./effects.html'));
    },
  };
}

export default defineConfig({
  plugins: [oldPageRedirects()],
  build: { rolldownOptions: { input: ['index.html', 'map.html', 'match.html'] } },
});
