// Gio's World offline cache (written by tools/build-sw.js: do not edit by hand)
const VERSION = 'a42b8dd18e79';
const CACHE = 'gios-world-' + VERSION;
const FILES = [
  "./",
  "./bake/manifest.json",
  "./bake/sheet0.webp",
  "./bake/sheet1.webp",
  "./bake/sheet2.webp",
  "./bake/sheet3.webp",
  "./bake/sheet4.webp",
  "./bake/sheet5.webp",
  "./bake/sheet6.webp",
  "./bake/sheet7.webp",
  "./bake/sheet8.webp",
  "./bake/sheet9.webp",
  "./buildings-art.js",
  "./daynight.js",
  "./family-art.js",
  "./golf.js",
  "./golfer-art.js",
  "./harness.js",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./index.html",
  "./lib/bake.js",
  "./lib/paper-life.js",
  "./lib/paper-motion.js",
  "./lib/paper-sound.js",
  "./lib/paperkit-2d.js",
  "./lib/paperkit-3d.js",
  "./lib/three/three.core.min.js",
  "./lib/three/three.module.min.js",
  "./manifest.webmanifest",
  "./musicbox.js",
  "./photo.js",
  "./quality.js",
  "./scene.js",
  "./town.js",
  "./townlife.js"
];
self.addEventListener('install', (e) => {
  // a fresh copy of every file (past the browser's own cache), all or nothing
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('gios-world-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  // the game's files come from this version's cache (one consistent set, works offline); anything else from the net
  e.respondWith(caches.open(CACHE).then((c) => c.match(r, { ignoreSearch: true }).then((hit) => hit || fetch(r))));
});
