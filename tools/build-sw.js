// Writes sw.js: the list of files the game needs and a version made from their contents. Run it after any change
// (and after tools/bake.js), before deploying: a new version makes installed copies fetch the new files once.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const skip = new Set(['notes', 'design', 'tools', 'sw.js', '.git', '.github', 'README.md']);
const files = [];
(function walk(d) {
  for (const n of fs.readdirSync(path.join(root, d)).sort()) {
    const rel = d ? d + '/' + n : n;
    if (skip.has(rel) || n.startsWith('.') || n.endsWith('.bak')) continue;
    const st = fs.statSync(path.join(root, rel));
    if (st.isDirectory()) walk(rel); else files.push(rel);
  }
})('');
const h = crypto.createHash('sha256');
for (const f of files) { h.update(f); h.update(fs.readFileSync(path.join(root, f))); }
const version = h.digest('hex').slice(0, 12);
const list = ['./', ...files.filter((f) => f !== 'lib/three/LICENSE').map((f) => './' + f)];
fs.writeFileSync(path.join(root, 'sw.js'), `// Gio's World offline cache (written by tools/build-sw.js: do not edit by hand)
const VERSION = '${version}';
const CACHE = 'gios-world-' + VERSION;
const FILES = ${JSON.stringify(list, null, 0).replace(/","/g, '",\n  "').replace('[', '[\n  ').replace(/]$/, '\n]')};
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
`);
console.log('sw.js', version, list.length, 'files');
