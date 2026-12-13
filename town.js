// The town past the course: roads out through the tree line to the home (No.1601) and Bistro 9 on the left and
// Mr.Tree's Studio on the right. Each building is a pop-up dollhouse: a printed net that folds up into four walls and a
// two-leaf roof as it comes into the lens; when he walks up to the door the roof opens like a book (each leaf swings
// up and out on its side wall), the front folds down toward the camera, and the rooms inside rise card by card.
import * as P2 from './lib/paperkit-2d.js';
import { makeCard, paperMaterial } from './lib/paperkit-3d.js';
import { FlapSpring } from './lib/paper-motion.js';
import { PLANS, PROPS, propPiece, floorFinish, rug, wallInside, B } from './buildings-art.js';
import { familyPiece, catPiece } from './family-art.js';

export const SC = 1.08;                 // plan units to world units (the hero stands 1.08 x his design height)
const PI = Math.PI;
const ROAD_HALF = 1.6, CORRIDOR = 3.4;  // the printed road's half width; the strip he may walk or drive along it

// where each building stands: (x, z) is its front-left corner on the page; the front faces the camera (+z)
export const SITES = [
  { key: 'home', x: -168, z: -12, label: 'Home · No.1601', name: 'No.1601' },
  { key: 'bistro', x: -166, z: 31, label: 'Bistro 9', name: 'Bistro 9' },
  { key: 'gym', x: 152, z: 12, label: "Mr.Tree's Studio", name: "Mr.Tree's Studio" },
].map((s) => {
  const plan = PLANS[s.key], W = plan.w * SC, D = plan.d * SC, Hh = plan.wallH * SC, frontH = PROPS[plan.front].h * SC;
  const x0 = s.x, x1 = s.x + W, zF = s.z, zB = s.z - D, doorX = s.x + plan.door.x * SC;
  return {
    ...s, plan, W, D, Hh, x0, x1, zF, zB, doorX, door: [doorX, zF],
    entry: [doorX, zF + frontH + 3.2],                       // where the road ends: just past the folded-down front
    walkRect: [x0 - 4, zB + 0.2, x1 + 4, zF + frontH + 8],     // he may walk round the sides and the front, not behind
    lawn: [x0 - 7, zB - 4, x1 + 7, zF + frontH + 10],
    // the flat net: side walls and their roof leaves fold out to the sides, the back wall behind, the front forward
    net: [x0 - Hh - W / 2 - 1, zB - Hh - 1, x1 + Hh + W / 2 + 1, zF + frontH + 1],
    toWorld: (px, pz) => [s.x + px * SC, s.z - pz * SC],
  };
});
const SITE = Object.fromEntries(SITES.map((s) => [s.key, s]));

// the roads: from the cart track out through the trees, then round to arrive at each front door from the camera side
export function makeRoads(loopNear) {
  const home = SITE.home, bis = SITE.bistro, gym = SITE.gym;
  const L0 = loopNear(-84, 6), R0 = loopNear(98, 4);
  const trunk = [L0, [-100, 7.5], [-117, 8]];
  const lines = [
    [...trunk, [-128, 4.5], [home.entry[0] + 6, home.entry[1] + 4], [home.entry[0], home.entry[1] + 1.5], home.entry],
    [[-117, 8], [-121.5, 19], [-123.5, 34], [-136, bis.entry[1] + 5], [bis.entry[0] + 6, bis.entry[1] + 4.5], [bis.entry[0], bis.entry[1] + 1.5], bis.entry],
    [R0, [116, 6], [131, 18], [150, gym.entry[1] + 5], [gym.entry[0] - 5, gym.entry[1] + 4.5], [gym.entry[0], gym.entry[1] + 1.5], gym.entry],
  ];
  return lines.map((ctrl) => P2.pathLine(ctrl, { step: 1 }));
}

// ---- the ground: roads, lawns, paving, the building's footprint and its name, printed into the page --------------------
const LAWN = '#b4c08c', LAWN_B = '#c2cc9c', HEDGE = '#6f8a52', PAVE = '#ddd3bf';
export function printTown({ g, ppu, X, Z, torn, bandOf, line, rnd }, roads, C) {
  const W = (fn) => { g.save(); g.translate(X(0), Z(0)); g.scale(ppu, ppu); fn(); g.restore(); };   // draw in world units
  for (const s of SITES) {
    const [a, b, c, d] = s.lawn, r = 2.2, pts = [];
    for (let k = 0; k <= 40; k++) { const t = k / 40 * PI * 2, sx = Math.cos(t), sz = Math.sin(t), q = 1 / Math.max(Math.abs(sx), Math.abs(sz)) ** 0.15;
      pts.push([(a + c) / 2 + sx * q * ((c - a) / 2 + r * 0.3), (b + d) / 2 + sz * q * ((d - b) / 2 + r * 0.3)]); }
    torn(pts, HEDGE, 'rgba(240,236,205,0.4)');                                        // a hedge round the garden
    const inner = pts.map(([x, z]) => [(a + c) / 2 + (x - (a + c) / 2) * 0.94, (b + d) / 2 + (z - (b + d) / 2) * 0.94]);
    torn(inner, LAWN);
    g.save(); g.beginPath(); inner.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); g.clip();
    g.fillStyle = P2.rgba(LAWN_B, 0.7); for (let x = a; x < c; x += 3.2) g.fillRect(X(x), Z(b), 1.6 * ppu, (d - b) * ppu);   // mown stripes
    g.restore();
    // the forecourt the front folds down onto, a paved path to the road, the footprint
    W(() => { floorFinish(g, 'stone', s.x0 - 1.2, s.zF, s.x1 + 1.2, s.zF + PROPS[s.plan.front].h * SC + 1.5, 4); });
    W(() => { g.fillStyle = '#cbbfa6'; g.fillRect(s.x0 - 0.3, s.zB - 0.3, s.W + 0.6, s.D + 0.6); });
    W(() => {   // the name, set in the lawn beside the road's end
      g.save(); g.translate(s.x0 + 0.6, s.zF + PROPS[s.plan.front].h * SC + 2.9); g.font = 'italic 700 1.8px Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(250,244,228,0.85)'; g.fillText(s.name, 0.08, 0.1); g.fillStyle = '#3b2a1a'; g.fillText(s.name, 0, 0); g.restore();
    });
    // flower beds along the sides of the house
    for (const side of [-1, 1]) for (let k = 0; k < 14; k++) {
      const x = side < 0 ? s.x0 - 2.2 - rnd() * 2 : s.x1 + 2.2 + rnd() * 2, z = s.zB + 2 + rnd() * (s.D - 3);
      g.fillStyle = ['#e9a98f', '#f1e6cc', '#d6a445', '#c9b6d6', '#c2563a'][k % 5];
      for (let q = 0; q < 5; q++) { const t = q / 5 * PI * 2; g.beginPath(); g.arc(X(x) + Math.cos(t) * 0.18 * ppu, Z(z) + Math.sin(t) * 0.18 * ppu, 0.13 * ppu, 0, 7); g.fill(); }
    }
  }
  for (const L of roads) { torn(bandOf(L.pts, ROAD_HALF), C.path); line(L.pts, 1.0, 'rgba(250,244,226,0.45)'); }
}

// ---- where he may go out here, and what the trees keep clear of ---------------------------------------------------------
const distTo = (pts, x, z) => { let d = 1e9; for (const [px, pz] of pts) d = Math.min(d, (px - x) ** 2 + (pz - z) ** 2); return Math.sqrt(d); };
const inRect = ([a, b, c, d], x, z, m = 0) => x > a - m && x < c + m && z > b - m && z < d + m;
export function townGrid(roads, { x0 = -200, x1 = 200, z0 = -115, z1 = 110, cell = 0.5 } = {}) {
  const nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell), walkG = new Uint8Array(nx * nz);
  for (const s of SITES) {   // the walkable garden round each building
    const [a, b, c, d] = s.walkRect;
    for (let i = Math.floor((a - x0) / cell); i <= Math.ceil((c - x0) / cell); i++) for (let j = Math.floor((b - z0) / cell); j <= Math.ceil((d - z0) / cell); j++) if (i >= 0 && j >= 0 && i < nx && j < nz) walkG[j * nx + i] = 1;
  }
  for (const L of roads) for (const [px, pz] of L.pts) {   // the road and its verges
    for (let i = Math.floor((px - CORRIDOR - x0) / cell); i <= Math.ceil((px + CORRIDOR - x0) / cell); i++) for (let j = Math.floor((pz - CORRIDOR - z0) / cell); j <= Math.ceil((pz + CORRIDOR - z0) / cell); j++) {
      if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const cx = x0 + (i + 0.5) * cell, cz = z0 + (j + 0.5) * cell; if (Math.hypot(cx - px, cz - pz) < CORRIDOR) walkG[j * nx + i] = 1;
    }
  }
  return {
    walkable: (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); return i >= 0 && j >= 0 && i < nx && j < nz && walkG[j * nx + i] === 1; },
    // trees and scenery keep off the roads, the gardens and the flat nets
    clear: (x, z, m = 0) => !SITES.some((s) => inRect(s.lawn, x, z, m + 1) || inRect(s.net, x, z, m)) && roads.every((L) => distTo(L.pts, x, z) > CORRIDOR + 1 + m),
    nearRoad: (x, z) => Math.min(...roads.map((L) => distTo(L.pts, x, z))),
  };
}

// ---- the buildings -----------------------------------------------------------------------------------------------------
// exteriors: the side and back walls, painted to match each front (y up, x 0..len along the wall)
function exterior(kind, g, len, h) {
  const r = P2.rng(len * 13 + h);
  if (kind === 'home') {
    g.fillStyle = B.render; g.fillRect(0, 0, len, h);
    g.fillStyle = 'rgba(120,100,70,0.06)'; for (let i = 0; i < len * 12; i++) { g.beginPath(); g.arc(r() * len, 0.4 + r() * (h - 0.5), 0.05, 0, 7); g.fill(); }
    g.fillStyle = B.plinth; g.fillRect(0, 0, len, 0.34); g.fillStyle = B.fascia; g.fillRect(0, h - 0.3, len, 0.3);
    for (let x = 2.2; x + 2.6 < len - 1; x += 6.2) {   // tall black-framed windows, warm inside
      g.fillStyle = B.frame; g.fillRect(x - 0.12, 1.0, 2.84, 3.1);
      const gr = g.createLinearGradient(0, 1.1, 0, 4.0); gr.addColorStop(0, B.glassDk); gr.addColorStop(1, B.glass); g.fillStyle = gr; g.fillRect(x, 1.12, 2.6, 2.86);
      g.fillStyle = B.frame; g.fillRect(x + 1.25, 1.12, 0.1, 2.86); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 0.2, 3.4, 0.9, 0.12);
    }
  } else if (kind === 'bistro') {
    g.fillStyle = B.stone; g.fillRect(0, 0, len, h);
    g.strokeStyle = 'rgba(150,130,100,0.35)'; g.lineWidth = 0.025;
    for (let y = 0.6, row = 0; y < h; y += 0.6, row++) { g.beginPath(); g.moveTo(0, y); g.lineTo(len, y); for (let x = (row % 2) * 0.9; x < len; x += 1.8) { g.moveTo(x, y - 0.6); g.lineTo(x, y); } g.stroke(); }
    g.fillStyle = B.stoneDk; g.fillRect(0, h - 0.3, len, 0.3); g.fillStyle = B.greenDk; g.fillRect(0, 0, len, 0.35);
    for (let x = 2.4; x + 1.8 < len - 1; x += 5.4) {   // shuttered windows
      g.fillStyle = B.greenDk; g.fillRect(x - 0.7, 1.4, 0.6, 2.4); g.fillRect(x + 1.9, 1.4, 0.6, 2.4);
      g.fillStyle = '#4a3020'; g.fillRect(x - 0.08, 1.32, 1.96, 2.56); g.fillStyle = B.glass; g.fillRect(x, 1.4, 1.8, 2.4);
      g.fillStyle = '#4a3020'; g.fillRect(x + 0.86, 1.4, 0.08, 2.4); g.fillRect(x, 2.55, 1.8, 0.08);
      g.fillStyle = B.terracotta; g.fillRect(x - 0.15, 1.05, 2.1, 0.32); g.fillStyle = B.leaf; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + 0.1 + k * 0.32, 1.42, 0.2, 0, 7); g.fill(); }
    }
  } else {
    g.fillStyle = B.char; g.fillRect(0, 0, len, h);
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 0.02; g.beginPath(); for (let x = 1.8; x < len; x += 1.8) { g.moveTo(x, 0.3); g.lineTo(x, h); } g.moveTo(0, 2.9); g.lineTo(len, 2.9); g.stroke();
    g.fillStyle = B.charDk; g.fillRect(0, 0, len, 0.32); g.fillStyle = B.teal; g.fillRect(0, h - 1.0, len, 0.22);
    for (let x = 1.6; x + 3.6 < len - 0.6; x += 5.2) { g.fillStyle = B.black; g.fillRect(x - 0.1, 2.2, 3.8, 1.6); g.fillStyle = B.gymGlass; g.fillRect(x, 2.3, 3.6, 1.4); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + 0.3, 3.2, 1.2, 0.1); }
  }
}
// a roof leaf: its outer face (y 0 at the eave on the wall top, y L at the ridge in the middle), and its ceiling
function roofTop(kind, g, len, L) {
  const r = P2.rng(len * 7 + L);
  if (kind === 'home') {
    g.fillStyle = '#d6cfc0'; g.fillRect(0, 0, len, L);
    g.fillStyle = 'rgba(110,100,85,0.25)'; for (let i = 0; i < len * L * 2.5; i++) { g.beginPath(); g.arc(r() * len, r() * L, 0.04 + r() * 0.04, 0, 7); g.fill(); }
    g.fillStyle = B.fascia; g.fillRect(0, 0, len, 0.45); g.fillStyle = 'rgba(60,50,40,0.18)'; g.fillRect(0, 0.45, len, 0.08);
    g.fillStyle = '#bfc9c8'; g.fillRect(len * 0.3, L * 0.45, 2.2, 1.6); g.strokeStyle = '#8a9596'; g.lineWidth = 0.08; g.strokeRect(len * 0.3, L * 0.45, 2.2, 1.6);   // a skylight
  } else if (kind === 'bistro') {
    g.fillStyle = '#6f7d78'; g.fillRect(0, 0, len, L);   // zinc, standing seams down the slope
    g.strokeStyle = 'rgba(30,40,36,0.4)'; g.lineWidth = 0.06; g.beginPath(); for (let x = 0.6; x < len; x += 0.9) { g.moveTo(x, 0); g.lineTo(x, L); } g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.03; g.beginPath(); for (let x = 0.66; x < len; x += 0.9) { g.moveTo(x, 0); g.lineTo(x, L); } g.stroke();
    g.fillStyle = B.stoneDk; g.fillRect(0, 0, len, 0.4);
    g.fillStyle = '#9a6a4a'; g.fillRect(len * 0.66, L * 0.55, 1.0, 1.4); g.fillStyle = '#7a5038'; g.fillRect(len * 0.66 - 0.1, L * 0.55 + 1.3, 1.2, 0.2);   // a chimney stack
  } else {
    g.fillStyle = '#50545b'; g.fillRect(0, 0, len, L);
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < len * L * 1.2; i++) { g.beginPath(); g.arc(r() * len, r() * L, 0.05, 0, 7); g.fill(); }
    g.fillStyle = B.charDk; g.fillRect(0, 0, len, 0.4); g.fillStyle = B.teal; g.fillRect(0, 0.4, len, 0.1);
    g.fillStyle = '#b8bfc4'; g.fillRect(len * 0.2, L * 0.4, 2.4, 1.8); g.fillStyle = '#8e969c'; g.beginPath(); g.arc(len * 0.2 + 1.2, L * 0.4 + 0.9, 0.6, 0, 7); g.fill();   // the air unit
    g.fillStyle = '#cfe0e2'; g.fillRect(len * 0.6, L * 0.3, 3.2, 1.2); g.strokeStyle = B.steelDk; g.lineWidth = 0.06; g.strokeRect(len * 0.6, L * 0.3, 3.2, 1.2);
  }
}
function ceiling(kind, g, len, L) {
  g.fillStyle = kind === 'bistro' ? '#e9dcc0' : '#f5f2ec'; g.fillRect(0, 0, len, L);
  if (kind === 'bistro') { g.fillStyle = B.chairWood; for (let z = 1; z < len; z += 2.4) g.fillRect(z, 0, 0.35, L); }
  else for (let z = 2; z < len; z += 4) for (let v = 1.6; v < L; v += 3) { g.fillStyle = kind === 'gym' ? '#ffffff' : '#fff3d6'; g.beginPath(); g.arc(z, v, 0.22, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 0.05; g.stroke(); }
  g.fillStyle = kind === 'home' ? '#e9dcc4' : kind === 'bistro' ? B.stoneDk : B.charDk; g.fillRect(0, 0, len, 0.35);
}
const DOOR_IN = { home: B.walnut, bistro: B.greenDk, gym: B.steelDk };
// furniture he cannot walk through: [half the width taken, depth]
// pieces that stand flush against a wall: no turn toward the lens and no lean, or they cut into the wall at an angle
const ON_WALL = new Set(['kitchen', 'kitchenWindow']);
const SOLID = new Set(['sofa', 'armchair', 'tvBack', 'coffeeTable', 'diningTable', 'kitchen', 'island', 'bedDaughter', 'bedSon', 'bedMaster', 'wardrobe', 'deskSon', 'deskDaughter',
  'booth', 'table4', 'table2', 'hostStand', 'kitchenWindow', 'treadmill', 'weightRack', 'bench', 'reception', 'waterCooler', 'matBasket', 'exerciseBall', 'plant', 'nightstand']);
// who is inside in this part (the family at home; staff and diners at the bistro; the class at the gym). The hero's own
// places (the empty bistro table, the free treadmill) wait for him.
const KEEP_OUT = new Set(['golfer', 'golfer-seat']);
const AWAY = { bistro: new Set(['wife', 'son', 'daughter']) };
// the people who move (townlife.js runs them): the family and the cat at home, the waiter, the gym's class, its
// instructor and the runners; everyone else stays where the plan sets them
const ACTED = { home: () => true, bistro: (who) => who === 'waiter', gym: (who) => who !== 'gymA' };

/**
 * buildTown(H, { YAW, roads }): the three buildings, built a card at a time while he is near (no long wait at the start).
 * Returns { sites, update(dt, heroPos, inLens, mapOn), state() }.
 */
export function buildTown(H, { YAW }) {
  const { THREE, walk } = H;
  const jobs = [];            // [site, fn]: the prints, done a few per frame while he is within reach of that building
  const all = [];
  const matCache = new Map();
  const seedOf = (key) => { let h = 7; for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973; return h + 5; };   // the same print every visit, whenever it is made
  const cardFor = (key, make) => {   // one print (outline and paint) per prop or person, shared by every copy
    let e = matCache.get(key);
    if (!e) { const [pts, paint] = make(); e = { pts, mat: makeCard(pts, { paint, paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 34, seed: seedOf(key), bakeKey: 'town ' + key, back: 'kraft', folds: [] }).material }; matCache.set(key, e); }
    const m = makeCard(e.pts, { materials: e.mat, thickness: 0.06 }); m.castShadow = true; m.receiveShadow = true; m.userData.h = P2.bbox(e.pts).h; return m;
  };
  for (const s of SITES) {
    const plan = s.plan, kind = plan.kind, Wp = plan.w, Dp = plan.d, Hp = plan.wallH, L = Wp / 2 - 0.03;
    const root = new THREE.Group(); root.position.set(s.x, 0, s.z); root.scale.setScalar(SC); H.scene.add(root);
    Object.assign(s, { root, rise: new FlapSpring({ p: 0, size: 0.9 }), open: new FlapSpring({ p: 0, size: 0.7 }), wantRise: 0, wantOpen: 0, built: 0, total: 0, parts: null, inside: [], frontSolids: [] });
    all.push(s);
    // walk: the side and back walls always; the front either side of the door while it stands
    const w = (ax, az, bx, bz, r = 0.45) => { const [x0, z0] = s.toWorld(ax, az), [x1, z1] = s.toWorld(bx, bz); walk.wall(x0, z0, x1, z1, { r, name: `${s.key} wall` }); return walk.solids[walk.solids.length - 1]; };
    w(0, 0, 0, Dp); w(Wp, 0, Wp, Dp); w(0, Dp, Wp, Dp);
    s.frontSolids.push(w(0, 0, plan.door.x - plan.door.w / 2, 0), w(plan.door.x + plan.door.w / 2, 0, Wp, 0));
    for (const [ax, az, bx, bz] of plan.walls) w(ax, az, bx, bz, 0.35);
    for (const [name, x, z, o = {}] of plan.items) if (SOLID.has(name) && !o.y) { const P = PROPS[name], hw = P.w * 0.4; w(x - hw, z, x + hw, z, Math.min(0.9, P.d * SC * 0.45)); }

    // the shell: floor, walls, roof leaves (one job: a handful of prints; built for every building soon after the page
    // is up, so the map shows all three standing)
    jobs.push([s, () => {
      const floorC = (() => { const ppu = 20, c = document.createElement('canvas'); c.width = Math.ceil(Wp * ppu); c.height = Math.ceil(Dp * ppu); const g = c.getContext('2d'); g.setTransform(ppu, 0, 0, -ppu, 0, Dp * ppu);
        plan.rooms.forEach((r, i) => floorFinish(g, r.floor, r.x0, r.z0, r.x1, r.z1, 3 + i)); for (const [cx, cz, rw, rd, col, border] of plan.rugs) rug(g, cx, cz, rw, rd, col, { border }); return c; })();
      const tex = new THREE.CanvasTexture(floorC); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wp, Dp), paperMaterial({ map: tex, normalMap: H.paper.normalMap, normalScale: 0.5 }));
      floor.rotation.x = -PI / 2; floor.position.set(Wp / 2, 0.025, -Dp / 2); floor.receiveShadow = true; root.add(floor);
      const rectPts = (len, h) => [[0, 0], [len, 0], [len, h], [0, h]];
      const flatPaint = (fn) => (P) => P.draw((g) => { g.translate(P.box.x0, P.box.y0); fn(g); });
      const wallCard = (len, h, ext, int, seed) => makeCard(rectPts(len, h), { bakeKey: `${s.key} wall ${seed}`, paint: flatPaint(ext), back: flatPaint(int), backRes: 1, paper: H.paper, thickness: 0.1, edgeWidth: 0.05, pxPerUnit: 22, seed, effects: 0, folds: ['bottom'] });
      // a wall on its hinge: base line through `at`, the card facing out along `yaw`; it folds out flat toward its face
      const hingeAt = (card, x, z, yaw) => { const yg = new THREE.Group(); yg.position.set(x, 0.045, z); yg.rotation.y = yaw; const pv = new THREE.Group(); yg.add(pv); pv.add(card); root.add(yg); return pv; };
      const side = (int) => (g) => wallInside(g, kind, Dp, Hp, { art: kind === 'bistro' && int });
      const left = hingeAt(wallCard(Dp, Hp, (g) => exterior(kind, g, Dp, Hp), side(true), 31), 0, -Dp, -PI / 2);
      const right = hingeAt(wallCard(Dp, Hp, (g) => exterior(kind, g, Dp, Hp), side(true), 32), Wp, 0, PI / 2);
      const back = hingeAt(wallCard(Wp, Hp, (g) => exterior(kind, g, Wp, Hp), (g) => wallInside(g, kind, Wp, Hp, { art: true }), 33), Wp, -Dp, PI);
      // the front: the printed facade, the room's inside wall on its back (mirrored print: the door where it should be)
      const [fpts, fpaint] = propPiece(plan.front), fbox = P2.bbox(fpts);
      const frontCard = makeCard(fpts, { bakeKey: `${s.key} front`, paint: fpaint, paper: H.paper, thickness: 0.1, edgeWidth: 0.05, pxPerUnit: 40, seed: 34, backRes: 0.8, folds: ['bottom'],
        back: (P) => P.draw((g) => {
          g.fillStyle = kind === 'gym' ? B.char : kind === 'bistro' ? B.stone : B.render; g.fillRect(P.box.x0, 0, P.box.w, P.box.y1 + 1);
          g.save(); g.translate(-Wp / 2, 0); wallInside(g, kind, Wp, Hp); g.restore();
          const dx = -(plan.door.x - Wp / 2); g.fillStyle = DOOR_IN[kind]; g.fillRect(dx - plan.door.w / 2, 0.22, plan.door.w, 4.0);
          g.fillStyle = B.brass; g.fillRect(dx - plan.door.w / 2 + 0.25, 1.9, 0.08, 0.7);
        }) });
      const front = hingeAt(frontCard, Wp / 2, 0, 0); void fbox;
      // the roof: two leaves, each hinged on a side wall's top edge (child of that wall: it folds with it)
      const leaf = (wallPivot, seed) => {
        const card = makeCard(rectPts(Dp, L), { bakeKey: `${s.key} roof ${seed}`, paint: flatPaint((g) => roofTop(kind, g, Dp, L)), back: flatPaint((g) => ceiling(kind, g, Dp, L)), backRes: 0.8, paper: H.paper, thickness: 0.1, edgeWidth: 0.05, pxPerUnit: 14, seed, effects: 0, folds: ['bottom', 'top'] });
        const pv = new THREE.Group(); pv.position.set(0, Hp, 0); pv.add(card); wallPivot.add(pv); return pv;
      };
      const leafL = leaf(left, 35), leafR = leaf(right, 36);
      // the bistro's beams: dark wood across the room under the roof (they rise with the room)
      s.parts = { left, right, back, front, leafL, leafR, floor };
      s.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      s.apply(0);
    }, true]);
    // the rooms: furniture, then the people, each a standing card on its own hinge, rising staggered when it opens
    const items = plan.items.map(([name, x, z, o = {}]) => ({ kind: 'prop', name, x, z, o }));
    const people = plan.people.filter(([who]) => !KEEP_OUT.has(who) && !(AWAY[s.key] && AWAY[s.key].has(who)) && !ACTED[s.key](who)).map(([who, view, pose, x, z, o = {}]) => ({ kind: 'person', who, view, pose, x, z, o }));
    if (kind === 'bistro') for (const z of plan.beams) items.push({ kind: 'beam', x: Wp / 2, z, o: { y: Hp - 0.75 } });
    // the half-height partitions between the rooms: cards on their own hinges, folding back (away from the lens)
    for (const [ax, az, bx, bz, ph] of plan.walls) items.push({ kind: 'wall', x: Math.min(ax, bx), z: Math.min(az, bz), len: Math.hypot(bx - ax, bz - az), along: ax === bx ? 'z' : 'x', h: ph, o: {} });
    if (kind === 'home') items.push({ kind: 'prop', name: 'mailbox', x: Wp + 1.8, z: -2.4, o: { outside: true } });
    if (kind === 'bistro') items.push({ kind: 'prop', name: 'topiary', x: -1.4, z: -0.9, o: { outside: true } }, { kind: 'prop', name: 'topiary', x: Wp + 1.4, z: -0.9, o: { outside: true } }, { kind: 'prop', name: 'menuBoard', x: -2.6, z: -3.6, o: { outside: true } });
    if (kind === 'gym') items.push({ kind: 'prop', name: 'plant', x: -1.3, z: -1.0, o: { outside: true } });
    for (const it of [...items, ...people]) {
      s.total++;
      jobs.push([s, () => {
        let node;
        if (it.kind === 'beam') node = makeCard([[-Wp / 2, 0], [Wp / 2, 0], [Wp / 2, 0.42], [-Wp / 2, 0.42]], { bakeKey: `${s.key} beam`, paint: (P) => { P.fill(B.chairWood); P.marks('tick', { color: '#1e1008', alpha: 0.4, size: 0.05 }); }, paper: H.paper, thickness: 0.3, edgeWidth: 0.04, pxPerUnit: 16, seed: 40, effects: 0 });
        else if (it.kind === 'wall') {
          const paintSide = (P) => P.draw((g) => { g.translate(P.box.x0, 0); wallInside(g, kind, it.len, it.h); g.fillStyle = '#e2d8c4'; g.fillRect(0, it.h - 0.1, it.len, 0.1); });
          node = makeCard([[0, 0], [it.len, 0], [it.len, it.h], [0, it.h]], { bakeKey: `${s.key} partition ${it.x} ${it.z} ${it.len} ${it.along}`, paint: paintSide, back: paintSide, backRes: 1, paper: H.paper, thickness: 0.12, edgeWidth: 0.04, pxPerUnit: 22, seed: 50 + Math.round(it.x * 3 + it.z * 7) % 97, effects: 0 });
          node.userData.h = it.h;
        }
        else if (it.kind === 'prop') node = cardFor(`p:${it.name}:${!!it.o.mirror}`, () => propPiece(it.name, { mirror: !!it.o.mirror }));
        else if (it.who === 'cat') node = cardFor(`c:${it.pose}`, () => catPiece(it.pose));
        else node = cardFor(`f:${it.who}:${it.view}:${it.pose}:${it.o.facing || 'right'}:${!!it.o.carry}`, () => familyPiece(it.who, it.view, it.pose, { facing: it.o.facing || 'right', carry: !!it.o.carry }));
        node.castShadow = true;
        // cards face the lens; a beam spans the room square on; a partition runs along its wall (an x wall faces the
        // front, a z wall faces right and runs back from its front end)
        const onWall = it.kind === 'prop' && ON_WALL.has(it.name);   // fitted flat against the wall behind it, square to the room
        const yaw = it.kind === 'beam' || onWall ? 0 : it.kind === 'wall' ? (it.along === 'x' ? 0 : PI / 2) : YAW;
        const h = H.popup(null, null, { node, parent: root, x: it.x, z: -it.z, yaw, height: node.userData.h || 0.5, level: it.kind === 'wall' || onWall });
        h.group.position.y = (it.o.y || 0) + 0.05; h.lift = !!it.o.y; h.outside = !!it.o.outside; h.item = it;
        if (h.lift) h.group.visible = false;
        h.k = s.inside.length; s.inside.push(h); s.built++;
      }]);
    }
    // the pose of the whole construction for a rise r and an opening o
    s.apply = (dt) => {
      if (!s.parts) return;
      const r = s.rise.step(dt), o = s.open.step(dt), rc = Math.min(1, Math.max(0, r)), oc = Math.min(1, Math.max(0, o));
      const up = (u) => (PI / 2 - 0.012) * (1 - u);
      const { left, right, back, front, leafL, leafR } = s.parts;
      left.rotation.x = up(Math.min(1.05, r)); right.rotation.x = up(Math.min(1.05, r)); back.rotation.x = up(Math.min(1.05, r));
      front.rotation.x = up(Math.min(1.05, r) * (1 - oc));
      // a roof leaf: in line with its wall while the net lies flat, closed (inward, flat over the rooms) when up and
      // shut, swung up and out past its wall when open; its ceiling faces in then
      const a = rc * (-(PI / 2) + (PI + 0.35) * oc);   // open: past level, sloping down and out (a book laid open)
      leafL.rotation.x = a; leafR.rotation.x = a;
    };
  }

  let jobT = 0;
  function update(dt, hp, inLens, mapOn) {
    // prints: a few per frame (a ~10 ms budget), the nearest building first, only while he is within reach of it
    jobT += dt;
    if (jobs.length) {
      const t0 = performance.now();
      jobs.sort((a, b) => Math.hypot(a[0].doorX - hp.x, a[0].zF - hp.z) - Math.hypot(b[0].doorX - hp.x, b[0].zF - hp.z));
      while (jobs.length && performance.now() - t0 < 10) {
        const i = jobs.findIndex(([s, , shell]) => (shell && jobT > 4) || Math.hypot(s.doorX - hp.x, (s.zF + s.zB) / 2 - hp.z) < 150);
        if (i < 0) break;
        jobs.splice(i, 1)[0][1]();
      }
    }
    for (const s of all) {
      if (!s.parts) continue;
      if (mapOn) {   // the map: every building stands, shut, seen from outside
        if (!s.wantRise) { s.wantRise = 1; s.rise.set(1); }
        if (s.wantOpen) { s.wantOpen = 0; s.open.set(0); for (const q of s.frontSolids) q.r = 0.45; s.inside.forEach((h) => { if (!h.outside) h.set(0, 0); }); }
        s.inside.forEach((h) => { if (h.outside && h.open < 0.5) h.set(1, 0.2); });
      } else {
        const cx = (s.x0 + s.x1) / 2, cz = (s.zF + s.zB) / 2, d = Math.hypot(cx - hp.x, cz - hp.z);
        const seen = [[s.x0, s.zF], [s.x1, s.zF], [s.x0, s.zB], [s.x1, s.zB], [cx, cz]].some(([x, z]) => inLens(x, z, s.wantRise ? 0.4 : 0.15));
        const wantR = seen && d < (s.wantRise ? 95 : 85) ? 1 : 0;
        if (wantR !== s.wantRise) { s.wantRise = wantR; s.rise.set(wantR); }
        // it opens as he walks up to the door (or is inside); shuts once he has walked away
        const near = inRect([s.x0 - 3, s.zB - 1, s.x1 + 3, s.zF + PROPS[s.plan.front].h * SC + 6.5], hp.x, hp.z);
        const far = !inRect([s.x0 - 8, s.zB - 6, s.x1 + 8, s.zF + PROPS[s.plan.front].h * SC + 12], hp.x, hp.z);
        const wantO = s.wantOpen ? (far ? 0 : 1) : (near ? 1 : 0);
        if (wantO !== s.wantOpen) {
          s.wantOpen = wantO; s.open.set(wantO);
          for (const q of s.frontSolids) q.r = wantO ? 0 : 0.45;
          // the rooms: rise in a wave from the front once it is open; fold down together when it shuts
          s.inside.forEach((h) => { if (wantO) h.set(1, 0.35 + (h.outside ? 0 : 0.05 + Math.min(0.9, (h.item.z || 0) * 0.03)) + (h.k % 5) * 0.02); else h.set(0, 0); });
        }
        // the cards outside (mailbox, topiaries) stand whenever the building does
        s.inside.forEach((h) => {
          if (h.outside) { const want = s.wantRise; if ((h.open > 0.5) !== !!want) h.set(want, 0.2); }
          else if (s.wantOpen && h.open < 0.5) h.set(1, 0.1);   // built after it opened
        });
      }
      s.apply(dt);
      for (const h of s.inside) if (h.lift) h.group.visible = h.p > 0.04;
    }
  }
  return {
    sites: all, update, cardFor,
    flush: () => { while (jobs.length) jobs.shift()[1](); },   // every print now (the bake)
    queue: (key, fn) => { const s = all.find((q) => q.key === key); jobs.push([s, fn]); s.extra = (s.extra || 0) + 1; },
    printed: (key) => matCache.has(key),
    state: () => all.map((s) => ({ key: s.key, built: s.built, total: s.total, rise: +s.rise.p.toFixed(2), open: +s.open.p.toFixed(2), shell: !!s.parts, up: s.inside.filter((h) => h.p > 0.5).length })),
    pending: () => jobs.length,
  };
}
