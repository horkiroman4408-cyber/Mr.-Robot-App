/* Mr. Robot — Service Worker (PWA)
 * Strategy: atomically precached, versioned app shell.
 * - install: precache ALL core assets with cache:'reload' (no stale HTTP cache);
 *   if any fetch fails, the update is never activated (atomic release)
 * - cache name is scoped to this app AND its registration scope (path), so
 *   several installations on the same github.io origin never clash
 * - activate: delete only obsolete caches of this scope
 * - fetch: NETWORK-FIRST for the app shell — every online visit gets the
 *   fresh version (no Ctrl+F5 needed); the cache is only a fallback for
 *   offline use and is refreshed in the background on every successful load
 * - update banner is kept for tabs that stay open across a deploy
 *
 * CACHE_REVISION is replaced automatically by the GitHub Actions workflow
 * (content hash of the deployed files) on every deploy. If you host the app
 * elsewhere, bump it manually on every change.
 */
'use strict';

const APP_PREFIX = 'Mr.-Robot-App';
const CACHE_REVISION = 'v4.2.5-20270102-history-enriched';
// Keep APP_BUILD aligned with index.html mr-app-build on every UI release.
const APP_BUILD = '4.2.5-history-20270102-2';
const SCOPE_KEY = new URL(self.registration.scope).pathname;
const CACHE = APP_PREFIX + '@' + SCOPE_KEY + '@' + CACHE_REVISION;

const PRECACHE_URLS = [
  'js/holiday.js?v=3.33.0-entrance-tree-fix',
  'js/eclipse.js?v=3.33.0-eclipse-ambient-settings',
  'css/eclipse.css?v=3.33.0-eclipse-signature-card',
  'assets/eclipse/aurora-blue.webp',
  'assets/eclipse/aurora-prism.webp',
  'assets/holiday/evergreen-tree-hq.webp',
  'assets/holiday/evergreen-tree.webp',
  'assets/holiday/snow-0.webp',
  'assets/holiday/snow-1.webp',
  'assets/holiday/snow-2.webp',
  'assets/holiday/snow-3.webp',
  'assets/holiday/snow-4.webp',
  'css/obsada-module.css?v=3.33.0-smart-modes-fix',
  'css/obsada-shared-cloud.css?v=4.0.0-shared-obsada1',
  'js/obsada.js?v=3.24.0-obsada-roster-20261113',
  'js/obsada-module.js?v=3.33.0-holiday',
  'js/obsada-merge.js?v=3.33.0-team-merge-fix',
  'js/obsada-planner.js?v=4.2.1',
  'js/obsada-workbook-worker.js?v=4.2.1',
  'js/obsada-team-intelligence.js?v=3.26.0-last-workdays-1',
  'js/obsada-unified-history.js?v=3.28.0-individual-overtime-20261218-1',
  './',
  'index.html',
  'css/styles.css?v=3.33.1-release',
  'css/kpi-roster-period.css?v=4.2.2',
  'css/employee-process-cloud.css?v=4.2.2',
  'css/theme-contrast.css?v=4.2.3',
  'css/mrbot.css?v=3.33.1-mobile-fix1',
  'js/i18n.js',
  'js/theme.js?v=3.31.0-intelligence',
  'js/vendor-tailwind.js',
  'js/cptable.js',
  'js/xlsx.js',
  'js/vue.global.js',
  'js/data/shifts.js',
  'js/changelog.js?v=4.2.2',
  'js/workers/kpi.js?v=3.29.1-kpi',
  'js/workers/tote.js',
  'js/workers/audyt.js?v=3.22.0-audyt-intel-detail-20261108',
  'js/workers/mdt.js',
  'js/workers/stock.js',
  'js/workers/przestoje.js',
  'js/workers/pracownicy.js',
  'js/workers/geek.js',
  'js/workers/common.js',
  'js/code128.js',
  'js/mrbot-intelligence.js?v=3.29.1-kpi',
  'js/stock-intelligence.js',
  'js/employee-processes.js?v=3.28.0-individual-overtime-20261218-1',
  'js/obsada-controls.js?v=3.26.1-source-help-1',
  'js/obsada-shared-cloud.js?v=4.2.1',
  'js/employee-process-cloud.js?v=4.2.2',
  'js/team-admin.js?v=4.1.1',
  'js/obsada-version-history.js?v=4.2.0',
  'js/obsada-activity.js?v=4.2.0-activity1',
  'js/notification-catalog.js?v=4.2.1-notification-typed',
  'js/notification-center.js?v=4.2.1-notification-typed',
  'js/app.js?v=4.2.2',
  'js/personal.js?v=4.1.0',
  'js/vendor-supabase.js?v=2.121.0',
  'js/cloud-account.js?v=4.1.1',
  'css/cloud-account.css?v=cloud-test10',
  'css/personal.css?v=4.2.0-global-toolbar',
  'css/team-admin.css?v=4.1.0-team-menu1',
  'css/obsada-version-history.css?v=4.2.0',
  'css/obsada-activity.css?v=4.2.0-activity-avatars',
  'css/notification-center.css?v=4.2.1-notification-typed',
  'css/mobile.css?v=3.33.1-mobile-fix1',
  'css/hub-polish.css?v=4.2.1-hub-polish',
  'js/hub-signature.js?v=3.33.0-eclipse-reference',
  'css/hub-signature.css?v=3.33.0-holiday-fix8',
  'js/bridge-setup.js?v=4.2.0-inbox1',
  'js/mrbot-dialogue-data.js?v=4.2.2',
  'js/mrbot.js?v=4.1.0-hub-polish',
  'js/mrbot-knowledge.js?v=4.2.2',
  'assets/mrbot-pet/wait.webp',
  'assets/mrbot-pet/stretch.webp',
  'assets/mrbot-pet/sit.webp',
  'assets/mrbot-pet/lookaround.webp',
  'assets/mrbot-pet/headscratch.webp',
  'assets/mrbot-pet/antenna.webp',
  'assets/mrbot-pet/surprise.webp',
  'assets/mrbot-pet/rest.webp',
  'assets/mrbot-pet/sway.webp',
  'assets/mrbot-pet/nod.webp',

  'assets/mrbot-pet/think.webp',
  'assets/mrbot-pet/success.webp',
  'assets/mrbot-pet/idle.webp',
  'assets/mrbot-pet/hello.webp',
  'assets/mrbot-pet/head-think.webp',
  'assets/mrbot-pet/head-success.webp',
  'assets/mrbot-pet/head-idle.webp',
  'assets/mrbot-pet/head-hello.webp',
  'assets/mrbot-pet/confused.webp',
  'assets/chupapi/idle.webm',
  'assets/chupapi/working.webm',
  'assets/chupapi/making.webm',
  'assets/chupapi/success.webm',
  'assets/chupapi/waking.webm',
  'assets/chupapi/poster.webp',
  'js/pwa-register.js?v=3.33.0-themed-update-card-fix3',
  'manifest.webmanifest',
  'icons/favicon.svg',
  'icons/favicon-32.png',
  'icons/favicon.ico',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const requestFor = (path) => new Request(new URL(path, self.location.href), { cache: 'reload' });
    // The application shell remains atomic. Decorative artwork is best-effort:
    // a missing festive image must not block an otherwise valid update.
    const required = PRECACHE_URLS.filter(path => !path.startsWith('assets/holiday/'));
    const decorations = PRECACHE_URLS.filter(path => path.startsWith('assets/holiday/'));
    await cache.addAll(required.map(requestFor));
    await Promise.allSettled(decorations.map(path => cache.add(requestFor(path))));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const prefix = APP_PREFIX + '@' + SCOPE_KEY + '@';
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k.startsWith(prefix) && k !== CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const shellUrl = (p) => new URL(p, self.location.href).href;
  const isShell = PRECACHE_URLS.some((p) => shellUrl(p) === url.href);
  if (!isShell) return; // not part of the shell: plain network

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // 1) network first → every online visit is the current version.
      // 'no-cache' = revalidate with the server (like Ctrl+F5, but automatic):
      // no stale browser HTTP cache; 304 replies keep it cheap.
      const fresh = await fetch(req, { cache: 'no-cache' });
      if (fresh && fresh.ok) {
        cache.put(req, fresh.clone()); // refresh the offline copy in background
        return fresh;
      }
      // network said error (e.g. 404): fall back to the cached copy if any
      const cached = await cache.match(req);
      if (cached) return cached;
      return fresh;
    } catch (err) {
      // 2) offline / no network: serve from cache (PWA keeps working)
      const cached = await cache.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const fallback = await cache.match('index.html');
        if (fallback) return fallback;
      }
      throw err;
    }
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'GET_VERSION') {
    const info = { type: 'VERSION', revision: CACHE_REVISION, build: APP_BUILD };
    if (event.ports && event.ports[0]) event.ports[0].postMessage(info);
    else if (event.source) event.source.postMessage(info);
  }
});

