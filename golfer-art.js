// golfer-art.js — the hero as flat paper cutouts (one cut card per view and pose).
// Views: front, side (drawn facing right, mirrored for left), back. Poses: stand, runL (his LEFT leg raised),
// runR (his RIGHT leg raised). Units: hero height 3.6, y up, the planted foot on y = 0, x = 0 his centre line.
// Every fill is its own glued paper layer (lip on the lit side, short warm shadow): drawnPiece's collage print.
import * as P2 from './lib/paperkit-2d.js';

export const HERO_H = 3.6;
export const COL = {
  skin: '#c48a5c', skinDk: '#a86f45', cheek: '#d27a5c', lip: '#6e2c22', eye: '#2a1b14',
  hair: '#4b2f1e', hairLt: '#6a4128', cap: '#f6f1e6', capDk: '#e3dbcb', capTrim: '#24345a',
  polo: '#efe4cc', poloDk: '#ddceb0',
  pants: '#d9c49d', pantsDk: '#bfa77d', pantsFar: '#b39b72',
  vest: '#26375e', vestDia: '#5a70a2', vestTrim: '#1a2644', vestLine: '#efe3c6',
  bag: '#8b4a27', bagDk: '#66341a', bagLt: '#a9643a', stitch: '#f0dcb4', brass: '#cfa64b',
  shoe: '#6a3a21', shoeLt: '#efe6d4', sole: '#3e2416',
  shaft: '#8f969a', iron: '#b5babc', ironDk: '#7d8488',
  covers: ['#24345a', '#efe4cc', '#b65a3a'],
};
const C = COL, PI = Math.PI;

// ---------- drawing helpers (each call = ONE fill = one paper layer) ----------
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, PI * 2); g.fill(); };
/** a rounded polygon: corners cut by quadratic curves through the edge midpoints (chunky, no sharp points) */
function blob(g, pts, k = 1) {
  const n = pts.length, m = (i) => { const a = pts[i % n], b = pts[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5]; };
  g.beginPath();
  const s = m(n - 1); g.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = m(i), pm = m(i - 1 + n);
    if (k >= 1) g.quadraticCurveTo(p[0], p[1], q[0], q[1]);
    else { g.lineTo(pm[0] + (p[0] - pm[0]) * (1 - k), pm[1] + (p[1] - pm[1]) * (1 - k)); g.quadraticCurveTo(p[0], p[1], p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k); g.lineTo(q[0], q[1]); }
  }
  g.closePath(); g.fill();
}
/** a tapered limb with round caps at both ends, one fill: a -> b (through control c, or straight), widths w0 -> w1 */
function limb(g, a, b, w0, w1 = w0, c = null) {
  c = c || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const n = 14, L = [], R = [];
  const at = (t) => { const mt = 1 - t; return [mt * mt * a[0] + 2 * mt * t * c[0] + t * t * b[0], mt * mt * a[1] + 2 * mt * t * c[1] + t * t * b[1]]; };
  const dir = (t) => { const mt = 1 - t, dx = 2 * mt * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), dy = 2 * mt * (c[1] - a[1]) + 2 * t * (b[1] - c[1]), l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = at(t), [dx, dy] = dir(t), w = (w0 + (w1 - w0) * t) / 2; L.push([x - dy * w, y + dx * w]); R.push([x + dy * w, y - dx * w]); }
  const [ex, ey] = dir(1), [sx, sy] = dir(0);
  g.beginPath(); L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  const ae = Math.atan2(ey, ex); g.arc(b[0], b[1], w1 / 2, ae + PI / 2, ae - PI / 2, true);
  for (let i = n; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
  const as = Math.atan2(sy, sx); g.arc(a[0], a[1], w0 / 2, as - PI / 2, as + PI / 2, true);
  g.closePath(); g.fill();
}
const stroke = (g, pts, w) => { g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };

// ---------- the parts ----------

/** argyle knit inside a clip path: lighter diamonds (one glued layer) + a printed cream overcheck */
function argyle(g, ink, clip, { x0 = -0.6, x1 = 0.6, y0 = 1.4, y1 = 2.7, cw = 0.27, ch = 0.36, ox = 0 } = {}) {
  g.save(); clip(); g.clip();
  g.fillStyle = ink(C.vestDia); g.beginPath();
  for (let j = Math.floor((y0 - 1.5) / ch) - 1, jn = Math.ceil((y1 - 1.5) / ch) + 1; j <= jn; j++)
    for (let i = Math.floor((x0 - ox) / cw) - 1, iN = Math.ceil((x1 - ox) / cw) + 1; i <= iN; i++) {
      if ((i + j) & 1) continue;
      const cx = ox + i * cw, cy = 1.5 + j * ch;
      g.moveTo(cx, cy + ch / 2 - 0.035); g.lineTo(cx + cw / 2 - 0.03, cy); g.lineTo(cx, cy - ch / 2 + 0.035); g.lineTo(cx - cw / 2 + 0.03, cy); g.closePath();
    }
  g.fill();
  g.strokeStyle = ink('rgba(239,227,198,0.75)', 'print'); g.lineWidth = 0.022; g.setLineDash([0.05, 0.035]);
  g.beginPath();
  for (let k = -12; k <= 12; k++) {
    const x = ox + k * cw;
    g.moveTo(x - 3 * cw, 1.5 - 3 * ch); g.lineTo(x + 3 * cw, 1.5 + 3 * ch);
    g.moveTo(x + 3 * cw, 1.5 - 3 * ch); g.lineTo(x - 3 * cw, 1.5 + 3 * ch);
  }
  g.stroke(); g.setLineDash([]);
  g.restore();
}

/** the leather golf bag with its clubs, drawn in its own frame: bottom at B, top at T (y along the bag) */
function bag(g, ink, B, T, { pocket = true, flip = 1, wide = 1 } = {}) {
  const dx = T[0] - B[0], dy = T[1] - B[1], L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) - PI / 2;
  g.save(); g.translate(B[0], B[1]); g.rotate(ang); g.scale(flip * wide, 1);
  // clubs first: they stand in the bag; fanned a little; woods in knit covers with pompoms, irons as blades
  const clubs = [[-0.2, 0.55, -0.16, 'wood', 0], [-0.07, 0.72, -0.05, 'iron'], [0.06, 0.62, 0.06, 'wood', 1], [0.18, 0.5, 0.15, 'wood', 2], [-0.12, 0.42, -0.1, 'iron']];
  for (const [x, len, a, kind, ci] of clubs) {
    const tx = x + Math.sin(-a) * len, ty = L + Math.cos(a) * len;
    if (kind === 'iron') {
      g.fillStyle = ink(C.shaft); limb(g, [x, L - 0.1], [tx, ty], 0.055, 0.05);
      g.fillStyle = ink(C.iron); g.save(); g.translate(tx, ty); g.rotate(a);
      blob(g, [[-0.03, -0.04], [0.2, -0.02], [0.24, 0.07], [0.19, 0.13], [-0.02, 0.06]], 0.5);
      g.fillStyle = ink(C.ironDk, 'print'); g.fillRect(0.04, 0.0, 0.15, 0.018); g.fillRect(0.05, 0.04, 0.13, 0.016);
      g.restore();
    } else {
      const col = C.covers[ci];
      g.fillStyle = ink(col); limb(g, [x, L - 0.1], [tx, ty - 0.06], 0.13, 0.2);
      g.fillStyle = ink(P2.shade(col, col === C.covers[1] ? -0.12 : 0.18)); ell(g, tx, ty + 0.02, 0.14, 0.12, a);
      g.fillStyle = ink(col === C.covers[0] ? C.covers[1] : C.covers[0]); ell(g, tx, ty + 0.13, 0.075, 0.075);   // pompom
      g.strokeStyle = ink(col === C.covers[1] ? 'rgba(36,52,90,0.8)' : 'rgba(239,228,204,0.75)', 'print');
      stroke(g, [[x - 0.07 + Math.sin(-a) * len * 0.55, L + len * 0.55], [x + 0.07 + Math.sin(-a) * len * 0.55, L + len * 0.55 + 0.01]], 0.03);
    }
  }
  // body, bottom cap, top cuff
  g.fillStyle = ink(C.bag); blob(g, [[-0.27, 0.02], [0.27, 0.02], [0.3, L - 0.1], [0.33, L], [-0.33, L], [-0.3, L - 0.1]], 0.35);
  g.fillStyle = ink(C.bagDk); blob(g, [[-0.28, -0.02], [0.28, -0.02], [0.3, 0.2], [-0.3, 0.2]], 0.45);
  g.fillStyle = ink(C.bagDk); blob(g, [[-0.35, L - 0.22], [0.35, L - 0.22], [0.36, L + 0.02], [-0.36, L + 0.02]], 0.45);
  g.fillStyle = ink(C.bagLt); blob(g, [[-0.29, L * 0.55], [0.29, L * 0.55], [0.29, L * 0.55 + 0.11], [-0.29, L * 0.55 + 0.11]], 0.3);
  if (pocket) { g.fillStyle = ink(C.bagLt); blob(g, [[-0.17, 0.3], [0.17, 0.3], [0.19, L * 0.5], [-0.19, L * 0.5]], 0.45); }
  // stitching, a brass ring for the strap, a leather grain
  g.strokeStyle = ink('rgba(240,220,180,0.85)', 'print'); g.setLineDash([0.04, 0.03]);
  stroke(g, [[-0.22, 0.24], [-0.25, L - 0.26]], 0.016); stroke(g, [[0.22, 0.24], [0.25, L - 0.26]], 0.016);
  if (pocket) stroke(g, [[-0.13, L * 0.5 - 0.05], [0.13, L * 0.5 - 0.05]], 0.016);
  stroke(g, [[-0.3, L - 0.18], [0.3, L - 0.18]], 0.016);
  g.setLineDash([]);
  g.fillStyle = ink(C.brass, 'print'); ell(g, 0.22, L - 0.32, 0.045, 0.045);
  g.restore();
}

/** a head (front or back), and its cap */
function headFront(g, ink, x, y) {
  g.fillStyle = ink(C.skin); ell(g, x - 0.42, y - 0.02, 0.09, 0.13); ell(g, x + 0.42, y - 0.02, 0.09, 0.13);   // ears
  g.fillStyle = ink(C.skin); ell(g, x, y, 0.42, 0.46);
  g.fillStyle = ink(C.hair); ell(g, x - 0.37, y + 0.13, 0.08, 0.13); ell(g, x + 0.37, y + 0.13, 0.08, 0.13);  // hair at the temples
  // face (printed)
  g.fillStyle = ink('rgba(210,122,92,0.45)', 'print'); ell(g, x - 0.25, y - 0.12, 0.09, 0.06); ell(g, x + 0.25, y - 0.12, 0.09, 0.06);
  g.fillStyle = ink(C.eye, 'print'); ell(g, x - 0.15, y - 0.02, 0.056, 0.078); ell(g, x + 0.15, y - 0.02, 0.056, 0.078);
  g.fillStyle = ink('#fff8ea', 'print'); ell(g, x - 0.135, y + 0.005, 0.016, 0.018); ell(g, x + 0.165, y + 0.005, 0.016, 0.018);
  g.strokeStyle = ink(C.hair, 'print'); g.lineCap = 'round';
  stroke(g, [[x - 0.22, y + 0.09], [x - 0.15, y + 0.11], [x - 0.09, y + 0.09]], 0.035);
  stroke(g, [[x + 0.09, y + 0.09], [x + 0.15, y + 0.11], [x + 0.22, y + 0.09]], 0.035);
  g.fillStyle = ink(C.skinDk, 'print'); ell(g, x, y - 0.12, 0.05, 0.04);
  g.fillStyle = ink(C.lip, 'print'); g.beginPath(); g.moveTo(x - 0.16, y - 0.22); g.quadraticCurveTo(x, y - 0.42, x + 0.16, y - 0.22); g.quadraticCurveTo(x, y - 0.27, x - 0.16, y - 0.22); g.fill();
  g.fillStyle = ink('#fbf4e6', 'print'); g.beginPath(); g.moveTo(x - 0.13, y - 0.235); g.quadraticCurveTo(x, y - 0.29, x + 0.13, y - 0.235); g.quadraticCurveTo(x, y - 0.265, x - 0.13, y - 0.235); g.fill();
  // cap: crown dome, panel seams, button, brim toward us with its shadow on the brow
  g.fillStyle = ink(C.cap); g.beginPath(); g.ellipse(x, y + 0.17, 0.47, 0.42, 0, 0, PI); g.closePath(); g.fill();
  g.strokeStyle = ink('rgba(150,135,110,0.55)', 'print');
  stroke(g, [[x, y + 0.59], [x, y + 0.2]], 0.018); stroke(g, [[x - 0.03, y + 0.58], [x - 0.27, y + 0.2]], 0.018); stroke(g, [[x + 0.03, y + 0.58], [x + 0.27, y + 0.2]], 0.018);
  g.fillStyle = ink(C.capTrim, 'print'); g.beginPath(); g.moveTo(x - 0.06, y + 0.3); g.lineTo(x - 0.06, y + 0.44); g.lineTo(x + 0.06, y + 0.39); g.lineTo(x - 0.04, y + 0.35); g.lineTo(x - 0.04, y + 0.3); g.fill();  // a little flag
  g.fillStyle = ink(C.cap); ell(g, x, y + 0.6, 0.06, 0.04);
  g.fillStyle = ink('rgba(60,32,14,0.28)', 'print'); ell(g, x, y + 0.08, 0.4, 0.07);
  g.fillStyle = ink(C.capDk); ell(g, x, y + 0.15, 0.5, 0.11);
}
function headBack(g, ink, x, y) {
  g.fillStyle = ink(C.skin); ell(g, x - 0.42, y - 0.02, 0.09, 0.13); ell(g, x + 0.42, y - 0.02, 0.09, 0.13);
  g.fillStyle = ink(C.skinDk, 'print'); ell(g, x - 0.43, y - 0.02, 0.04, 0.07); ell(g, x + 0.43, y - 0.02, 0.04, 0.07);
  g.fillStyle = ink(C.skin); ell(g, x, y, 0.42, 0.46);
  // short hair: a scalloped band under the cap, the tan nape below it
  g.fillStyle = ink(C.hairLt); g.beginPath(); g.moveTo(x - 0.41, y + 0.1); g.lineTo(x + 0.41, y + 0.1); g.lineTo(x + 0.38, y - 0.1);
  for (let i = 0; i <= 6; i++) { const t = i / 6, xx = x + 0.36 - 0.72 * t; g.quadraticCurveTo(xx + 0.06, y - 0.24 - 0.04 * Math.sin(t * PI), xx, y - 0.14 - 0.05 * Math.sin(t * PI)); }
  g.lineTo(x - 0.41, y - 0.08); g.closePath(); g.fill();
  g.strokeStyle = ink('rgba(40,22,12,0.4)', 'print'); for (const k of [-0.24, -0.08, 0.08, 0.24]) stroke(g, [[x + k, y + 0.05], [x + k * 1.05, y - 0.13]], 0.018);
  // cap: deep crown, panel seams, the snapback opening and strap, button
  g.fillStyle = ink(C.cap); g.beginPath(); g.ellipse(x, y + 0.08, 0.47, 0.51, 0, 0, PI); g.closePath(); g.fill();
  g.strokeStyle = ink('rgba(150,135,110,0.55)', 'print');
  stroke(g, [[x, y + 0.58], [x, y + 0.32]], 0.018); stroke(g, [[x - 0.03, y + 0.58], [x - 0.32, y + 0.12]], 0.018); stroke(g, [[x + 0.03, y + 0.58], [x + 0.32, y + 0.12]], 0.018);
  g.fillStyle = ink(C.hairLt); g.beginPath(); g.ellipse(x, y + 0.08, 0.12, 0.15, 0, 0, PI); g.closePath(); g.fill();
  g.fillStyle = ink(C.capDk); blob(g, [[x - 0.19, y + 0.07], [x + 0.19, y + 0.07], [x + 0.19, y + 0.15], [x - 0.19, y + 0.15]], 0.4);
  g.fillStyle = ink(C.capTrim, 'print'); ell(g, x + 0.08, y + 0.11, 0.03, 0.025);
  g.fillStyle = ink(C.cap); ell(g, x, y + 0.6, 0.06, 0.04);
}
/** side head turned 45 degrees toward us: a three-quarter face looking along +x */
function headSide(g, ink, x, y) {
  g.fillStyle = ink(C.skin); ell(g, x - 0.3, y - 0.03, 0.085, 0.125);     // near ear, set back on the head
  g.fillStyle = ink(C.skinDk, 'print'); ell(g, x - 0.3, y - 0.03, 0.04, 0.07);
  g.fillStyle = ink(C.skin); ell(g, x, y, 0.42, 0.46);
  g.fillStyle = ink(C.hair); blob(g, [[x - 0.43, y + 0.2], [x - 0.18, y + 0.2], [x - 0.2, y + 0.02], [x - 0.3, y - 0.22], [x - 0.39, y - 0.16], [x - 0.44, y]], 0.6);
  g.fillStyle = ink(C.hair); blob(g, [[x - 0.17, y + 0.2], [x - 0.1, y + 0.2], [x - 0.11, y + 0.02], [x - 0.17, y + 0.02]], 0.5);   // sideburn
  g.fillStyle = ink(C.hair); ell(g, x + 0.37, y + 0.13, 0.05, 0.1);       // the far temple
  // face (printed): both eyes, the far one narrower; the nose on the far cheek line
  g.fillStyle = ink('rgba(210,122,92,0.45)', 'print'); ell(g, x - 0.02, y - 0.13, 0.09, 0.06); ell(g, x + 0.36, y - 0.13, 0.05, 0.05);
  g.fillStyle = ink(C.eye, 'print'); ell(g, x + 0.06, y - 0.02, 0.054, 0.078); ell(g, x + 0.3, y - 0.02, 0.042, 0.074);
  g.fillStyle = ink('#fff8ea', 'print'); ell(g, x + 0.076, y + 0.005, 0.016, 0.018); ell(g, x + 0.314, y + 0.005, 0.013, 0.017);
  g.strokeStyle = ink(C.hair, 'print'); g.lineCap = 'round';
  stroke(g, [[x - 0.02, y + 0.09], [x + 0.06, y + 0.115], [x + 0.13, y + 0.09]], 0.035);
  stroke(g, [[x + 0.25, y + 0.09], [x + 0.3, y + 0.11], [x + 0.35, y + 0.09]], 0.032);
  g.fillStyle = ink(C.skinDk, 'print'); g.beginPath(); g.moveTo(x + 0.21, y - 0.03); g.quadraticCurveTo(x + 0.27, y - 0.12, x + 0.22, y - 0.15); g.quadraticCurveTo(x + 0.18, y - 0.14, x + 0.21, y - 0.03); g.fill();   // nose, printed
  g.fillStyle = ink(C.lip, 'print'); g.beginPath(); g.moveTo(x + 0.06, y - 0.23); g.quadraticCurveTo(x + 0.2, y - 0.42, x + 0.36, y - 0.23); g.quadraticCurveTo(x + 0.2, y - 0.28, x + 0.06, y - 0.23); g.fill();
  g.fillStyle = ink('#fbf4e6', 'print'); g.beginPath(); g.moveTo(x + 0.09, y - 0.243); g.quadraticCurveTo(x + 0.2, y - 0.295, x + 0.33, y - 0.243); g.quadraticCurveTo(x + 0.2, y - 0.27, x + 0.09, y - 0.243); g.fill();
  // cap: crown, seams, the flag on its front panel, button, brim angled toward us
  g.fillStyle = ink(C.cap); g.beginPath(); g.ellipse(x, y + 0.17, 0.47, 0.42, 0, 0, PI); g.closePath(); g.fill();
  g.strokeStyle = ink('rgba(150,135,110,0.55)', 'print'); stroke(g, [[x + 0.03, y + 0.59], [x + 0.2, y + 0.2]], 0.018); stroke(g, [[x - 0.03, y + 0.58], [x - 0.22, y + 0.2]], 0.018);
  g.fillStyle = ink(C.capTrim, 'print'); g.beginPath(); g.moveTo(x + 0.04, y + 0.3); g.lineTo(x + 0.04, y + 0.44); g.lineTo(x + 0.15, y + 0.39); g.lineTo(x + 0.06, y + 0.35); g.lineTo(x + 0.06, y + 0.3); g.fill();
  g.fillStyle = ink(C.cap); ell(g, x, y + 0.6, 0.06, 0.04);
  g.fillStyle = ink('rgba(60,32,14,0.28)', 'print'); ell(g, x + 0.16, y + 0.08, 0.3, 0.06);
  g.fillStyle = ink(C.capDk); blob(g, [[x + 0.02, y + 0.21], [x + 0.36, y + 0.24], [x + 0.64, y + 0.17], [x + 0.6, y + 0.07], [x + 0.32, y + 0.06], [x + 0.04, y + 0.12]], 0.7);
}

// ---------- poses ----------
const pose = (p) => ({ stand: 0, runL: 1, runR: -1 })[p] ?? 0;

/** FRONT: he faces us; his right = our left (x < 0). leg: +1 his left (our right) raised, -1 his right raised */
function drawFront(g, ink, p) {
  const s = pose(p), run = s !== 0;
  bag(g, ink, [0.62, 1.22], [-0.8, 3.05], { pocket: false });
  // back-swinging arm (behind the body): on the side of the raised leg
  const arm = (side, mode) => {
    const S = [side * 0.46, 2.4];
    if (mode === 'stand') { g.fillStyle = ink(C.polo); limb(g, S, [side * 0.6, 1.58], 0.27, 0.22, [side * 0.6, 2.0]); g.fillStyle = ink(C.skin); ell(g, side * 0.61, 1.47, 0.12, 0.14); }
    else if (mode === 'back') { g.fillStyle = ink(C.poloDk); limb(g, S, [side * 0.66, 2.0], 0.27, 0.24); limb(g, [side * 0.66, 2.0], [side * 0.74, 1.74], 0.24, 0.21); g.fillStyle = ink(C.skinDk); ell(g, side * 0.75, 1.66, 0.1, 0.11); }
    else { g.fillStyle = ink(C.polo); limb(g, S, [side * 0.58, 2.0], 0.28, 0.26); limb(g, [side * 0.58, 1.98], [side * 0.3, 1.96], 0.28, 0.26); g.fillStyle = ink(C.skin); ell(g, side * 0.24, 1.98, 0.15, 0.15); g.fillStyle = ink('rgba(80,40,20,0.35)', 'print'); g.fillRect(side > 0 ? 0.17 : -0.31, 1.98, 0.14, 0.02); }
  };
  if (run) arm(s, 'back');
  // legs and shoes
  g.fillStyle = ink(C.pants); blob(g, [[-0.43, 1.62], [0.43, 1.62], [0.42, 1.1], [-0.42, 1.1]], 0.4);
  const legStand = (side) => {
    g.fillStyle = ink(C.pants); limb(g, [side * 0.22, 1.45], [side * 0.25, 0.26], 0.38, 0.32);
    g.fillStyle = ink(C.pantsDk); blob(g, [[side * 0.25 - 0.17, 0.16], [side * 0.25 + 0.17, 0.16], [side * 0.25 + 0.17, 0.3], [side * 0.25 - 0.17, 0.3]], 0.4);  // turn-up
    g.fillStyle = ink(C.shoe); blob(g, [[side * 0.28 - 0.2, 0], [side * 0.28 + 0.2, 0], [side * 0.28 + 0.2, 0.12], [side * 0.28 + 0.1, 0.2], [side * 0.28 - 0.1, 0.2], [side * 0.28 - 0.2, 0.12]], 0.7);
    g.fillStyle = ink(C.shoeLt); ell(g, side * 0.28, 0.14, 0.09, 0.05);
  };
  const legRaised = (side) => {
    g.fillStyle = ink(C.pantsDk); limb(g, [side * 0.27, 1.02], [side * 0.3, 0.62], 0.33, 0.29);
    g.fillStyle = ink(C.shoe); blob(g, [[side * 0.31 - 0.17, 0.4], [side * 0.31 + 0.17, 0.4], [side * 0.31 + 0.19, 0.55], [side * 0.31 - 0.19, 0.55]], 0.8);
    g.fillStyle = ink(C.shoeLt); ell(g, side * 0.31, 0.53, 0.08, 0.04);
    g.fillStyle = ink(C.pants); limb(g, [side * 0.22, 1.45], [side * 0.27, 1.0], 0.39, 0.37);
    g.fillStyle = ink(P2.shade(C.pants, 0.12)); ell(g, side * 0.27, 1.01, 0.17, 0.12);     // the knee toward us
  };
  if (run) { legStand(-s); legRaised(s); } else { legStand(-1); legStand(1); }
  if (!run) { arm(-1, 'stand'); arm(1, 'stand'); }
  // torso: polo, vest with argyle, hem, V-neck, collar, neck
  g.fillStyle = ink(C.polo); blob(g, [[-0.5, 2.36], [-0.4, 2.56], [0.4, 2.56], [0.5, 2.36], [0.45, 1.5], [-0.45, 1.5]], 0.5);
  const vestPath = () => { g.beginPath(); g.moveTo(-0.44, 2.3); g.lineTo(-0.2, 2.5); g.lineTo(0, 2.14); g.lineTo(0.2, 2.5); g.lineTo(0.44, 2.3); g.quadraticCurveTo(0.38, 2.1, 0.45, 1.95); g.lineTo(0.47, 1.47); g.lineTo(-0.47, 1.47); g.lineTo(-0.45, 1.95); g.quadraticCurveTo(-0.38, 2.1, -0.44, 2.3); g.closePath(); };
  g.fillStyle = ink(C.vest); vestPath(); g.fill();
  argyle(g, ink, vestPath, { x0: -0.5, x1: 0.5, y0: 1.45, y1: 2.55, ox: 0 });
  g.fillStyle = ink(C.vestTrim); blob(g, [[-0.48, 1.45], [0.48, 1.45], [0.47, 1.6], [-0.47, 1.6]], 0.3);
  g.strokeStyle = ink('rgba(255,240,210,0.25)', 'print'); for (let x = -0.44; x < 0.45; x += 0.06) stroke(g, [[x, 1.48], [x, 1.57]], 0.014);
  g.fillStyle = ink(C.vestTrim); g.beginPath(); g.moveTo(-0.24, 2.5); g.lineTo(0, 2.08); g.lineTo(0.24, 2.5); g.lineTo(0.17, 2.5); g.lineTo(0, 2.2); g.lineTo(-0.17, 2.5); g.closePath(); g.fill();
  g.fillStyle = ink(C.skin); blob(g, [[-0.13, 2.45], [0.13, 2.45], [0.13, 2.7], [-0.13, 2.7]], 0.5);
  g.fillStyle = ink(C.polo); g.beginPath(); g.moveTo(-0.17, 2.6); g.lineTo(-0.02, 2.38); g.lineTo(-0.27, 2.45); g.closePath(); g.fill();
  g.fillStyle = ink(C.polo); g.beginPath(); g.moveTo(0.17, 2.6); g.lineTo(0.02, 2.38); g.lineTo(0.27, 2.45); g.closePath(); g.fill();
  // the bag strap across the chest: over his right shoulder (our left) to his left hip
  g.fillStyle = ink(C.bagDk); limb(g, [-0.36, 2.56], [0.44, 1.62], 0.13, 0.13);
  g.fillStyle = ink(C.brass); blob(g, [[0.0, 2.03], [0.13, 2.03], [0.13, 2.13], [0.0, 2.13]], 0.4);
  g.strokeStyle = ink('rgba(240,220,180,0.7)', 'print'); g.setLineDash([0.035, 0.03]); stroke(g, [[-0.31, 2.55], [0.43, 1.67]], 0.013); g.setLineDash([]);
  if (run) arm(-s, 'fwd');
  g.save(); g.translate(0, 2.62); g.scale(1.13, 1.13); g.translate(-0, -2.62); headFront(g, ink, 0, 3.0); g.restore();
}

/** BACK: his right = our right (x > 0). The bag rides across his back, top over his right shoulder */
function drawBack(g, ink, p) {
  const s = -pose(p), run = s !== 0;  // his left is our left here: s = side (x sign) of the raised leg
  const arm = (side, mode) => {
    const S = [side * 0.46, 2.4];
    if (mode === 'stand') { g.fillStyle = ink(C.polo); limb(g, S, [side * 0.6, 1.58], 0.27, 0.22, [side * 0.6, 2.0]); g.fillStyle = ink(C.skin); ell(g, side * 0.61, 1.47, 0.12, 0.14); }
    else if (mode === 'fwd') { g.fillStyle = ink(C.poloDk); limb(g, S, [side * 0.64, 2.0], 0.27, 0.25); limb(g, [side * 0.64, 2.0], [side * 0.5, 1.9], 0.25, 0.23); }
    else { g.fillStyle = ink(C.polo); limb(g, S, [side * 0.6, 2.0], 0.28, 0.26); limb(g, [side * 0.6, 2.0], [side * 0.64, 1.66], 0.26, 0.24); g.fillStyle = ink(C.skin); ell(g, side * 0.65, 1.56, 0.14, 0.15); }
  };
  if (run) arm(-s, 'fwd');
  g.fillStyle = ink(C.pants); blob(g, [[-0.43, 1.62], [0.43, 1.62], [0.42, 1.1], [-0.42, 1.1]], 0.4);
  const legStand = (side) => {
    g.fillStyle = ink(C.pants); limb(g, [side * 0.22, 1.45], [side * 0.25, 0.26], 0.38, 0.32);
    g.fillStyle = ink(C.pantsDk); blob(g, [[side * 0.25 - 0.17, 0.16], [side * 0.25 + 0.17, 0.16], [side * 0.25 + 0.17, 0.3], [side * 0.25 - 0.17, 0.3]], 0.4);
    g.fillStyle = ink(C.shoe); blob(g, [[side * 0.27 - 0.18, 0], [side * 0.27 + 0.18, 0], [side * 0.27 + 0.18, 0.13], [side * 0.27 + 0.1, 0.19], [side * 0.27 - 0.1, 0.19], [side * 0.27 - 0.18, 0.13]], 0.7);
    g.fillStyle = ink(C.sole); blob(g, [[side * 0.27 - 0.17, -0.0], [side * 0.27 + 0.17, -0.0], [side * 0.27 + 0.17, 0.06], [side * 0.27 - 0.17, 0.06]], 0.4);
  };
  const legRaised = (side) => {      // his foot kicks up behind him, toward us: the sole shows
    g.fillStyle = ink(C.pants); limb(g, [side * 0.22, 1.45], [side * 0.25, 1.0], 0.39, 0.36);
    g.fillStyle = ink(C.pantsDk); limb(g, [side * 0.25, 1.02], [side * 0.27, 0.74], 0.35, 0.32);
    g.fillStyle = ink(C.shoe); ell(g, side * 0.27, 0.64, 0.17, 0.19);
    g.fillStyle = ink(C.sole); ell(g, side * 0.27, 0.62, 0.13, 0.15);
    g.fillStyle = ink('rgba(240,220,180,0.4)', 'print'); for (const k of [-0.06, 0, 0.06]) g.fillRect(side * 0.27 - 0.08, 0.62 + k, 0.16, 0.02);
  };
  if (run) { legStand(-s); legRaised(s); } else { legStand(-1); legStand(1); }
  g.fillStyle = ink(C.pantsDk, 'print'); for (const sd of [-1, 1]) { blob(g, [[sd * 0.32 - 0.1, 1.3], [sd * 0.32 + 0.1, 1.3], [sd * 0.32 + 0.1, 1.42], [sd * 0.32 - 0.1, 1.42]], 0.4); }
  if (!run) { arm(-1, 'stand'); arm(1, 'stand'); }
  // torso: plain navy knit back, ribbed hem, polo collar at the neck
  g.fillStyle = ink(C.polo); blob(g, [[-0.5, 2.36], [-0.4, 2.56], [0.4, 2.56], [0.5, 2.36], [0.45, 1.5], [-0.45, 1.5]], 0.5);
  g.fillStyle = ink(C.vest); g.beginPath(); g.moveTo(-0.44, 2.32); g.quadraticCurveTo(0, 2.5, 0.44, 2.32); g.quadraticCurveTo(0.38, 2.1, 0.45, 1.95); g.lineTo(0.47, 1.47); g.lineTo(-0.47, 1.47); g.lineTo(-0.45, 1.95); g.quadraticCurveTo(-0.38, 2.1, -0.44, 2.32); g.closePath(); g.fill();
  g.strokeStyle = ink('rgba(120,140,190,0.35)', 'print'); for (let y = 1.7; y < 2.35; y += 0.09) stroke(g, [[-0.4, y], [0.4, y]], 0.012);
  g.fillStyle = ink(C.vestTrim); blob(g, [[-0.48, 1.45], [0.48, 1.45], [0.47, 1.6], [-0.47, 1.6]], 0.3);
  g.strokeStyle = ink('rgba(255,240,210,0.25)', 'print'); for (let x = -0.44; x < 0.45; x += 0.06) stroke(g, [[x, 1.48], [x, 1.57]], 0.014);
  g.fillStyle = ink(C.skin); blob(g, [[-0.13, 2.45], [0.13, 2.45], [0.13, 2.7], [-0.13, 2.7]], 0.5);
  g.fillStyle = ink(C.polo); blob(g, [[-0.22, 2.5], [0.22, 2.5], [0.18, 2.62], [-0.18, 2.62]], 0.5);
  // the bag across his back: top over his right shoulder (our right)
  g.fillStyle = ink(C.bagDk); limb(g, [0.3, 2.58], [0.5, 2.85], 0.13, 0.13);
  bag(g, ink, [-0.56, 1.2], [0.74, 3.12], { pocket: true });
  if (run) arm(s, 'back');
  g.save(); g.translate(0, 2.62); g.scale(1.13, 1.13); g.translate(-0, -2.62); headBack(g, ink, 0, 3.0); g.restore();
}

/** SIDE, facing +x (we see his LEFT side). near: his left leg/arm. s = +1 his left (near) leg raised */
function drawSide(g, ink, p) {
  const s = pose(p), run = s !== 0, hip = [0.0, 1.5];
  // legs: knee forward-up for the raised one, the planted one pushing back
  const leg = (mode, far) => {
    const pt = mode === 'stand' ? (far ? C.pantsFar : C.pants) : far ? P2.shade(C.pants, -0.38) : P2.shade(C.pants, 0.55), dx = far ? 0.07 : 0;   // running: the near leg pale, the far one dark, so each stride reads
    if (mode === 'stand') {
      g.fillStyle = ink(pt); limb(g, [hip[0] + dx, 1.5], [0.03 + dx, 0.27], 0.42, 0.33);
      g.fillStyle = ink(P2.shade(pt, -0.1)); blob(g, [[-0.14 + dx, 0.16], [0.2 + dx, 0.16], [0.2 + dx, 0.3], [-0.14 + dx, 0.3]], 0.4);
      g.fillStyle = ink(far ? P2.shade(C.shoe, -0.15) : C.shoe); blob(g, [[-0.16 + dx, 0], [0.34 + dx, 0], [0.37 + dx, 0.07], [0.26 + dx, 0.17], [-0.15 + dx, 0.2]], 0.6);
      g.fillStyle = ink(C.shoeLt); ell(g, 0.12 + dx, 0.13, 0.1, 0.04, -0.15);
    } else if (mode === 'raised') {
      const K = [0.6 + dx, 1.12], A = [0.34 + dx, 0.56];
      g.fillStyle = ink(P2.shade(pt, -0.06)); limb(g, K, A, 0.34, 0.29);
      g.fillStyle = ink(far ? P2.shade(C.shoe, -0.15) : C.shoe); g.save(); g.translate(A[0], A[1]); g.rotate(-0.55); blob(g, [[-0.16, -0.12], [0.3, -0.12], [0.33, -0.05], [0.22, 0.06], [-0.15, 0.08]], 0.6); g.restore();
      g.fillStyle = ink(pt); limb(g, [hip[0] + dx, 1.5], K, 0.42, 0.36);
    } else {
      const K = [-0.14 + dx, 0.86], A = [-0.52 + dx, 0.26];
      g.fillStyle = ink(pt); limb(g, [hip[0] + dx, 1.5], K, 0.42, 0.35); limb(g, K, A, 0.35, 0.3);
      g.fillStyle = ink(far ? P2.shade(C.shoe, -0.15) : C.shoe); g.save(); g.translate(A[0] + 0.3, 0.0); g.rotate(-0.32); blob(g, [[-0.46, 0.0], [0.0, 0.0], [0.03, 0.07], [-0.07, 0.17], [-0.44, 0.2]], 0.6); g.restore();
    }
  };
  // arms swing against the legs: the arm on the raised leg's side swings back
  const arm = (mode, far) => {
    const S = [0.02, 2.36], col = far ? C.poloDk : C.polo, sk = far ? C.skinDk : C.skin;
    g.fillStyle = ink(col);
    if (mode === 'stand') { limb(g, S, [0.07, 1.6], 0.27, 0.23, [0.1, 2.0]); g.fillStyle = ink(sk); ell(g, 0.08, 1.5, 0.12, 0.13); }
    else if (mode === 'fwd') { limb(g, S, [0.26, 2.0], 0.28, 0.26); limb(g, [0.26, 2.0], [0.56, 2.2], 0.26, 0.24); g.fillStyle = ink(sk); ell(g, 0.61, 2.24, 0.13, 0.13); }
    else { limb(g, S, [-0.38, 2.06], 0.28, 0.26); limb(g, [-0.38, 2.06], [-0.44, 1.76], 0.26, 0.24); g.fillStyle = ink(sk); ell(g, -0.45, 1.67, 0.12, 0.13); }
  };
  const lean = run ? -0.15 : 0;
  const upper = (fn) => { g.save(); g.translate(hip[0], hip[1]); g.rotate(lean); g.translate(-hip[0], -hip[1]); fn(); g.restore(); };
  // far side first
  upper(() => arm(!run ? 'stand' : s > 0 ? 'fwd' : 'back', true));
  leg(!run ? 'stand' : s < 0 ? 'raised' : 'planted', true);
  upper(() => bag(g, ink, [-0.45, 1.05], [-0.72, 3.02], { pocket: true, flip: -1, wide: 0.86 }));
  leg(!run ? 'stand' : s > 0 ? 'raised' : 'planted', false);
  upper(() => {
    // torso, vest (argyle on the front half, plain knit behind), hem, collar, strap, near arm, head
    g.fillStyle = ink(C.polo); blob(g, [[-0.31, 2.38], [-0.15, 2.48], [0.22, 2.58], [0.37, 2.4], [0.34, 1.5], [-0.31, 1.5]], 0.5);
    const vestPath = () => { g.beginPath(); g.moveTo(-0.31, 2.36); g.quadraticCurveTo(-0.05, 2.5, 0.08, 2.48); g.lineTo(0.35, 2.2); g.lineTo(0.36, 1.47); g.lineTo(-0.33, 1.47); g.lineTo(-0.32, 1.95); g.closePath(); };
    g.fillStyle = ink(C.vest); vestPath(); g.fill();
    argyle(g, ink, () => { vestPath(); g.clip(); g.beginPath(); g.rect(0.03, 1.4, 0.5, 1.3); }, { x0: 0, x1: 0.4, ox: 0.17 });
    g.strokeStyle = ink('rgba(120,140,190,0.35)', 'print'); for (let y = 1.7; y < 2.4; y += 0.09) stroke(g, [[-0.28, y], [0.0, y]], 0.012);
    g.strokeStyle = ink('rgba(14,20,40,0.55)', 'print'); stroke(g, [[0.03, 1.6], [0.03, 2.38]], 0.022);
    g.fillStyle = ink(C.vestTrim); blob(g, [[-0.34, 1.45], [0.37, 1.45], [0.37, 1.6], [-0.33, 1.6]], 0.3);
    g.fillStyle = ink(C.vestTrim); g.beginPath(); g.moveTo(0.06, 2.5); g.lineTo(0.31, 2.19); g.lineTo(0.31, 2.27); g.lineTo(0.12, 2.5); g.closePath(); g.fill();
    g.fillStyle = ink(C.skin); blob(g, [[-0.08, 2.45], [0.18, 2.45], [0.2, 2.72], [-0.08, 2.72]], 0.5);
    g.fillStyle = ink(C.polo); g.beginPath(); g.moveTo(-0.12, 2.48); g.lineTo(0.14, 2.62); g.lineTo(0.25, 2.42); g.lineTo(0.08, 2.5); g.closePath(); g.fill();
    g.fillStyle = ink(C.bagDk); limb(g, [0.22, 2.48], [-0.12, 1.66], 0.13, 0.13);
    g.fillStyle = ink(C.brass); blob(g, [[0.03, 2.0], [0.15, 2.04], [0.12, 2.13], [0.0, 2.09]], 0.4);
    arm(!run ? 'stand' : s > 0 ? 'back' : 'fwd', false);
    g.save(); g.translate(0.07, 2.62); g.scale(1.13, 1.13); g.translate(-0.07, -2.62); headSide(g, ink, 0.07, 3.0); g.restore();
  });
}

const VIEWS = { front: drawFront, back: drawBack, side: drawSide };

/** One cutout as [pts, paint] (outline in hero units, y up, feet on 0): for makeCard (it prints the cut edge itself).
 *  facing: 'left' mirrors the side view. */
export function golferPiece(view, posename, { facing = 'right' } = {}) {
  const fn = VIEWS[view], mirror = view === 'side' && facing === 'left' ? -1 : 1;
  // mirrored, we see his RIGHT side: the near leg is his right one, so his-left-raised is drawn as far-leg-raised
  const pn = mirror < 0 ? ({ runL: 'runR', runR: 'runL' })[posename] || posename : posename;
  const draw = (g, ink) => { g.save(); g.scale(mirror, 1); g.lineCap = 'round'; g.lineJoin = 'round'; fn(g, ink, pn); g.restore(); };
  const [pts, paint] = P2.drawnPiece(draw, { w: 3.0, h: 4.5, res: 110, simplify: 0.7, finish: false, name: `golfer ${view} ${posename} ${mirror < 0 ? 'left' : 'right'}` });
  return [pts, (P) => {
    paint(P);
    P.marks('dot', { color: '#2a1608', alpha: 0.07, size: 0.02, density: 0.35 });
    P.innerShade('#3a2010', { alpha: 0.16, blurPx: 6 });
  }];
}

/** One cutout printed flat: returns { canvas, box, pxPerUnit } (transparent outside the cut). */
export function golferCard(view, posename, { pxPerUnit = 120, facing = 'right', sheet = null, seed = 3 } = {}) {
  const [pts, paint] = golferPiece(view, posename, { facing });
  sheet = sheet || golferSheet();
  return P2.printCard(pts, { pxPerUnit, sheet, seed, tooth: 0.18, paint: (P) => { paint(P); P.rim({ width: 0.015 * HERO_H }); } });
}

/** the card stock: near-white with quiet fibre (a heavy mottle reads as stains on the clothes) */
export function golferSheet() { return P2.paperSheet({ size: 256, color: '#faf6ee', seed: 3, mottle: 0.03, grain: 0.025, tooth: 0.04, inclusions: 0.4 }); }

// =====================================================================================================================
// Riding and sitting: the golfer in his cart (front / side / back; parked and two driving frames) and seated on a
// dark-wood bistro chair (sit / eat), his bag leaning on the chair. Same units: hero height 3.6, ground y = 0.
// =====================================================================================================================
export const CART = {
  body: '#efe4c8', bodyDk: '#d8c9a6', trim: '#3d3d3a', tire: '#3a3230', hub: '#d8cfb8', seat: '#b58a5a', seatDk: '#93683f',
  roof: '#4f7d6e', stripe: '#f1e6cc', lamp: '#f3dd8a', tail: '#c2563a', floor: '#5d5650', dust: '#ece2c8',
  wood: '#5a3a24', woodLt: '#7a5233', woodDk: '#3f281a', steel: '#c9ced0', plate: '#f7f1e4', steak: '#7a3b22', steakLt: '#a65a35',
};
const K = CART;

// the upper body as on the walking cards (hip at y 1.5 in its own frame): polo, vest, collar, neck. No bag strap.
function torsoFront(g, ink) {
  g.fillStyle = ink(C.polo); blob(g, [[-0.5, 2.36], [-0.4, 2.56], [0.4, 2.56], [0.5, 2.36], [0.45, 1.5], [-0.45, 1.5]], 0.5);
  const vestPath = () => { g.beginPath(); g.moveTo(-0.44, 2.3); g.lineTo(-0.2, 2.5); g.lineTo(0, 2.14); g.lineTo(0.2, 2.5); g.lineTo(0.44, 2.3); g.quadraticCurveTo(0.38, 2.1, 0.45, 1.95); g.lineTo(0.47, 1.47); g.lineTo(-0.47, 1.47); g.lineTo(-0.45, 1.95); g.quadraticCurveTo(-0.38, 2.1, -0.44, 2.3); g.closePath(); };
  g.fillStyle = ink(C.vest); vestPath(); g.fill();
  argyle(g, ink, vestPath, { x0: -0.5, x1: 0.5, y0: 1.45, y1: 2.55, ox: 0 });
  g.fillStyle = ink(C.vestTrim); blob(g, [[-0.48, 1.45], [0.48, 1.45], [0.47, 1.6], [-0.47, 1.6]], 0.3);
  g.strokeStyle = ink('rgba(255,240,210,0.25)', 'print'); for (let x = -0.44; x < 0.45; x += 0.06) stroke(g, [[x, 1.48], [x, 1.57]], 0.014);
  g.fillStyle = ink(C.vestTrim); g.beginPath(); g.moveTo(-0.24, 2.5); g.lineTo(0, 2.08); g.lineTo(0.24, 2.5); g.lineTo(0.17, 2.5); g.lineTo(0, 2.2); g.lineTo(-0.17, 2.5); g.closePath(); g.fill();
  g.fillStyle = ink(C.skin); blob(g, [[-0.13, 2.45], [0.13, 2.45], [0.13, 2.7], [-0.13, 2.7]], 0.5);
  g.fillStyle = ink(C.polo); g.beginPath(); g.moveTo(-0.17, 2.6); g.lineTo(-0.02, 2.38); g.lineTo(-0.27, 2.45); g.closePath(); g.fill();
  g.fillStyle = ink(C.polo); g.beginPath(); g.moveTo(0.17, 2.6); g.lineTo(0.02, 2.38); g.lineTo(0.27, 2.45); g.closePath(); g.fill();
}
function torsoBack(g, ink) {
  g.fillStyle = ink(C.polo); blob(g, [[-0.5, 2.36], [-0.4, 2.56], [0.4, 2.56], [0.5, 2.36], [0.45, 1.5], [-0.45, 1.5]], 0.5);
  g.fillStyle = ink(C.vest); g.beginPath(); g.moveTo(-0.44, 2.32); g.quadraticCurveTo(0, 2.5, 0.44, 2.32); g.quadraticCurveTo(0.38, 2.1, 0.45, 1.95); g.lineTo(0.47, 1.47); g.lineTo(-0.47, 1.47); g.lineTo(-0.45, 1.95); g.quadraticCurveTo(-0.38, 2.1, -0.44, 2.32); g.closePath(); g.fill();
  g.strokeStyle = ink('rgba(120,140,190,0.35)', 'print'); for (let y = 1.7; y < 2.35; y += 0.09) stroke(g, [[-0.4, y], [0.4, y]], 0.012);
  g.fillStyle = ink(C.vestTrim); blob(g, [[-0.48, 1.45], [0.48, 1.45], [0.47, 1.6], [-0.47, 1.6]], 0.3);
  g.fillStyle = ink(C.skin); blob(g, [[-0.13, 2.45], [0.13, 2.45], [0.13, 2.7], [-0.13, 2.7]], 0.5);
  g.fillStyle = ink(C.polo); blob(g, [[-0.22, 2.5], [0.22, 2.5], [0.18, 2.62], [-0.18, 2.62]], 0.5);
}
function torsoSide(g, ink) {
  g.fillStyle = ink(C.polo); blob(g, [[-0.31, 2.38], [-0.15, 2.48], [0.22, 2.58], [0.37, 2.4], [0.34, 1.5], [-0.31, 1.5]], 0.5);
  const vestPath = () => { g.beginPath(); g.moveTo(-0.31, 2.36); g.quadraticCurveTo(-0.05, 2.5, 0.08, 2.48); g.lineTo(0.35, 2.2); g.lineTo(0.36, 1.47); g.lineTo(-0.33, 1.47); g.lineTo(-0.32, 1.95); g.closePath(); };
  g.fillStyle = ink(C.vest); vestPath(); g.fill();
  argyle(g, ink, () => { vestPath(); g.clip(); g.beginPath(); g.rect(0.03, 1.4, 0.5, 1.3); }, { x0: 0, x1: 0.4, ox: 0.17 });
  g.strokeStyle = ink('rgba(120,140,190,0.35)', 'print'); for (let y = 1.7; y < 2.4; y += 0.09) stroke(g, [[-0.28, y], [0.0, y]], 0.012);
  g.strokeStyle = ink('rgba(14,20,40,0.55)', 'print'); stroke(g, [[0.03, 1.6], [0.03, 2.38]], 0.022);
  g.fillStyle = ink(C.vestTrim); blob(g, [[-0.34, 1.45], [0.37, 1.45], [0.37, 1.6], [-0.33, 1.6]], 0.3);
  g.fillStyle = ink(C.vestTrim); g.beginPath(); g.moveTo(0.06, 2.5); g.lineTo(0.31, 2.19); g.lineTo(0.31, 2.27); g.lineTo(0.12, 2.5); g.closePath(); g.fill();
  g.fillStyle = ink(C.skin); blob(g, [[-0.08, 2.45], [0.18, 2.45], [0.2, 2.72], [-0.08, 2.72]], 0.5);
  g.fillStyle = ink(C.polo); g.beginPath(); g.moveTo(-0.12, 2.48); g.lineTo(0.14, 2.62); g.lineTo(0.25, 2.42); g.lineTo(0.08, 2.5); g.closePath(); g.fill();
}
const big = (g, cx, cy, fn) => { g.save(); g.translate(cx, cy); g.scale(1.13, 1.13); g.translate(-cx, -cy); fn(); g.restore(); };
const at = (g, x, y, fn) => { g.save(); g.translate(x, y); fn(); g.restore(); };
const rrect = (g, x, y, w, h, r) => blob(g, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
const ring = (g, x, y, rx, ry, w, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx + w / 2, ry + w / 2, rot, 0, PI * 2); g.ellipse(x, y, Math.max(0.01, rx - w / 2), Math.max(0.01, ry - w / 2), rot, 0, PI * 2, true); g.fill('evenodd'); };
/** a tyre seen side-on: tread, cream hub, five spokes turned by `spin` (the driving frames differ by half a spoke) */
function wheelSide(g, ink, x, y, r, spin, near = true) {
  g.fillStyle = ink(near ? K.tire : P2.shade(K.tire, -0.2)); ell(g, x, y, r, r);
  g.strokeStyle = ink('rgba(255,240,220,0.18)', 'print'); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + spin; stroke(g, [[x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86], [x + Math.cos(a) * r * 0.98, y + Math.sin(a) * r * 0.98]], 0.02); }
  g.fillStyle = ink(K.hub); ell(g, x, y, r * 0.44, r * 0.44);
  g.strokeStyle = ink('rgba(70,60,52,0.75)', 'print'); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + spin; stroke(g, [[x + Math.cos(a) * r * 0.1, y + Math.sin(a) * r * 0.1], [x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.4]], 0.035); }
  g.fillStyle = ink(K.trim, 'print'); ell(g, x, y, r * 0.09, r * 0.09);
}
/** a striped canopy roof: teal paper with cream stripes printed and a scalloped cream valance */
function roof(g, ink, x0, x1, y0, y1) {
  g.fillStyle = ink(K.roof); rrect(g, x0, y0, x1 - x0, y1 - y0, 0.5);
  g.fillStyle = ink(K.stripe, 'print'); for (let x = x0 + 0.14; x < x1 - 0.2; x += 0.56) g.fillRect(x, y0 + 0.08, 0.26, y1 - y0 - 0.12);
  g.fillStyle = ink(K.stripe); g.beginPath(); g.moveTo(x0 + 0.05, y0 + 0.06);
  const n = Math.max(3, Math.round((x1 - x0) / 0.28)); for (let i = 0; i < n; i++) { const a = x0 + 0.05 + (x1 - x0 - 0.1) * i / n, b = x0 + 0.05 + (x1 - x0 - 0.1) * (i + 1) / n; g.quadraticCurveTo((a + b) / 2, y0 - 0.14, b, y0 + 0.06); }
  g.lineTo(x1 - 0.05, y0 + 0.12); g.lineTo(x0 + 0.05, y0 + 0.12); g.closePath(); g.fill();
}
const SPIN = { park: 0, driveA: 0.3, driveB: 0.3 + PI / 5 };
/** dust kicked up behind the back wheel (driving frames only): a puff that changes shape between the frames */
function dust(g, ink, x, y, frame, dir = -1) {
  if (frame === 'park') return;
  const P = frame === 'driveA' ? [[0.0, 0.0, 0.2], [0.26, 0.12, 0.14], [0.46, 0.2, 0.08]] : [[0.02, 0.04, 0.16], [0.3, 0.06, 0.19], [0.58, 0.22, 0.12]];
  g.fillStyle = ink(K.dust); g.beginPath(); for (const [dx, dy, r] of P) { g.moveTo(x + dir * dx + r, y + dy); g.arc(x + dir * dx, y + dy, r, 0, PI * 2); } g.fill();
}

/** CART, SIDE, driving toward +x (we see the driver's side): roof on posts, bench seats back to back (a rear-facing
 *  seat behind for the family), the bag standing in its holder at the back, him at the wheel */
function cartSide(g, ink, frame, part) {
  const who = frame !== 'empty';   // 'empty': parked, nobody at the wheel
  const spin = SPIN[frame] || 0, T = [-0.4, -0.02];
  if (part === 'roof') {   // the canopy and its two near posts: a card of its own (an open U), so the cab stays see-through
    g.fillStyle = ink(K.trim); rrect(g, -2.3, 0.92, 0.12, 3.1, 0.4); limb(g, [1.08, 1.2], [0.8, 3.95], 0.11, 0.11);
    roof(g, ink, -2.62, 1.12, 3.86, 4.18); return;
  }
  // far side: the bag in its holder
  bag(g, ink, [-1.98, 1.25], [-2.12, 2.95], { pocket: true, flip: -1, wide: 0.86 });
  // seats: the back-to-back backrest, the rear (facing back) cushion, the front cushion
  g.fillStyle = ink(K.seatDk); blob(g, [[-1.22, 1.15], [-0.74, 1.15], [-0.86, 2.42], [-1.18, 2.42]], 0.5);
  g.fillStyle = ink(K.seat); blob(g, [[-2.45, 1.1], [-1.2, 1.1], [-1.2, 1.38], [-2.45, 1.38]], 0.4);
  g.strokeStyle = ink('rgba(255,236,200,0.5)', 'print'); g.setLineDash([0.04, 0.03]); stroke(g, [[-2.35, 1.3], [-1.3, 1.3]], 0.014); g.setLineDash([]);
  // him: far arm and leg first (darker), then the cushion under him, the wheel, and his near side
  if (who) at(g, T[0], T[1], () => {
    g.fillStyle = ink(C.poloDk); limb(g, [0.05, 2.34], [0.42, 2.0], 0.27, 0.25); limb(g, [0.42, 2.0], [0.8, 2.06], 0.25, 0.23); g.fillStyle = ink(C.skinDk); ell(g, 0.84, 2.07, 0.12, 0.12);
    g.fillStyle = ink(C.pantsFar); limb(g, [0.07, 1.5], [0.82, 1.6], 0.42, 0.36); limb(g, [0.82, 1.6], [0.92, 1.06], 0.35, 0.3);
    g.fillStyle = ink(P2.shade(C.shoe, -0.15)); blob(g, [[0.78, 0.98], [1.26, 0.98], [1.28, 1.06], [1.17, 1.16], [0.8, 1.2]], 0.6);
  });
  g.fillStyle = ink(K.floor); blob(g, [[0.3, 0.96], [0.9, 0.96], [0.98, 1.42], [0.5, 2.0], [0.36, 1.7]], 0.4);   // the dash panel in the footwell
  g.fillStyle = ink(K.seat); blob(g, [[-0.98, 1.1], [0.32, 1.1], [0.34, 1.42], [-0.98, 1.42]], 0.4);
  g.strokeStyle = ink('rgba(255,236,200,0.5)', 'print'); g.setLineDash([0.04, 0.03]); stroke(g, [[-0.9, 1.33], [0.25, 1.33]], 0.014); g.setLineDash([]);
  g.fillStyle = ink(K.trim); limb(g, [0.95, 1.38], [0.47, 2.0], 0.08, 0.07);
  if (who) at(g, T[0], T[1], () => {
    g.fillStyle = ink(C.pants); limb(g, [0.0, 1.5], [0.76, 1.58], 0.42, 0.36); limb(g, [0.76, 1.58], [0.85, 1.04], 0.35, 0.3);
    g.fillStyle = ink(P2.shade(C.pants, 0.12)); ell(g, 0.77, 1.6, 0.17, 0.15);
    g.fillStyle = ink(C.shoe); blob(g, [[0.7, 0.96], [1.2, 0.96], [1.22, 1.04], [1.11, 1.14], [0.72, 1.18]], 0.6);
    torsoSide(g, ink);
    big(g, 0.07, 2.62, () => headSide(g, ink, 0.07, 3.0));
  });
  g.fillStyle = ink(K.trim); ring(g, 0.44, 2.03, 0.075, 0.26, 0.07, -0.42);   // the wheel, nearly edge-on
  if (who) at(g, T[0], T[1], () => {
    g.fillStyle = ink(C.polo); limb(g, [0.02, 2.36], [0.36, 1.98], 0.28, 0.26); limb(g, [0.36, 1.98], [0.78, 2.02], 0.26, 0.24); g.fillStyle = ink(C.skin); ell(g, 0.83, 2.03, 0.13, 0.13);
  });
  // the body: floor, side panel, the hood up to the dash, footrest at the back, lamps
  g.fillStyle = ink(K.floor); rrect(g, -2.5, 0.86, 3.4, 0.16, 0.4);
  g.fillStyle = ink(K.body); blob(g, [[-2.62, 0.5], [2.5, 0.5], [2.58, 0.86], [2.38, 1.16], [1.6, 1.42], [0.86, 1.46], [0.74, 1.0], [-2.62, 0.96]], 0.35);
  g.fillStyle = ink(K.bodyDk, 'print'); g.fillRect(-2.55, 0.62, 5.0, 0.07);
  g.fillStyle = ink(K.trim); rrect(g, -3.02, 0.56, 0.5, 0.13, 0.4); limb(g, [-2.6, 0.62], [-2.8, 0.62], 0.08, 0.08);
  g.fillStyle = ink(K.trim); rrect(g, 2.42, 0.48, 0.24, 0.2, 0.4);
  g.fillStyle = ink(K.lamp, 'print'); ell(g, 2.4, 0.98, 0.1, 0.12);
  g.fillStyle = ink(K.tail, 'print'); ell(g, -2.56, 0.78, 0.05, 0.09);
  // wheels, dust
  wheelSide(g, ink, -1.72, 0.46, 0.46, spin); wheelSide(g, ink, 1.66, 0.46, 0.46, spin * 1.04);
  dust(g, ink, -2.24, 0.22, frame);
}

/** CART, FRONT, coming toward us: him on the driver's side (our right), the empty passenger seat, his clubs above
 *  the seat back, the hood with its lamps over his knees, the two front wheels */
function cartFront(g, ink, frame, part) {
  const who = frame !== 'empty';   // 'empty': parked, nobody at the wheel
  const bob = frame === 'driveB' ? 0.03 : 0, X = 0.5;
  if (part === 'roof') { g.fillStyle = ink(K.trim); rrect(g, -1.16, 1.0, 0.11, 3.0, 0.4); rrect(g, 1.05, 1.0, 0.11, 3.0, 0.4); roof(g, ink, -1.3, 1.3, 3.86, 4.18); return; }
  bag(g, ink, [-0.62, 1.5], [-0.8, 3.1], { pocket: false });
  g.fillStyle = ink(K.seatDk); rrect(g, -1.06, 1.3, 2.12, 1.14, 0.45);
  g.strokeStyle = ink('rgba(255,236,200,0.45)', 'print'); g.setLineDash([0.04, 0.03]); stroke(g, [[0, 1.4], [0, 2.34]], 0.014); g.setLineDash([]);
  g.fillStyle = ink(K.seat); rrect(g, -1.04, 1.18, 1.0, 0.3, 0.4);
  if (who) at(g, X, bob, () => {
    // arms reach forward behind the wheel; thighs come toward us, knees up
    g.fillStyle = ink(C.poloDk); for (const s of [-1, 1]) { limb(g, [s * 0.46, 2.38], [s * 0.6, 2.02], 0.27, 0.25); }
    g.fillStyle = ink(C.pants); blob(g, [[-0.45, 1.22], [0.45, 1.22], [0.46, 1.56], [-0.46, 1.56]], 0.5);
    g.fillStyle = ink(P2.shade(C.pants, 0.14)); ell(g, -0.23, 1.3, 0.2, 0.17); ell(g, 0.23, 1.3, 0.2, 0.17);
    torsoFront(g, ink);
    big(g, 0, 2.62, () => headFront(g, ink, 0, 3.0));
  });
  g.fillStyle = ink(K.trim); limb(g, [X, 1.25], [X, 1.92], 0.08, 0.08); ring(g, X, 1.98 + bob, 0.36, 0.12, 0.07);
  if (who) at(g, X, bob, () => {
    g.fillStyle = ink(C.polo); for (const s of [-1, 1]) limb(g, [s * 0.6, 2.02], [s * 0.3, 1.98], 0.25, 0.23);
    g.fillStyle = ink(C.skin); ell(g, -0.28, 1.98, 0.13, 0.12); ell(g, 0.28, 1.98, 0.13, 0.12);
  });
  // wheels peek out under the body; the hood, bumper, lamps
  for (const s of [-1, 1]) { g.fillStyle = ink(K.tire); rrect(g, s * 1.02 - 0.17, 0, 0.34, 0.86, 0.5); g.strokeStyle = ink('rgba(255,240,220,0.2)', 'print'); for (let y = 0.12; y < 0.8; y += 0.12) stroke(g, [[s * 1.02 - 0.12, y + (frame === 'driveB' ? 0.06 : 0)], [s * 1.02 + 0.12, y + (frame === 'driveB' ? 0.06 : 0)]], 0.02); }
  g.fillStyle = ink(K.body); blob(g, [[-1.2, 0.36], [1.2, 0.36], [1.22, 0.98], [1.0, 1.3], [-1.0, 1.3], [-1.22, 0.98]], 0.45);
  g.fillStyle = ink(K.bodyDk); blob(g, [[-0.7, 1.02], [0.7, 1.02], [0.6, 1.26], [-0.6, 1.26]], 0.5);
  g.fillStyle = ink(K.trim); rrect(g, -1.24, 0.24, 2.48, 0.18, 0.5);
  g.fillStyle = ink(K.lamp); ell(g, -0.72, 0.78, 0.14, 0.12); ell(g, 0.72, 0.78, 0.14, 0.12);
  g.fillStyle = ink('rgba(255,252,230,0.9)', 'print'); ell(g, -0.75, 0.81, 0.05, 0.04); ell(g, 0.69, 0.81, 0.05, 0.04);
  g.fillStyle = ink(K.roof, 'print'); ell(g, 0, 0.72, 0.12, 0.08);
  if (frame !== 'park') { g.fillStyle = ink(K.dust); g.beginPath(); for (const [x, y, r] of frame === 'driveA' ? [[-1.24, 0.17, 0.16], [1.26, 0.14, 0.13]] : [[-1.28, 0.13, 0.12], [1.24, 0.18, 0.17]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, PI * 2); } g.fill(); }
}

/** CART, BACK, driving away: the rear-facing back seat and footrest (the family's seat), his back and cap over the
 *  seat back on our left, the bag in its holder on our right, tail lamps */
function cartBack(g, ink, frame, part) {
  const who = frame !== 'empty';   // 'empty': parked, nobody at the wheel
  const bob = frame === 'driveB' ? 0.03 : 0, X = -0.5;
  if (part === 'roof') { g.fillStyle = ink(K.trim); rrect(g, -1.16, 1.0, 0.11, 3.0, 0.4); rrect(g, 1.05, 1.0, 0.11, 3.0, 0.4); roof(g, ink, -1.3, 1.3, 3.86, 4.18); return; }
  if (who) at(g, X, bob - 0.02, () => {
    g.fillStyle = ink(C.poloDk); for (const s of [-1, 1]) { limb(g, [s * 0.46, 2.4], [s * 0.62, 2.04], 0.27, 0.25); }
    torsoBack(g, ink);
    big(g, 0, 2.62, () => headBack(g, ink, 0, 3.0));
  });
  // the seat back (his half hides his lower back), the rear cushion facing us, the bag on the passenger side
  g.fillStyle = ink(K.seatDk); rrect(g, -1.06, 1.3, 2.12, 0.98, 0.45);
  g.strokeStyle = ink('rgba(255,236,200,0.45)', 'print'); g.setLineDash([0.04, 0.03]); stroke(g, [[0, 1.4], [0, 2.18]], 0.014); g.setLineDash([]);
  bag(g, ink, [0.66, 1.18], [0.8, 2.98], { pocket: true });
  g.fillStyle = ink(K.seat); rrect(g, -1.04, 1.06, 2.08, 0.32, 0.4);
  // body, footrest, wheels, tail lamps, roof
  for (const s of [-1, 1]) { g.fillStyle = ink(K.tire); rrect(g, s * 1.04 - 0.18, 0, 0.36, 0.88, 0.5); g.strokeStyle = ink('rgba(255,240,220,0.2)', 'print'); for (let y = 0.12; y < 0.8; y += 0.12) stroke(g, [[s * 1.04 - 0.13, y + (frame === 'driveB' ? 0.06 : 0)], [s * 1.04 + 0.13, y + (frame === 'driveB' ? 0.06 : 0)]], 0.02); }
  g.fillStyle = ink(K.body); blob(g, [[-1.2, 0.4], [1.2, 0.4], [1.22, 1.06], [-1.22, 1.06]], 0.4);
  g.fillStyle = ink(K.floor); rrect(g, -1.0, 0.36, 2.0, 0.16, 0.4);
  g.fillStyle = ink(K.trim); rrect(g, -1.1, 0.24, 2.2, 0.16, 0.5);
  g.fillStyle = ink(K.tail); rrect(g, -1.14, 0.78, 0.2, 0.16, 0.5); rrect(g, 0.94, 0.78, 0.2, 0.16, 0.5);
  if (frame !== 'park') { g.fillStyle = ink(K.dust); g.beginPath(); for (const [x, y, r] of frame === 'driveA' ? [[-1.05, 0.21, 0.2], [-0.78, 0.26, 0.12], [1.06, 0.17, 0.16]] : [[-1.08, 0.16, 0.15], [1.02, 0.22, 0.21], [0.74, 0.28, 0.12]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, PI * 2); } g.fill(); }
}

// ---------- seated on a bistro chair: sit (hands resting on the table edge) and eat (fork up, knife down) ----------
function chairBack(g, ink, x0, x1, y0, y1, slats = 3) {   // a chair back seen square on: posts, top rail, slats
  g.fillStyle = ink(K.wood); rrect(g, x0, y0, 0.12, y1 - y0, 0.4); rrect(g, x1 - 0.12, y0, 0.12, y1 - y0, 0.4);
  g.fillStyle = ink(K.woodLt); rrect(g, x0 - 0.04, y1 - 0.2, x1 - x0 + 0.08, 0.22, 0.5);
  g.fillStyle = ink(K.wood); for (let i = 1; i <= slats; i++) { const x = x0 + (x1 - x0) * i / (slats + 1); rrect(g, x - 0.04, y0 + 0.1, 0.08, y1 - y0 - 0.25, 0.4); }
}
function fork(g, ink, x, y, ang) {   // a fork with a bite of steak on it
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = ink(K.steel); limb(g, [0, -0.02], [0, 0.32], 0.035, 0.03); rrect(g, -0.06, 0.3, 0.12, 0.08, 0.3);
  g.fillStyle = ink(K.steel); for (const dx of [-0.045, -0.015, 0.015, 0.045]) rrect(g, dx - 0.01, 0.36, 0.02, 0.1, 0.3);
  g.fillStyle = ink(K.steak); blob(g, [[-0.09, 0.38], [0.09, 0.37], [0.1, 0.48], [-0.08, 0.5]], 0.6);
  g.fillStyle = ink(K.steakLt, 'print'); g.fillRect(-0.06, 0.43, 0.12, 0.02);
  g.restore();
}
function knife(g, ink, x, y, ang) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = ink(K.woodDk); rrect(g, -0.03, -0.12, 0.06, 0.16, 0.4);
  g.fillStyle = ink(K.steel); blob(g, [[-0.025, 0.04], [0.03, 0.04], [0.035, 0.3], [-0.02, 0.34]], 0.4);
  g.restore();
}
function seatFront(g, ink, pose) {
  const T = [0, -0.18], eat = pose === 'eat';
  bag(g, ink, [0.8, 0.02], [0.98, 1.95], { pocket: true });
  chairBack(g, ink, -0.58, 0.58, 1.1, 2.5);
  at(g, T[0], T[1], () => {
    g.fillStyle = ink(C.poloDk); for (const s of [-1, 1]) limb(g, [s * 0.46, 2.38], [s * 0.6, 1.98], 0.27, 0.25);
    torsoFront(g, ink);
    big(g, 0, 2.62, () => headFront(g, ink, 0, 3.0));
  });
  // seat, legs, shins down to the floor, shoes
  g.fillStyle = ink(K.woodLt); rrect(g, -0.62, 1.0, 1.24, 0.2, 0.5);
  g.fillStyle = ink(K.wood); rrect(g, -0.58, 0, 0.11, 1.02, 0.4); rrect(g, 0.47, 0, 0.11, 1.02, 0.4);
  g.fillStyle = ink(C.pants); blob(g, [[-0.46, 1.0], [0.46, 1.0], [0.47, 1.34], [-0.47, 1.34]], 0.5);
  g.fillStyle = ink(P2.shade(C.pants, 0.14)); ell(g, -0.23, 1.12, 0.2, 0.16); ell(g, 0.23, 1.12, 0.2, 0.16);
  for (const s of [-1, 1]) {
    g.fillStyle = ink(C.pantsDk); limb(g, [s * 0.24, 1.08], [s * 0.26, 0.24], 0.34, 0.3);
    g.fillStyle = ink(C.shoe); blob(g, [[s * 0.27 - 0.2, 0], [s * 0.27 + 0.2, 0], [s * 0.27 + 0.2, 0.12], [s * 0.27 + 0.1, 0.22], [s * 0.27 - 0.1, 0.22], [s * 0.27 - 0.2, 0.12]], 0.7);
    g.fillStyle = ink(C.shoeLt); ell(g, s * 0.27, 0.15, 0.09, 0.05);
  }
  // forearms forward onto the table edge (y ~1.6); eating: his right hand (our left) lifts the fork to his mouth
  at(g, T[0], T[1], () => {
    if (eat) {
      g.fillStyle = ink(C.polo); limb(g, [-0.6, 1.98], [-0.3, 2.4], 0.25, 0.22); g.fillStyle = ink(C.skin); ell(g, -0.26, 2.44, 0.12, 0.12);
      fork(g, ink, -0.24, 2.48, -0.5);
      g.fillStyle = ink(C.polo); limb(g, [0.6, 1.98], [0.36, 1.82], 0.25, 0.23); g.fillStyle = ink(C.skin); ell(g, 0.32, 1.8, 0.13, 0.12);
      knife(g, ink, 0.32, 1.8, -0.5);
    } else {
      g.fillStyle = ink(C.polo); for (const s of [-1, 1]) limb(g, [s * 0.6, 1.98], [s * 0.3, 1.84], 0.25, 0.23);
      g.fillStyle = ink(C.skin); ell(g, -0.24, 1.82, 0.13, 0.12); ell(g, 0.24, 1.82, 0.13, 0.12);
    }
  });
}
function seatSide(g, ink, pose) {
  const T = [-0.2, -0.18], eat = pose === 'eat';
  // far: the bag leaning on the chair back, the chair's far back post, his far arm
  bag(g, ink, [-0.95, 0.1], [-0.7, 1.98], { pocket: true, flip: -1, wide: 0.86 });
  g.fillStyle = ink(K.woodDk); limb(g, [-0.5, 0.06], [-0.62, 2.45], 0.12, 0.11);
  at(g, T[0], T[1], () => { g.fillStyle = ink(C.poloDk); limb(g, [0.05, 2.34], [0.3, 1.98], 0.27, 0.25); limb(g, [0.3, 1.98], [0.72, 1.86], 0.25, 0.23); g.fillStyle = ink(C.skinDk); ell(g, 0.76, 1.86, 0.12, 0.12); });
  // chair seat and legs, his legs (far darker), torso, head
  g.fillStyle = ink(K.wood); limb(g, [-0.5, 0.06], [-0.5, 1.05], 0.11, 0.11); limb(g, [0.3, 0.06], [0.3, 1.05], 0.11, 0.11);
  g.fillStyle = ink(K.woodLt); rrect(g, -0.62, 0.98, 1.02, 0.17, 0.5);
  at(g, T[0], T[1], () => {
    g.fillStyle = ink(C.pantsFar); limb(g, [0.07, 1.5], [0.78, 1.42], 0.42, 0.36); limb(g, [0.78, 1.42], [0.82, 0.42], 0.35, 0.3);
    g.fillStyle = ink(P2.shade(C.shoe, -0.15)); blob(g, [[0.66, 0.18], [1.16, 0.18], [1.19, 0.25], [1.08, 0.35], [0.68, 0.38]], 0.6);
    g.fillStyle = ink(C.pants); limb(g, [0.0, 1.5], [0.72, 1.4], 0.42, 0.36); limb(g, [0.72, 1.4], [0.75, 0.42], 0.35, 0.3);
    g.fillStyle = ink(P2.shade(C.pants, 0.12)); ell(g, 0.73, 1.42, 0.17, 0.15);
    g.fillStyle = ink(C.shoe); blob(g, [[0.58, 0.18], [1.08, 0.18], [1.1, 0.25], [1.0, 0.35], [0.6, 0.38]], 0.6);
    torsoSide(g, ink);
    big(g, 0.07, 2.62, () => headSide(g, ink, 0.07, 3.0));
  });
  // the chair's near back post and top rail (behind his back), then his near arm
  g.fillStyle = ink(K.wood); limb(g, [-0.56, 0.98], [-0.66, 2.45], 0.12, 0.11);
  g.fillStyle = ink(K.woodLt); limb(g, [-0.7, 2.36], [-0.6, 2.36], 0.2, 0.2);
  at(g, T[0], T[1], () => {
    g.fillStyle = ink(C.polo);
    if (eat) { limb(g, [0.02, 2.36], [0.2, 1.95], 0.28, 0.26); limb(g, [0.2, 1.95], [0.46, 2.36], 0.26, 0.23); g.fillStyle = ink(C.skin); ell(g, 0.5, 2.42, 0.12, 0.12); fork(g, ink, 0.52, 2.46, 0.35); }
    else { limb(g, [0.02, 2.36], [0.24, 1.98], 0.28, 0.26); limb(g, [0.24, 1.98], [0.68, 1.84], 0.26, 0.24); g.fillStyle = ink(C.skin); ell(g, 0.72, 1.84, 0.13, 0.12); }
  });
}
function seatBack(g, ink, pose) {
  const T = [0, -0.18], eat = pose === 'eat';
  bag(g, ink, [-0.8, 0.02], [-0.98, 1.95], { pocket: true });
  at(g, T[0], T[1], () => {
    // shoulders and arms reaching forward; eating, his right elbow (our right) lifts out to the side
    g.fillStyle = ink(C.poloDk); limb(g, [-0.46, 2.4], [-0.62, 2.02], 0.27, 0.25);
    if (eat) { limb(g, [0.46, 2.4], [0.72, 2.12], 0.27, 0.25); limb(g, [0.72, 2.12], [0.52, 2.32], 0.25, 0.22); } else limb(g, [0.46, 2.4], [0.62, 2.02], 0.27, 0.25);
    torsoBack(g, ink);
    big(g, 0, 2.62, () => headBack(g, ink, 0, 3.0));
  });
  g.fillStyle = ink(K.wood); rrect(g, -0.58, 0, 0.11, 1.02, 0.4); rrect(g, 0.47, 0, 0.11, 1.02, 0.4);
  g.fillStyle = ink(K.woodLt); rrect(g, -0.62, 1.0, 1.24, 0.2, 0.5);
  chairBack(g, ink, -0.58, 0.58, 1.12, 2.45);
}

const RIDE = { cart: { front: cartFront, side: cartSide, back: cartBack }, seat: { front: seatFront, side: seatSide, back: seatBack } };
/** The cart with him at the wheel (set 'cart'; poses park / driveA / driveB; part 'body' or 'roof': the canopy and
 *  its posts are their own card so the cab stays open) or him seated on a chair (set 'seat'; poses sit / eat), as
 *  [pts, paint]. facing 'left' mirrors the side view. */
export function ridePiece(set, view, posename, { facing = 'right', part = 'body' } = {}) {
  const fn = RIDE[set][view], mirror = view === 'side' && facing === 'left' ? -1 : 1;
  const w = set === 'cart' ? (view === 'side' ? 6.4 : 3.2) : view === 'side' ? 4.2 : 3.6, h = 4.4;
  const draw = (g, ink) => { g.save(); g.scale(mirror, 1); g.lineCap = 'round'; g.lineJoin = 'round'; fn(g, ink, posename, part); g.restore(); };
  const [pts, paint] = P2.drawnPiece(draw, { w, h, res: 100, simplify: 0.7, finish: false, name: `golfer ${set} ${view} ${posename} ${part} ${mirror < 0 ? 'left' : 'right'}` });
  return [pts, (P) => { paint(P); P.marks('dot', { color: '#2a1608', alpha: 0.07, size: 0.02, density: 0.35 }); P.innerShade('#3a2010', { alpha: 0.16, blurPx: 6 }); }];
}
/** the parts of a ride card set, back to front: the cart has its body and then its roof */
export const rideParts = (set) => (set === 'cart' ? ['body', 'roof'] : ['body']);
export function rideCard(set, view, posename, { pxPerUnit = 110, facing = 'right', sheet = null, seed = 3, part = 'body' } = {}) {
  const [pts, paint] = ridePiece(set, view, posename, { facing, part });
  sheet = sheet || golferSheet();
  return P2.printCard(pts, { pxPerUnit, sheet, seed, tooth: 0.18, paint: (P) => { paint(P); P.rim({ width: 0.015 * HERO_H }); } });
}

// shared drawing helpers for the family cutouts (family-art.js)
export const SHAPES = { ell, blob, limb, stroke, big, at, rrect };
