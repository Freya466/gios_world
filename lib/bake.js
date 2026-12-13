// Pre-drawn prints. Every paper card the world prints is drawn once ahead of time (tools/bake.js opens the page with
// ?bake, builds everything, and packs the prints onto WebP sheets with their cut outlines in bake/manifest.json), so a
// phone downloads pictures instead of painting hundreds of cards at load. At run time a card whose key and request
// match a pre-drawn print takes its place on a sheet (one GPU upload per sheet, shared by every card on it); any
// other card (new art, a card that changes per visit) is painted live as before.
import * as THREE from 'three';
import { setBake } from './paperkit-2d.js';
import { setKeepPrints } from './paperkit-3d.js';

const SHEET = 2048, PAD = 6;

/**
 * loadBake({ base, scale, record }): call (and await) before the world is built.
 * scale: the cards' print size against the bake's (a phone's tier draws the sheets smaller).
 * record: ?bake: paint everything live and keep the prints, to be packed by exportBake().
 */
export async function loadBake({ base = './bake/', scale = 1, record = false } = {}) {
  const B = { startup: true, seq: 0, dseq: 0, record, prints: new Map(), outlines: new Map(), sheets: [], stats: { hit: 0, miss: 0, outlineHit: 0 } };
  if (record) {
    setKeepPrints(true);
    B.kept = new Map(); B.keptOutlines = new Map(); B.clash = new Set();
    B.keep = (key, req, canvas, info) => {
      const was = B.kept.get(key);
      if (was && was.req !== req) { B.clash.add(key); return; }   // one key, two different requests: neither is baked
      if (!was) B.kept.set(key, { req, canvas, ...info });
    };
    B.keepOutline = (key, pts) => {
      const was = B.keptOutlines.get(key), flat = pts.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]);
      if (was && JSON.stringify(was) !== JSON.stringify(flat)) { B.clash.add('o:' + key); return pts; }
      B.keptOutlines.set(key, flat);
      return flat.map(([x, y]) => [x, y]);
    };
    B.print = () => null; B.outline = () => null;
    setBake(B);
    return B;
  }
  if (new URLSearchParams(location.search).has('nobake')) { setBake(null); return null; }
  let man = null;
  try { const r = await fetch(base + 'manifest.json', { cache: 'no-cache' }); if (r.ok) man = await r.json(); } catch { /* no bake: everything prints live */ }
  if (!man) { setBake(null); return null; }
  const k = Math.min(1, scale);
  // the sheets: decoded off the main thread, drawn at the tier's size, uploaded once (then their pixels let go)
  B.sheets = await Promise.all(man.sheets.map(async (sh) => {
    const blob = await (await fetch(base + sh.f)).blob(), bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(sh.w * k)); c.height = Math.max(2, Math.round(sh.h * k));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
    c.__print = true;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return { w: sh.w, h: sh.h, tex };
  }));
  for (const [key, e] of Object.entries(man.prints)) B.prints.set(key, e);
  for (const [key, flat] of Object.entries(man.outlines)) B.outlines.set(key, flat);
  B.print = (key, req) => {
    const e = B.prints.get(key);
    if (!e || e[5] !== req) { B.stats.miss++; return null; }
    B.stats.hit++;
    return { sheet: e[0], x: e[1], y: e[2], w: e[3], h: e[4], req: e[5], ppu: e[6], mean: e[7] };
  };
  B.outline = (key) => { const f = B.outlines.get(key); if (!f) return null; B.stats.outlineHit++; return f.map(([x, y]) => [x, y]); };
  // a card's texture: its rectangle on the sheet. The print box maps to the rectangle (flip: mirrored, for a back).
  B.texture = (e, box, flip, anisotropy) => {
    const sh = B.sheets[e.sheet], base = sh.tex;
    if (base.anisotropy !== anisotropy) base.anisotropy = anisotropy;
    const t = new THREE.Texture();
    t.source = base.source; t.colorSpace = base.colorSpace; t.anisotropy = anisotropy;
    t.version = 1;   // bound as is: the sheet goes up once, with the first card drawn from it
    t.onUpdate = base.onUpdate = releaseSheet;
    const ax = e.x / sh.w, aw = e.w / sh.w, ay = e.y / sh.h, ah = e.h / sh.h;
    t.repeat.set((flip ? -aw : aw) / box.w, ah / box.h);
    t.offset.set(flip ? ax + box.x1 * aw / box.w : ax - box.x0 * aw / box.w, 1 - ay - ah - box.y0 * ah / box.h);
    return t;
  };
  setBake(B);
  return B;
}
const releaseSheet = (t) => { const c = t.image; if (c && c.__print && c.width > 1) { c.width = 1; c.height = 1; } };

/** ?bake: pack every kept print onto sheets; returns { manifest, sheets: [{ f, dataURL }] } for tools/bake.js. */
export function exportBake(B, { quality = 0.9 } = {}) {
  const list = [...B.kept.entries()].filter(([key]) => !B.clash.has(key)).map(([key, v]) => ({ key, ...v, W: v.canvas.width, H: v.canvas.height }));
  list.sort((a, b) => b.H - a.H || b.W - a.W);
  const sheets = [], prints = {};
  let cur = null;
  const open = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; cur = { c, g: c.getContext('2d'), x: 0, y: 0, rowH: 0, w, h, n: 0 }; sheets.push(cur); };
  for (const p of list) {
    const pw = p.W + PAD * 2, ph = p.H + PAD * 2;
    let at;
    if (pw > SHEET || ph > SHEET) { const keep = cur; open(pw, ph); at = [PAD, PAD]; cur.n++; const s = cur; cur = keep; place(s, p, at); prints[p.key] = [sheets.indexOf(s), at[0], at[1], p.W, p.H, p.req, p.ppu, p.mean]; continue; }
    if (!cur || cur.w !== SHEET) open(SHEET, SHEET);
    if (cur.x + pw > SHEET) { cur.x = 0; cur.y += cur.rowH; cur.rowH = 0; }
    if (cur.y + ph > SHEET) { open(SHEET, SHEET); }
    at = [cur.x + PAD, cur.y + PAD]; cur.x += pw; cur.rowH = Math.max(cur.rowH, ph); cur.n++;
    place(cur, p, at);
    prints[p.key] = [sheets.indexOf(cur), at[0], at[1], p.W, p.H, p.req, Math.round(p.ppu * 1000) / 1000, p.mean];
  }
  // a sheet's unused bottom is cut off
  const out = sheets.map((s, i) => {
    let c = s.c;
    if (s.w === SHEET) { const used = Math.min(SHEET, s.y + s.rowH); if (used < SHEET) { const t = document.createElement('canvas'); t.width = SHEET; t.height = Math.max(8, used); t.getContext('2d').drawImage(s.c, 0, 0); c = t; } }
    return { f: `sheet${i}.webp`, w: c.width, h: c.height, dataURL: c.toDataURL('image/webp', quality) };
  });
  const outlines = {};
  for (const [key, flat] of B.keptOutlines) if (!B.clash.has('o:' + key)) outlines[key] = flat;
  return { manifest: { v: 1, sheets: out.map(({ f, w, h }) => ({ f, w, h })), prints, outlines, clashes: [...B.clash] }, sheets: out };
}
// a print on its sheet, its edge pixels stretched into the padding round it (mipmaps then never pull in a neighbour)
function place(s, p, [x, y]) {
  const g = s.g, c = p.canvas, W = p.W, H = p.H;
  g.drawImage(c, 0, 0, W, 1, x, y - PAD, W, PAD); g.drawImage(c, 0, H - 1, W, 1, x, y + H, W, PAD);
  g.drawImage(c, 0, 0, 1, H, x - PAD, y, PAD, H); g.drawImage(c, W - 1, 0, 1, H, x + W, y, PAD, H);
  g.drawImage(c, 0, 0, 1, 1, x - PAD, y - PAD, PAD, PAD); g.drawImage(c, W - 1, 0, 1, 1, x + W, y - PAD, PAD, PAD);
  g.drawImage(c, 0, H - 1, 1, 1, x - PAD, y + H, PAD, PAD); g.drawImage(c, W - 1, H - 1, 1, 1, x + W, y + H, PAD, PAD);
  g.drawImage(c, x, y);
}
