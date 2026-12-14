// Fairway Pop-Up: a paper golf course you walk. A golfer with his bag of clubs on his back starts in the middle of an
// irregular oval course: at hole 1's tee, beside its par sign and his cart; everything stands folded flat on the printed page until he walks near and it
// comes into the lens, then it rises on its hinge (folding back, away from the camera, so nothing cuts through anything).
//
// PAPER SPEC
// BRIEF    a golf course in a pop-up paper world; muted light and darker greens; full oval course; bunkers, lakes, trees,
//          flags, hills, flowers, plants, animals, background golfers and carts; hero golfer + bag; joystick; map view;
//          wooden music box score, no paper foley. Warm unified light.
// SUBJECT  the course from inside, at a golfer's walking pace; first look: the hero beside his cart on the centre path
// STOCK    cream cardstock, quiet fibre (fibres 1.5), the ground a printed sheet
// PALETTE  rough #a5b084 / deep rough #8a9870 / fairway #c3cb9d / green #6f9447 / sand #e2d1a0 / water #7ea6c4 /
//          path #ece0c3 / leaves #5f7a4e #74905a #8b9a5c / accents: flag red #c2563a, mustard #d6a445, cream #f1e6cc /
//          ink #3b2a1a / shadow leak #8a6634 (warm olive-amber)
// LIGHT    warm key #ffdcb2 from the upper left (az ~55 deg off the lens, el ~48), fill 1/4, amber-olive shadows
// LENS     fov 26, pitch 47, follow distance 54, sharp band ~0.3 of the frame, max blur 18 px @1080
// GROUND   mown fairways (irregular long ovals, curved, peanut, egg; some take the green in) with stripes, round putting greens with cups, tee boxes, torn sand bunkers with rake lines,
//          lakes with ripples and lily pads, a pale cart path loop, deep rough and a wooded edge beyond the oval
// LAYOUT   9 holes round the oval; three lakes; five hills; the tree line round the edge; the hero at the centre
// MOTION   pop-up on approach (rise 8-15 % overshoot, staggered), sway on trees and flags, carts and golfers move,
//          critters hop and flee, the golfer walks or runs with alternating strides; camera: smooth follow
// LIFE     birds crossing, butterflies, robins that hop and fly off, squirrels that bound away, rabbits, ducks
// TYPES    crosses (trees), layered stacks (hills), cards (everything low or seen from the front), a 3D hero model
// SOUND    a synthesised wooden music box only
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { MusicBox } from './musicbox.js';
import { golferPiece, ridePiece, rideParts } from './golfer-art.js';
import { createTownLife } from './townlife.js';
import { SITES, makeRoads, printTown, townGrid, buildTown } from './town.js';
import { pickQuality, bootDone, stepDown, chooseQuality } from './quality.js';
import { loadBake, exportBake } from './lib/bake.js';
import { createGolf } from './golf.js';
import { createDayNight } from './daynight.js';
import { createPhoto } from './photo.js';

// how much this device draws (quality.js), and the pre-drawn prints (lib/bake.js: ?bake records them instead)
const QY = pickQuality();
const BAKING = new URLSearchParams(location.search).has('bake');
const BAKED = await loadBake({ record: BAKING, scale: QY.cards });

const C = {
  rough: '#9dab7b', roughB: '#93a173', roughC: '#a9b487', deep: '#8a9870', woods: '#7f8d66',
  fair: '#c9d19c', fairB: '#d6dcae', green: '#6f9447', greenB: '#7da353', greenFringe: '#86a05e', fringe: '#b2bd8c', tee: '#bfc898',
  sand: '#e2d1a0', sandRim: '#f1e7c9', water: '#7ea6c4', waterDeep: '#5b84a8', path: '#ece0c3',
  leaf: '#5f7a4e', leafB: '#74905a', leafC: '#8b9a5c', pine: '#4f6b48', trunk: '#7a5236', ink: '#3b2a1a',
  treeA: '#3f8a34', treeB: '#4e9a3a', treeC: '#36782e', treeD: '#5a9636', pineA: '#22683a', pineB: '#2b7840', pineC: '#1f5c34', poplar: '#62a03c',
  red: '#c2563a', mustard: '#d6a445', cream: '#f1e6cc', teal: '#4f7d6e', lilac: '#a98fb2', coral: '#df8a6c', navy: '#34486a',
};
const TAU = Math.PI * 2;
// ---- 1. the course: an irregular oval, nine holes, lakes, bunkers, hills, the cart path ------------------------------
const RX = 96, RZ = 78;
const rOf = (a) => 1 + 0.06 * Math.sin(3 * a + 1.1) + 0.045 * Math.sin(5 * a + 2.3) + 0.03 * Math.sin(2 * a + 0.4);
const ovalPt = (a, k = 1) => [Math.cos(a) * RX * rOf(a) * k, Math.sin(a) * RZ * rOf(a) * k];
const ovalK = (x, z) => Math.hypot(x / RX, z / RZ) / rOf(Math.atan2(z / RZ, x / RX));   // < 1 inside the course
const ring = (k, n = 220) => Array.from({ length: n }, (_, i) => ovalPt(i / n * TAU, k));

let rnd = P2.rng(21);
const ROAD_W = 1.35;                                   // half width of the cart road as printed
const LOOP_K = 0.92;
const pathLoop = P2.pathLine([...ring(LOOP_K, 18), ring(LOOP_K, 18)[0]], { step: 1.2 });
const distTo = (pts, x, z) => { let d = 1e9; for (const [px, pz] of pts) d = Math.min(d, (px - x) ** 2 + (pz - z) ** 2); return Math.sqrt(d); };
const loopD = (x, z) => distTo(pathLoop.pts, x, z) - ROAD_W;   // to the edge of the track
// pull a point toward the middle until it is `need` clear of the track
const pullIn = ([x, z], need) => { let k = 1; while (k > 0.5 && loopD(x * k, z * k) < need) k -= 0.005; return [x * k, z * k]; };
const HOLES = [];
for (let i = 0; i < 9; i++) {
  const th = -Math.PI / 2 + 0.2 + i * TAU / 9, out = i % 2 === 0;
  const rT = out ? 0.8 : 0.5, rG = out ? 0.52 : 0.8, bend = (rnd() - 0.5) * 0.14;
  const gr = [6.4 + rnd() * 1.4, 5 + rnd()];
  const tee = pullIn(ovalPt(th - 0.27, rT), 3.8 + 2.2);
  let green = ovalPt(th + 0.27, rG);
  const mid = ovalPt(th + (rnd() - 0.5) * 0.06, (rT + rG) / 2 + bend);
  { const dx = green[0] - mid[0], dz = green[1] - mid[1], l = Math.hypot(dx, dz); green = [green[0] + dx / l * 3, green[1] + dz / l * 3]; }
  green = pullIn(green, Math.max(gr[0], gr[1]) + 1.3 + 5.5);   // its fringe, and room for a fairway that wraps it
  HOLES.push({ i, tee, green, mid, gr, flag: [green[0] + (rnd() - 0.5) * 2.4, green[1] + (rnd() - 0.5) * 1.6], par: [4, 3, 5, 4, 4, 3, 4, 5, 4][i] });
}
// a tee box never sits on another hole's green: slide it away (staying clear of the track) until it is well apart
for (let pass = 0; pass < 80; pass++) HOLES.forEach((h) => HOLES.forEach((o) => {
  if (o === h) return;
  const [gx, gz] = o.green, d = Math.hypot((h.tee[0] - gx) / (o.gr[0] + 1.3 + 3.7 + 2.5), (h.tee[1] - gz) / (o.gr[1] + 1.3 + 3.7 + 2.5));
  if (d >= 1) return;
  const ux = h.tee[0] - gx, uz = h.tee[1] - gz, ul = Math.hypot(ux, uz) || 1;
  h.tee = pullIn([h.tee[0] + ux / ul * 0.6, h.tee[1] + uz / ul * 0.6], 3.8 + 2.2);
}));
HOLES.forEach((h) => {
  const { tee, mid, green } = h;
  const line = P2.pathLine([tee, mid, green], { step: 1 });
  const n = line.pts.length, [ax, az] = line.pts[n - 4], dir = Math.atan2(green[1] - az, green[0] - ax);
  const teeDir = Math.atan2(line.pts[3][1] - tee[1], line.pts[3][0] - tee[0]);
  const sign = [tee[0] - Math.cos(teeDir) * 4.4 + Math.sin(teeDir) * 2.5, tee[1] - Math.sin(teeDir) * 4.4 - Math.cos(teeDir) * 2.5];
  Object.assign(h, { line, dir, teeDir, sign });
});
// the start: hole 1's tee, beside its par sign (the sign stands behind the tee box, to one side); his cart parked
// just behind him at the head of the cart road
const TEE1 = HOLES[0], U1 = [Math.cos(TEE1.teeDir), Math.sin(TEE1.teeDir)], P1 = [Math.sin(TEE1.teeDir), -Math.cos(TEE1.teeDir)];
const at1 = (u, p) => [TEE1.tee[0] + U1[0] * u + P1[0] * p, TEE1.tee[1] + U1[1] * u + P1[1] * p];
const HERO_AT = at1(-4.6, -0.4), CART_AT = at1(-8.2, -4.4);
const VIEW_YAW = 14, PITCH0 = 43;   // the lens a little lower than the kit's 47 deg
const DIST = 40;
const kd = DIST / 66;
const H = createHarness({
  quality: QY,
  ground: C.deep, play: true, autoOpen: false,
  view: { pitch: PITCH0, dist: DIST, yaw: VIEW_YAW, fov: 26, target: [HERO_AT[0], 1.5, HERO_AT[1]], follow: [0, 0], subjectY: 0, window: 0.3 },   // centred on him at every zoom and angle
  bounds: { x0: -200, x1: 200, z0: -112, z1: 104 },
  walkArea: { x0: -194, x1: 194, z0: -100, z1: 100 }, subject: HERO_AT,
  light: { leak: '#8a6634', key: '#ffdcb2', keyIntensity: 3.0, fill: '#f0e2c4' },
  // depth of field as a round sharp patch round him (radial), wide, fading out in rings; depth counts a little
  lens: { aoTint: '#4a3a18', haze: '#c9c79a', hazeStart: 40, hazeEnd: 110, hazeAmount: 0.22, shadowTint: '#2e2a10', radial: 1, focusBand: 0.62, ramp: 0.36, depthWeight: 0.3 },
});
const { THREE, walk } = H;
const YAW = THREE.MathUtils.degToRad(VIEW_YAW);       // cards face the lens: their yaw is the camera's
const D = P2.draw2;
rnd = P2.rng(11);
const between = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
const pickR = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];   // a paint's own pick: a pre-drawn print skips its paint, so a paint never draws on the world's sequence

// fairways: each its own shape along the hole (a long oval, a curved one, a peanut pinched in the middle, an egg),
// starting past its tee box; some run on round the green, the others stop short of it (an uneven pattern), and none
// comes near the cart track
const ENCLOSE = [true, false, false, true, true, false, true, false, false];
rnd = P2.rng(23);
HOLES.forEach((h, i) => {
  const L = h.line.pts, n = L.length, at = (t) => { const f = Math.max(0, Math.min(n - 1.001, t * (n - 1))), k = Math.floor(f), u = f - k; return [L[k][0] + (L[k + 1][0] - L[k][0]) * u, L[k][1] + (L[k + 1][1] - L[k][1]) * u]; };
  const kind = ['oval', 'curved', 'peanut', 'egg', 'curved', 'peanut', 'oval', 'egg', 'curved'][(i * 5 + 2) % 9];
  const enc = ENCLOSE[i], len = Math.hypot(h.green[0] - h.tee[0], h.green[1] - h.tee[1]);
  const t0 = Math.max(0.1 + rnd() * 0.08, 7.5 / len), t1 = enc ? 1 + (Math.max(...h.gr) + 2.2) / len : 1 - (Math.max(...h.gr) + 4 + rnd() * 6) / len;
  const W = 4.6 + rnd() * 2.6, amp = (kind === 'curved' ? 3 + rnd() * 3 : 0.8 + rnd() * 1.2) * (rnd() < 0.5 ? -1 : 1), ph = [rnd() * 6, rnd() * 6];
  const pinch = 0.3 + rnd() * 0.12, pAt = 0.42 + rnd() * 0.16, egg = rnd() < 0.5;
  const center = [], half = [], N = 48;
  for (let j = 0; j <= N; j++) {
    const s = j / N, t = t0 + (t1 - t0) * s, a = at(Math.min(1, t)), b = at(Math.min(1, t + 0.01));
    let [x, z] = a;
    if (t > 1) { x = h.green[0] + Math.cos(h.dir) * (t - 1) * len; z = h.green[1] + Math.sin(h.dir) * (t - 1) * len; }
    const dx = t > 1 ? Math.cos(h.dir) : b[0] - a[0], dz = t > 1 ? Math.sin(h.dir) : b[1] - a[1], dl = Math.hypot(dx, dz) || 1, nx = -dz / dl, nz = dx / dl;
    const off = amp * Math.sin(Math.PI * s) * (enc ? 1 - s * s : 1);    // the bow of a curved fairway (slight on the others)
    let w = W * Math.sqrt(Math.max(0, 1 - (2 * s - 1) ** 2)) ** 0.85;   // rounded ends
    if (kind === 'peanut') w *= 1 - pinch * Math.exp(-(((s - pAt) / 0.11) ** 2));
    if (kind === 'egg') w *= egg ? 0.7 + 0.45 * s : 1.15 - 0.45 * s;
    w *= 1 + 0.09 * Math.sin(s * 7 + ph[0]) + 0.05 * Math.sin(s * 15 + ph[1]);
    if (enc) w = Math.max(w, Math.min(W, (Math.max(...h.gr) + 1.6) * Math.sqrt(Math.max(0, 1 - ((t - 1) * len / (Math.max(...h.gr) + 2.2)) ** 2)) * (t > 1 - (Math.max(...h.gr) + 2) / len ? 1 : 0)));
    const cx = x + nx * off, cz = z + nz * off;
    w = Math.min(w, loopD(cx, cz) - 1.2 - 1.2);                          // the collar never reaches the track
    for (const o of HOLES) {                                                // nor another hole's tee box, nor its green
      w = Math.min(w, Math.hypot(cx - o.tee[0], cz - o.tee[1]) - 3.7 - 1.2 - 0.8);
      if (o !== h) w = Math.min(w, (Math.hypot((cx - o.green[0]) / o.gr[0], (cz - o.green[1]) / o.gr[1]) - 1) * Math.min(...o.gr) - 1.3 - 1.2 - 0.8);
    }
    center.push([cx, cz, nx, nz]); half.push(Math.max(0.25, w));
  }
  const outline = (grow = 0) => [...center.map(([x, z, nx, nz], j) => [x + nx * (half[j] + grow), z + nz * (half[j] + grow)]),
    ...center.map(([x, z, nx, nz], j) => [x - nx * (half[j] + grow), z - nz * (half[j] + grow)]).reverse()];
  h.fair = { kind, enc, center, half, outline };
});

// a spatial index of sampled feature points (fairways, paths) for fast "how near" tests
const grid = new Map(), CELL = 8;
const addPts = (pts, kind, r) => { for (const [x, z] of pts) { const k = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z, kind, r]); } };
HOLES.forEach((h) => h.fair.center.forEach(([x, z], j) => addPts([[x, z]], 'fair', h.fair.half[j])));
addPts(pathLoop.pts, 'path', ROAD_W);
const nearFeature = (x, z, kind) => {   // distance to the edge of the nearest feature of that kind (negative inside)
  let d = 1e9; const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const [px, pz, k, r] of grid.get(`${cx + i},${cz + j}`) || []) if (k === kind) d = Math.min(d, Math.hypot(x - px, z - pz) - r);
  return d;
};
const blob = (cx, cz, rx, rz, wob, seed, n = 46) => { const r = P2.rng(seed), ph = [r() * 6, r() * 6, r() * 6]; return Array.from({ length: n }, (_, i) => { const a = i / n * TAU, w = 1 + wob * (0.6 * Math.sin(2 * a + ph[0]) + 0.3 * Math.sin(3 * a + ph[1]) + 0.2 * Math.sin(5 * a + ph[2])); return [cx + Math.cos(a) * rx * w, cz + Math.sin(a) * rz * w]; }); };
const inPoly = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const ellD = (x, z, [cx, cz], [rx, rz]) => Math.hypot((x - cx) / rx, (z - cz) / rz);   // < 1 inside
const ellGap = (x, z, c, r) => (ellD(x, z, c, r) - 1) * Math.min(r[0], r[1]);          // ~distance outside an ellipse
const polyGap = (x, z, pts) => (inPoly(x, z, pts) ? -1 : 1) * distTo(pts, x, z);        // signed distance to a cut outline

// greens and tees
const GREENS = HOLES.map((h) => ({ c: h.green, r: h.gr }));
const TEES = HOLES.map((h) => ({ c: h.tee, a: h.teeDir }));
const SIGNS = HOLES.map((h) => h.sign);
const greenGap = (x, z, own = -1) => Math.min(...GREENS.map((g, i) => (i === own ? 1e9 : (g.pts ? polyGap(x, z, g.pts) : ellGap(x, z, g.c, g.r)) - 1.3)));   // past the fringe
const teeGap = (x, z) => Math.min(...TEES.map((t) => Math.hypot(x - t.c[0], z - t.c[1]) - 3.7));
const signGap = (x, z) => Math.min(...SIGNS.map((p) => Math.hypot(x - p[0], z - p[1]) - 1.2), Math.hypot(x - CART_AT[0], z - CART_AT[1]) - 3, Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) - 1.5);
// the practice green: near the middle of the course, on open ground well clear of everything
const PRACTICE = (() => {
  let best = null, bestS = -1e9;
  for (let x = -40; x <= 40; x += 2) for (let z = -34; z <= 34; z += 2) {
    const clear = Math.min(nearFeature(x, z, 'fair') - 1.2, greenGap(x, z), teeGap(x, z), signGap(x, z), loopD(x, z)) - 5.2;
    const sc = Math.min(clear, 9) - Math.hypot(x, z) * 0.06;
    if (clear > 4 && sc > bestS) { bestS = sc; best = [x, z]; }
  }
  best = best || [15, -9];
  return { green: best, flag: [best[0] + 0.5, best[1] - 0.2], gr: [5.2, 4] };
})();
GREENS.push({ c: PRACTICE.green, r: PRACTICE.gr });
GREENS.forEach((g, i) => { g.pts = blob(g.c[0], g.c[1], g.r[0], g.r[1], 0.12, 300 + i); });

// the cart road: from the hero's cart, an S through the middle of the course: along an edge of the practice green,
// round the back of tee 6, then onto the circular track. Found on a grid (A*) through those waypoints, kept clear of
// every fairway, green, tee, bunker and sign, then smoothed into a curve.
const fairCore = (x, z) => {   // distance to the inner part of the nearest fairway (its middle 60%)
  let d = 1e9; const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const [px, pz, k, r] of grid.get(`${cx + i},${cz + j}`) || []) if (k === 'fair') d = Math.min(d, Math.hypot(x - px, z - pz) - r * 0.6);
  return d;
};
const obsGap = (x, z) => Math.min(fairCore(x, z), greenGap(x, z), teeGap(x, z), signGap(x, z));
let roadDbg = null;
const road = (() => {
  const S = 1.5, X0 = -110, Z0 = -94, NX = Math.ceil(220 / S), NZ = Math.ceil(188 / S), I = (i, j) => j * NX + i;
  const cost = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * S, z = Z0 + j * S, d = ovalK(x, z) > 0.97 ? -9 : obsGap(x, z);
    const nearCart = Math.hypot(x - CART_AT[0], z - CART_AT[1]) < 5;
    const fe = nearFeature(x, z, 'fair') - 1.2 - ROAD_W - 0.7;   // < 0: the road would shave this fairway's edge
    cost[I(i, j)] = !nearCart && d < ROAD_W + 1.0 ? Infinity : 1 + 6 * Math.exp(-(Math.max(0, d) - ROAD_W - 1) / 2.5) + (fe < 0 ? 3 - fe : 0);
  }
  const cellOf = ([x, z]) => [Math.round((x - X0) / S), Math.round((z - Z0) / S)];
  const snap = (p) => {     // the nearest open cell to a waypoint
    const [ci, cj] = cellOf(p); let best = null, bd = 1e9;
    for (let dj = -8; dj <= 8; dj++) for (let di = -8; di <= 8; di++) { const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ || cost[I(i, j)] === Infinity) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = [i, j]; } }
    return best || [ci, cj];
  };
  const astar = (a, goal) => {   // goal(i, j) -> bool, h(i, j) -> heuristic
    const [gi, gj] = goal.at, g = new Float32Array(NX * NZ).fill(Infinity), from = new Int32Array(NX * NZ).fill(-1), heap = [];
    const push = (k, f) => { heap.push([f, k]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top; };
    const k0 = I(a[0], a[1]); g[k0] = 0; push(k0, 0);
    while (heap.length) {
      const [, k] = pop(), i = k % NX, j = (k - i) / NX;
      if (goal.test(i, j)) { const out = []; for (let c = k; c !== -1; c = from[c]) out.push([c % NX, Math.floor(c / NX)]); return out.reverse(); }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue;
        const nk = I(ni, nj), c = cost[nk]; if (c === Infinity) continue;
        const ng = g[k] + c * (di && dj ? 1.414 : 1);
        if (ng < g[nk]) { g[nk] = ng; from[nk] = k; push(nk, ng + Math.hypot(ni - gi, nj - gj)); }
      }
    }
    return null;
  };
  // the waypoints: past the practice green on one side, then round the back of tee 6 and out along its other side
  // (the S); then on to the nearest point of the track
  const T6 = HOLES[5], v = [T6.tee[0] - CART_AT[0], T6.tee[1] - CART_AT[1]], vl = Math.hypot(...v), nv = [-v[1] / vl, v[0] / vl];
  const u6 = [Math.cos(T6.teeDir), Math.sin(T6.teeDir)], p6 = [-u6[1], u6[0]];
  const pc = PRACTICE.green, side = (pc[0] - CART_AT[0]) * nv[0] + (pc[1] - CART_AT[1]) * nv[1] > 0 ? -1 : 1;   // pass the green on its open side
  const Rp = Math.max(...PRACTICE.gr) + 1.3 + ROAD_W + 1.6, a0 = Math.atan2(nv[1] * side, nv[0] * side);
  const W = [-0.6, 0, 0.6].map((da) => [pc[0] + Math.cos(a0 + da) * Rp, pc[1] + Math.sin(a0 + da) * Rp])
    .sort((p, q) => ((p[0] - q[0]) * v[0] + (p[1] - q[1]) * v[1]));
  const Rt = 3.7 + ROAD_W + 2.2, s6 = (p6[0] * nv[0] + p6[1] * nv[1]) * side > 0 ? -1 : 1;  // round tee 6 the other way
  W.push([T6.tee[0] - u6[0] * Rt, T6.tee[1] - u6[1] * Rt],
    [T6.tee[0] + (-u6[0] * 0.6 + p6[0] * s6) * Rt, T6.tee[1] + (-u6[1] * 0.6 + p6[1] * s6) * Rt],
    [T6.tee[0] + p6[0] * s6 * Rt * 1.1, T6.tee[1] + p6[1] * s6 * Rt * 1.1]);
  const last6 = W[W.length - 1];
  let joint = null, jd = 1e9;
  for (const p of pathLoop.pts) { const d = Math.hypot(p[0] - last6[0], p[1] - last6[1]); if (d < jd) { jd = d; joint = p; } }
  let cur = snap(CART_AT), cells = [cur];
  for (const w of W) { const t = snap(w), seg = astar(cur, { at: t, test: (i, j) => Math.hypot(i - t[0], j - t[1]) < 2.2 }); if (seg) { cells.push(...seg.slice(1)); cur = seg[seg.length - 1]; } }
  const jc = cellOf(joint), last = astar(cur, { at: jc, test: (i, j) => Math.hypot(i - jc[0], j - jc[1]) < 1.5 });
  if (last) cells.push(...last.slice(1));
  roadDbg = { W, joint };
  const pts = cells.map(([i, j]) => [X0 + i * S, Z0 + j * S]);
  const ctrl = [CART_AT, ...pts.filter((_, k) => k % 9 === 4), joint];
  return P2.pathLine(ctrl, { step: 1 });
})();
const spokes = [road];
// the town roads (out through the tree line to the home, the bistro and the gym) and where he may walk out there
const TOWN_ROADS = makeRoads((x, z) => { let b = null, bd = 1e9; for (const p of pathLoop.pts) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; b = p; } } return [b[0], b[1]]; });
const TG = townGrid(TOWN_ROADS);
// the fairways give way to the road: their edges (and collars) are trimmed back where it passes
HOLES.forEach((h) => h.fair.center.forEach(([x, z], j) => { h.fair.half[j] = Math.max(0.25, Math.min(h.fair.half[j], distTo(road.pts, x, z) - ROAD_W - 1.2 - 0.7)); }));
grid.clear();
HOLES.forEach((h) => h.fair.center.forEach(([x, z], j) => addPts([[x, z]], 'fair', h.fair.half[j])));
addPts(pathLoop.pts, 'path', ROAD_W);
addPts(road.pts, 'path', ROAD_W);

// bunkers: on the edges of the fairways (just inside, across the edge, or just outside it), never on a green, a tee,
// a sign or the cart track, never one on another
rnd = P2.rng(31);
const BUNKERS = [];
const bunkerOk = (b) => b.pts.every(([x, z]) => greenGap(x, z) > 0.8 && teeGap(x, z) > 0.8 && signGap(x, z) > 0.6 && nearFeature(x, z, 'path') > 1.6 && ovalK(x, z) < 0.95)
  && BUNKERS.every((o) => Math.hypot(o[0] - b[0], o[1] - b[1]) > Math.max(o[2], o[3]) + Math.max(b[2], b[3]) + 2);
HOLES.forEach((h, i) => {
  const want = 1 + (i % 3 === 0 ? 1 : 0) + (rnd() < 0.45 ? 1 : 0), F = h.fair;
  for (let k = 0, made = 0; k < 60 && made < want; k++) {
    const j = Math.floor((0.2 + rnd() * 0.75) * (F.center.length - 1)), [cx, cz, nx, nz] = F.center[j], sd = rnd() < 0.5 ? -1 : 1;
    const rx = 3 + rnd() * 1.3, rz = 2 + rnd() * 0.7, u = -1.8 + rnd() * 4.6;   // < 0: inside the fairway's edge, > 0: outside
    const reach = 1 / Math.hypot(nx / rx, nz / rz);
    const o = sd * (F.half[j] + u + (u > 1 ? reach - 1 : 0));
    const b = [cx + nx * o, cz + nz * o, rx, rz]; b.pts = blob(b[0], b[1], rx, rz, 0.22, 400 + BUNKERS.length);
    if (bunkerOk(b)) { BUNKERS.push(b); made++; }
  }
});
const bunkerGap = (x, z) => Math.min(1e9, ...BUNKERS.map((b) => polyGap(x, z, b.pts)));


// lakes: big, few, far apart; each lies beside a fairway's edge, clear of every fairway, green, bunker, tee and path
rnd = P2.rng(41);
const LAKES = [];
{
  const SIZES = [[12, 8], [10.5, 7], [9, 6.2], [8.5, 5.6]];
  for (const [rx, rz] of SIZES) {
    let best = null, bestD = -1;
    HOLES.forEach((h, hi) => h.fair.center.forEach(([cx, cz, nx, nz], j) => {
      if (j % 3) return;
      for (const sd of [-1, 1]) for (const gap of [2.2, 3.4]) {
        const reach = 1 / Math.hypot(nx / rx, nz / rz), o = sd * (h.fair.half[j] + 1.2 + gap + reach);
        const x = cx + nx * o, z = cz + nz * o;
        if (Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) < 16) continue;
        if (!LAKES.every((L) => Math.hypot(x - L.c[0], z - L.c[1]) > Math.max(...L.r) + rx + 10)) continue;
        const pts = blob(x, z, rx, rz, 0.16, 500 + LAKES.length);
        let ok = true, nearF = 1e9;
        for (const [px, pz] of pts) { const f = nearFeature(px, pz, 'fair'); nearF = Math.min(nearF, f); if (f < 1.2 + 0.8 || nearFeature(px, pz, 'path') < 1.4 || greenGap(px, pz) < 1.2 || teeGap(px, pz) < 1.2 || bunkerGap(px, pz) < 1.2 || signGap(px, pz) < 1 || ovalK(px, pz) > 0.95) { ok = false; break; } }
        if (!ok || nearF > 1.2 + 4.5) continue;
        const d = Math.min(200, ...LAKES.map((L) => Math.hypot(x - L.c[0], z - L.c[1]))) + rnd() * 3;
        if (d > bestD) { bestD = d; best = { c: [x, z], r: [rx, rz], pts }; }
      }
    }));
    if (best && bestD > 30) LAKES.push(best);
  }
}
const inLake = (x, z, m = 0) => LAKES.some((L) => ellD(x, z, L.c, [L.r[0] * 1.25 + m, L.r[1] * 1.25 + m]) < 1 && (m > 0 ? ellD(x, z, L.c, [L.r[0] + m, L.r[1] + m]) < 1.15 : inPoly(x, z, L.pts)));
const inBunker = (x, z, m = 0) => BUNKERS.some((b) => ellD(x, z, [b[0], b[1]], [b[2] * 1.3 + m, b[3] * 1.3 + m]) < 1);
const onGreen = (x, z, m = 0) => GREENS.some((g) => ellD(x, z, g.c, [g.r[0] + m, g.r[1] + m]) < 1.1);
const onTee = (x, z, m = 0) => TEES.some((t) => Math.hypot(x - t.c[0], z - t.c[1]) < 3.6 + m);
// is (x, z) open rough with margin m from everything printed?
const rough = (x, z, m = 0) => ovalK(x, z) < 0.985 && nearFeature(x, z, 'fair') > m && nearFeature(x, z, 'path') > m * 0.7 + 0.4 && !inLake(x, z, m) && !inBunker(x, z, m) && !onGreen(x, z, m + 1) && !onTee(x, z, m)
  && Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) > 4 + m;
// what overlaps what (a check, run from the console or a test: __golf.audit())
function audit() {
  const out = [];
  for (const L of [pathLoop, road]) L.pts.forEach(([x, z], k) => {
    const f = nearFeature(x, z, 'fair') - 1.2 - ROAD_W, gg = greenGap(x, z) - ROAD_W, t = teeGap(x, z) - ROAD_W, b = bunkerGap(x, z) - ROAD_W, l = LAKES.length ? Math.min(...LAKES.map((Lk) => polyGap(x, z, Lk.pts))) - ROAD_W : 9;
    if (k % 2 === 0 && Math.min(f, gg, t, b, l) < -0.05) out.push(`${L === road ? 'road' : 'track'} at [${x.toFixed(0)}, ${z.toFixed(0)}]: fair ${f.toFixed(1)} green ${gg.toFixed(1)} tee ${t.toFixed(1)} sand ${b.toFixed(1)} lake ${l.toFixed(1)}`);
  });
  TEES.forEach((T, i) => { const f = nearFeature(T.c[0], T.c[1], 'fair') - 1.2 - 3.3, gg = greenGap(T.c[0], T.c[1]) - 3.7, b = bunkerGap(T.c[0], T.c[1]) - 3.7, l = LAKES.length ? Math.min(...LAKES.map((Lk) => polyGap(T.c[0], T.c[1], Lk.pts))) - 3.7 : 9; if (Math.min(f, gg, b, l) < 0) out.push(`tee ${i + 1}: fair ${f.toFixed(1)} green ${gg.toFixed(1)} sand ${b.toFixed(1)} lake ${l.toFixed(1)}`); });
  BUNKERS.forEach((B, i) => { const bad = B.pts.filter(([x, z]) => greenGap(x, z) < 0 || nearFeature(x, z, 'path') < 0).length; if (bad) out.push(`bunker ${i} touches a green or path (${bad} pts)`); });
  LAKES.forEach((Lk, i) => { const bad = Lk.pts.filter(([x, z]) => nearFeature(x, z, 'fair') < 1.2 || greenGap(x, z) < 0 || teeGap(x, z) < 0 || bunkerGap(x, z) < 0 || nearFeature(x, z, 'path') < 0).length; const nf = Math.min(...Lk.pts.map(([x, z]) => nearFeature(x, z, 'fair'))); out.push(`lake ${i}: ${bad} overlapping pts, ${nf.toFixed(1)} from a fairway`); });
  HOLES.forEach((h, i) => { const own = h.fair; const bad = own.outline(1.2).filter(([x, z]) => nearFeature(x, z, 'path') < 0).length; if (bad) out.push(`fairway ${i + 1} meets a path (${bad} pts)`); });
  GREENS.forEach((G, i) => { const bad = G.pts.filter(([x, z]) => nearFeature(x, z, 'path') < 1.3).length; if (bad) out.push(`green ${i + 1} meets a path (${bad} pts)`); });
  return out;
}

// ---- 2. the printed ground ---------------------------------------------------------------------------------------

const drawGround = ({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts, water }) => {
  washes([C.woods, C.deep, C.woods, '#94a074']);
  torn(ring(1.03), C.rough, 'rgba(240,236,205,0.55)');                                  // the course: lighter rough
  const path = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  g.save(); path(ring(1.03)); g.clip();
  for (let k = 0; k < 160; k++) {                                                        // soft patches in the rough
    const [x, z] = [(r() - 0.5) * 2 * RX, (r() - 0.5) * 2 * RZ], rr = (4 + r() * 12) * ppu, gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rr);
    const col = r() < 0.5 ? C.roughB : C.roughC; gr.addColorStop(0, P2.rgba(col, 0.5)); gr.addColorStop(0.8, P2.rgba(col, 0.35)); gr.addColorStop(1, P2.rgba(col, 0));
    g.fillStyle = gr; g.fillRect(X(x) - rr, Z(z) - rr, rr * 2, rr * 2);
  }
  g.restore();
  // the cart path: a torn pale strip, grit, a worn middle
  for (const L of [pathLoop, ...spokes]) { torn(bandOf(L.pts, 1.35), C.path); line(L.pts, 0.9, 'rgba(250,244,226,0.45)'); }
  // fairways: the semi-rough collar, the mown strip, the stripes of the mower
  const stripes = (clipPts, ang, w, col) => { g.save(); path(clipPts); g.clip(); g.fillStyle = col;
    let cx = 0, cz = 0; clipPts.forEach(([x, z]) => { cx += x / clipPts.length; cz += z / clipPts.length; });
    g.translate(X(cx), Z(cz)); g.rotate(ang); for (let s = -40; s < 40; s += 2) g.fillRect(s * w * ppu, -60 * ppu, w * ppu, 120 * ppu); g.restore(); };
  HOLES.forEach((h) => {
    torn(h.fair.outline(1.2), P2.rgba(C.fringe, 0.8), 'rgba(0,0,0,0)');
    const band = h.fair.outline(); torn(band, C.fair);
    stripes(band, h.dir + Math.PI / 2, 1.8, P2.rgba(C.fairB, 0.95));
  });
  // tee boxes: a mown rectangle, two tee markers
  TEES.forEach((t, i) => {
    const ca = Math.cos(t.a), sa = Math.sin(t.a), c = ([u, v]) => [t.c[0] + u * ca - v * sa, t.c[1] + u * sa + v * ca];
    torn([[-3, -2.2], [3, -2.2], [3, 2.2], [-3, 2.2]].map(c), C.tee);
    stripes([[-3, -2.2], [3, -2.2], [3, 2.2], [-3, 2.2]].map(c), t.a, 0.8, P2.rgba(C.fairB, 0.6));
    for (const v of [-1.5, 1.5]) { const [x, z] = c([1.6, v]); g.fillStyle = i % 2 ? '#f4eedc' : C.red; g.beginPath(); g.arc(X(x), Z(z), 0.32 * ppu, 0, 7); g.fill(); g.strokeStyle = 'rgba(59,42,26,0.5)'; g.lineWidth = 0.06 * ppu; g.stroke(); }
  });
  // greens: fringe, the green, the stripes, the cup
  GREENS.forEach((G, i) => {
    torn(blob(G.c[0], G.c[1], G.r[0] + 1.3, G.r[1] + 1.2, 0.1, 600 + i), C.greenFringe);
    torn(G.pts, C.green); stripes(G.pts, 0.5 + i, 1.0, P2.rgba(C.greenB, 0.75));
    const f = i < HOLES.length ? HOLES[i].flag : PRACTICE.flag;
    g.fillStyle = '#f6efdc'; g.beginPath(); g.arc(X(f[0]), Z(f[1]), 0.42 * ppu, 0, 7); g.fill();
    g.fillStyle = '#3b3326'; g.beginPath(); g.arc(X(f[0]), Z(f[1]), 0.28 * ppu, 0, 7); g.fill();
  });
  // bunkers: a pale torn lip, the sand, rake lines, stipple
  BUNKERS.forEach((b) => {
    torn(b.pts.map(([x, z]) => [b[0] + (x - b[0]) * 1.12, b[1] + (z - b[1]) * 1.12]), C.sandRim);
    torn(b.pts, C.sand, 'rgba(255,248,228,0.6)');
    g.save(); path(b.pts); g.clip();
    g.strokeStyle = P2.rgba(P2.shade(C.sand, -0.22), 0.55); g.lineWidth = 0.1 * ppu;
    for (let k = -6; k <= 6; k++) { g.beginPath(); for (let u = -6; u <= 6; u += 0.5) { const x = b[0] + u, z = b[1] + k * 0.55 + Math.sin(u * 0.6 + k) * 0.35; u === -6 ? g.moveTo(X(x), Z(z)) : g.lineTo(X(x), Z(z)); } g.stroke(); }
    for (let k = 0; k < 120; k++) { g.fillStyle = r() < 0.5 ? P2.rgba(P2.shade(C.sand, -0.3), 0.5) : 'rgba(255,250,235,0.7)'; g.beginPath(); g.arc(X(b[0] + (r() - 0.5) * b[2] * 2), Z(b[1] + (r() - 0.5) * b[3] * 2), 0.07 * ppu, 0, 7); g.fill(); }
    g.restore();
  });
  // lakes: rim, water, the deep middle, ripples; lily pads in their shallows
  LAKES.forEach((L, i) => {
    water(L.pts, { colors: [C.water, C.waterDeep], rim: '#e6e0c4', markColor: 'rgba(240,244,228,0.75)', flow: 0.3, foam: 'rgba(240,244,232,0.6)' });
    for (let k = 0; k < 7; k++) { const a = r() * TAU, rr = 0.55 + r() * 0.3, x = L.c[0] + Math.cos(a) * L.r[0] * rr, z = L.c[1] + Math.sin(a) * L.r[1] * rr, s = (0.5 + r() * 0.3) * ppu;
      g.fillStyle = '#5f8455'; g.beginPath(); g.moveTo(X(x), Z(z)); g.arc(X(x), Z(z), s, a, a + 5.6); g.closePath(); g.fill();
      if (k % 2 === 0) { g.fillStyle = '#f1dfe0'; g.beginPath(); g.arc(X(x) + s * 0.3, Z(z) - s * 0.25, s * 0.3, 0, 7); g.fill(); } }
  });
  // grass ticks and tiny printed flowers gathered in drifts over the rough
  drifts((x, y) => {
    if (r() < 0.8) { g.strokeStyle = P2.rgba(r() < 0.5 ? '#6f7f4c' : '#8e9a5e', 0.7); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y - 4 - r() * 5); g.stroke(); }
    else { g.fillStyle = pick([C.cream, '#f0d27a', '#e9a98f', '#c9b6d6']); for (let q = 0; q < 5; q++) { const t = q / 5 * TAU; g.beginPath(); g.arc(x + Math.cos(t) * 2, y + Math.sin(t) * 2, 1.5, 0, 7); g.fill(); } }
  }, { n: 26000 });
  printTown({ g, ppu, X, Z, torn, bandOf, line, rnd: r }, TOWN_ROADS, C);
};
// three sheets, each inside a GPU's texture limit: the course in the middle, the town's two sides
{ const B0 = H.bounds, XC = 126;
  H.printGround(drawGround, { ppu: 18, area: { x0: -XC, x1: XC }, density: 400 / 256 });
  H.printGround(drawGround, { ppu: 13, area: { x0: B0.x0, x1: -XC }, beyond: false, seed: 21, density: 400 / 256 });
  H.printGround(drawGround, { ppu: 13, area: { x0: XC, x1: B0.x1 }, beyond: false, seed: 22, density: 400 / 256 }); }


// the walk field: the course edge and the water stop him; sand, greens and paths he walks over
walk.block((x, z) => ovalK(x, z) > 1.0 && !TG.walkable(x, z));
LAKES.forEach((L) => walk.block((x, z) => inPoly(x, z, L.pts)));

// ---- 3. the pieces: silhouettes and layered prints, designed for this course ----------------------------------------
const lobed = (g, cx, cy, rx, ry, n, r, k = 0.42) => { D.ell(g, cx, cy, rx * 0.8, ry * 0.8); for (let i = 0; i < n; i++) { const a = -0.25 + i / (n - 1) * (Math.PI + 0.5); D.ell(g, cx + Math.cos(a) * rx * 0.62, cy + Math.sin(a) * ry * 0.6 - ry * 0.05, rx * k * (0.9 + r() * 0.25), ry * k * (0.9 + r() * 0.25)); } };
// a broad oak: a lobed crown on a flared trunk; the crown printed as a shaded base, a darker underside, lit lobes, 20 big
// leaves and a few accent leaves (ochre or rust) that contrast with the green
function oak(r, { h = 8.6, leaf = C.leaf, accent = C.mustard } = {}) {
  const th = h * 0.3, tw = h * 0.12, R = (h - th) * 0.52, cy = th + R * 0.9, n = 7 + Math.floor(r() * 3), seed = Math.floor(r() * 1e6);
  const crown = (g, rr) => lobed(g, 0, cy, R * 1.05, R * 0.95, n, rr);
  const pts = P2.fromDrawing((g) => { D.rect(g, -tw / 2, 0, tw, th + R * 0.5, tw * 0.2); D.poly(g, [[-tw, 0], [tw, 0], [tw * 0.4, th * 0.45], [-tw * 0.4, th * 0.45]]); crown(g, P2.rng(seed)); }, { w: R * 2.6, h: h * 1.02, res: 36 });
  const paint = (P) => {
    const { box } = P; P.fill(C.trunk);
    P.marks('tick', { color: P2.shade(C.trunk, -0.35), alpha: 0.5, size: 0.06, region: { ...box, y1: th + R * 0.3 } });
    P.layer((g) => crown(g, P2.rng(seed)), P2.shade(leaf, -0.12), { shadow: 1.2, rim: 0.4 });
    P.layer((g) => { D.ell(g, 0, cy - R * 0.45, R * 0.95, R * 0.42); }, P2.shade(leaf, -0.3), { lip: 0, shadow: 0.5 });
    P.layer((g) => { const rr = P2.rng(seed + 1); for (let i = 0; i < 6; i++) { const a = 0.9 + i * 0.42; D.ell(g, Math.cos(a) * R * 0.45 - R * 0.1, cy + Math.sin(a) * R * 0.38, R * (0.3 + rr() * 0.1), R * (0.24 + rr() * 0.08)); } }, P2.shade(leaf, 0.14), { shadow: 1 });
    P.layer((g) => { const rr = P2.rng(seed + 2); for (let i = 0; i < 20; i++) { const a = rr() * TAU, d = Math.sqrt(rr()) * R * 0.85; P2.fillLeaf(g, Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, R * 0.3, rr() * TAU, 0.42); } }, P2.shade(leaf, 0.26), { shadow: 0.8 });
    P.layer((g) => { const rr = P2.rng(seed + 3); for (let i = 0; i < 5; i++) { const a = rr() * TAU, d = (0.3 + rr() * 0.55) * R; P2.fillLeaf(g, Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, R * 0.26, rr() * TAU, 0.42); } }, accent, { shadow: 0.8 });
    P.innerShade('#2e2a10', { alpha: 0.35, blurPx: 10 });
  };
  return [pts, paint];
}
// a pine: four stacked tiers, each a scalloped skirt with a pale lip
function pine(r, { h = 9.5, leaf = C.pine } = {}) {
  const w = h * 0.56, tiers = 4, seed = Math.floor(r() * 1e6);
  const tier = (g, k) => { const y0 = h * (0.16 + k * 0.19), y1 = y0 + h * (0.36 - k * 0.03), hw = w / 2 * (1 - k * 0.2); g.beginPath(); g.moveTo(-hw, y0); for (let i = 0; i <= 6; i++) g.quadraticCurveTo(-hw + (i - 0.5) * hw / 3, y0 - h * 0.035, -hw + i * hw / 3, y0); g.lineTo(0, y1); g.closePath(); g.fill(); };
  const pts = P2.fromDrawing((g) => { D.rect(g, -h * 0.045, 0, h * 0.09, h * 0.3); for (let k = 0; k < tiers; k++) tier(g, k); }, { w: w * 1.1, h: h * 1.02, res: 36 });
  const paint = (P) => {
    P.fill(C.trunk);
    for (let k = 0; k < tiers; k++) P.layer((g) => tier(g, k), P2.shade(leaf, -0.1 + k * 0.1), { shadow: 1.2, rim: 0.5 });
    P.marks('scallop', { color: P2.shade(leaf, 0.35), alpha: 0.5, size: 0.09 });
    P.layer((g) => { const rr = P2.rng(seed); for (let i = 0; i < 7; i++) D.ell(g, (rr() - 0.5) * w * 0.5, h * (0.25 + rr() * 0.55), h * 0.03, h * 0.045); }, '#a8743e', { shadow: 0.6 });   // cones
    P.innerShade('#1f2a14', { alpha: 0.35, blurPx: 10 });
  };
  return [pts, paint];
}
// a poplar: tall and narrow, a pale silvery-green leaf
function poplar(r, { h = 10 } = {}) {
  const w = h * 0.36, seed = Math.floor(r() * 1e6);
  const crown = (g) => { D.ell(g, 0, h * 0.58, w * 0.42, h * 0.4); const rr = P2.rng(seed); for (let i = 0; i < 8; i++) { const t = i / 7; D.ell(g, (i % 2 ? 1 : -1) * w * 0.28, h * (0.28 + t * 0.6), w * (0.22 + rr() * 0.05), h * 0.07); } };
  const pts = P2.fromDrawing((g) => { D.rect(g, -h * 0.04, 0, h * 0.08, h * 0.35); crown(g); }, { w: w * 1.2, h: h * 1.02, res: 36 });
  const paint = (P) => {
    P.fill('#cdbb9c'); P.marks('stripe', { color: '#5a4a3a', alpha: 0.35, size: 0.05, region: { ...P.box, y1: h * 0.3 } });
    P.layer(crown, C.poplar, { shadow: 1.2, rim: 0.4 });
    P.layer((g) => { const rr = P2.rng(seed + 4); for (let i = 0; i < 16; i++) P2.fillLeaf(g, (rr() - 0.5) * w * 0.6, h * (0.25 + rr() * 0.65), w * 0.22, rr() * TAU, 0.45); }, P2.shade(C.poplar, 0.2), { shadow: 0.8 });
    P.layer((g) => { const rr = P2.rng(seed + 5); for (let i = 0; i < 4; i++) P2.fillLeaf(g, (rr() - 0.5) * w * 0.5, h * (0.3 + rr() * 0.55), w * 0.2, rr() * TAU, 0.45); }, '#e0c36a', { shadow: 0.8 });
    P.innerShade('#2e2a10', { alpha: 0.32, blurPx: 10 });
  };
  return [pts, paint];
}
// a bush: a dark scalloped body with lighter lobes and berries or blossom
function bush(r, { w = 3.4, col = C.leafB, dot = C.coral } = {}) {
  const pts = P2.roughen(P2.shape.mound(r, { w, h: w * 0.55, lobes: 7, depth: 0.2 }), r), seed = Math.floor(r() * 1e6);
  const paint = (P) => {
    P.gradient(P2.shade(col, 0.05), P2.shade(col, -0.2), 0);
    P.layer((g) => { const rr = P2.rng(seed); for (let i = 0; i < 6; i++) D.ell(g, (rr() - 0.5) * w * 0.7, w * (0.18 + rr() * 0.22), w * 0.17, w * 0.13); }, P2.shade(col, 0.18), { shadow: 1 });
    P.layer((g) => { const rr = P2.rng(seed + 1); for (let i = 0; i < 9; i++) D.ell(g, (rr() - 0.5) * w * 0.7, w * (0.12 + rr() * 0.3), w * 0.045, w * 0.045); }, dot, { shadow: 0.7 });
    P.innerShade('#2e2a10', { alpha: 0.35, blurPx: 8 });
  };
  return [pts, paint];
}
// a flower clump: a leafy base and 5-8 big flowers on short stems
function flowers(r, { col = C.coral, w = 1.7 } = {}) {
  const seed = Math.floor(r() * 1e6), nH = 5 + Math.floor(r() * 3), heads = Array.from({ length: nH }, (_, i) => [(i / (nH - 1) - 0.5) * w * 0.8 + (r() - 0.5) * 0.15, w * (0.42 + r() * 0.25)]);
  const pr = w * 0.12;
  const shape = (g) => { D.ell(g, 0, w * 0.1, w * 0.5, w * 0.2); D.rect(g, -w * 0.5, 0, w, w * 0.1); for (const [x, y] of heads) { D.rect(g, x - 0.035, 0, 0.07, y); for (let q = 0; q < 5; q++) D.ell(g, x + Math.cos(q / 5 * TAU) * pr, y + Math.sin(q / 5 * TAU) * pr, pr, pr); } };
  const pts = P2.fromDrawing(shape, { w: w * 1.5, h: w * 1.05, res: 80 });
  const paint = (P) => {
    P.fill(C.leafB);
    P.layer((g) => { for (const [x] of heads) { P2.fillLeaf(g, x - 0.12, w * 0.2, w * 0.22, 2.2, 0.4); P2.fillLeaf(g, x + 0.12, w * 0.22, w * 0.22, 0.9, 0.4); } }, P2.shade(C.leafB, 0.2), { shadow: 0.8 });
    P.layer((g) => { for (const [x, y] of heads) for (let q = 0; q < 5; q++) D.ell(g, x + Math.cos(q / 5 * TAU) * pr, y + Math.sin(q / 5 * TAU) * pr, pr, pr); }, col, { shadow: 1 });
    P.layer((g) => { for (const [x, y] of heads) D.ell(g, x, y, pr * 0.55, pr * 0.55); }, col === C.mustard ? '#8a5a2a' : '#e8b84a', { shadow: 0.6 });
    void seed;
  };
  return [pts, paint];
}
// a grass tuft: rounded blades in two greens
function tuft(r, { w = 1.5, col = '#8e9a5c' } = {}) {
  const pts = P2.shape.mound(r, { w, h: w * 0.7, lobes: 7, depth: 0.45 });
  const paint = (P) => { P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.22), 0); P.marks('hatch', { color: P2.shade(col, 0.32), alpha: 0.45, size: 0.09, angle: 1.3 }); P.marks('tick', { color: P2.shade(col, -0.35), alpha: 0.4, size: 0.12 }); P.innerShade('#2e2a10', { alpha: 0.3, blurPx: 6 }); };
  return [pts, paint];
}
// reeds: chunky blades and brown cattails at the water's edge
function reeds(r, { h = 2.6 } = {}) {
  const blades = Array.from({ length: 6 }, (_, i) => [(i - 2.5) * 0.28, h * (0.6 + r() * 0.4), (i - 2.5) * 0.1]);
  const shape = (g) => { for (const [x, y, lean] of blades) D.poly(g, [[x - 0.09, 0], [x + 0.09, 0], [x + lean + 0.03, y], [x + lean - 0.03, y]]); D.rect(g, -0.85, 0, 1.7, 0.25, 0.1); };
  const pts = P2.fromDrawing((g) => { shape(g); for (const [x, y, lean] of blades.slice(1, 4)) D.rect(g, x + lean * 0.8 - 0.08, y * 0.62, 0.16, 0.45, 0.07); }, { w: 2.2, h: h * 1.05, res: 80 });
  const paint = (P) => { P.fill('#7d8f4f'); P.layer(shape, '#93a462', { shadow: 0.8 }); P.layer((g) => { for (const [x, y, lean] of blades.slice(1, 4)) D.rect(g, x + lean * 0.8 - 0.08, y * 0.62, 0.16, 0.45, 0.07); }, '#7a4e2e', { shadow: 1 }); };
  return [pts, paint];
}
// the flagstick: a striped pole, a flag with the hole number, a ball on top
function flag(num, col) {
  const h = 7.2, shape = (g) => { D.rect(g, -0.11, 0, 0.22, h); D.ell(g, 0, h + 0.05, 0.18, 0.18); D.poly(g, [[0.08, h - 0.1], [2.2, h - 0.55], [2.05, h - 1.25], [0.08, h - 1.6]]); };
  const pts = P2.fromDrawing(shape, { w: 5, h: h + 0.4, res: 50 });
  const paint = (P) => {
    P.fill(C.cream);
    P.layer((g) => { for (let y = 0.6; y < h - 0.6; y += 1.2) D.rect(g, -0.2, y, 0.4, 0.6); }, C.red, { shadow: 0.6 });
    P.layer((g) => D.poly(g, [[0.08, h - 0.1], [2.2, h - 0.55], [2.05, h - 1.25], [0.08, h - 1.6]]), col, { shadow: 1, rim: 0.4 });
    P.layer((g) => D.poly(g, [[0.08, h - 1.25], [2.07, h - 1.08], [2.05, h - 1.25], [0.08, h - 1.6]]), P2.shade(col, -0.18), { shadow: 0.4, lip: 0 });
    P.draw((g) => { g.save(); g.translate(1.02, h - 1.02); g.scale(0.01, -0.01); g.fillStyle = C.cream; g.font = 'bold 62px Georgia, serif'; g.textAlign = 'center'; g.fillText(String(num), 0, 0); g.restore(); });
    P.layer((g) => D.ell(g, 0, h + 0.05, 0.18, 0.18), '#e8dcc0', { shadow: 0.5 });
  };
  return [pts, paint];
}
// the tee sign: a wooden board on two legs with the hole number, its par and a little printed map of the hole
function teeSign(num, par) {
  const shape = (g) => { D.rect(g, -0.75, 0, 0.18, 1.2); D.rect(g, 0.57, 0, 0.18, 1.2); D.rect(g, -0.95, 1.0, 1.9, 1.2, 0.12); };
  const pts = P2.fromDrawing(shape, { w: 2.2, h: 2.4, res: 80 });
  const paint = (P) => {
    P.fill('#8f603a'); P.marks('stripe', { color: '#6e4528', alpha: 0.35, size: 0.06 });
    P.layer((g) => D.rect(g, -0.78, 1.15, 1.56, 0.9, 0.08), C.cream, { shadow: 1 });
    P.layer((g) => { D.ell(g, 0.35, 1.6, 0.26, 0.3); D.poly(g, [[-0.5, 1.3], [-0.3, 1.25], [0.4, 1.55], [0.3, 1.75]]); }, C.fair, { shadow: 0.6 });
    P.draw((g) => { g.save(); g.translate(-0.42, 1.48); g.scale(0.01, -0.01); g.fillStyle = C.ink; g.font = 'bold 44px Georgia, serif'; g.textAlign = 'center'; g.fillText(String(num), 0, 0); g.font = '20px Georgia, serif'; g.fillText('PAR ' + par, 6, 32); g.restore(); });
    P.layer((g) => D.ell(g, 0.36, 1.66, 0.05, 0.05), C.red, { shadow: 0.4 });
  };
  return [pts, paint];
}
function bench() {
  const shape = (g) => { D.rect(g, -1.3, 0.62, 2.6, 0.2, 0.05); D.rect(g, -1.3, 1.0, 2.6, 0.5, 0.08); D.rect(g, -1.15, 0, 0.18, 1.1); D.rect(g, 0.97, 0, 0.18, 1.1); };
  const pts = P2.fromDrawing(shape, { w: 2.9, h: 1.6, res: 80 });
  return [pts, (P) => { P.fill('#5d4a36'); P.layer((g) => { D.rect(g, -1.3, 0.62, 2.6, 0.2, 0.05); D.rect(g, -1.3, 1.05, 2.6, 0.18, 0.05); D.rect(g, -1.3, 1.3, 2.6, 0.18, 0.05); }, '#a87447', { shadow: 1 }); }];
}
// golfers in profile (facing right), dressed in this course's colours: standing with a driver, walking (two leg
// poses that swap), putting; the swinging golfer's arms and club are their own card on a shoulder pivot
const skin = ['#f0d4b0', '#d9a47a', '#a86e4a', '#f3dcc0'];
function golferBody({ shirt, pants, cap, sk, pose = 'stand' }) {
  const arms = pose !== 'swing';
  const legs = (g, ink) => {
    g.fillStyle = ink(pants);
    if (pose === 'walkA') { D.poly(g, [[-0.32, 0.12], [-0.18, 0.12], [0.02, 1.2], [-0.16, 1.2]]); D.poly(g, [[0.3, 0.12], [0.44, 0.12], [0.16, 1.2], [-0.02, 1.2]]); }
    else if (pose === 'putt') { D.poly(g, [[-0.24, 0.12], [-0.08, 0.12], [-0.04, 1.05], [-0.22, 1.05]]); D.poly(g, [[0.08, 0.12], [0.24, 0.12], [0.08, 1.05], [-0.08, 1.05]]); }
    else { D.rect(g, -0.17, 0.12, 0.16, 1.1); D.rect(g, 0.02, 0.12, 0.16, 1.1); }
    g.fillStyle = ink('#f4ecdc'); const feet = pose === 'walkA' ? [[-0.38, 0], [0.26, 0]] : pose === 'putt' ? [[-0.3, 0], [0.04, 0]] : [[-0.22, 0], [0.0, 0]];
    for (const [x] of feet) D.rect(g, x, 0, 0.34, 0.16, 0.06);
    g.fillStyle = ink('#6a4128', 'print'); for (const [x] of feet) D.rect(g, x + 0.2, 0.02, 0.12, 0.12, 0.04);
  };
  const lean = pose === 'putt' ? 0.18 : 0;
  return P2.drawnPiece((g, ink) => {
    legs(g, ink);
    g.save(); g.translate(0, 1.15); g.rotate(-lean);
    g.fillStyle = ink(shirt); D.rect(g, -0.32, -0.08, 0.62, 1.0, 0.16);
    g.fillStyle = ink(P2.shade(shirt, 0.25), 'print'); D.rect(g, -0.32, 0.55, 0.62, 0.06);
    g.fillStyle = ink(P2.shade(shirt, -0.2)); D.poly(g, [[0.0, 0.92], [0.24, 0.92], [0.14, 0.78]]);
    g.fillStyle = ink(sk); D.rect(g, -0.06, 0.8, 0.16, 0.25); D.ell(g, 0.04, 1.22, 0.25, 0.27); D.ell(g, -0.16, 1.2, 0.07, 0.09);
    g.fillStyle = ink('#2a1a10', 'print'); D.ell(g, 0.16, 1.25, 0.035, 0.045);
    g.fillStyle = ink('#c27a5a', 'print'); D.ell(g, 0.14, 1.12, 0.05, 0.03);
    g.fillStyle = ink(cap); D.rect(g, -0.22, 1.32, 0.48, 0.2, 0.1); D.rect(g, 0.12, 1.32, 0.34, 0.07, 0.03);
    if (arms) { g.fillStyle = ink(P2.shade(shirt, -0.08)); D.poly(g, [[-0.06, 0.72], [0.1, 0.72], [0.36, 0.2], [0.22, 0.14]]); g.fillStyle = ink(sk); D.ell(g, 0.3, 0.14, 0.08, 0.08);
      g.fillStyle = ink('#3d3d3a'); if (pose === 'putt') { D.rect(g, 0.28, -1.0, 0.07, 1.14); D.rect(g, 0.2, -1.04, 0.3, 0.09, 0.03); } else if (pose === 'stand') { D.poly(g, [[0.28, 0.14], [0.36, 0.14], [0.62, -1.12], [0.54, -1.12]]); D.rect(g, 0.46, -1.15, 0.32, 0.12, 0.05); } }
    g.restore();
  }, { w: 1.9, h: 2.9, res: 70, name: `bg golfer ${pose} ${shirt} ${pants} ${cap} ${sk}` });
}
function swingArms({ shirt, sk }) {   // drawn round the shoulder pivot at (0, 0): arms down and forward, the club below
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(P2.shade(shirt, -0.08)); D.poly(g, [[-0.08, 1.95], [0.1, 1.95], [0.2, 1.35], [0.04, 1.31]]);
    g.fillStyle = ink(sk); D.ell(g, 0.13, 1.3, 0.09, 0.09);
    g.fillStyle = ink('#3d3d3a'); D.rect(g, 0.09, 0.11, 0.07, 1.24); D.rect(g, 0.06, 0.05, 0.36, 0.13, 0.05);
  }, { w: 1.0, h: 2.1, res: 70, name: 'swing arms' });
}
// golf carts (side view facing right): wheels, a cream body, a striped canopy on posts, a bag on the back, a driver
function cart({ roof = C.teal, body = '#efe4c8', bag = '#8a3a2e', driver = null }) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(bag); D.rect(g, -2.25, 1.05, 0.55, 1.7, 0.12);
    g.fillStyle = ink(C.cream, 'print'); D.rect(g, -2.25, 1.5, 0.55, 0.08); D.rect(g, -2.25, 2.4, 0.55, 0.08);
    g.fillStyle = ink('#d9c17a'); D.ell(g, -2.12, 2.8, 0.13, 0.13); g.fillStyle = ink('#5b7f8a'); D.ell(g, -1.86, 2.78, 0.13, 0.13);
    g.fillStyle = ink(body); D.rect(g, -1.42, 1.2, 0.14, 2.0); D.rect(g, 1.3, 1.2, 0.14, 1.95);
    if (driver) { g.fillStyle = ink(driver.shirt); D.rect(g, -0.75, 1.35, 0.6, 0.85, 0.14); g.fillStyle = ink(driver.sk); D.ell(g, -0.42, 2.42, 0.23, 0.25);
      g.fillStyle = ink(driver.cap); D.rect(g, -0.66, 2.52, 0.46, 0.17, 0.08); D.rect(g, -0.3, 2.52, 0.3, 0.06, 0.03);
      g.fillStyle = ink('#2a1a10', 'print'); D.ell(g, -0.3, 2.44, 0.03, 0.04);
      g.fillStyle = ink(P2.shade(driver.shirt, -0.1)); D.poly(g, [[-0.4, 1.95], [-0.25, 2.05], [0.45, 1.65], [0.38, 1.52]]); }
    g.fillStyle = ink('#b58a5a'); D.rect(g, -1.2, 1.15, 0.38, 1.05, 0.1); D.rect(g, -1.2, 1.12, 1.4, 0.24, 0.08);
    g.fillStyle = ink(body); D.rect(g, -2.3, 0.48, 4.6, 0.72, 0.24); D.poly(g, [[0.9, 1.15], [2.3, 1.15], [2.32, 0.6], [1.4, 0.6]]);
    g.fillStyle = ink(P2.shade(body, -0.18), 'print'); D.rect(g, -2.3, 0.62, 4.6, 0.08);
    g.fillStyle = ink('#3d3d3a'); D.rect(g, 0.55, 1.1, 0.08, 0.75); D.ell(g, 0.62, 1.88, 0.2, 0.08);
    g.fillStyle = ink(roof); D.rect(g, -1.75, 3.1, 3.7, 0.34, 0.12);
    g.fillStyle = ink(C.cream, 'print'); for (let x = -1.6; x < 1.9; x += 0.6) D.rect(g, x, 3.12, 0.28, 0.3);
    g.fillStyle = ink('#f3dd8a', 'print'); D.ell(g, 2.22, 0.92, 0.1, 0.12);
    g.fillStyle = ink('#3a3230'); D.ell(g, -1.45, 0.44, 0.44, 0.44); D.ell(g, 1.45, 0.44, 0.44, 0.44);
    g.fillStyle = ink('#d8cfb8', 'print'); D.ell(g, -1.45, 0.44, 0.17, 0.17); D.ell(g, 1.45, 0.44, 0.17, 0.17);
  }, { w: 5.2, h: 3.6, res: 50, name: 'cart' });
}
// critters (facing right)
const squirrel = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#a8603a'); g.save(); g.translate(-0.3, 0.55); g.rotate(0.25); D.ell(g, 0, 0, 0.28, 0.5); g.restore();
  g.fillStyle = ink('#c98552', 'print'); g.save(); g.translate(-0.3, 0.6); g.rotate(0.25); D.ell(g, 0, 0, 0.12, 0.32); g.restore();
  g.fillStyle = ink('#9a5532'); D.ell(g, 0.08, 0.3, 0.26, 0.24); D.ell(g, 0.3, 0.55, 0.16, 0.15); D.poly(g, [[0.24, 0.66], [0.3, 0.84], [0.36, 0.66]]);
  g.fillStyle = ink('#efd9b4'); D.ell(g, 0.17, 0.26, 0.12, 0.15);
  g.fillStyle = ink('#9a5532'); D.rect(g, -0.06, 0, 0.12, 0.12, 0.05); D.rect(g, 0.16, 0, 0.12, 0.12, 0.05);
  g.fillStyle = ink('#2a1608', 'print'); D.ell(g, 0.36, 0.58, 0.03, 0.035);
}, { w: 1.4, h: 1.15, res: 120, name: 'squirrel' });
const robin = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#7a6a58'); D.poly(g, [[-0.26, 0.3], [-0.5, 0.42], [-0.45, 0.28]]); D.ell(g, 0, 0.3, 0.27, 0.19); D.ell(g, 0.2, 0.46, 0.13, 0.12);
  g.fillStyle = ink('#d9824a'); D.ell(g, 0.1, 0.28, 0.15, 0.13);
  g.fillStyle = ink('#e8b84a'); D.poly(g, [[0.3, 0.48], [0.42, 0.45], [0.3, 0.42]]);
  g.fillStyle = ink('#5a4632'); D.rect(g, -0.05, 0, 0.05, 0.14); D.rect(g, 0.06, 0, 0.05, 0.14);
  g.fillStyle = ink('#1e1208', 'print'); D.ell(g, 0.24, 0.49, 0.025, 0.025);
}, { w: 1.0, h: 0.62, res: 160, name: 'robin' });
const rabbit = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#b89a78'); D.ell(g, -0.05, 0.3, 0.36, 0.28); D.ell(g, 0.28, 0.5, 0.17, 0.15);
  g.save(); g.translate(0.2, 0.75); g.rotate(-0.25); D.ell(g, 0, 0, 0.06, 0.22); g.restore(); g.save(); g.translate(0.3, 0.75); g.rotate(-0.05); D.ell(g, 0, 0, 0.06, 0.22); g.restore();
  g.fillStyle = ink('#f3ead8'); D.ell(g, -0.4, 0.34, 0.09, 0.09);
  g.fillStyle = ink('#9a7c5c'); D.rect(g, 0.05, 0, 0.14, 0.1, 0.04); D.rect(g, -0.25, 0, 0.3, 0.1, 0.04);
  g.fillStyle = ink('#2a1608', 'print'); D.ell(g, 0.34, 0.54, 0.03, 0.035);
}, { w: 1.0, h: 1.05, res: 120, name: 'rabbit' });
const duck = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#c9b89a'); D.ell(g, 0, 0.22, 0.42, 0.2); D.poly(g, [[-0.38, 0.22], [-0.56, 0.4], [-0.3, 0.34]]);
  g.fillStyle = ink('#4f7d6e'); D.ell(g, 0.3, 0.5, 0.14, 0.14); D.rect(g, 0.24, 0.28, 0.12, 0.24);
  g.fillStyle = ink('#e0a640'); D.poly(g, [[0.4, 0.5], [0.58, 0.46], [0.4, 0.42]]);
  g.fillStyle = ink('#8a7a62', 'print'); D.ell(g, -0.05, 0.25, 0.2, 0.08);
  g.fillStyle = ink('#1e1208', 'print'); D.ell(g, 0.34, 0.53, 0.025, 0.025);
}, { w: 1.2, h: 0.72, res: 120, name: 'duck' });
// a hill: nested sails, the back one tallest and darkest, each nearer one lower and lighter, a pale crest band
const peak = (w, h, lean, r) => { const p = [[w / 2, 0]]; for (let i = 1; i < 30; i++) { const t = i / 30, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.8)) * (0.96 + 0.04 * Math.sin(t * 13 + r))]); } p.push([-w / 2, 0]); return p; };
const hillPaint = (col, seed) => (P) => {
  const { box } = P; P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.12), 0);
  P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 1, box.y1 * 0.78); for (let x = box.x0; x <= box.x1; x += 0.4) g.lineTo(x, box.y1 * (0.72 + 0.05 * Math.sin(x * 1.3))); g.lineTo(box.x1 + 1, box.y1 + 1); g.lineTo(box.x0 - 1, box.y1 + 1); g.fill(); }, P2.shade(col, 0.2), { shadow: 0.8 });
  P.marks('tick', { color: P2.shade(col, -0.3), alpha: 0.35, size: 0.04 });
  P.layer((g) => { const rr = P2.rng(seed); for (let i = 0; i < 9; i++) { const x = box.x0 + rr() * box.w, y = box.h * (0.15 + rr() * 0.4); for (let q = 0; q < 5; q++) D.ell(g, x + Math.cos(q * 1.26) * 0.16, y + Math.sin(q * 1.26) * 0.16, 0.14, 0.14); } }, pickR(P2.rng(seed + 5), [C.cream, '#f0d27a', '#e9a98f']), { shadow: 0.6 });
  P.innerShade('#2e2a10', { alpha: 0.3, blurPx: 10 });
};

// the cart cutouts (golfer-art.js): front, back, side facing right and left; each key is a little group of its cards
// (the body, then the open canopy on its posts a hair nearer the lens so the cab stays see-through)
const VIEW_KEYS = [['front', 'right'], ['back', 'right'], ['side', 'right'], ['side', 'left']];
function rideCards(set, poses, into, { prefix = '', pxPerUnit = 60, seed = 700 } = {}) {
  const out = {};
  for (const pose of poses) for (const [view, facing] of VIEW_KEYS) {
    const grp = new THREE.Group(); grp.visible = false; grp.name = `${set} ${view} ${facing} ${pose}`;
    rideParts(set).forEach((part, i) => {
      const [pts, paint] = ridePiece(set, view, pose, { facing, part });
      const m = makeCard(pts, { bakeKey: `ride ${set} ${view} ${facing} ${pose} ${i} ${seed}`, paint, paper: H.paper, thickness: 0.05, edgeWidth: 0.055, pxPerUnit, seed: seed++, back: 'kraft', folds: [] });
      m.position.z = i * 0.04; grp.add(m);
    });
    into.add(grp); out[`${prefix}${view}-${facing}-${pose}`] = grp;
  }
  return out;
}
// which view a flat cutout shows: its heading against the direction to the lens, with margins so it never flickers
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function pickView(view, heading, camA) {
  const d = wrapA(heading - camA), ad = Math.abs(d) * 180 / Math.PI;
  if (view === 'front') { if (ad > 55) view = ad > 135 ? 'back' : 'side'; }
  else if (view === 'back') { if (ad < 125) view = ad < 45 ? 'front' : 'side'; }
  else if (ad < 35) view = 'front'; else if (ad > 145) view = 'back';
  return [view, d > 0 ? 'right' : 'left'];
}

// ---- 4. the hero: a golfer, his bag of clubs slung on his back ------------------------------------------------------
// Twelve flat paper cutouts (golfer-art.js): front, back, side facing right and side facing left, each standing and in
// two running poses. The card always faces the lens; which cutout shows follows his heading against the camera
// (his face toward us: front; away: back; across the view: the side card facing the way he goes), and while he moves
// the two running cards alternate by distance walked, with a little bob on every stride.
const heroSprite = () => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const cards = {};
  let seed = 401;
  for (const pose of ['stand', 'runL', 'runR']) for (const [view, facing] of [['front', 'right'], ['back', 'right'], ['side', 'right'], ['side', 'left']]) {
    const [pts, paint] = golferPiece(view, pose, { facing });
    const m = makeCard(pts, { paint, paper: H.paper, thickness: 0.05, edgeWidth: 0.055, pxPerUnit: 64, seed: seed++, back: 'kraft', folds: [] });
    m.visible = false; m.name = `golfer ${view} ${facing} ${pose}`; body.add(m); cards[`${view}-${facing}-${pose}`] = m;
  }
  let shown = null, view = 'front', heading = 0, phase = 0, lastWalked = 0, gaitNow = 0, runK = 0, cphase = 0;
  g.userData.mode = 'walk';             // 'walk' or 'cart' (at the wheel of his cart)
  g.userData.buildCart = () => { if (!g.userData.cartReady) { Object.assign(cards, rideCards('cart', ['park', 'driveA', 'driveB'], body, { prefix: 'cart-', seed: 760 })); g.userData.cartReady = true; } };
  g.userData.setHeading = (a) => { heading = a; hasLast = false; };
  g.userData.swing = () => { g.userData.swingAt = performance.now(); };
  const last = new THREE.Vector3(), _c = new THREE.Vector3();
  let hasLast = false;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const show = (key) => { if (shown === key) return; if (shown) cards[shown].visible = false; cards[key].visible = true; shown = key; };
  show('front-right-stand');
  g.userData.stride = (walked, gait) => {
    const dW = Math.max(0, walked - lastWalked); lastWalked = walked; gaitNow = gait;
    const sp = H.heroSpeed || 0, want = Math.min(1, Math.max(0, (sp - WALK) / (RUN - WALK)));
    runK += (want - runK) * 0.12;
    phase += dW / (1.55 + runK * 0.85);                 // one card per step: ~3 steps a second walking, ~4.5 running
    cphase += dW / 1.3;                                  // the cart's two driving frames swap every 1.3 units driven
  };
  // every step, after the harness has moved and turned him: face the lens and pick the cutout
  g.userData.face = (hero) => {
    const pos = hero.group.position;
    if (hasLast) { const dx = pos.x - last.x, dz = pos.z - last.z; if (Math.hypot(dx, dz) > 1e-4) heading = Math.atan2(dx, dz); }
    last.copy(pos); hasLast = true;
    H.camera.getWorldPosition(_c);
    const camA = Math.atan2(_c.x - pos.x, _c.z - pos.z);
    let facing; [view, facing] = pickView(view, heading, camA);   // sin(d) > 0: his front points to the right of the screen
    const moving = gaitNow > 0.3 && (H.heroSpeed || 0) > 0.3, cartOn = g.userData.mode === 'cart';
    const pose = cartOn ? (moving ? ((Math.floor(cphase) & 1) ? 'driveB' : 'driveA') : 'park') : moving ? ((Math.floor(phase) & 1) ? 'runR' : 'runL') : 'stand';
    show(`${cartOn ? 'cart-' : ''}${view}-${view === 'side' ? facing : 'right'}-${pose}`);
    // the card stands square to the lens (no lean or roll from the harness: the poses carry them)
    hero.group.rotation.y = camA; hero.pivot.rotation.y = 0; g.rotation.set(0, 0, 0);
    const u = phase - Math.floor(phase);
    const sw = (performance.now() - (g.userData.swingAt || -1e9)) / 700;   // 0 -> 1 over the swing: back, through, hold
    body.rotation.z = sw < 1 ? (sw < 0.45 ? -0.22 * Math.sin(sw / 0.45 * Math.PI / 2) : sw < 0.6 ? -0.22 + (sw - 0.45) / 0.15 * 0.55 : 0.33 * (1 - (sw - 0.6) / 0.4)) : 0;
    body.position.y = !moving ? 0 : cartOn ? Math.abs(Math.sin(cphase * Math.PI)) * 0.035 : Math.sin(u * Math.PI) * (0.07 + 0.1 * runK) * gaitNow;
  };
  g.userData.state = () => ({ view, heading, shown, phase, gaitNow, sp: H.heroSpeed, mode: g.userData.mode });
  g.userData.reset = () => { phase = 0; cphase = 0; lastWalked = 0; runK = 0; gaitNow = 0; hasLast = false; heading = 0; view = 'front'; g.userData.mode = 'walk'; show('front-right-stand'); body.position.y = 0; };
  return g;
};
const WALK = 1.35 * 3.6, RUN = 3.0 * 3.6;
const DRIVE = RUN * 1.15;   // the cart: a little quicker than his run
H.speedFor = (m) => ((LIFE && LIFE.locked()) || GOLF?.locked() ? 0 : RIDE.on ? m * DRIVE : m < 0.72 ? (m / 0.72) * WALK : WALK + (m - 0.72) / 0.28 * (RUN - WALK));
const RIDE = { on: false, busy: false, t: 0, step: null, a: 0, m: 0, raw: [0, 0], k: 1 };
let GOLF = null;   // a round of golf (golf.js)
let DN = null;     // day and night (daynight.js)
let LIFE = null;   // the town's people and his things to do there (townlife.js), made once the UI is up

// ---- 5. placing the world: big things far apart and few, middle things spaced, small things common and close --------
const REVEAL = [];               // every hinge that rises on approach
const MOVERS = [];               // carts and walking golfers
const NIGHT_OFF = [];            // background golfers who have gone home at night
const CRITTERS = [];
const put = (h) => { REVEAL.push(h); return h; };
// a print made once, stamped many times: one template mesh per variant, cloned (shared geometry and print)
const stampSet = (makers, { res = 1, edge = 0.08 } = {}) => makers.map(([pts, paint]) => {
  const mat = H.printed(pts, paint, { res });
  const m = makeCard(pts, { materials: mat, thickness: 0.08 }); m.userData.h = P2.bbox(pts).h;
  return m;
});
const placeStamp = (tmpl, x, z, { scale = 1, sway = 0, jit = 14, flip = false } = {}) => {
  const node = tmpl.clone(); if (flip) node.scale.x = -1;
  const h = H.popup(null, null, { node, height: tmpl.userData.h, x, z, yaw: YAW + (rnd() - 0.5) * 2 * jit * Math.PI / 180, scale, sway });
  if (flip) node.scale.set(-scale, scale, scale);
  return put(h);
};
// Poisson-disk darts: no two within r; inside(x, z) decides where
function scatter(seed, r, inside, { x0 = -RX * 1.25, x1 = RX * 1.25, z0 = -RZ * 1.25, z1 = RZ * 1.25, tries = 3, taken = [] } = {}) {
  const rr = P2.rng(seed), out = [], cell = r / Math.SQRT2, gmap = new Map(), key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`;
  const ok = (x, z) => { const cx = Math.floor(x / cell), cz = Math.floor(z / cell); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const p = gmap.get(`${cx + i},${cz + j}`); if (p && Math.hypot(p[0] - x, p[1] - z) < r) return false; } return taken.every(([tx, tz, tr]) => Math.hypot(tx - x, tz - z) > tr); };
  const n = Math.round((x1 - x0) * (z1 - z0) / (r * r) * tries);
  for (let i = 0; i < n; i++) { const x = x0 + rr() * (x1 - x0), z = z0 + rr() * (z1 - z0); if (!inside(x, z, rr) || !ok(x, z)) continue; out.push([x, z]); gmap.set(key(x, z), [x, z]); }
  return out;
}
const PARKED = { h: null, solid: null, heading: 0, doll: null }, _cw = new THREE.Vector3();
const GTREES = [];   // the trees on the course: [x, z, scale] (a golf ball can clip one)
const KEEP = [];   // landmarks: [x, z, r] nothing small may sit on
const markKeep = (x, z, r) => KEEP.push([x, z, r]);

function buildWorld() {
  // --- the hero and his cart, at the centre, on the path ---
  const doll = heroSprite();
  const hero = H.popup(null, null, { node: doll, height: 3.8, x: HERO_AT[0], z: HERO_AT[1], sway: 0, scale: 1.08, yaw: YAW });
  H.setHero(hero, { stride: doll.userData.stride, steps: false });
  H.onStep(() => doll.userData.face(hero));
  window.__heroCard = doll.userData.state;
  H.onRestart(() => doll.userData.reset());
  rnd = P2.rng(51);
  // his cart, parked: the same cutouts as when he drives it, empty; it faces the lens and shows the view its heading
  // gives (parked facing along hole 1's tee line, toward the tee)
  const parked = new THREE.Group(), pCards = rideCards('cart', ['empty'], parked, { seed: 740 });
  const cartH = put(H.popup(null, null, { node: parked, height: 4.2, x: CART_AT[0], z: CART_AT[1], sway: 0, scale: 1.08, yaw: YAW }));
  H.walk.solid(CART_AT[0], CART_AT[1], 2.4); const cartSolid = H.walk.solids[H.walk.solids.length - 1];
  PARKED.h = cartH; cartH.noTurn = true; PARKED.solid = cartSolid; PARKED.heading = TEE1.teeDir === undefined ? 0 : Math.atan2(U1[0], U1[1]);
  let pView = 'side', pShown = null;
  H.onStep(() => {
    if (!cartH.group.visible) return;
    H.camera.getWorldPosition(_cw);
    const camA = Math.atan2(_cw.x - cartH.x, _cw.z - cartH.z); let f; [pView, f] = pickView(pView, PARKED.heading, camA);
    const key = `${pView}-${pView === 'side' ? f : 'right'}-empty`; if (key !== pShown) { if (pShown) pCards[pShown].visible = false; pCards[key].visible = true; pShown = key; }
    cartH.group.rotation.y = camA; cartH.pivot.rotation.y = 0;
  });
  PARKED.doll = doll;
  markKeep(CART_AT[0], CART_AT[1], 4); markKeep(HERO_AT[0], HERO_AT[1], 4);

  // --- LARGE: hills (5, the furthest apart), lakes and bunkers are printed into the page ---
  const HILL_COLS = ['#7f9064', '#8b9b6c', '#76875c'];
  const hills = [];   // five, as far apart as the course allows: candidates on a grid, the farthest-apart ones kept
  for (let n = 0; n < 5; n++) {
    let best = null, bestD = -1;
    for (let x = -RX; x <= RX; x += 2.5) for (let z = -RZ; z <= RZ; z += 2.5) {
      if (!rough(x, z, 6.5) || ovalK(x, z) > 0.9 || !KEEP.every(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) > kr + 8) || Math.hypot(x - HERO_AT[0], z - HERO_AT[1]) < 18) continue;
      const d = Math.min(150, ...hills.map(([hx, hz]) => Math.hypot(x - hx, z - hz)), ...LAKES.map((L) => Math.hypot(x - L.c[0], z - L.c[1]) + 6)) + rnd() * 4;
      if (d > bestD) { bestD = d; best = [x, z]; }
    }
    if (best && bestD > 28) hills.push(best);
  }
  window.__nHills = hills.length;
  hills.forEach(([x, z], k) => {
    const col = HILL_COLS[k % 3], n = 4, w = 15 + rnd() * 4, hh = 6.5 + rnd() * 2;
    const layers = Array.from({ length: n }, (_, i) => ({ pts: P2.roughen(peak(w * (1 - i * 0.12), hh * (1 - i * 0.2), 0.15 + (i % 2 ? 0.1 : -0.06), k + i), P2.rng(70 + k * 9 + i)), paint: hillPaint(P2.shade(col, -0.12 + i * 0.12), 90 + k * 9 + i), d: i * 0.9, dx: (i - 1.5) * w * 0.06 }));
    H.stack(x, z, layers, { yaw: YAW, solid: 0 }).forEach((h) => { h.stackC = [x, z]; put(h); });
    walk.solid(x, z, w * 0.36); markKeep(x, z, w * 0.6);
  });
  // --- MIDDLE: flags on every green, tee signs and benches at the tees ---
  rnd = P2.rng(71);
  HOLES.forEach((h, i) => {
    const [pts, paint] = flag(i + 1, i % 2 ? C.mustard : C.red);
    h.flagH = put(H.popup(pts, paint, { x: h.flag[0], z: h.flag[1], yaw: YAW, sway: 0.7, scale: 1 }));
    walk.solid(h.flag[0], h.flag[1], 0.3);
    const [sp, spaint] = teeSign(i + 1, h.par);
    const back = h.sign;
    put(H.popup(sp, spaint, { x: back[0], z: back[1], yaw: YAW + 0.15, scale: 1.1 })); markKeep(back[0], back[1], 2.5);
    if (i % 3 === 0) { const [bp, bpaint] = bench(); const bx = back[0] - Math.sin(h.teeDir) * 4, bz = back[1] + Math.cos(h.teeDir) * 4; if (rough(bx, bz, 0.5)) { put(H.popup(bp, bpaint, { x: bx, z: bz, yaw: YAW - 0.1 })); markKeep(bx, bz, 2.5); } }
    markKeep(h.flag[0], h.flag[1], 2);
  });
  { const [pts, paint] = flag('P', C.red); put(H.popup(pts, paint, { x: PRACTICE.flag[0], z: PRACTICE.flag[1], yaw: YAW, sway: 0.7 })); }

  // --- MIDDLE: trees, spaced ~10 apart in the rough; a denser tree line round the edge, beyond the course ---
  rnd = P2.rng(81);
  const TREE_KINDS = [
    ...[0, 1, 2, 3].map((i) => ['oak', oak(P2.rng(900 + i), { h: 8 + i * 0.5, leaf: [C.treeA, C.treeB, C.treeC, C.treeD][i], accent: [C.mustard, '#c0703e', '#e0c36a', C.mustard][i] })]),
    ...[0, 1, 2].map((i) => ['pine', pine(P2.rng(950 + i), { h: 9 + i * 0.8, leaf: [C.pineA, C.pineB, C.pineC][i] })]),
    ...[0, 1].map((i) => ['poplar', poplar(P2.rng(970 + i), { h: 9.5 + i })]),
  ].map(([kind, [pts, paint]]) => ({ kind, pts, mat: H.printed(pts, paint, { res: 0.9, cross: true }) }));
  const TREES = [];
  const treeAt = (x, z, scale, edge = false) => {
    const v = TREE_KINDS[Math.floor(rnd() * TREE_KINDS.length)];
    const h = H.popup(v.pts, null, { x, z, cross: true, materials: v.mat, scale, sway: 0.8, yaw: YAW + (rnd() < 0.5 ? -1 : 1) * (24 + (rnd() - 0.5) * 16) * Math.PI / 180 });
    h.tall = P2.bbox(v.pts).h * scale;   // its real height (the hinge's size stops at a page-sized card)
    put(h); TREES.push([x, z]); if (!edge) { walk.solid(x, z, 0.5 * scale); GTREES.push([x, z, scale]); }
  };
  scatter(83, 10.5, (x, z) => rough(x, z, 3.5) && KEEP.every(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) > kr + 3), { tries: 4 })
    .forEach(([x, z]) => treeAt(x, z, 0.9 + rnd() * 0.3));
  scatter(85, 6.8, (x, z) => { const k = ovalK(x, z); return k > 1.04 && k < 1.24 && TG.clear(x, z, 0.5); }, { tries: 4, x0: -RX * 1.4, x1: RX * 1.4, z0: -RZ * 1.4, z1: RZ * 1.4 })
    .forEach(([x, z]) => treeAt(x, z, 1.0 + rnd() * 0.35, true));
  // the woods out past the tree line, round the town roads and the gardens (sparser: a drive through the trees)
  scatter(86, 9.5, (x, z) => ovalK(x, z) > 1.24 && TG.clear(x, z, 0.5), { tries: 2.2, x0: -196, x1: 196, z0: -110, z1: 100 })
    .forEach(([x, z]) => treeAt(x, z, 1.0 + rnd() * 0.4, true));
  // reeds round the lakes, ducks on them
  rnd = P2.rng(87);
  const reedSet = stampSet([0, 1, 2].map((i) => reeds(P2.rng(1000 + i), { h: 2.3 + i * 0.3 })), { res: 0.9 });
  const duckSet = stampSet([duck()], { res: 1.2 });
  LAKES.forEach((L) => {
    for (let k = 0; k < 9; k++) { const a = rnd() * TAU, x = L.c[0] + Math.cos(a) * L.r[0] * 1.12, z = L.c[1] + Math.sin(a) * L.r[1] * 1.12; if (nearFeature(x, z, 'fair') > 1 && nearFeature(x, z, 'path') > 1) placeStamp(pick(reedSet), x, z, { sway: 0.7, scale: 0.9 + rnd() * 0.3 }); }
    for (let k = 0; k < 2; k++) { const a = rnd() * TAU, x = L.c[0] + Math.cos(a) * L.r[0] * 0.45, z = L.c[1] + Math.sin(a) * L.r[1] * 0.45; const h = placeStamp(duckSet[0], x, z, { scale: 1.1 + rnd() * 0.2, flip: rnd() < 0.5 }); CRITTERS.push({ h, kind: 'duck', home: [x, z], lake: L, t: rnd() * 4 }); }
    markKeep(L.c[0], L.c[1], Math.max(...L.r) * 1.3);
  });

  // --- MIDDLE: background golfers (on tees and greens, and walking the fairways) and carts on the path ---
  rnd = P2.rng(91);
  const OUTFITS = [
    { shirt: C.mustard, pants: '#4a5a6a', cap: C.cream, sk: skin[0] }, { shirt: C.teal, pants: '#efe3c6', cap: C.navy, sk: skin[1] },
    { shirt: C.lilac, pants: '#5a4a3a', cap: '#efe3c6', sk: skin[2] }, { shirt: C.coral, pants: '#3f4f45', cap: C.cream, sk: skin[3] },
    { shirt: '#e8dcc0', pants: C.navy, cap: C.red, sk: skin[1] }, { shirt: '#7f9bb0', pants: '#efe3c6', cap: C.mustard, sk: skin[0] },
  ];
  const golferNode = (o, pose) => { const [pts, paint] = golferBody({ ...o, pose }); const m = makeCard(pts, { materials: H.printed(pts, paint, { res: 1.1 }), thickness: 0.08 }); return m; };
  // swingers on tees, putters on greens
  HOLES.forEach((hole, i) => {
    if (i % 2 === 0) {
      const o = OUTFITS[i % OUTFITS.length], grp = new THREE.Group();
      const bodyM = golferNode(o, 'swing'); grp.add(bodyM);   // pose 'swing': no arms on the body card
      const [ap, apaint] = swingArms(o), arms = makeCard(ap, { materials: H.printed(ap, apaint, { res: 1.1 }), thickness: 0.08 });
      const sh = new THREE.Group(); sh.position.set(0.04, 1.15 + 0.72, 0.1); arms.position.set(-0.04, -1.95, 0); sh.add(arms); grp.add(sh);
      const x = hole.tee[0] - Math.sin(hole.teeDir) * 1.4, z = hole.tee[1] + Math.cos(hole.teeDir) * 1.4;
      const h = put(H.popup(null, null, { node: grp, height: 2.9, x, z, yaw: YAW, scale: 1.2 }));
      MOVERS.push({ h, type: 'swing', sh, t: rnd() * 6 });
    } else {
      const o = OUTFITS[(i + 2) % OUTFITS.length], node = golferNode(o, 'putt'); NIGHT_OFF.push(node);
      const x = hole.flag[0] - 2.4, z = hole.flag[1] + 1.2;
      put(H.popup(null, null, { node, height: 2.9, x, z, yaw: YAW, scale: 1.2 }));
    }
  });
  // walkers: two leg poses that swap as they go, strolling a fairway end to end and back
  [1, 4, 6, 8].forEach((hi, k) => {
    const o = OUTFITS[(k + 3) % OUTFITS.length], grp = new THREE.Group(), a = golferNode(o, 'stand'), b = golferNode(o, 'walkA');
    grp.add(a, b); b.visible = false; if (k % 2) NIGHT_OFF.push(grp);
    const pts = HOLES[hi].line.pts, s0 = Math.floor(rnd() * pts.length);
    const h = put(H.popup(null, null, { node: grp, height: 2.9, x: pts[s0][0], z: pts[s0][1], yaw: YAW, scale: 1.2 }));
    MOVERS.push({ h, type: 'walk', pts, s: s0, dir: 1, speed: 2.2 + rnd() * 0.5, poses: [a, b], wait: 0, off: (rnd() - 0.5) * 3 });
  });
  // carts: round the loop, each its own colours and driver
  const CARTS = [{ roof: C.mustard }, { roof: C.red }, { roof: C.teal }, { roof: '#7f9bb0' }];
  CARTS.forEach((c, k) => {
    const tmpl = stampSet([cart({ ...c, driver: OUTFITS[k + 1] })], { res: 1 })[0];
    const s0 = Math.floor(pathLoop.pts.length * (k / CARTS.length + 0.1));
    const h = put(H.popup(null, null, { node: tmpl.clone(), height: 3.6, x: pathLoop.pts[s0][0], z: pathLoop.pts[s0][1], yaw: YAW, scale: 1.05 }));
    MOVERS.push({ h, type: 'cart', pts: pathLoop.pts, s: s0, dir: k % 2 ? 1 : -1, speed: 5 + rnd() * 1.5, wait: 0, loop: true });
  });
  MOVERS.filter((m) => m.type !== 'swing').forEach((m) => KEEP.push([m.h.x, m.h.z, 0]));

  // --- SMALL: bushes, flowers, grass, birds, squirrels, rabbits: the most, the closest, in drifts with clearings ---
  rnd = P2.rng(101);
  const bushSet = stampSet([0, 1, 2, 3].map((i) => bush(P2.rng(1100 + i), { w: 3 + i * 0.4, col: [C.leafB, '#6a8a52', '#7d9459', '#5f7a4e'][i], dot: [C.coral, C.cream, '#e0c36a', '#c9b6d6'][i] })), { res: 0.9 });
  const flowerSet = stampSet([C.coral, C.cream, C.mustard, C.lilac, '#e9a98f'].map((col, i) => flowers(P2.rng(1200 + i), { col, w: 1.5 + (i % 2) * 0.3 })), { res: 1 });
  const tuftSet = stampSet([0, 1, 2, 3].map((i) => tuft(P2.rng(1300 + i), { w: 1.3 + i * 0.2, col: ['#8e9a5c', '#7f8f52', '#9aa565', '#86955a'][i] })), { res: 0.9 });
  const robinSet = stampSet([robin()], { res: 1.4 }), squirrelSet = stampSet([squirrel()], { res: 1.3 }), rabbitSet = stampSet([rabbit()], { res: 1.3 });
  const ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  const lush = (x, z) => 0.5 + 0.26 * Math.sin(x * 0.11 + ph[0]) * Math.sin(z * 0.13 + ph[1]) + 0.18 * Math.sin(x * 0.07 + z * 0.09 + ph[2]);
  const smallOK = (x, z) => rough(x, z, 0.8) && lush(x, z) > 0.4 && KEEP.every(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) > kr + 1.2) && TREES.every(([tx, tz]) => Math.hypot(tx - x, tz - z) > 2.2);
  const smalls = scatter(103, 3.3, smallOK, { tries: 3 });
  smalls.forEach(([x, z]) => {
    const u = rnd(), nearTree = TREES.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 6);
    if (u < 0.13) placeStamp(pick(bushSet), x, z, { scale: 0.9 + rnd() * 0.3, sway: 0.3 });
    else if (u < 0.5) placeStamp(pick(flowerSet), x, z, { scale: 0.85 + rnd() * 0.35, sway: 0.6, flip: rnd() < 0.5 });
    else if (u < 0.86) placeStamp(pick(tuftSet), x, z, { scale: 0.85 + rnd() * 0.35, sway: 0.7, flip: rnd() < 0.5 });
    else if (u < 0.93) { const h = placeStamp(robinSet[0], x, z, { scale: 1.1, flip: rnd() < 0.5 }); CRITTERS.push({ h, kind: 'bird', home: [x, z], t: rnd() * 3 }); }
    else if (u < 0.97 || nearTree) { const h = placeStamp(squirrelSet[0], x, z, { scale: 1.1, flip: rnd() < 0.5 }); CRITTERS.push({ h, kind: 'squirrel', home: [x, z], t: rnd() * 3 }); }
    else { const h = placeStamp(rabbitSet[0], x, z, { scale: 1.05, flip: rnd() < 0.5 }); CRITTERS.push({ h, kind: 'rabbit', home: [x, z], t: rnd() * 3 }); }
  });
  // a few flowers and tufts along the path edges and round the tees, so the walk from the start is dressed too
  scatter(105, 2.6, (x, z) => { const d = nearFeature(x, z, 'path'); return d > 0.6 && d < 2.4 && rough(x, z, 0.4) && Math.hypot(x, z) < 30 && KEEP.every(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) > kr); }, { tries: 3, x0: -40, x1: 40, z0: -40, z1: 40 })
    .forEach(([x, z]) => placeStamp(rnd() < 0.5 ? pick(flowerSet) : pick(tuftSet), x, z, { scale: 0.8 + rnd() * 0.3, sway: 0.6 }));
  return hero;
}
const HERO = buildWorld();
const TOWN = buildTown(H, { YAW });   // the home, the bistro and the gym: built a card at a time while he is near

// the world's cards turn with the lens during a round of golf (it looks down each hole from behind him, any way round)
const WTURN = { a: 0, want: 0 };
// ---- 6. the pop-up: flat until he comes near and the lens takes it in; folds back down once it leaves ---------------
const _v = new THREE.Vector3();
let mapMode = 0, revealT = 0;
const inLens = (h, m) => { _v.set(h.x, 1.2, h.z).project(H.camera); return _v.z < 1 && Math.abs(_v.x) < 1 + m && _v.y > -1 - m * 1.2 && _v.y < 1 + m * 0.6; };
// Pieces also fold back out of his way: a tall card standing between the lens and him (it would hide him) and a low
// one he is about to walk into (it would cut through him) lie down, and rise again once he has passed.
const prevHero = new THREE.Vector3();
const camYaw = () => THREE.MathUtils.degToRad(H.view.yaw);   // where the lens looks from now (orbited by a drag)
function reveal(force = false) {
  const hp = HERO.group.position;
  const vx = (hp.x - prevHero.x) / 0.1, vz = (hp.z - prevHero.z) / 0.1; prevHero.copy(hp);
  const ax = hp.x + vx * 0.3, az = hp.z + vz * 0.3;                         // where he will be in a moment
  const CY = camYaw(), bx = Math.sin(CY), bz = Math.cos(CY), rx = Math.cos(CY), rz = -Math.sin(CY);   // toward the lens / screen right
  for (const h of REVEAL) {
    const d = Math.hypot(h.x - hp.x, h.z - hp.z);
    let want = h.open > 0.5 ? (d < 62 && inLens(h, 0.35)) : (d < 54 && inLens(h, 0.12));
    if (want && d < 16) {
      const tall = h.tall || (h.size || 0.3) * 12 * (h.scaleK || 1);
      for (const [px, pz] of [[hp.x, hp.z], [ax, az]]) {
        const ex = h.x - px, ez = h.z - pz, f = ex * bx + ez * bz, sd = Math.abs(ex * rx + ez * rz);
        if (tall > 3.2 && f > -0.6 && f < tall * 0.95 && sd < tall * 0.42 + 0.9) want = false;   // it would hide him
        if (tall <= 3.2 && Math.hypot(ex, ez) < 1.5 + tall * 0.25) want = false;                    // he would walk into it
      }
    }
    if (want && h.open < 0.5) h.set(1, force ? 0 : (d < 16 ? 0.05 : 0.04 + Math.min(0.5, d * 0.012) + (h.jit || 0) * 3));
    else if (!want && h.open > 0.5) h.set(0, d < 16 ? 0 : 0.05 + (h.jit || 0) * 2);
  }
}
// ---- 7. motion: carts, golfers, critters --------------------------------------------------------------------------
const camRight = () => [Math.cos(YAW + WTURN.a), -Math.sin(YAW + WTURN.a)];   // the cards' own right (they face YAW)
const moveTo = (m, x, z) => { m.h.group.position.x = x; m.h.group.position.z = z; m.h.x = x; m.h.z = z; };
const faceWay = (h, dx, dz, sc = 1) => { const [rx, rz] = camRight(), s = dx * rx + dz * rz; if (Math.abs(s) > 1e-3) h.pivot.scale.x = Math.sign(s) * sc; };
function moveWorld(t, dt) {
  const hp0 = HERO.group.position, wide = MAP.k > 0;
  for (const m of MOVERS) {
    // far from him and lying flat, a walker or cart rests (unseen): saves the work while he is elsewhere
    if (!wide && m.h && m.h.open < 0.5 && Math.hypot(m.h.x - hp0.x, m.h.z - hp0.z) > 70) continue;
    if (m.paused) continue;
    if (m.type === 'swing') {   // address, slow backswing, quick downswing, follow-through, hold
      m.t += dt; const u = (m.t % 7) / 7;
      const a = u < 0.25 ? 0 : u < 0.5 ? -2.3 * Math.sin((u - 0.25) / 0.25 * Math.PI / 2) : u < 0.56 ? -2.3 + (u - 0.5) / 0.06 * 4.6 : u < 0.8 ? 2.3 : 2.3 * (1 - (u - 0.8) / 0.2);
      m.sh.rotation.z = a * 0.85;
      continue;
    }
    if (m.wait > 0) { m.wait -= dt; if (m.poses) { m.poses[0].visible = true; m.poses[1].visible = false; } continue; }
    const pts = m.pts, n = pts.length, i0 = Math.floor(m.s), f = m.s - i0;
    const a = pts[((i0 % n) + n) % n], b = pts[(((i0 + m.dir) % n) + n) % n];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    m.s += m.dir * m.speed * dt / seg * 1; void f;
    if (!m.loop && (m.s <= 1 || m.s >= n - 2)) { m.dir *= -1; m.s = Math.min(n - 2, Math.max(1, m.s)); m.wait = 3 + Math.random() * 3; }
    if (m.loop && Math.random() < dt * 0.04) m.wait = 2 + Math.random() * 3;   // a cart pauses now and then
    const j = ((Math.floor(m.s) % n) + n) % n, k = (j + 1) % n, ff = m.s - Math.floor(m.s);
    const p = [pts[j][0] + (pts[k][0] - pts[j][0]) * ff, pts[j][1] + (pts[k][1] - pts[j][1]) * ff];
    const nx = -(pts[k][1] - pts[j][1]), nz = pts[k][0] - pts[j][0], nl = Math.hypot(nx, nz) || 1;
    const side = m.loop ? 0.75 * -m.dir : m.off;   // carts keep to their side of the path
    moveTo(m, p[0] + nx / nl * side, p[1] + nz / nl * side);
    faceWay(m.h, (pts[k][0] - pts[j][0]) * m.dir, (pts[k][1] - pts[j][1]) * m.dir);
    if (m.poses) { const st = Math.floor(m.s * 1.6) % 2; m.poses[0].visible = !st; m.poses[1].visible = !!st; m.h.pivot.position.y = st ? 0.06 : 0; }
    else m.h.pivot.position.y = Math.abs(Math.sin(t * 9 + m.s)) * 0.03;
  }
  const hp = HERO.group.position;
  for (const c of CRITTERS) {
    const h = c.h, p = h.group.position;
    if (c.y0 === undefined) c.y0 = p.y;
    if (h.p < 0.85) continue;
    const dh = Math.hypot(hp.x - p.x, hp.z - p.z);
    c.t -= dt;
    if (c.kind === 'duck') {   // paddle slowly round the lake
      c.ang = (c.ang ?? Math.random() * TAU) + dt * 0.08;
      const x = c.lake.c[0] + Math.cos(c.ang) * c.lake.r[0] * 0.5, z = c.lake.c[1] + Math.sin(c.ang) * c.lake.r[1] * 0.5;
      faceWay(h, x - p.x, z - p.z, Math.abs(h.pivot.scale.x) || 1); p.x = x; p.z = z; h.x = x; h.z = z; p.y = c.y0 + Math.sin(t * 1.3 + c.ang) * 0.03; continue;
    }
    if (!c.flee && dh < (c.kind === 'bird' ? 7 : 6)) {   // startled: bound (or fly) away from him
      const ax = p.x - hp.x, az = p.z - hp.z, l = Math.hypot(ax, az) || 1, run = c.kind === 'bird' ? 14 : 9;
      let tx = p.x + ax / l * run + (Math.random() - 0.5) * 4, tz = p.z + az / l * run + (Math.random() - 0.5) * 4;
      if (ovalK(tx, tz) > 0.97 || inLake(tx, tz, 1)) { tx = p.x - az / l * run; tz = p.z + ax / l * run; }
      c.flee = { tx, tz, sp: c.kind === 'bird' ? 11 : c.kind === 'rabbit' ? 9 : 8, d0: Math.hypot(tx - p.x, tz - p.z) };
    }
    if (c.flee) {
      const dx = c.flee.tx - p.x, dz = c.flee.tz - p.z, d = Math.hypot(dx, dz), s = Math.min(d, c.flee.sp * dt);
      faceWay(h, dx, dz, Math.abs(h.pivot.scale.x) || 1);
      p.x += dx / (d || 1) * s; p.z += dz / (d || 1) * s; h.x = p.x; h.z = p.z;
      const prog = 1 - d / c.flee.d0;
      p.y = c.y0 + (c.kind === 'bird' ? Math.sin(prog * Math.PI) * 4.5 : Math.abs(Math.sin(prog * Math.PI * 5)) * 0.45);
      if (d < 0.05) { c.flee = null; p.y = c.y0; c.t = 1 + Math.random() * 2; }
    } else if (c.t < 0) {   // idle: a hop, a peck, a turn
      c.t = 1.2 + Math.random() * 3; c.hop = 0.35; if (Math.random() < 0.4) h.pivot.scale.x *= -1;
    }
    if (!c.flee) { if (c.hop > 0) { c.hop -= dt; p.y = c.y0 + Math.sin((1 - c.hop / 0.35) * Math.PI) * (c.kind === 'bird' ? 0.18 : 0.12); } else p.y = c.y0; }
  }
}

// ---- 8. the living air: birds crossing over, butterflies, a few drifting petals, cloud shadows --------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 17, wind: [0.9, 0.35], box: { w: 22, d: 20, h: 6 } });
life.flock({ size: 5, height: 3.6, every: 22, colors: ['#f4efe2', '#e6dfcf'], night: 0 });
life.flyers({ count: 46, glow: 2.4, colors: ['#fff3a0', '#eaff9c', '#ffe6a0'], size: 0.075, roam: 2.2, height: [0.35, 1.5], day: 0, night: 1,
  anchors: [...LAKES.flatMap((L) => L.pts.filter((_, i) => i % Math.max(1, Math.floor(L.pts.length / 7)) === 0).map(([x, z]) => [x + (x - L.c[0]) * 0.12, z + (z - L.c[1]) * 0.12])),
    ...SITES.flatMap((st) => [[st.x0 - 3, st.zF + 6], [st.x1 + 3, st.zF + 6]])] });
life.flyers({ count: 9, colors: [C.cream, '#f0d27a', '#e9a98f', '#c9b6d6'], roam: 2.2 });
life.fallers({ count: 18, cut: 'petal', colors: ['#f3dfe0', C.cream, '#f0d27a'], size: [0.14, 0.2], land: 6 });
life.cloudShadows({ count: 4, alpha: 0.12 });
life.reset(H.target);

// ---- 9. map view: a pull-back over the whole course; a pin marks the golfer -------------------------------------
const MAP = { k: 0, want: 0 };
const TRIP = { on: false, t: 0, to: null };   // a map trip: fold away, glide, pop up
const fov0 = { v: null };
const camAt = new THREE.Vector3(), lookAt = new THREE.Vector3(), fPos = new THREE.Vector3(), mPos = new THREE.Vector3(), mLook = new THREE.Vector3();
const ease = (x) => x * x * (3 - 2 * x);
const postBase = {};
function mapController(time, dt, { camera, target, post }) {
  MAP.k += (MAP.want ? 1 : -1) * dt / (MAP.want ? 1.6 : TRIP.on ? 0.85 : 1.6); MAP.k = Math.min(1, Math.max(0, MAP.k));
  const e = ease(MAP.k);
  const yaw = THREE.MathUtils.degToRad(H.view.yaw), pit = THREE.MathUtils.degToRad(H.view.pitch);
  const D = H.view.dist;
  fPos.set(target.x + Math.sin(yaw) * Math.cos(pit) * D, target.y + Math.sin(pit) * D, target.z + Math.cos(yaw) * Math.cos(pit) * D);
  // the whole oval in frame: fix the distance, widen the lens as far as the window's shape needs
  // (the town too: the home and the bistro out on the left, the gym on the right); on a narrow screen the lens draws
  // back rather than widening past ~72 deg
  const asp = camera.aspect, mp = THREE.MathUtils.degToRad(64), XR = 194, cap = Math.tan(THREE.MathUtils.degToRad(36));
  let MD = 330, need = Math.max(XR / (MD * asp), RZ * 1.12 * Math.sin(mp) / MD + 0.02);
  if (need > cap) { MD *= need / cap; need = cap; }
  camera.far = Math.max(600, (MD + 420) * e + 600 * (1 - e));
  const fovMap = THREE.MathUtils.radToDeg(2 * Math.atan(need));
  mLook.set(0, 0, 4);
  mPos.set(mLook.x + Math.sin(yaw) * Math.cos(mp) * MD, Math.sin(mp) * MD, mLook.z + Math.cos(yaw) * Math.cos(mp) * MD);
  camAt.lerpVectors(fPos, mPos, e); lookAt.lerpVectors(target, mLook, e);
  camera.position.copy(camAt); camera.lookAt(lookAt);
  camera.fov = fov0.v + (fovMap - fov0.v) * e; camera.updateProjectionMatrix();
  post.o.maxBlur = postBase.maxBlur * (1 - e * 0.85); post.o.hazeAmount = (DN?.hazeAmount() ?? postBase.hazeAmount) * (1 - e); post.o.focusBand = postBase.focusBand + e * 0.5;
  post.focus.lerpVectors(target, mLook, e);
  // the overview is the heaviest frame (every piece up at once): no lens blur once it is wide, and the shadows are
  // redrawn a few times a second instead of every frame (nothing moves far enough up there to see the difference)
  post.skipDof = e > 0.9;
  const sm = H.renderer.shadowMap, slow = e > 0.97 && !TRIP.on;
  if (slow) { MAP.shT = (MAP.shT || 0) - dt; if (MAP.shT <= 0 || sm.autoUpdate) { MAP.shT = 0.4; sm.needsUpdate = true; } sm.autoUpdate = false; } else sm.autoUpdate = true;
  if (MAP.k === 0 && !MAP.want) { post.skipDof = false; H.renderer.shadowMap.autoUpdate = true; H.setCameraController(null); camera.fov = fov0.v; camera.far = 600; camera.updateProjectionMatrix(); Object.assign(post.o, postBase, { hazeAmount: DN?.hazeAmount() ?? postBase.hazeAmount }); mapUI(false); }
}

// ---- 10. the page: joystick, map button, sound, start ---------------------------------------------------------------
const music = new MusicBox();
let soundOn = true, musicStarted = false;
const startMusic = () => { if (musicStarted || !soundOn) return; musicStarted = true; music.start(); };
const $ = (id) => document.getElementById(id);
let stick = [0, 0], keysDown = new Set(), resetStick = () => {};
function steerNow() {
  let jx = stick[0], jy = stick[1];
  if (keysDown.size) {
    let kx = 0, ky = 0; if (keysDown.has('l')) kx -= 1; if (keysDown.has('r')) kx += 1; if (keysDown.has('u')) ky -= 1; if (keysDown.has('d')) ky += 1;
    const l = Math.hypot(kx, ky) || 1, m = keysDown.has('run') ? 1 : 0.72; jx = kx / l * m; jy = ky / l * m; if (!kx && !ky) { jx = 0; jy = 0; }
  }
  if (MAP.want || MAP.k > 0) { jx = 0; jy = 0; }
  const CY = camYaw(), rx = Math.cos(CY), rz = -Math.sin(CY), ux = -Math.sin(CY), uz = -Math.cos(CY);   // screen right / screen up, on the page
  const wx = jx * rx - jy * ux, wz = jx * rz - jy * uz;
  RIDE.raw = [wx, wz];
  if (GOLF?.locked()) { window.__papercraft?.steer(null); return; }   // aiming a shot: the stick is the swing
  if (RIDE.on || RIDE.busy) return;   // the cart steers itself each step (below); hopping in or out, he waits
  if (LIFE && LIFE.locked()) { if (Math.hypot(wx, wz) > 0.3) LIFE.release(); window.__papercraft?.steer(null); return; }   // seated or on the treadmill: a push gets him up
  window.__papercraft?.steer(Math.hypot(wx, wz) > 0.04 ? wx : null, wz);
}
const KEYMAP = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', (e) => { startMusic(); if (document.body.classList.contains('photo')) return; if (e.code === 'KeyM') { toggleMap(); return; } const k = KEYMAP[e.code]; if (!k) return; keysDown.add(k); e.preventDefault(); steerNow(); }, true);
addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (!k) return; keysDown.delete(k); steerNow(); }, true);
addEventListener('blur', () => { keysDown.clear(); stick = [0, 0]; steerNow(); });
addEventListener('pointerdown', startMusic, true);
{ // the joystick: a paper disc with a knob; the knob's offset is the stick (a gentle push walks, a full push runs)
  const base = $('stick'), knob = $('knob'); let id = null, org = null;
  const set = (e) => {
    const r = base.getBoundingClientRect(), R = r.width / 2, cx = r.left + R, cy = r.top + R;
    if (GOLF?.locked()) {   // aiming: the pull counts from where the finger came down, over a longer travel (finer)
      if (!org) org = [e.clientX, e.clientY];
      let dx = e.clientX - org[0], dy = e.clientY - org[1]; const l = Math.hypot(dx, dy), max = R * 1.25;
      if (l > max) { dx *= max / l; dy *= max / l; }
      const show = R * 0.62 / max; knob.style.transform = `translate(${dx * show}px, ${dy * show}px)`; stick = [dx / max, dy / max];
      GOLF.onStick(stick, true); base.classList.remove('run'); return;
    }
    let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy), max = R * 0.62;
    if (l > max) { dx *= max / l; dy *= max / l; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`; stick = [dx / max, dy / max];
    if (GOLF?.onStick(stick, true)) { base.classList.remove('run'); return; }   // aiming: the pull is the swing
    base.classList.toggle('run', Math.hypot(...stick) > 0.74); steerNow();
  };
  base.addEventListener('pointerdown', (e) => { id = e.pointerId; org = null; base.setPointerCapture(id); base.classList.add('on'); set(e); e.preventDefault(); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; org = null; const s0 = stick; knob.style.transform = ''; stick = [0, 0]; base.classList.remove('on', 'run'); if (GOLF?.onStick(s0, false)) return; steerNow(); };
  resetStick = () => { knob.style.transform = ''; stick = [0, 0]; base.classList.remove('run'); };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
}
function mapUI(on) { document.body.classList.toggle('map', on); $('mapbtn').setAttribute('aria-pressed', on ? 'true' : 'false'); $('mapbtn').title = on ? 'Back to the golfer (M)' : 'Course map (M)'; }
function toggleMap() {
  if (!MAP.want && MAP.k === 0) {
    fov0.v = H.camera.fov; Object.assign(postBase, { maxBlur: window.__papercraft.post.o.maxBlur, hazeAmount: window.__papercraft.post.o.hazeAmount, focusBand: window.__papercraft.post.o.focusBand });
    MAP.want = 1; H.setCameraController(mapController); mapUI(true); stick = [0, 0]; keysDown.clear(); steerNow();
  } else MAP.want = MAP.want ? 0 : 1;
  if (!MAP.want) mapUI(false); else mapUI(true);
}
$('mapbtn').addEventListener('click', (e) => { e.stopPropagation(); toggleMap(); });
$('sound').addEventListener('click', (e) => { e.stopPropagation(); soundOn = !soundOn; $('sound').setAttribute('aria-pressed', soundOn ? 'true' : 'false'); if (soundOn) { musicStarted = true; music.start(); } else music.stop(); });

// ---- zoom: a few steps in and out round the walking view (not too far either way) ---------------------------------
const ZOOMS = [0.75, 0.87, 1, 1.2, 1.45, 1.82], ZOOM = { i: 2, k: 1 };   // in to 133 %, out to 55 %
function zoomBy(d) {
  if (MAP.want || MAP.k > 0) return;
  ZOOM.i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOM.i + d));
  $('zin').disabled = ZOOM.i === 0; $('zout').disabled = ZOOM.i === ZOOMS.length - 1;
}
$('zin').addEventListener('click', (e) => { e.stopPropagation(); zoomBy(-1); });
$('zout').addEventListener('click', (e) => { e.stopPropagation(); zoomBy(1); });
addEventListener('keydown', (e) => { if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomBy(-1); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomBy(1); });
{ let wheelT = 0; addEventListener('wheel', (e) => { e.preventDefault(); const now = performance.now(); if (now - wheelT < 180 || Math.abs(e.deltaY) < 2) return; wheelT = now; zoomBy(e.deltaY > 0 ? 1 : -1); }, { passive: false }); }
{ // pinch on the page (two fingers, not on the joystick)
  const pts = new Map(); let d0 = 0;
  const cv = H.renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size !== 2 || !d0) return; const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d / d0 > 1.25) { zoomBy(-1); d0 = d; } else if (d / d0 < 0.8) { zoomBy(1); d0 = d; }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) d0 = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
H.onStep((t, dt) => {   // ease the distance (and a touch of pitch: closer looks a little flatter, further a little steeper)
  const want = ZOOMS[ZOOM.i]; ZOOM.k += (want - ZOOM.k) * (1 - Math.exp(-dt * 5));
  if (Math.abs(want - ZOOM.k) < 1e-4) ZOOM.k = want;
  H.view.dist = DIST * ZOOM.k * RIDE.k;
  // the orbit: a drag swings the lens round him and up or down; zooming out also looks a little steeper
  // a round of golf: the lens behind him, looking down the line of play, a little lower and closer (never below 30 deg);
  // the world's cards turn to face it. Held still while the swing is pulled.
  const gy = GOLF?.camYawDeg(), golfing = gy != null;
  if (golfing) H.view.dist *= 0.82;
  const yawWant = !golfing ? VIEW_YAW + ORBIT.yaw : GOLF._G.drag ? gy : gy + ORBIT.yaw;
  H.view.tyaw = H.view.yaw + (((yawWant - H.view.yaw) % 360 + 540) % 360 - 180);   // the short way round
  H.view.tpitch = Math.max(golfing ? 30 : 24, Math.min(76, (golfing ? 32 : PITCH0) + ORBIT.pitch + (Math.min(1.5, ZOOM.k * RIDE.k) - 1) * 14));
  WTURN.want = golfing ? THREE.MathUtils.degToRad(GOLF._G.drag ? gy - ORBIT.yaw : gy) - YAW : 0;
  turnWorld(dt);
  if (stick[0] || stick[1] || keysDown.size) steerNow();   // the stick is screen-relative: follow the lens as it turns
});
function turnWorld(dt) {
  const d = Math.atan2(Math.sin(WTURN.want - WTURN.a), Math.cos(WTURN.want - WTURN.a));
  if (Math.abs(d) < 1e-4 && WTURN.a === WTURN.applied) return;
  WTURN.a = Math.abs(d) < 1e-3 ? WTURN.want : WTURN.a + d * (1 - Math.exp(-dt * 3));
  const a = WTURN.a, c = Math.cos(a), s = Math.sin(a);
  for (const h of REVEAL) {
    if (h.noTurn) continue;
    const g = h.group;
    if (h.yaw0 === undefined) { h.yaw0 = g.rotation.y; if (h.stackC) h.pos0 = [g.position.x, g.position.z]; }
    g.rotation.y = h.yaw0 + a;
    if (h.stackC) { const dx = h.pos0[0] - h.stackC[0], dz = h.pos0[1] - h.stackC[1]; g.position.x = h.stackC[0] + dx * c + dz * s; g.position.z = h.stackC[1] - dx * s + dz * c; }
  }
  WTURN.applied = a;
}
// ---- orbit: drag on the page (one finger or the mouse) to swing the camera round him, left and right, up and down;
// double-click (or double-tap) to bring it back
const ORBIT = { yaw: 0, pitch: 0 };
H.ownOrbit = true;
{
  const cv = H.renderer.domElement, ptrs = new Set(); let last = null;
  cv.addEventListener('pointerdown', (e) => { ptrs.add(e.pointerId); last = ptrs.size === 1 ? [e.clientX, e.clientY] : null; });
  addEventListener('pointermove', (e) => {
    if (!last || ptrs.size !== 1 || MAP.want || MAP.k > 0) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
    ORBIT.yaw = Math.max(-55, Math.min(55, ORBIT.yaw - dx * 0.25));
    ORBIT.pitch = Math.max(-17, Math.min(30, ORBIT.pitch + dy * 0.2));
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) last = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const reset = () => { if (!MAP.want && !MAP.k) { ORBIT.yaw = 0; ORBIT.pitch = 0; } };
  cv.addEventListener('dblclick', reset);
  // a double tap on a touch screen (browsers send no dblclick once the page blocks its own zooming)
  let tap = null;
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; tap = tap && e.timeStamp - tap.t < 320 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 30 ? (reset(), null) : { t: e.timeStamp, x: e.clientX, y: e.clientY }; });
}
// iOS Safari still zooms the page on a pinch unless its own gesture events are refused
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
{ // the settings and help sheet: picture quality (saved on this device; a change reloads), how to play
  const panel = $('panel'), seg = $('qseg'), note = $('qnote');
  const open = (on) => { panel.classList.toggle('open', on); if (on) { stick = [0, 0]; keysDown.clear(); steerNow(); $('pclose').focus(); } else $('gear').focus(); };
  const want = QY.auto ? 'auto' : QY.chosen;
  for (const b of seg.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.q === want ? 'true' : 'false');
  note.textContent = (QY.auto ? 'Auto picked ' + QY.tier : 'Now ' + QY.tier) + ' for this ' + QY.kind + '. Lower it if the world stutters; a change reloads the page.';
  seg.addEventListener('click', (e) => { const q = e.target.closest('button')?.dataset.q; if (!q || q === want) return; chooseQuality(q); location.reload(); });
  $('gear').addEventListener('click', (e) => { e.stopPropagation(); open(true); });
  $('pclose').addEventListener('click', () => open(false));
  panel.addEventListener('pointerdown', (e) => { if (e.target === panel) open(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) open(false); });
  panel.addEventListener('keydown', (e) => e.stopPropagation());
}

// ---- the cart: hop in, drive (a turning circle, a gentle pick-up and a softer stop), hop out ----------------------
const rideBtn = $('ride'), walk0 = { r: null };
function cartNear() { const p = window.__papercraft?.heroPos; return !!(p && PARKED.h && PARKED.h.group.visible && Math.hypot(p.x - PARKED.h.x, p.z - PARKED.h.z) < 6); }
function rideUI() {
  const can = !RIDE.busy && (RIDE.on || cartNear()) && !(MAP.want || MAP.k > 0) && !(LIFE && LIFE.locked()) && !GOLF?.locked();
  rideBtn.classList.toggle('show', can); rideBtn.textContent = RIDE.on ? 'Hop out' : 'Hop in';
  rideBtn.title = (RIDE.on ? 'Hop out of the cart' : 'Hop in the cart') + ' (E)';
}
function toggleRide() {
  if (RIDE.busy || (MAP.want || MAP.k > 0)) return;
  if (!RIDE.on && !cartNear()) return;
  if (LIFE && LIFE.locked()) return;
  if (GOLF?.locked()) return;
  PARKED.doll.userData.buildCart();
  RIDE.busy = true; RIDE.t = 0; RIDE.step = RIDE.on ? 'out' : 'in'; RIDE.m = 0;
  window.__papercraft.steer(null);
  H.fold(HERO, false, 0); if (RIDE.step === 'in') { H.fold(PARKED.h, false, 0); LIFE?.onCart('in'); }
}
rideBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleRide(); });
addEventListener('keydown', (e) => { if (e.code === 'KeyE') toggleRide(); });
H.onStep((t, dt) => {
  const P = window.__papercraft, doll = PARKED.doll;
  if (RIDE.busy) {
    RIDE.t += dt;
    if (RIDE.t > 0.38 && RIDE.step === 'in') {           // folded flat: he is in the driver's seat, the cart is his card now
      P.place(PARKED.h.x, PARKED.h.z); PARKED.h.group.visible = false; PARKED.solid.r = 0;
      walk0.r ??= H.walk.radius; H.walk.radius = walk0.r + 1.3;
      doll.userData.mode = 'cart'; doll.userData.setHeading(PARKED.heading); RIDE.a = PARKED.heading;
      RIDE.on = true; RIDE.step = 'up'; H.fold(HERO, true, 0.02);
    } else if (RIDE.t > 0.38 && RIDE.step === 'out') {   // the cart parks where he stopped; he steps out to its side
      const hx = P.heroPos.x, hz = P.heroPos.z, a = doll.userData.state().heading;
      PARKED.heading = a; PARKED.h.x = hx; PARKED.h.z = hz; PARKED.h.group.position.x = hx; PARKED.h.group.position.z = hz;
      PARKED.solid.x = hx; PARKED.solid.z = hz; PARKED.solid.r = 2.4; PARKED.h.group.visible = true;
      H.walk.radius = walk0.r ?? H.walk.radius;
      doll.userData.mode = 'walk'; RIDE.on = false;
      const side = [Math.cos(a), -Math.sin(a)];          // the driver's side (his left as he drives): screen-right of the heading
      let spot = null; for (const k of [1, -1]) for (const r of [3.4, 4.2, 5]) { if (!spot) { const x = hx + side[0] * r * k, z = hz + side[1] * r * k; if (openAt(x, z) && Math.hypot(x - hx, z - hz) > 3) spot = [x, z]; } }
      spot = spot || spotNear(hx + side[0] * 3.6, hz + side[1] * 3.6) || [hx + 3.6, hz];
      P.place(spot[0], spot[1]); doll.userData.setHeading(a); LIFE?.onCart('out');
      RIDE.step = 'up'; H.fold(HERO, true, 0.02); H.fold(PARKED.h, true, 0.06);
    } else if (RIDE.step === 'up' && RIDE.t > 0.9) { RIDE.busy = false; RIDE.step = null; steerNow(); }
  } else if (RIDE.on) {
    const [wx, wz] = RIDE.raw, want = Math.min(1, Math.hypot(wx, wz));
    if (want > 0.04) {   // turn toward the stick at a limited rate (a turning circle), quicker when moving faster
      const ta = Math.atan2(wx, wz), da = wrapA(ta - RIDE.a), rate = (1.4 + 1.6 * Math.min(1, (H.heroSpeed || 0) / RUN)) * dt;
      RIDE.a = wrapA(RIDE.a + Math.max(-rate, Math.min(rate, da)));
    }
    RIDE.m += Math.max(-dt * 1.6, Math.min(dt * 0.9, (want > 0.04 ? want : 0) - RIDE.m));
    if (RIDE.m > 0.02) P.steer(Math.sin(RIDE.a) * RIDE.m, Math.cos(RIDE.a) * RIDE.m); else P.steer(null);
  }
  // the lens draws back a little while he drives
  RIDE.k += ((RIDE.on ? 1.12 : 1) - RIDE.k) * (1 - Math.exp(-dt * 2.5));
  rideUI();
});
// build the cart cards a moment after the page is up, so the first view is not kept waiting
setTimeout(() => PARKED.doll?.userData.buildCart(), 2500);

// ---- map trips: tap the map, he folds flat, the view glides down to the spot and he pops up there -----------------
const goalPin = $('goal'), _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _hit = new THREE.Vector3(), _floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const openAt = (x, z) => (ovalK(x, z) < 0.95 || TG.walkable(x, z)) && !inLake(x, z, 0.8) && !!H.walk.surface(x, z) && H.walk.surface(x, z).y < 0.5
  && [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].every(([a, b]) => { const s = H.walk.surface(x + a, z + b); return s && s.y < 0.5; });
function spotNear(x, z) {   // the tapped spot, or the nearest open ground round it
  if (openAt(x, z)) return [x, z];
  for (let r = 1; r <= 16; r += 1) for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (openAt(px, pz)) return [px, pz]; }
  return null;
}
H.renderer.domElement.addEventListener('click', (e) => {
  if (!MAP.want || MAP.k < 0.95 || TRIP.on) return;
  const r = H.renderer.domElement.getBoundingClientRect();
  _ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  _ray.setFromCamera(_ndc, H.camera);
  if (!_ray.ray.intersectPlane(_floor, _hit)) return;
  const to = spotNear(_hit.x, _hit.z); if (!to) return;
  travelTo(to[0], to[1]);
});
function travelTo(x, z) {
  TRIP.on = true; TRIP.t = 0; TRIP.to = [x, z]; TRIP.placed = false; TRIP.up = false;
  LIFE?.onTrip('fold'); H.fold(HERO, false, 0);
}
H.onStep((t, dt) => {
  if (!TRIP.on) return;
  TRIP.t += dt;
  if (!TRIP.placed && TRIP.t > 0.45) {   // flat: move him, and the view comes home to him
    window.__papercraft.place(TRIP.to[0], TRIP.to[1]); TRIP.placed = true;
    MAP.want = 0; mapUI(false);
  }
  if (TRIP.placed && !TRIP.up && MAP.k < 0.35) { revealT = 0; reveal(); H.fold(HERO, true, 0.05); TRIP.up = true; LIFE?.onTrip('land'); }
  if (TRIP.up && MAP.k === 0) { TRIP.on = false; }
});
function placeGoal() {
  if (!TRIP.on || MAP.k < 0.05) { goalPin.style.opacity = 0; return; }
  const c = H.renderer.domElement.getBoundingClientRect(); _v.set(TRIP.to[0], 0.5, TRIP.to[1]).project(H.camera);
  goalPin.style.opacity = Math.min(1, MAP.k * 1.5); goalPin.style.left = `${c.left + (_v.x + 1) / 2 * c.width}px`; goalPin.style.top = `${c.top + (1 - _v.y) / 2 * c.height}px`;
}

// the places, tagged in the map view: tap one to go to its door
const PLACES = SITES.map((s) => {
  const el = document.createElement('button'); el.className = 'chip place'; el.type = 'button'; el.textContent = s.label; el.title = `Go to ${s.label}`;
  el.addEventListener('click', (e) => { e.stopPropagation(); if (!MAP.want || MAP.k < 0.95 || TRIP.on) return; const to = spotNear(s.entry[0], s.entry[1]); if (to) travelTo(to[0], to[1]); });
  document.body.appendChild(el); return { s, el };
});
function placeTags() {
  const c = H.renderer.domElement.getBoundingClientRect();
  for (const { s, el } of PLACES) {
    if (MAP.k < 0.05) { el.style.opacity = 0; continue; }
    _v.set((s.x0 + s.x1) / 2, 6, (s.zF + s.zB) / 2).project(H.camera);
    el.style.opacity = Math.min(1, (MAP.k - 0.4) * 2); el.style.left = `${c.left + (_v.x + 1) / 2 * c.width}px`; el.style.top = `${c.top + (1 - _v.y) / 2 * c.height}px`;
  }
}
// the cart's pin in the map view (where it is parked, or with him while he drives): tap it to go to the cart
const cartPin = $('cartpin');
cartPin.addEventListener('click', (e) => {
  e.stopPropagation(); if (!MAP.want || MAP.k < 0.95 || TRIP.on || RIDE.on) return;
  const a = PARKED.heading, side = [Math.cos(a), -Math.sin(a)];
  const to = spotNear(PARKED.h.x + side[0] * 3.6, PARKED.h.z + side[1] * 3.6); if (to) travelTo(to[0], to[1]);
});
function placeCartPin() {
  if (MAP.k < 0.05) { cartPin.style.opacity = 0; return; }
  const c = H.renderer.domElement.getBoundingClientRect();
  if (RIDE.on) _v.copy(HERO.group.position); else _v.set(PARKED.h.x, 0, PARKED.h.z);
  _v.setY(4.2).project(H.camera);
  const dx = RIDE.on ? 26 : 0;   // beside his own pin while he drives
  cartPin.style.opacity = Math.min(1, MAP.k * 1.5); cartPin.style.left = `${c.left + (_v.x + 1) / 2 * c.width + dx}px`; cartPin.style.top = `${c.top + (1 - _v.y) / 2 * c.height}px`;
  cartPin.title = RIDE.on ? 'The cart (he is driving it)' : 'The cart: tap to go to it';
}
// the pin over the golfer in the map view
const pin = $('pin');
function placePin() {
  if (MAP.k < 0.05) { pin.style.opacity = 0; return; }
  const c = H.renderer.domElement.getBoundingClientRect(); _v.copy(HERO.group.position).setY(4.5).project(H.camera);
  pin.style.opacity = Math.min(1, MAP.k * 1.5); pin.style.left = `${c.left + (_v.x + 1) / 2 * c.width}px`; pin.style.top = `${c.top + (1 - _v.y) / 2 * c.height}px`;
}

LIFE = createTownLife(H, { TOWN, YAW, pickView, chip: $('act'), WALK, RUN,
  heroPos: () => window.__papercraft.heroPos, place: (x, z) => window.__papercraft.place(x, z),
  foldHero: (open, delay) => H.fold(HERO, open, delay), setHeroVisible: (v) => { HERO.group.visible = v; },
  steer: (v) => window.__papercraft.steer(v), steerNow,
  busy: () => RIDE.on || RIDE.busy || TRIP.on || !!(MAP.want || MAP.k > 0), mapOn: () => !!(MAP.want || MAP.k > 0), hidden: () => TRIP.on,
  openAt, spotNear, rideShown: () => rideBtn.classList.contains('show') });

// ---- progress kept on this device: best scores, where the cart is parked, where he last stood, sound, zoom, family -----
const STORE = (() => {
  const KEY = 'gio.save', TEST = navigator.webdriver && !new URLSearchParams(location.search).has('restore');
  let data = {}; try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { data = {}; }
  if (TEST) data = {};   // an automated test starts fresh every time (and keeps nothing)
  const write = () => { if (TEST) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode: nothing kept */ } };
  return { get: (k) => data[k], set: (k, v) => { data[k] = v; write(); }, all: () => data, clear: () => { data = {}; try { localStorage.removeItem(KEY); } catch { /* */ } }, write, TEST };
})();

// ---- golf: a round on any hole, from its tee ----------------------------------------------------------------------
GOLF = createGolf({ H, THREE, HOLES, $, store: STORE, MOVERS,
  ob: (x, z) => ovalK(x, z) > 0.985, inLake: (x, z, m = 0) => inLake(x, z, m), onGreen: (x, z) => onGreen(x, z), inBunker: (x, z) => inBunker(x, z),
  onFairway: (x, z) => nearFeature(x, z, 'fair') < 0, onTee: (x, z) => onTee(x, z, -0.6),
  treeAt: (x, z) => GTREES.find(([tx, tz, sc]) => Math.hypot(tx - x, tz - z) < 1.1 * sc) || null,
  setHeading: (a) => PARKED.doll.userData.setHeading(a), swing: () => PARKED.doll.userData.swing(), resetStick: () => resetStick(),
  camYaw: () => THREE.MathUtils.degToRad(H.view.yaw),
  busy: () => RIDE.busy || TRIP.on || !!(LIFE && LIFE.locked()), riding: () => RIDE.on, mapK: () => (MAP.want ? Math.max(MAP.k, 0.06) : MAP.k),
  mapReady: () => !!MAP.want && MAP.k > 0.95 && !TRIP.on, spotNear, travelTo,
  waveFlag: (i) => { const f = HOLES[i].flagH; if (!f) return; const a0 = f.swayAmp; f.swayAmp = 3.5; setTimeout(() => { f.swayAmp = a0; }, 3200); },
  onRound: (on) => { if (on) document.body.classList.add('moved'); },
});
// ---- day and night: a toggle, 7 s each way -------------------------------------------------------------------------
DN = createDayNight({ H, THREE, life, store: STORE, music, button: $('daynight'), sites: TOWN.sites, golfersOff: NIGHT_OFF,
  mapE: () => ease(MAP.k),
  // how far he is inside an open building (its lamps are on at night)
  insideK: () => { const p = HERO.group.position; let k = 0; for (const st of TOWN.sites) if (p.x > st.x0 - 1 && p.x < st.x1 + 1 && p.z > st.zB - 1 && p.z < st.zF + 2.5) k = Math.max(k, st.open?.p ?? 0); return Math.min(1, k); },
  carts: () => [
    RIDE.on ? { x: HERO.group.position.x, z: HERO.group.position.z, heading: RIDE.a, on: HERO.group.visible }
      : { x: PARKED.h.group.position.x, z: PARKED.h.group.position.z, heading: PARKED.heading, on: PARKED.h.group.visible && (PARKED.h.open ?? 1) > 0.5 },
    ...MOVERS.filter((m) => m.type === 'cart').map((m) => ({ x: m.h.group.position.x, z: m.h.group.position.z, heading: null, on: m.h.group.visible && (m.h.open ?? 1) > 0.5 })),
  ],
  ball: () => GOLF.ballPos(),
  familyNight: (on) => LIFE.setNight(on) });
// ---- photo mode: the controls hidden, the shutter, a frame, Gio in or out -------------------------------------------
const PHOTO = createPhoto({ H, hero: HERO,
  canEnter: () => !(MAP.want || MAP.k > 0) && !TRIP.on && !RIDE.busy,
  onEnter: () => { if (GOLF._G.aiming) GOLF.cancelAim(); window.__papercraft.steer(null); keysDown.clear(); resetStick(); } });
// the chips above the joystick stack upward in this order, only the ones showing
const CHIPS = ['ride', 'act', 'golfbtn', 'hitbtn'].map($);
function stackChips() {
  let i = 0;
  for (const c of CHIPS) { const on = c.classList.contains('show'); c.style.bottom = `calc(var(--sb) + ${150 + (on ? i : Math.max(0, i - 1)) * 54}px)`; if (on) i++; }
}
// keep: every few seconds, and when the page is hidden or closed
const SAVE = { t: 0 };
function saveNow() {
  if (!H || STORE.TEST) return;
  const p = window.__papercraft?.heroPos; if (!p) return;
  const d = STORE.all();
  if (!TRIP.on && !RIDE.busy) d.hero = { x: +p.x.toFixed(2), z: +p.z.toFixed(2), ride: RIDE.on };
  if (PARKED.h && !RIDE.on) d.cart = { x: +PARKED.h.x.toFixed(2), z: +PARKED.h.z.toFixed(2), h: +PARKED.heading.toFixed(3) };
  d.sound = soundOn; d.zoom = ZOOM.i; d.night = DN.night; d.fam = LIFE?.state().fam === 'follow';
  STORE.write();
}
addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
function restore() {
  const d = STORE.all(), P = window.__papercraft;
  if (typeof d.zoom === 'number') { ZOOM.i = Math.max(0, Math.min(ZOOMS.length - 1, d.zoom)); zoomBy(0); }
  if (d.sound === false) { soundOn = false; $('sound').setAttribute('aria-pressed', 'false'); }
  if (d.night) DN.set(true, true);
  if (d.cart && PARKED.h) {
    const { x, z, h } = d.cart; PARKED.heading = h; PARKED.h.x = x; PARKED.h.z = z; PARKED.h.group.position.x = x; PARKED.h.group.position.z = z; PARKED.solid.x = x; PARKED.solid.z = z;
  }
  if (d.hero) {
    const s = openAt(d.hero.x, d.hero.z) ? [d.hero.x, d.hero.z] : spotNear(d.hero.x, d.hero.z);
    if (s) { PARKED.solid.r = 0; P.place(s[0], s[1]); PARKED.solid.r = 2.4; reveal(true); }
  }
  if (d.fam) setTimeout(() => { try { LIFE.bring(); } catch { /* not near home: they stay in */ } }, 1500);
}
function resetProgress() { STORE.clear(); location.reload(); }
$('resetbtn').addEventListener('click', () => { if (confirm('Reset your best scores and saved spots on this device?')) resetProgress(); });
$('bestbtn').addEventListener('click', () => { $('panel').classList.remove('open'); $('scard').dispatchEvent(new MouseEvent('click')); });

H.onStep((t, dt) => {
  GOLF.update(dt); stackChips(); DN.update(dt);
  { // the tune follows him: each building's own once he is in its garden, the course's waltz everywhere else
    const hp = HERO.group.position; let place = 'course';
    for (const st of TOWN.sites) { const [a, b, c, d] = st.lawn; if (hp.x > a && hp.x < c && hp.z > b && hp.z < d) { place = st.key; break; } }
    music.setPlace(place);
  }
  SAVE.t -= dt; if (SAVE.t <= 0) { SAVE.t = 4; saveNow(); }
  revealT -= dt; if (revealT <= 0 && MAP.k === 0) { revealT = 0.1; reveal(); }
  moveWorld(t, dt);
  TOWN.update(dt, HERO.group.position, (x, z, m) => inLens({ x, z }, m), MAP.want || MAP.k > 0);
  LIFE.update(dt);
  life.update(dt, H.target);
  placePin(); placeGoal(); placeTags(); placeCartPin();
});
H.onRestart(() => { life.reset(H.target); for (const h of REVEAL) h.reset(0); LIFE.reset(); HERO.group.visible = true; });
H.cue(0.05, () => { H.fold(HERO, true, 0); });
H.cue(0.15, () => reveal());
H.recordFlap = () => {}; H.recordStep = () => {};   // no paper foley: the music box is the soundtrack
H.start();
P2.bakeStartupDone();   // from here on a print is pre-drawn only by its own key (it may be made at any time)
// the GPU ran out of memory: one tier lower, and start again
H.renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (QY.tier !== 'low' && !BAKING) { stepDown(QY.tier); setTimeout(() => location.reload(), 200); } });
if (BAKING) window.__bake = { all: () => { PARKED.doll.userData.buildCart(); TOWN.flush(); }, export: (o) => exportBake(BAKED, o), kept: () => BAKED.kept.size, clashes: () => [...BAKED.clash] };
H.recordFlap = () => {}; H.recordStep = () => {};
window.__golf = { DN: () => DN, music: () => music, nLakes: () => LAKES.length, flatInView: () => REVEAL.filter((h) => h.open < 0.5 && inLens(h, 0)).map((h) => [+h.x.toFixed(1), +h.z.toFixed(1), +Math.hypot(h.x - HERO.group.position.x, h.z - HERO.group.position.z).toFixed(1)]).slice(0, 12), HOLES, LAKES, BUNKERS, REVEAL, audit, road: () => road.pts, roadDbg: () => roadDbg, obsGap, loopD, ovalK, PRACTICE, toggleMap, MAP, HERO, travelTo, RIDE, PARKED, toggleRide, TRIP, ZOOM, zoomBy, spotNear, TOWN, SITES, TG, ORBIT, LIFE, townRoads: () => TOWN_ROADS.map((l) => l.pts), walkField: H.walk, counts: () => ({ reveal: REVEAL.length, up: REVEAL.filter((h) => h.open > 0.5).length }) };
// the start screen: phones only let a page play sound after a tap, so the first tap both opens the world and starts
// the music box (an automated browser skips it unless ?tapstart)
restore();
document.body.classList.add('loaded');
{
  const go = () => { document.body.classList.add('ready'); startMusic(); };
  if (navigator.webdriver && !new URLSearchParams(location.search).has('tapstart')) document.body.classList.add('ready');
  else { const b = $('startbtn'); b.addEventListener('click', go); b.focus(); }
}
// the page hidden (another tab, the phone locked): the music box rests, and starts again when the page is back
document.addEventListener('visibilitychange', () => { const c = music.ctx; if (!c) return; if (document.hidden) c.suspend(); else if (soundOn) c.resume(); });
requestAnimationFrame(() => requestAnimationFrame(() => bootDone()));   // the first frames drew: this load worked
window.__golf.PHOTO = PHOTO; window.__golf.GOLF = GOLF; window.__golf.STORE = STORE; window.__golf.WTURN = WTURN;
window.__golf.quality = QY; window.__golf.bakeStats = () => BAKED && BAKED.stats;
