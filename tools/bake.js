// Bake the prints: opens the page with ?bake (everything painted live and kept), builds every card the world can make
// (the cart, every building's rooms and people), packs the prints onto WebP sheets and writes bake/manifest.json and
// bake/sheet*.webp. Run it after any change to the art, from the project folder, with the page served locally:
//   python3 -m http.server 8765 &
//   node tools/bake.js            (needs Playwright's Chromium)
// The page then loads these sheets instead of painting; a card the bake does not have is painted live.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const OUT = path.join(__dirname, '..', 'bake');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => { console.error('page error: ' + e.message); process.exit(1); });
  await p.goto(URL + '?bake&q=high&fixed');
  await p.waitForFunction(() => window.__bake && window.__golf, null, { timeout: 600000 });
  await p.evaluate(() => window.__bake.all());
  for (let i = 0; i < 6; i++) await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => r())));
  const res = await p.evaluate(() => window.__bake.export({ quality: 0.9 }));
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  let bytes = 0;
  for (const s of res.sheets) { const buf = Buffer.from(s.dataURL.split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, s.f), buf); bytes += buf.length; }
  const man = JSON.stringify(res.manifest);
  fs.writeFileSync(path.join(OUT, 'manifest.json'), man);
  const m = res.manifest;
  console.log(`baked ${Object.keys(m.prints).length} prints on ${m.sheets.length} sheets (${(bytes / 1e6).toFixed(1)} MB), ${Object.keys(m.outlines).length} outlines (manifest ${(man.length / 1e6).toFixed(2)} MB)`);
  if (m.clashes.length) console.log('not baked (one key, different prints):', m.clashes.slice(0, 20).join(' | '), m.clashes.length > 20 ? `… ${m.clashes.length}` : '');
  await b.close();
})();
