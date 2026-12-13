// Turns the `expo export --platform web` output in dist/ into an installable,
// offline-capable PWA. Run after the export (`npm run build:web` does both):
//
// - app icons, drawn from the same logo paths and gradient as the home screen
// - manifest.webmanifest
// - sw.js, a service worker that precaches the whole game so it runs offline
// - the manifest, icon and theme tags plus the service worker registration,
//   injected into dist/index.html
//
// Paths follow expo.experiments.baseUrl in app.json (the GitHub Pages subpath).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { logoPlate, logoRing, logoText, logoViewBox } from '../src/components/logoPaths';
import { colors, gradients } from '../src/theme';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');

const appJson = JSON.parse(readFileSync(path.join(root, 'app.json'), 'utf8'));
const appName: string = appJson.expo.name;
const baseUrl: string = appJson.expo.experiments?.baseUrl ?? '';
const BASE = `${baseUrl.replace(/\/+$/, '')}/`;
const description =
  'A pass-the-phone party game: everyone answers the same question, except the liar, who got a different one.';

// Icon fonts from @expo/vector-icons that the app actually renders. The export
// ships every family, but precaching ~4 MB of unused glyphs would only slow the
// first install; anything else still gets cached the first time it is fetched.
const PRECACHED_ICON_FONTS = ['Ionicons'];

// --- icons -----------------------------------------------------------------

function logoSvg(size: number, logoWidthRatio: number): string {
  const [, , vbWidth, vbHeight] = logoViewBox.split(' ').map(Number);
  const width = size * logoWidthRatio;
  const height = (width * vbHeight) / vbWidth;
  const x = (size - width) / 2;
  const y = (size - height) / 2;
  const glyphs = logoText
    .map(
      (glyph) =>
        `<path d="${glyph.d}" fill="${colors.ink}" fill-rule="${glyph.evenodd ? 'evenodd' : 'nonzero'}"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${colors.bg}"/>
  <svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="${logoViewBox}">
    <defs>
      <linearGradient id="plate" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${gradients.cta[0]}"/>
        <stop offset="1" stop-color="${gradients.cta[1]}"/>
      </linearGradient>
    </defs>
    <path d="${logoPlate.d}" fill="url(#plate)"/>
    <path d="${logoRing.d}" fill="${colors.ink}"/>
    ${glyphs}
  </svg>
</svg>`;
}

// Logo widths: "any" icons can use most of the tile; maskable icons must keep
// the logo inside the central 80% circle that launchers never crop; iOS rounds
// the corners of apple-touch-icon, so it sits in between.
const icons = [
  { file: 'icons/icon-192.png', size: 192, ratio: 0.84, purpose: 'any' },
  { file: 'icons/icon-512.png', size: 512, ratio: 0.84, purpose: 'any' },
  { file: 'icons/icon-maskable-512.png', size: 512, ratio: 0.72, purpose: 'maskable' },
  { file: 'icons/apple-touch-icon.png', size: 180, ratio: 0.8, purpose: null },
] as const;

mkdirSync(path.join(dist, 'icons'), { recursive: true });
for (const icon of icons) {
  await sharp(Buffer.from(logoSvg(icon.size, icon.ratio)))
    .png()
    .toFile(path.join(dist, icon.file));
}

// --- manifest --------------------------------------------------------------

const manifest = {
  id: BASE,
  name: appName,
  short_name: appName,
  description,
  start_url: BASE,
  scope: BASE,
  display: 'standalone',
  orientation: 'portrait',
  background_color: colors.bg,
  theme_color: colors.bg,
  categories: ['games', 'entertainment'],
  icons: icons
    .filter((icon) => icon.purpose)
    .map((icon) => ({
      src: BASE + icon.file,
      sizes: `${icon.size}x${icon.size}`,
      type: 'image/png',
      purpose: icon.purpose,
    })),
};
writeFileSync(
  path.join(dist, 'manifest.webmanifest'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

// --- index.html --------------------------------------------------------------

const indexPath = path.join(dist, 'index.html');
let html = readFileSync(indexPath, 'utf8');

// viewport-fit=cover hands the notch and home-indicator insets to
// react-native-safe-area-context, so the installed app lays out like the native one.
html = html.replace(
  /<meta name="viewport"[^>]*>/,
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />',
);
if (!html.includes('viewport-fit=cover')) {
  throw new Error('Could not find the viewport meta tag in dist/index.html.');
}

const head = `
    <meta name="description" content="${description}" />
    <meta name="theme-color" content="${colors.bg}" />
    <meta name="color-scheme" content="dark" />
    <link rel="manifest" href="${BASE}manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${BASE}icons/apple-touch-icon.png" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="${appName}" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <style>
      html, body { background-color: ${colors.bg}; overscroll-behavior: none; }
    </style>
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          var hadController = Boolean(navigator.serviceWorker.controller);
          var reloading = false;
          navigator.serviceWorker.addEventListener('controllerchange', function () {
            // The very first install takes control silently; only a real update reloads.
            if (!hadController || reloading) return;
            reloading = true;
            window.location.reload();
          });
          navigator.serviceWorker
            .register('${BASE}sw.js', { scope: '${BASE}' })
            .then(function (registration) {
              // An update downloaded on an earlier visit takes over now, at launch,
              // rather than mid-round (rounds are deliberately not saved).
              if (registration.waiting && hadController) {
                registration.waiting.postMessage('SKIP_WAITING');
              }
            })
            .catch(function () {});
        });
      }
    </script>
  `;
if (!html.includes('</head>')) {
  throw new Error('Could not find </head> in dist/index.html.');
}
html = html.replace('</head>', `${head}</head>`);
writeFileSync(indexPath, html);

// --- service worker -----------------------------------------------------------

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

const isUnusedIconFont = (relative: string) =>
  relative.includes('@expo/vector-icons/') &&
  relative.endsWith('.ttf') &&
  !PRECACHED_ICON_FONTS.some((family) => path.posix.basename(relative).startsWith(`${family}.`));

const precacheFiles = listFiles(dist)
  .map((file) => path.relative(dist, file).split(path.sep).join('/'))
  .filter((relative) => relative !== 'sw.js' && relative !== 'metadata.json')
  .filter((relative) => !isUnusedIconFont(relative))
  .sort();

const hash = createHash('sha256');
for (const relative of precacheFiles) {
  hash.update(relative);
  hash.update(readFileSync(path.join(dist, relative)));
}
const version = hash.digest('hex').slice(0, 12);
const precacheUrls = precacheFiles.map((relative) => encodeURI(BASE + relative));

const serviceWorker = `// Generated by scripts/build-pwa.mts. Do not edit.
// Precaches the whole game on install, so it plays fully offline.
const VERSION = ${JSON.stringify(version)};
const BASE = ${JSON.stringify(BASE)};
const CACHE_PREFIX = 'find-the-liar-';
const CACHE = CACHE_PREFIX + VERSION;
const PRECACHE = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  // 'reload' skips the HTTP cache, so a fresh deploy never precaches a stale index.html.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(CACHE_PREFIX) && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      // The game is a single page: every navigation gets the cached app shell.
      if (request.mode === 'navigate') {
        return (await cache.match(BASE + 'index.html')) ?? fetch(request);
      }
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    })(),
  );
});
`;
writeFileSync(path.join(dist, 'sw.js'), serviceWorker);

const totalBytes = precacheFiles.reduce(
  (sum, relative) => sum + readFileSync(path.join(dist, relative)).length,
  0,
);
console.log(
  `PWA: ${precacheFiles.length} files (${(totalBytes / 1024 / 1024).toFixed(1)} MB) precached, version ${version}, scope ${BASE}`,
);
