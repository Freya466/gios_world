// buildings-art.js — the three places off the course as paper cutouts, in the golfer's style (golfer-art.js):
//  * the family's modern home (cream marble floors, white and brown leather, dark wood, a marble kitchen, 3 bedrooms)
//  * Bistro 9 (light oak floor, patterned tiles, crystal lanterns, red cloths on wood tables, green leather booths)
//  * Mr.Tree's Studio, a gym (rubber floor, treadmills, a weight rack, yoga mats with an instructor)
// Units as his: y up, a prop standing on y = 0, x = 0 its centre line; he is 3.6 tall. Every prop faces the open
// front of its building (the camera side). PLANS says where everything stands: x across the front (0 = the left
// corner), z into the building from the front wall (0) to the back wall (d).
import * as P2 from './lib/paperkit-2d.js';
import { SHAPES, golferSheet } from './golfer-art.js';
import { steakOnPlate } from './family-art.js';
const { ell, blob, limb, stroke, at, rrect } = SHAPES;
const PI = Math.PI;

// ---------- small helpers ----------
const rect = (g, x, y, w, h) => { g.beginPath(); g.rect(x, y, w, h); g.fill(); };
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** text in shape units (y up), printed flat */
function text(g, ink, s, x, y, size, color, { align = 'center', weight = 'bold', italic = false, font = 'Georgia, serif', track = 0, outline = null } = {}) {
  g.save(); g.fillStyle = ink(color, 'print'); g.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle';
  g.translate(x, y); g.scale(1, -1); if (track && g.letterSpacing !== undefined) g.letterSpacing = `${track}px`;
  if (outline) { g.strokeStyle = ink(outline, 'print'); g.lineWidth = size * 0.14; g.lineJoin = 'round'; g.strokeText(s, 0, 0); g.fillStyle = ink(color, 'print'); }
  g.fillText(s, 0, 0); g.restore();
}
/** marble veins: soft wandering lines across a region, printed */
function veins(g, ink, x0, y0, x1, y1, { seed = 1, n = 6, color = 'rgba(150,140,128,0.42)', w = 0.025 } = {}) {
  const r = rng(seed); g.strokeStyle = ink(color, 'print'); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), a = r() * PI * 2; g.lineWidth = w * (0.5 + r()); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * (x1 - x0) * 0.06; y += Math.sin(a) * (y1 - y0) * 0.06; g.lineTo(Math.max(x0, Math.min(x1, x)), Math.max(y0, Math.min(y1, y))); }
    g.stroke();
  }
}
const glowGrad = (g, x, y, r, c0, c1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };

// ---------- the palette ----------
export const B = {
  // home
  render: '#efe4cf', renderDk: '#ddd0b6', plinth: '#cbc1ae', clad: '#9a6a43', cladDk: '#83573a', frame: '#3a3633', fascia: '#f7f2e8',
  glass: '#f3d9a0', glassDk: '#e4bd78', sky: '#c9d6d2', walnut: '#6a4228', brass: '#c9a24a', brassLt: '#e6c870', concrete: '#bdb6a8', leaf: '#6f8f4a', leafDk: '#557336', leafLt: '#8aa65e',
  marble: '#efe8da', marbleDk: '#e0d7c6', leatherW: '#f6f3ec', leatherWDk: '#e3ddd1', leatherWDp: '#d2cabb', leatherB: '#8a5232', leatherBLt: '#a86a42', leatherBDk: '#6a3a20',
  darkWood: '#4a2f1e', darkWoodLt: '#5f3d27', darkWoodDk: '#36210f', oak: '#b88a5c', oakLt: '#cfa274', cabinet: '#f3eee5', cabinetDk: '#e2dbcf', wallIn: '#f4efe6', wallInDk: '#e6dfd2',
  linen: '#efe6d2', linenLt: '#f8f3e8', caramel: '#b9874f', navy: '#2e3f5e', blush: '#d6ad9c', screen: '#1c1c1f',
  // bistro
  stone: '#e6d9bf', stoneDk: '#d3c4a6', green: '#2f4b3c', greenDk: '#22382c', greenLt: '#3f604d', gold: '#d6b25a', oxblood: '#8c2f2a', cream: '#f2e8d4',
  cloth: '#b2302b', clothDk: '#8e2420', clothLt: '#c8443b', tableWood: '#8a5a36', chairWood: '#3e2416', chairWoodLt: '#56331f', cane: '#cfae72', booth: '#3d5a45', boothLt: '#4c6b55', boothDk: '#2d4434',
  tileA: '#efe6d2', tileB: '#2c3e5c', tileC: '#b5583a', tileD: '#c99a3a', crystal: '#eef3f5', terracotta: '#b8643e',
  // gym
  char: '#3a3d42', charLt: '#4a4e55', charDk: '#2c2f33', teal: '#2f8f8a', tealLt: '#43a8a2', tealDk: '#236e6a', steel: '#b8bfc4', steelDk: '#8e969c', rubber: '#2e3033', black: '#232427',
  coral: '#e07a5f', mustard: '#e0b44a', lavender: '#a99bc8', sage: '#8fb08a', sky2: '#7fb0cf', gymGlass: '#a3bcc1',
};

// =====================================================================================================================
// THE HOME
// =====================================================================================================================
function sofa(g, ink) {   // a long white leather sofa, square arms, three seat and three back cushions, dark legs
  g.fillStyle = ink(B.darkWood); for (const x of [-2.6, -1.2, 1.1, 2.48]) rrect(g, x, 0, 0.12, 0.34, 0.3);
  g.fillStyle = ink(B.leatherWDp); rrect(g, -2.62, 1.0, 5.24, 1.22, 0.25);                 // the back frame
  g.fillStyle = ink(B.leatherWDk); for (const k of [-1, 0, 1]) rrect(g, k * 1.62 - 0.79, 1.12, 1.58, 1.0, 0.45);  // back cushions
  g.strokeStyle = ink('rgba(150,140,125,0.5)', 'print'); for (const k of [-1, 0, 1]) stroke(g, [[k * 1.62 - 0.6, 1.95], [k * 1.62 + 0.6, 1.95]], 0.016);
  g.fillStyle = ink(B.leatherWDk); rrect(g, -2.6, 0.26, 5.2, 0.82, 0.25);                  // the base
  g.fillStyle = ink(B.leatherW); for (const k of [-1, 0, 1]) rrect(g, k * 1.62 - 0.8, 0.86, 1.6, 0.36, 0.6);   // seat cushions
  g.strokeStyle = ink('rgba(150,140,125,0.55)', 'print'); g.setLineDash([0.06, 0.05]); for (const k of [-1, 0, 1]) stroke(g, [[k * 1.62 - 0.7, 0.95], [k * 1.62 + 0.7, 0.95]], 0.014); g.setLineDash([]);
  for (const s of [-1, 1]) {   // square arms, a little lighter on the lit side
    g.fillStyle = ink(s < 0 ? B.leatherW : B.leatherWDk); rrect(g, s * 2.9 - (s < 0 ? 0 : 0.6), 0.26, 0.6, 1.36, 0.3);
    g.fillStyle = ink(B.linenLt, 'print'); rect(g, s * 2.9 - (s < 0 ? -0.08 : 0.52), 1.5, 0.44, 0.05);
  }
  // cushions: caramel leather and a navy knit
  g.fillStyle = ink(B.leatherBLt); blob(g, [[-2.25, 1.1], [-1.5, 1.08], [-1.4, 1.82], [-2.2, 1.9]], 0.6);
  g.fillStyle = ink(B.navy); blob(g, [[1.5, 1.1], [2.3, 1.08], [2.24, 1.86], [1.44, 1.8]], 0.6);
  g.strokeStyle = ink('rgba(255,255,255,0.2)', 'print'); for (let k = 0; k < 4; k++) stroke(g, [[1.56, 1.24 + k * 0.15], [2.18, 1.22 + k * 0.15]], 0.014);
}
function armchair(g, ink) {   // a brown leather armchair, buttoned back, rolled arms, wood legs
  g.fillStyle = ink(B.darkWood); for (const x of [-1.0, 0.88]) rrect(g, x, 0, 0.12, 0.36, 0.3);
  g.fillStyle = ink(B.leatherBDk); rrect(g, -0.95, 0.9, 1.9, 1.5, 0.35);
  g.fillStyle = ink(B.leatherB); rrect(g, -0.82, 1.0, 1.64, 1.3, 0.35);
  g.fillStyle = ink('rgba(50,25,10,0.55)', 'print'); for (const [x, y] of [[-0.45, 1.9], [0, 1.9], [0.45, 1.9], [-0.22, 1.55], [0.22, 1.55]]) ell(g, x, y, 0.035, 0.035);
  g.strokeStyle = ink('rgba(50,25,10,0.3)', 'print'); stroke(g, [[-0.45, 1.9], [0, 1.55], [0.45, 1.9]], 0.012); stroke(g, [[-0.22, 1.55], [0, 1.9], [0.22, 1.55]], 0.012);
  g.fillStyle = ink(B.leatherBDk); rrect(g, -0.95, 0.3, 1.9, 0.68, 0.3);
  g.fillStyle = ink(B.leatherBLt); rrect(g, -0.75, 0.82, 1.5, 0.32, 0.6);
  for (const s of [-1, 1]) { g.fillStyle = ink(s < 0 ? B.leatherBLt : B.leatherB); rrect(g, s * 1.15 - (s < 0 ? 0 : 0.42), 0.3, 0.42, 1.22, 0.3); g.fillStyle = ink(s < 0 ? '#bb7a4c' : B.leatherBLt); ell(g, s * 0.94, 1.5, 0.24, 0.13); }
}
function tvFront(g, ink) {   // a big TV on a low slatted walnut console; the screen shows the golf
  g.fillStyle = ink(B.brass); for (const x of [-2.4, 2.32]) rrect(g, x, 0, 0.08, 0.3, 0.3);
  g.fillStyle = ink(B.walnut); rrect(g, -2.6, 0.26, 5.2, 0.86, 0.12);
  g.strokeStyle = ink('rgba(30,15,5,0.35)', 'print'); for (let x = -2.45; x < 2.5; x += 0.16) stroke(g, [[x, 0.34], [x, 1.04]], 0.02);
  g.fillStyle = ink('#5a3820', 'print'); rect(g, -0.02, 0.3, 0.04, 0.8);
  g.fillStyle = ink('#2a2a2e'); rrect(g, -0.3, 1.1, 0.6, 0.22, 0.3);
  g.fillStyle = ink(B.screen); rrect(g, -2.3, 1.3, 4.6, 2.6, 0.06);
  // the picture: sky, a far tree line, the fairway, a flag
  at(g, 0, 0, () => {
    g.fillStyle = ink('#a9c9d8', 'print'); rect(g, -2.18, 2.6, 4.36, 1.18);
    g.fillStyle = ink('#5d7d45', 'print'); blob(g, [[-2.18, 2.4], [-1.2, 2.9], [-0.4, 2.75], [0.6, 2.98], [2.18, 2.7], [2.18, 2.4]], 0.5);
    g.fillStyle = ink('#8fb05e', 'print'); rect(g, -2.18, 1.42, 4.36, 1.1);
    g.fillStyle = ink('#a7c470', 'print'); blob(g, [[-1.6, 1.42], [1.9, 1.42], [1.2, 2.3], [-0.2, 2.45], [-1.0, 2.2]], 0.6);
    g.fillStyle = ink('#f6f1e2', 'print'); rect(g, 0.7, 2.2, 0.03, 0.6); g.fillStyle = ink('#c8443b', 'print'); poly(g, [[0.73, 2.8], [1.0, 2.72], [0.73, 2.64]]);
    g.fillStyle = ink('rgba(255,255,255,0.75)', 'print'); rect(g, -2.05, 3.55, 0.7, 0.14); text(g, ink, 'HOLE 4', -1.7, 3.62, 0.1, '#2a2a2e');
    g.fillStyle = ink('rgba(255,255,255,0.1)', 'print'); poly(g, [[-2.18, 3.78], [-1.4, 3.78], [-2.18, 2.6]]);
  });
  g.fillStyle = ink(B.screen, 'print'); rect(g, -2.3, 1.3, 4.6, 0.12);
}
function tvBack(g, ink) {    // the same, seen from behind (the room's front): the console back and the TV's back, glowing
  g.fillStyle = ink('rgba(170,205,225,0.35)', 'print'); blob(g, [[-2.75, 1.15], [2.75, 1.15], [2.75, 4.15], [-2.75, 4.15]], 0.6);
  g.fillStyle = ink(B.brass); for (const x of [-2.4, 2.32]) rrect(g, x, 0, 0.08, 0.3, 0.3);
  g.fillStyle = ink('#5a3820'); rrect(g, -2.6, 0.26, 5.2, 0.86, 0.12);
  g.strokeStyle = ink('rgba(30,15,5,0.25)', 'print'); stroke(g, [[-2.5, 0.7], [2.5, 0.7]], 0.02);
  g.fillStyle = ink('#2a2a2e'); rrect(g, -0.3, 1.1, 0.6, 0.22, 0.3);
  g.fillStyle = ink('#36363b'); rrect(g, -2.3, 1.3, 4.6, 2.6, 0.06);
  g.fillStyle = ink('#2c2c30'); rrect(g, -1.2, 1.7, 2.4, 1.7, 0.1);
  g.strokeStyle = ink('rgba(255,255,255,0.08)', 'print'); for (let k = 0; k < 6; k++) stroke(g, [[-0.9, 2.0 + k * 0.2], [0.9, 2.0 + k * 0.2]], 0.03);
}
function coffeeTable(g, ink) {   // glass top on a walnut frame, a lower shelf, a vase and two books
  g.fillStyle = ink(B.walnut); for (const x of [-1.45, 1.33]) rrect(g, x, 0, 0.12, 0.95, 0.2);
  g.fillStyle = ink(B.darkWoodLt); for (const x of [-1.2, 1.08]) rrect(g, x, 0.3, 0.1, 0.62, 0.2);
  g.fillStyle = ink(B.walnut); rrect(g, -1.4, 0.3, 2.8, 0.1, 0.3);
  g.fillStyle = ink('#3e4a5c'); rrect(g, -0.9, 0.4, 0.7, 0.1, 0.3); g.fillStyle = ink(B.caramel); rrect(g, -0.85, 0.5, 0.62, 0.09, 0.3);
  g.fillStyle = ink(B.walnut); rrect(g, -1.5, 0.86, 3.0, 0.1, 0.3);
  g.fillStyle = ink('rgba(196,224,222,0.55)'); poly(g, [[-1.62, 0.96], [1.62, 0.96], [1.38, 1.22], [-1.38, 1.22]]);
  g.strokeStyle = ink('rgba(255,255,255,0.6)', 'print'); stroke(g, [[-1.1, 1.0], [-0.8, 1.18]], 0.02); stroke(g, [[0.9, 1.0], [1.05, 1.1]], 0.02);
  g.fillStyle = ink('#e9e1d2'); blob(g, [[0.45, 1.06], [0.75, 1.06], [0.8, 1.4], [0.68, 1.6], [0.52, 1.6], [0.4, 1.4]], 0.7);
  g.strokeStyle = ink(B.leafDk); stroke(g, [[0.6, 1.6], [0.5, 2.1]], 0.025); stroke(g, [[0.62, 1.6], [0.78, 2.0]], 0.025);
  g.fillStyle = ink(B.leaf); ell(g, 0.48, 2.05, 0.1, 0.06, 0.6); ell(g, 0.8, 1.96, 0.1, 0.06, -0.6); ell(g, 0.56, 1.86, 0.09, 0.05, -0.4);
}
function diningTable(g, ink) {   // a dark wood rectangular table, the top seen a little from above, a centre vase
  g.fillStyle = ink(B.darkWoodDk); for (const x of [-2.1, 1.98]) rrect(g, x, 0.2, 0.12, 1.3, 0.2);
  g.fillStyle = ink(B.darkWood); for (const x of [-2.5, 2.36]) rrect(g, x, 0, 0.16, 1.5, 0.2);
  g.fillStyle = ink(B.darkWoodLt); poly(g, [[-2.55, 1.5], [2.55, 1.5], [2.3, 1.78], [-2.3, 1.78]]);
  g.fillStyle = ink(B.darkWood); rrect(g, -2.65, 1.36, 5.3, 0.16, 0.3);
  g.strokeStyle = ink('rgba(255,220,180,0.12)', 'print'); for (const y of [1.58, 1.66, 1.72]) stroke(g, [[-2.2, y], [2.2, y]], 0.012);
  g.fillStyle = ink('#f2ede2'); blob(g, [[-0.22, 1.6], [0.22, 1.6], [0.26, 1.9], [0.12, 2.1], [-0.12, 2.1], [-0.26, 1.9]], 0.7);
  g.fillStyle = ink(B.leafLt); ell(g, -0.18, 2.18, 0.2, 0.13, 0.5); ell(g, 0.2, 2.16, 0.2, 0.13, -0.5); g.fillStyle = ink(B.leaf); ell(g, 0, 2.3, 0.18, 0.16);
  g.fillStyle = ink('#f7f3ea'); for (const x of [-1.6, 1.6]) ell(g, x, 1.64, 0.36, 0.08);
}
function chairWhite(g, ink, back = false) {   // a white upholstered dining chair on dark wood legs
  g.fillStyle = ink(B.darkWood); for (const x of [-0.56, 0.44]) rrect(g, x, 0, 0.12, 1.05, 0.3);
  if (back) {   // seen from behind: the whole back panel
    g.fillStyle = ink(B.leatherWDk); rrect(g, -0.62, 0.95, 1.24, 1.68, 0.35);
    g.strokeStyle = ink('rgba(150,140,125,0.4)', 'print'); g.setLineDash([0.05, 0.04]); stroke(g, [[-0.52, 1.05], [-0.52, 2.5], [0.52, 2.5], [0.52, 1.05]], 0.012); g.setLineDash([]);
    return;
  }
  g.fillStyle = ink(B.leatherWDk); rrect(g, -0.6, 1.05, 1.2, 1.56, 0.35);
  g.fillStyle = ink(B.leatherW); rrect(g, -0.5, 1.2, 1.0, 1.3, 0.35);
  g.fillStyle = ink(B.leatherW); rrect(g, -0.66, 0.9, 1.32, 0.26, 0.6);
}
function kitchen(g, ink) {   // the run of the kitchen: cabinets, marble top and splash, hood, shelves, sink, a tall fridge
  const W = 3.4;
  g.fillStyle = ink(B.marbleDk); rect(g, -W, 1.95, 5.7, 2.7);   // splash, to the ceiling line
  veins(g, ink, -W, 1.95, 2.3, 4.65, { seed: 7, n: 14 });
  g.fillStyle = ink('#f1ece2'); poly(g, [[0.6, 3.15], [2.0, 3.15], [1.75, 4.1], [0.85, 4.1]]); g.fillStyle = ink('#e3ddd1'); rect(g, 0.92, 4.1, 0.76, 0.5);
  g.fillStyle = ink(B.oak); rect(g, -3.2, 3.4, 2.9, 0.1); rect(g, -3.2, 4.15, 2.9, 0.1);
  g.fillStyle = ink('#e9e2d4'); for (const x of [-3.0, -2.6]) rrect(g, x, 3.5, 0.3, 0.42, 0.3);
  g.fillStyle = ink(B.caramel); rrect(g, -2.15, 3.5, 0.26, 0.34, 0.3); g.fillStyle = ink('#f2ede2'); ell(g, -1.4, 3.66, 0.2, 0.16);
  g.fillStyle = ink(B.leaf); for (const [x, y] of [[-1.5, 3.88], [-1.3, 3.9], [-1.4, 4.0]]) ell(g, x, y, 0.1, 0.07);
  g.fillStyle = ink('#e9e2d4'); for (const x of [-2.9, -2.4]) rrect(g, x, 4.25, 0.36, 0.3, 0.3); g.fillStyle = ink(B.leafDk); ell(g, -0.9, 4.42, 0.24, 0.16);
  g.fillStyle = ink('#d9d0c0'); rect(g, -W, 0, 5.7, 0.2);
  g.fillStyle = ink(B.cabinet); rect(g, -W, 0.2, 5.7, 1.56);
  g.strokeStyle = ink('rgba(150,140,120,0.45)', 'print'); for (let x = -W + 0.95; x < 2.3; x += 0.95) stroke(g, [[x, 0.25], [x, 1.7]], 0.016); stroke(g, [[-W, 1.25], [2.3, 1.25]], 0.014);
  g.fillStyle = ink(B.brass, 'print'); for (let x = -W + 0.475; x < 2.3; x += 0.95) rect(g, x - 0.2, 1.12, 0.4, 0.04);
  g.fillStyle = ink(B.marble); rect(g, -W - 0.05, 1.75, 5.8, 0.22); veins(g, ink, -W, 1.75, 2.3, 1.97, { seed: 3, n: 4 });
  g.strokeStyle = ink(B.brass); stroke(g, [[-1.6, 1.97], [-1.6, 2.5], [-1.35, 2.62], [-1.15, 2.42]], 0.05);
  g.fillStyle = ink('#2a2a2e', 'print'); rect(g, 0.75, 1.95, 1.1, 0.05);
  // the tall fridge column
  g.fillStyle = ink(B.cabinetDk); rect(g, 2.3, 0.0, 1.1, 4.6); g.fillStyle = ink(B.cabinet); rect(g, 2.38, 0.2, 0.94, 4.3);
  g.strokeStyle = ink('rgba(150,140,120,0.45)', 'print'); stroke(g, [[2.38, 1.9], [3.32, 1.9]], 0.016);
  g.fillStyle = ink(B.brass); rrect(g, 2.48, 2.1, 0.05, 1.2, 0.4); rrect(g, 2.48, 0.6, 0.05, 1.0, 0.4);
}
function island(g, ink) {   // a marble waterfall island and two caramel leather stools with brass legs
  g.fillStyle = ink(B.marbleDk); rect(g, -2.1, 0, 4.2, 1.7); veins(g, ink, -2.1, 0, 2.1, 1.7, { seed: 11, n: 7 });
  g.fillStyle = ink(B.marble); rect(g, -2.2, 1.68, 4.4, 0.24); rect(g, -2.2, 0, 0.24, 1.7); rect(g, 1.96, 0, 0.24, 1.7);
  veins(g, ink, -2.2, 1.68, 2.2, 1.92, { seed: 5, n: 3 });
  g.fillStyle = ink('#f2ede2'); ell(g, 0.9, 2.02, 0.42, 0.12); g.fillStyle = ink('#e7b84a'); ell(g, 0.75, 2.12, 0.12, 0.11); g.fillStyle = ink('#c8443b'); ell(g, 0.98, 2.14, 0.12, 0.11); g.fillStyle = ink('#9cb85a'); ell(g, 0.86, 2.24, 0.11, 0.1);
  for (const x of [-1.1, 0.0]) {
    g.fillStyle = ink(B.brass); limb(g, [x - 0.28, 0], [x - 0.18, 1.08], 0.05, 0.05); limb(g, [x + 0.28, 0], [x + 0.18, 1.08], 0.05, 0.05); rect(g, x - 0.26, 0.42, 0.52, 0.04);
    g.fillStyle = ink(B.leatherBLt); rrect(g, x - 0.36, 1.06, 0.72, 0.2, 0.6); g.fillStyle = ink(B.leatherB); rrect(g, x - 0.3, 1.22, 0.6, 0.3, 0.5);
  }
}
function bed(g, ink, { big = false, accent = B.caramel } = {}) {   // a bed seen from the side, the head to our left
  const L = big ? 3.2 : 2.6, Hh = big ? 2.9 : 2.3;
  g.fillStyle = ink(B.darkWood); for (const x of [-L + 0.3, L - 0.42]) rrect(g, x, 0, 0.12, 0.3, 0.3);
  g.fillStyle = ink(B.leatherWDk); rrect(g, -L, 0.2, 0.5, Hh - 0.2, 0.25);                          // headboard, channel tufted
  g.fillStyle = ink(B.leatherW); for (let k = 0; k < 3; k++) rrect(g, -L + 0.06, 0.9 + k * (Hh - 1.0) / 3, 0.38, (Hh - 1.0) / 3 - 0.06, 0.5);
  g.fillStyle = ink(B.leatherWDk); rrect(g, -L + 0.4, 0.25, 2 * L - 0.4, 0.5, 0.3);                // upholstered base
  g.fillStyle = ink('#fbf8f1'); rrect(g, -L + 0.45, 0.72, 2 * L - 0.55, 0.32, 0.4);                 // mattress
  g.fillStyle = ink(B.linenLt); blob(g, [[-L + 0.5, 1.0], [-L + 1.4, 0.98], [-L + 1.42, 1.42], [-L + 0.6, 1.48]], 0.7);   // pillow
  g.fillStyle = ink(B.linen); blob(g, [[-L + 1.3, 0.6], [L - 0.02, 0.6], [L + 0.02, 1.12], [L - 0.2, 1.22], [-L + 1.3, 1.2]], 0.4);   // duvet
  g.strokeStyle = ink('rgba(150,135,110,0.35)', 'print'); for (const k of [0.3, 0.6]) stroke(g, [[-L + 1.4, 0.6 + k * 0.6], [L - 0.1, 0.6 + k * 0.6]], 0.012);
  g.fillStyle = ink(accent); blob(g, [[L - 1.3, 0.58], [L + 0.04, 0.58], [L + 0.06, 1.16], [L - 1.3, 1.24]], 0.3);   // a folded throw at the foot
  g.strokeStyle = ink('rgba(255,255,255,0.18)', 'print'); for (let k = 0; k < 5; k++) stroke(g, [[L - 1.2 + k * 0.26, 0.62], [L - 1.2 + k * 0.26, 1.2]], 0.014);
  if (big) { g.fillStyle = ink(B.leatherB); rrect(g, L - 0.9, 0, 1.6, 0.55, 0.3); g.fillStyle = ink(B.leatherBLt); rrect(g, L - 0.9, 0.42, 1.6, 0.2, 0.6); }
}
function nightstand(g, ink) {
  g.fillStyle = ink(B.walnut); rect(g, -0.6, 0.1, 1.2, 1.0); g.fillStyle = ink(B.darkWoodLt); for (const x of [-0.56, 0.44]) rect(g, x, 0, 0.12, 0.14);
  g.strokeStyle = ink('rgba(30,15,5,0.4)', 'print'); stroke(g, [[-0.6, 0.6], [0.6, 0.6]], 0.016); g.fillStyle = ink(B.brass, 'print'); rect(g, -0.14, 0.8, 0.28, 0.04); rect(g, -0.14, 0.33, 0.28, 0.04);
  g.fillStyle = ink(B.brass); rrect(g, -0.2, 1.1, 0.4, 0.08, 0.5); limb(g, [0, 1.15], [0, 1.6], 0.06, 0.05);
  g.fillStyle = ink('#f7e8c4'); poly(g, [[-0.42, 1.55], [0.42, 1.55], [0.3, 2.15], [-0.3, 2.15]]);
  g.fillStyle = ink('rgba(255,236,190,0.6)', 'print'); poly(g, [[-0.3, 1.6], [0.0, 1.6], [-0.05, 2.1], [-0.24, 2.1]]);
}
function wardrobe(g, ink) {
  g.fillStyle = ink(B.oak); rect(g, -1.5, 0, 3.0, 0.2);
  g.fillStyle = ink(B.cabinetDk); rect(g, -1.5, 0.2, 3.0, 4.2); g.fillStyle = ink(B.cabinet); for (const x of [-1.42, 0.04]) rect(g, x, 0.28, 1.38, 4.04);
  g.fillStyle = ink(B.brass); for (const x of [-0.18, 0.12]) rrect(g, x, 1.8, 0.05, 1.0, 0.4);
}
function desk(g, ink, kind = 'son') {   // a walnut desk with a white chair; the son a monitor, the daughter a laptop and a lamp
  g.fillStyle = ink(B.walnut); for (const x of [-1.5, 1.38]) rect(g, x, 0, 0.12, 1.5); rect(g, -1.56, 1.44, 3.12, 0.14);
  g.fillStyle = ink(B.cabinet); rect(g, 0.5, 0.6, 0.86, 0.84); g.fillStyle = ink(B.brass, 'print'); rect(g, 0.78, 1.1, 0.3, 0.04);
  if (kind === 'son') {
    g.fillStyle = ink('#2a2a2e'); rect(g, -0.1, 1.58, 0.2, 0.3); rrect(g, -1.0, 1.85, 2.0, 1.15, 0.08);
    g.fillStyle = ink('#2a4b6a', 'print'); rect(g, -0.92, 1.93, 1.84, 0.99); g.fillStyle = ink('#e07a5f', 'print'); poly(g, [[-0.6, 2.0], [-0.1, 2.6], [0.3, 2.2], [0.8, 2.7], [0.8, 2.0]]);
    g.fillStyle = ink(B.navy); ell(g, 1.25, 1.78, 0.22, 0.22); g.strokeStyle = ink('rgba(0,0,0,0.3)', 'print'); stroke(g, [[1.04, 1.9], [1.46, 1.9]], 0.015);
  } else {
    g.fillStyle = ink('#c9ced0'); poly(g, [[-0.8, 1.58], [0.2, 1.58], [0.1, 1.64], [-0.7, 1.64]]); poly(g, [[-0.72, 1.64], [0.12, 1.64], [0.2, 2.24], [-0.64, 2.24]]);
    g.fillStyle = ink(B.blush, 'print'); ell(g, -0.26, 1.94, 0.08, 0.08);
    g.fillStyle = ink(B.brass); limb(g, [1.0, 1.58], [1.1, 2.5], 0.05, 0.05); g.fillStyle = ink('#f7e8c4'); poly(g, [[0.8, 2.4], [1.4, 2.4], [1.28, 2.8], [0.92, 2.8]]);
    g.fillStyle = ink('#e9e1d2'); rrect(g, 0.35, 1.58, 0.3, 0.32, 0.4); g.fillStyle = ink(B.leaf); ell(g, 0.5, 2.0, 0.2, 0.14);
  }
  g.fillStyle = ink(B.leatherWDk); rrect(g, -0.6, 1.05, 1.0, 1.1, 0.4); g.fillStyle = ink(B.leatherW); rrect(g, -0.66, 0.9, 1.12, 0.24, 0.6);
  g.fillStyle = ink(B.brass); limb(g, [-0.5, 0], [-0.45, 0.95], 0.05, 0.05); limb(g, [0.3, 0], [0.25, 0.95], 0.05, 0.05);
}
function floorLamp(g, ink) {   // a brass arc lamp on a round marble base
  g.fillStyle = ink(B.marble); ell(g, -0.55, 0.16, 0.42, 0.14);
  g.strokeStyle = ink(B.brass); g.lineWidth = 0.07; g.beginPath(); g.moveTo(-0.55, 0.2); g.quadraticCurveTo(-0.6, 3.9, 0.6, 3.6); g.stroke();
  g.fillStyle = ink(B.brass); poly(g, [[0.2, 3.55], [1.0, 3.55], [0.8, 3.9], [0.4, 3.9]]);
  g.fillStyle = ink('rgba(255,232,170,0.55)', 'print'); poly(g, [[0.28, 3.53], [0.92, 3.53], [1.15, 2.9], [0.05, 2.9]]);
}
function plant(g, ink) {   // a fiddle-leaf fig in a ribbed cream pot
  g.fillStyle = ink('#e9e1d2'); poly(g, [[-0.5, 1.1], [0.5, 1.1], [0.38, 0.0], [-0.38, 0.0]]);
  g.strokeStyle = ink('rgba(150,140,120,0.4)', 'print'); for (let x = -0.4; x <= 0.4; x += 0.1) stroke(g, [[x, 1.05], [x * 0.8, 0.05]], 0.012);
  g.strokeStyle = ink('#6a4a2e'); stroke(g, [[0, 1.1], [0.05, 2.9]], 0.06);
  const r = rng(4);
  for (let i = 0; i < 13; i++) { const y = 1.5 + i * 0.12, s = i % 2 ? 1 : -1, x = s * (0.22 + r() * 0.2); g.fillStyle = ink(i % 3 ? B.leaf : B.leafDk); ell(g, x, y, 0.26, 0.16, s * 0.6 + (r() - 0.5) * 0.3); }
  g.fillStyle = ink(B.leafLt); ell(g, 0.02, 3.05, 0.2, 0.14, 0.2);
}
function mailbox(g, ink) {   // a modern mailbox on a post, the house number
  g.fillStyle = ink(B.frame); rect(g, -0.08, 0, 0.16, 1.5);
  g.fillStyle = ink(B.frame); rrect(g, -0.45, 1.4, 0.9, 0.7, 0.2); g.fillStyle = ink(B.walnut); rect(g, -0.38, 1.7, 0.76, 0.32);
  text(g, ink, '1601', 0, 1.53, 0.15, B.brassLt);
}
function sconce(g, ink) { g.fillStyle = ink(B.frame); rect(g, -0.15, 0, 0.3, 0.5); g.fillStyle = ink('rgba(255,226,160,0.8)', 'print'); rect(g, -0.1, 0.05, 0.2, 0.08); }

// =====================================================================================================================
// THE BISTRO
// =====================================================================================================================
function booth(g, ink) {   // a high-backed green leather booth with channel tufting, brass rail, dark wood base
  g.fillStyle = ink(B.chairWood); rect(g, -2.4, 0, 4.8, 3.0);
  g.fillStyle = ink(B.brass); rect(g, -2.4, 2.86, 4.8, 0.1);
  g.fillStyle = ink(B.boothDk); rect(g, -2.22, 1.2, 4.44, 1.6);
  g.fillStyle = ink(B.booth); for (let k = 0; k < 8; k++) rrect(g, -2.18 + k * 0.555, 1.26, 0.5, 1.5, 0.45);
  g.fillStyle = ink(B.boothLt); rrect(g, -2.3, 0.98, 4.6, 0.3, 0.6);
  g.fillStyle = ink(B.chairWoodLt); rect(g, -2.3, 0.0, 4.6, 0.98);
  g.strokeStyle = ink('rgba(0,0,0,0.25)', 'print'); for (const x of [-1.15, 0, 1.15]) stroke(g, [[x, 0.08], [x, 0.9]], 0.02);
  g.strokeStyle = ink('rgba(255,220,170,0.15)', 'print'); for (const x of [-1.72, -0.58, 0.58, 1.72]) { g.lineWidth = 0.02; g.strokeRect(x - 0.45, 0.15, 0.9, 0.66); }
}
function tableCloth(g, ink, wide = true) {   // a wood table under a red cloth; the top seen a little from above, set
  const W = wide ? 1.85 : 1.1;
  g.fillStyle = ink(B.tableWood); for (const x of [-W + 0.2, W - 0.32]) rect(g, x, 0, 0.12, 1.1);
  g.fillStyle = ink(B.clothDk); poly(g, [[-W, 1.5], [W, 1.5], [W + 0.04, 0.95], [-W - 0.04, 0.95]]);
  g.fillStyle = ink(B.cloth); poly(g, [[-W, 1.5], [W, 1.5], [W, 1.0], [-W, 1.0]]);
  g.fillStyle = ink(B.clothDk, 'print'); for (let x = -W + 0.35; x < W; x += 0.55) poly(g, [[x, 1.46], [x + 0.08, 1.0], [x - 0.08, 1.0]]);
  g.fillStyle = ink(B.clothLt); poly(g, [[-W, 1.5], [W, 1.5], [W - 0.3, 1.78], [-W + 0.3, 1.78]]);
  g.fillStyle = ink('#f7f3ea'); for (const x of wide ? [-1.0, 1.0] : [-0.5, 0.5]) ell(g, x, 1.62, 0.34, 0.07);
  g.fillStyle = ink('rgba(220,235,240,0.8)'); for (const x of wide ? [-0.45, 0.45] : [0]) { poly(g, [[x - 0.08, 1.62], [x + 0.08, 1.62], [x + 0.12, 2.0], [x - 0.12, 2.0]]); }
  g.fillStyle = ink('#7a1e2a', 'print'); for (const x of wide ? [-0.45, 0.45] : [0]) rect(g, x - 0.09, 1.66, 0.18, 0.12);
  if (wide) { g.fillStyle = ink(B.brass); rrect(g, -0.1, 1.6, 0.2, 0.08, 0.4); g.fillStyle = ink('rgba(255,236,190,0.9)'); rrect(g, -0.08, 1.67, 0.16, 0.22, 0.5); g.fillStyle = ink('#ffd27a', 'print'); ell(g, 0, 1.95, 0.04, 0.07); }
}
function bistroChair(g, ink, back = false) {   // a dark bentwood chair with a cane seat
  g.fillStyle = ink(B.chairWood); limb(g, [-0.5, 0.05], [-0.42, 1.0], 0.09, 0.08); limb(g, [0.5, 0.05], [0.42, 1.0], 0.09, 0.08);
  g.strokeStyle = ink(B.chairWood); g.lineWidth = 0.08; g.beginPath(); g.ellipse(0, 0.45, 0.42, 0.1, 0, 0, PI); g.stroke();
  if (back) {
    g.fillStyle = ink(B.cane); poly(g, [[-0.6, 1.0], [0.6, 1.0], [0.52, 1.14], [-0.52, 1.14]]);
  }
  g.strokeStyle = ink(B.chairWood); g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.42, 1.0); g.lineTo(-0.44, 2.0); g.quadraticCurveTo(-0.44, 2.5, 0, 2.5); g.quadraticCurveTo(0.44, 2.5, 0.44, 2.0); g.lineTo(0.42, 1.0); g.stroke();
  g.lineWidth = 0.07; g.beginPath(); g.moveTo(-0.3, 1.2); g.quadraticCurveTo(-0.3, 2.1, 0, 2.2); g.quadraticCurveTo(0.3, 2.1, 0.3, 1.2); g.stroke();
  g.lineWidth = 0.07; g.beginPath(); g.moveTo(-0.42, 1.45); g.lineTo(0.42, 1.45); g.stroke();
  if (!back) {
    g.fillStyle = ink(B.chairWoodLt); poly(g, [[-0.62, 0.92], [0.62, 0.92], [0.62, 1.04], [-0.62, 1.04]]);
    g.fillStyle = ink(B.cane); poly(g, [[-0.6, 1.04], [0.6, 1.04], [0.48, 1.22], [-0.48, 1.22]]);
    g.strokeStyle = ink('rgba(120,80,30,0.45)', 'print'); for (let x = -0.5; x < 0.55; x += 0.1) stroke(g, [[x, 1.05], [x * 0.85, 1.2]], 0.01);
  }
}
function lantern(g, ink) {   // a crystal lantern pendant on a brass chain: a faceted glass body lit from inside
  g.fillStyle = ink(B.brass); rect(g, -0.025, 2.15, 0.05, 0.8); g.strokeStyle = ink(B.brassLt, 'print'); g.lineWidth = 0.02; for (let y = 2.9; y > 2.2; y -= 0.12) { g.beginPath(); g.ellipse(0, y, 0.035, 0.06, 0, 0, PI * 2); g.stroke(); }
  g.fillStyle = ink(B.brass); poly(g, [[-0.15, 2.2], [0.15, 2.2], [0.3, 2.0], [-0.3, 2.0]]); rect(g, -0.45, 1.88, 0.9, 0.14);
  g.fillStyle = ink('rgba(255,230,170,0.5)', 'print'); ell(g, 0, 1.2, 0.85, 0.85);
  g.fillStyle = ink(B.crystal); poly(g, [[-0.42, 1.88], [0.42, 1.88], [0.5, 1.2], [0.3, 0.55], [-0.3, 0.55], [-0.5, 1.2]]);
  g.fillStyle = ink('#ffe8b0', 'print'); poly(g, [[-0.22, 1.8], [0.22, 1.8], [0.28, 1.2], [0.16, 0.7], [-0.16, 0.7], [-0.28, 1.2]]);
  g.fillStyle = ink('#fff6d8', 'print'); ell(g, 0, 1.24, 0.1, 0.18);
  g.strokeStyle = ink('rgba(190,170,130,0.7)', 'print'); stroke(g, [[-0.5, 1.2], [0.5, 1.2]], 0.015); stroke(g, [[-0.42, 1.88], [-0.15, 1.2], [-0.3, 0.55]], 0.012); stroke(g, [[0.42, 1.88], [0.15, 1.2], [0.3, 0.55]], 0.012);
  g.fillStyle = ink('rgba(255,160,190,0.5)', 'print'); poly(g, [[0.32, 1.5], [0.44, 1.5], [0.4, 1.3]]); g.fillStyle = ink('rgba(150,200,255,0.5)', 'print'); poly(g, [[-0.4, 0.95], [-0.3, 0.9], [-0.36, 0.75]]);
  g.fillStyle = ink(B.brass); rect(g, -0.32, 0.46, 0.64, 0.1); poly(g, [[-0.1, 0.46], [0.1, 0.46], [0, 0.22]]);
  g.fillStyle = ink(B.crystal); ell(g, 0, 0.14, 0.07, 0.1);
}
function kitchenWindow(g, ink, steam = 0) {   // the pass into the kitchen: the chef, copper pans, steak plates under the heat lamps
  g.fillStyle = ink(B.chairWood); rect(g, -2.3, 0, 4.6, 3.7);
  g.fillStyle = ink('#3a2a22'); rect(g, -2.0, 1.55, 4.0, 1.85);                          // the dark kitchen
  g.fillStyle = ink('rgba(255,170,90,0.28)', 'print'); rect(g, -2.0, 1.55, 4.0, 1.85);
  g.fillStyle = ink('#c9c2b6', 'print'); for (let x = -1.9; x < 2.0; x += 0.38) for (let y = 2.4; y < 3.35; y += 0.2) rect(g, x, y, 0.34, 0.16);   // white tiles behind
  g.fillStyle = ink('#b86a3c'); for (const [x, r] of [[-1.5, 0.22], [-1.0, 0.17], [1.4, 0.2]]) { g.strokeStyle = ink('#5a3a24'); stroke(g, [[x, 3.4], [x, 3.0 + r * 0.1]], 0.02); ell(g, x, 2.95 - r, r, r); }
  g.fillStyle = ink(B.steel); rect(g, -2.0, 3.32, 4.0, 0.08);
  // the chef: a white toque and jacket, a moustache, a spoon up
  at(g, 0.1, 1.55, () => {
    g.fillStyle = ink('#f6f2e8'); blob(g, [[-0.62, 0], [0.62, 0], [0.56, 0.72], [0.3, 0.86], [-0.3, 0.86], [-0.56, 0.72]], 0.5);
    g.fillStyle = ink('#c9a586'); ell(g, 0, 1.2, 0.36, 0.4);
    g.fillStyle = ink('#2a1b14', 'print'); ell(g, -0.13, 1.25, 0.045, 0.06); ell(g, 0.13, 1.25, 0.045, 0.06);
    g.fillStyle = ink('#4a3426'); blob(g, [[-0.24, 1.02], [0, 1.08], [0.24, 1.02], [0.18, 0.94], [0, 0.99], [-0.18, 0.94]], 0.6);
    g.fillStyle = ink('#f8f5ee'); rect(g, -0.32, 1.48, 0.64, 0.26); ell(g, -0.2, 1.85, 0.24, 0.2); ell(g, 0.2, 1.85, 0.24, 0.2); ell(g, 0, 1.95, 0.26, 0.22);
    g.fillStyle = ink('rgba(150,140,120,0.5)', 'print'); for (const y of [0.55, 0.35]) { ell(g, -0.15, y, 0.035, 0.035); ell(g, 0.15, y, 0.035, 0.035); }
  });
  g.fillStyle = ink('rgba(255,120,60,0.45)', 'print'); for (const x of [-1.2, 1.1]) poly(g, [[x - 0.18, 3.0], [x + 0.18, 3.0], [x + 0.6, 1.75], [x - 0.6, 1.75]]);
  g.fillStyle = ink('#3a3a3e'); for (const x of [-1.2, 1.1]) { rect(g, x - 0.01, 3.32, 0.02, -0.2); poly(g, [[x - 0.22, 3.0], [x + 0.22, 3.0], [x + 0.12, 3.14], [x - 0.12, 3.14]]); }
  g.fillStyle = ink('#ffb060', 'print'); for (const x of [-1.2, 1.1]) rect(g, x - 0.16, 2.97, 0.32, 0.04);
  // the pass: a brass shelf, two plates of steak, the ticket rail
  g.fillStyle = ink(B.brass); rect(g, -2.15, 1.45, 4.3, 0.16);
  steakOnPlate(g, ink, -1.2, 1.66, 0.8); steakOnPlate(g, ink, 1.1, 1.66, 0.8);
  g.fillStyle = ink(B.steel); rect(g, -2.0, 3.24, 4.0, 0.04);
  g.fillStyle = ink('#fbf6e8'); for (const x of [-0.75, -0.45, 0.6, 0.9]) poly(g, [[x - 0.1, 3.24], [x + 0.1, 3.24], [x + 0.1, 2.9], [x - 0.1, 2.88]]);
  g.fillStyle = ink(B.chairWoodLt); rect(g, -2.3, 0, 4.6, 1.45);
  g.strokeStyle = ink('rgba(255,220,170,0.15)', 'print'); for (const x of [-1.15, 1.15]) { g.lineWidth = 0.025; g.strokeRect(x - 0.95, 0.18, 1.9, 1.05); }
  text(g, ink, 'CUISINE', 0, 3.55, 0.17, B.gold, { track: 0.05 });
}
/** a puff of kitchen steam: three frames that rise and open (cream paper clouds) */
function steamPuff(g, ink, k = 0) {
  const s = 0.7 + k * 0.25, a = 0.92 - k * 0.18;
  g.fillStyle = ink(`rgba(250,246,236,${a})`);
  blob(g, [[-0.5 * s, 0.1], [0.5 * s, 0.1], [0.62 * s, 0.5 * s], [0.4 * s, 0.95 * s], [0.0, 1.15 * s], [-0.42 * s, 0.98 * s], [-0.62 * s, 0.55 * s]], 0.9);
  g.fillStyle = ink(`rgba(255,255,255,${a * 0.8})`, 'print'); ell(g, -0.12 * s, 0.75 * s, 0.22 * s, 0.16 * s);
}
function hostStand(g, ink) {
  g.fillStyle = ink(B.chairWood); poly(g, [[-0.55, 0], [0.55, 0], [0.5, 1.95], [-0.5, 1.95]]);
  g.fillStyle = ink(B.chairWoodLt); poly(g, [[-0.65, 1.9], [0.65, 1.9], [0.55, 2.15], [-0.55, 2.15]]);
  g.strokeStyle = ink(B.gold, 'print'); g.lineWidth = 0.02; g.strokeRect(-0.36, 0.3, 0.72, 1.3);
  g.fillStyle = ink(B.oxblood); poly(g, [[-0.35, 2.12], [0.3, 2.12], [0.36, 2.3], [-0.3, 2.32]]);
  g.fillStyle = ink(B.brass); limb(g, [0.4, 2.12], [0.4, 2.7], 0.03, 0.03); g.fillStyle = ink(B.green); poly(g, [[0.2, 2.62], [0.6, 2.62], [0.5, 2.82], [0.3, 2.82]]);
}
function menuBoard(g, ink) {   // the chalk A-board outside
  g.fillStyle = ink(B.chairWood); limb(g, [-0.62, 0.05], [-0.5, 2.5], 0.1, 0.09); limb(g, [0.62, 0.05], [0.5, 2.5], 0.1, 0.09);
  g.fillStyle = ink('#2b2d2a'); poly(g, [[-0.6, 0.5], [0.6, 0.5], [0.52, 2.38], [-0.52, 2.38]]);
  text(g, ink, 'Today', 0, 2.1, 0.2, '#f2ede2', { italic: true, weight: 'normal' });
  text(g, ink, 'Steak', 0, 1.7, 0.24, '#f2ede2'); text(g, ink, 'Frites', 0, 1.42, 0.24, '#f2ede2');
  g.strokeStyle = ink('rgba(242,237,226,0.7)', 'print'); stroke(g, [[-0.3, 1.18], [0.3, 1.18]], 0.015);
  text(g, ink, '& a cold drink', 0, 0.95, 0.12, '#e8c46a', { italic: true, weight: 'normal' });
  g.fillStyle = ink('#c8443b', 'print'); ell(g, 0, 0.7, 0.08, 0.06);
}
function topiary(g, ink) {
  g.fillStyle = ink(B.terracotta); poly(g, [[-0.5, 0.9], [0.5, 0.9], [0.38, 0], [-0.38, 0]]); g.fillStyle = ink('#c8774e'); rect(g, -0.56, 0.78, 1.12, 0.16);
  g.fillStyle = ink('#6a4a2e'); rect(g, -0.04, 0.9, 0.08, 0.7);
  g.fillStyle = ink(B.leafDk); ell(g, 0, 1.9, 0.56, 0.54); g.fillStyle = ink(B.leaf); ell(g, -0.1, 2.0, 0.4, 0.38);
  g.fillStyle = ink(B.leafLt, 'print'); for (const [x, y] of [[-0.25, 2.15], [0.05, 2.25], [-0.32, 1.9], [0.2, 1.95]]) ell(g, x, y, 0.07, 0.05);
}
function steakPlate(g, ink) { steakOnPlate(g, ink, 0, 0.12, 1.0); }

// =====================================================================================================================
// THE GYM
// =====================================================================================================================
function treadmill(g, ink) {   // side view, the runner faces +x: the deck, the motor hood at the front, the upright and console
  g.fillStyle = ink(B.black); rrect(g, -2.0, 0, 3.5, 0.5, 0.3);
  g.fillStyle = ink('#18191b'); rect(g, -1.9, 0.44, 3.2, 0.1);
  g.fillStyle = ink(B.steelDk); ell(g, -1.88, 0.25, 0.16, 0.16);
  g.fillStyle = ink(B.charLt); blob(g, [[1.3, 0], [2.05, 0], [2.0, 0.7], [1.3, 0.62]], 0.4);
  g.fillStyle = ink(B.char); limb(g, [1.75, 0.6], [1.4, 2.6], 0.2, 0.16);
  g.fillStyle = ink(B.steel); limb(g, [1.55, 2.3], [0.2, 2.1], 0.1, 0.08); limb(g, [0.2, 2.1], [0.2, 1.95], 0.08, 0.07);
  g.fillStyle = ink(B.char); rrect(g, 0.95, 2.45, 0.9, 0.55, 0.3);
  g.fillStyle = ink(B.tealLt, 'print'); rect(g, 1.05, 2.58, 0.7, 0.32);
  g.fillStyle = ink('#e8f6f4', 'print'); for (const [x, w] of [[1.12, 0.22], [1.4, 0.28]]) rect(g, x, 2.76, w, 0.06); rect(g, 1.12, 2.64, 0.5, 0.04);
  g.fillStyle = ink(B.teal, 'print'); rect(g, -1.6, 0.18, 2.6, 0.08);
}
function weightRack(g, ink) {   // a two-tier dumbbell rack: hex heads, coloured number bands
  g.fillStyle = ink(B.black); for (const x of [-2.2, 2.06]) rect(g, x, 0, 0.14, 1.9);
  g.fillStyle = ink(B.charLt); poly(g, [[-2.25, 0.8], [2.25, 0.8], [2.25, 0.92], [-2.25, 0.92]]); poly(g, [[-2.25, 1.6], [2.25, 1.6], [2.25, 1.72], [-2.25, 1.72]]);
  const bands = [B.teal, B.coral, B.mustard, B.lavender, B.sky2];
  for (const [y, s, n] of [[0.92, 0.18, 5], [1.72, 0.14, 6]]) {
    for (let i = 0; i < n; i++) {
      const x = -1.9 + i * (3.8 / (n - 1 || 1)) * (n - 1) / n + 0.3, c = bands[i % bands.length], r = s + (n - i) * 0.012;
      g.fillStyle = ink(B.steel); rect(g, x - 0.2, y + r - 0.03, 0.4, 0.06);
      g.fillStyle = ink(B.black); for (const dx of [-0.2, 0.2]) poly(g, [[x + dx - 0.1, y], [x + dx + 0.1, y], [x + dx + 0.12, y + r], [x + dx + 0.1, y + 2 * r], [x + dx - 0.1, y + 2 * r], [x + dx - 0.12, y + r]]);
      g.fillStyle = ink(c, 'print'); for (const dx of [-0.2, 0.2]) rect(g, x + dx - 0.1, y + r - 0.025, 0.2, 0.05);
    }
  }
  g.fillStyle = ink(B.teal); rect(g, -2.25, 1.9, 4.5, 0.12);
}
function bench(g, ink) {   // a padded weight bench, side view
  g.fillStyle = ink(B.steelDk); limb(g, [-1.0, 0.06], [-0.9, 0.75], 0.1, 0.1); limb(g, [1.0, 0.06], [0.9, 0.75], 0.1, 0.1); rect(g, -1.15, 0, 0.5, 0.08); rect(g, 0.65, 0, 0.5, 0.08);
  g.fillStyle = ink(B.black); rrect(g, -1.3, 0.72, 2.6, 0.26, 0.5); g.fillStyle = ink('#3a3b40'); rrect(g, -1.25, 0.88, 2.5, 0.1, 0.6);
}
function kettlebells(g, ink) {
  for (const [x, r, c] of [[-0.45, 0.3, B.coral], [0.06, 0.26, B.teal], [0.5, 0.22, B.mustard]]) {
    g.fillStyle = ink(B.black); ell(g, x, r, r, r); g.strokeStyle = ink(B.black); g.lineWidth = 0.08; g.beginPath(); g.ellipse(x, r * 1.9, r * 0.55, r * 0.5, 0, 0, PI); g.stroke();
    g.fillStyle = ink(c, 'print'); rect(g, x - r * 0.5, r * 0.9, r, 0.06);
  }
}
function exerciseBall(g, ink) { g.fillStyle = ink(B.teal); ell(g, 0, 0.66, 0.66, 0.64); g.fillStyle = ink('rgba(255,255,255,0.2)', 'print'); ell(g, -0.22, 0.88, 0.2, 0.14); g.strokeStyle = ink('rgba(0,0,0,0.15)', 'print'); g.beginPath(); g.ellipse(0, 0.66, 0.66, 0.2, 0, 0, PI * 2); g.stroke(); }
function waterCooler(g, ink) {
  g.fillStyle = ink('#e9ecee'); rect(g, -0.4, 0, 0.8, 1.7); g.fillStyle = ink(B.steel, 'print'); rect(g, -0.25, 1.15, 0.5, 0.12);
  g.fillStyle = ink('#2f6fa8', 'print'); rect(g, -0.16, 1.3, 0.08, 0.1); g.fillStyle = ink('#c8443b', 'print'); rect(g, 0.08, 1.3, 0.08, 0.1);
  g.fillStyle = ink('rgba(150,200,230,0.75)'); blob(g, [[-0.32, 1.7], [0.32, 1.7], [0.36, 2.2], [0.3, 2.6], [-0.3, 2.6], [-0.36, 2.2]], 0.6);
  g.fillStyle = ink('rgba(255,255,255,0.5)', 'print'); rect(g, -0.2, 1.85, 0.06, 0.6);
}
function reception(g, ink) {
  g.fillStyle = ink('#f1f2f2'); rect(g, -2.2, 0, 4.4, 1.8); g.fillStyle = ink(B.charDk); rect(g, -2.3, 1.78, 4.6, 0.14);
  g.fillStyle = ink(B.teal); rrect(g, -1.4, 0.45, 2.8, 0.9, 0.2); gymLogo(g, ink, 0, 0.9, 0.62, '#f1f2f2');
  g.fillStyle = ink('#c9ced0'); poly(g, [[0.8, 1.92], [1.6, 1.92], [1.68, 2.42], [0.88, 2.42]]);
  g.fillStyle = ink('#e9e1d2'); rrect(g, -1.8, 1.92, 0.4, 0.35, 0.4); g.fillStyle = ink(B.leaf); ell(g, -1.6, 2.45, 0.3, 0.22);
}
function matBasket(g, ink) {
  for (const [x, c] of [[-0.4, B.sage], [-0.12, B.lavender], [0.14, B.coral], [0.4, B.sky2]]) { g.fillStyle = ink(c); rrect(g, x - 0.13, 0.4, 0.26, 1.3, 0.6); g.fillStyle = ink(P2.shade(c, -0.2), 'print'); ell(g, x, 1.66, 0.09, 0.05); }
  g.fillStyle = ink('#b99a6a'); poly(g, [[-0.72, 1.0], [0.72, 1.0], [0.6, 0], [-0.6, 0]]);
  g.strokeStyle = ink('rgba(90,60,30,0.4)', 'print'); for (let y = 0.15; y < 1.0; y += 0.15) stroke(g, [[-0.7, y], [0.7, y]], 0.015);
}
/** Mr.Tree's Studio's mark: a little tree growing from a dumbbell */
function gymLogo(g, ink, x, y, s, col) {
  g.fillStyle = ink(col, 'print');
  rect(g, x - s * 0.6, y - s * 0.04, s * 1.2, s * 0.08); for (const d of [-1, 1]) { rect(g, x + d * s * 0.6 - s * 0.06, y - s * 0.22, s * 0.12, s * 0.44); rect(g, x + d * s * 0.46 - s * 0.05, y - s * 0.16, s * 0.1, s * 0.32); }
  rect(g, x - s * 0.03, y + s * 0.04, s * 0.06, s * 0.3); g.beginPath(); g.arc(x, y + s * 0.5, s * 0.2, 0, PI * 2); g.arc(x - s * 0.16, y + s * 0.4, s * 0.13, 0, PI * 2); g.arc(x + s * 0.16, y + s * 0.4, s * 0.13, 0, PI * 2); g.fill();
}

// =====================================================================================================================
// THE FRONTS (each a wall card that folds down toward the camera to open the house like a dollhouse)
// =====================================================================================================================
function frontHome(g, ink) {   // 22 wide: cream render, a walnut clad door bay, big black-framed windows, a flat roof slab
  const W = 11, H = 5.2;
  g.fillStyle = ink(B.render); rect(g, -W, 0.3, 2 * W, H - 0.3);
  g.fillStyle = ink('rgba(120,100,70,0.05)', 'print'); const r = rng(9); for (let i = 0; i < 260; i++) ell(g, -W + r() * 2 * W, 0.4 + r() * (H - 0.5), 0.05, 0.05);
  g.fillStyle = ink(B.plinth); rect(g, -W, 0, 2 * W, 0.34);
  // the clad bay with the door, a lit sconce each side
  g.fillStyle = ink(B.clad); rect(g, 3.9, 0.34, 4.2, H - 0.34);
  g.fillStyle = ink(B.cladDk, 'print'); for (let x = 4.0; x < 8.05; x += 0.22) rect(g, x, 0.34, 0.05, H - 0.34);
  g.fillStyle = ink(B.walnut); rect(g, 5.0, 0.34, 2.2, 4.0);
  g.strokeStyle = ink('rgba(30,15,5,0.35)', 'print'); for (let x = 5.25; x < 7.2; x += 0.3) stroke(g, [[x, 0.4], [x, 4.28]], 0.02);
  g.fillStyle = ink(B.brass); rrect(g, 6.8, 1.4, 0.08, 1.6, 0.4);
  g.fillStyle = ink(B.frame); rect(g, 4.7, 4.34, 2.8, 0.14);
  for (const x of [4.42, 7.6]) { g.fillStyle = ink(B.frame); rect(g, x, 2.6, 0.2, 0.55); g.fillStyle = ink('#ffe2a0', 'print'); rect(g, x + 0.04, 2.55, 0.12, 0.08); }
  g.fillStyle = ink('#d9d2c4'); rect(g, 4.08, 0.9, 0.8, 1.5);   // a pale stone slab, the number cut in brass
  g.fillStyle = ink('rgba(150,140,120,0.35)', 'print'); rect(g, 4.08, 0.9, 0.8, 0.05);
  text(g, ink, 'No.', 4.48, 2.1, 0.2, '#6a5a44', { weight: 'normal', italic: true });
  text(g, ink, '1601', 4.48, 1.68, 0.24, '#8a6a2a', { outline: 'rgba(255,240,200,0.5)' });
  g.fillStyle = ink('rgba(120,100,70,0.5)', 'print'); rect(g, 4.24, 1.4, 0.48, 0.02);
  // windows: the big living-room window (lit, sheer curtains drawn back), the kitchen window
  const win = (x0, y0, x1, y1, n) => {
    g.fillStyle = ink(B.frame); rect(g, x0 - 0.12, y0 - 0.12, x1 - x0 + 0.24, y1 - y0 + 0.24);
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#f6e2b2'); gr.addColorStop(1, '#e7bf7c');
    g.fillStyle = ink(gr, 'print'); rect(g, x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = ink('rgba(248,242,230,0.82)', 'print'); poly(g, [[x0, y1], [x0 + 0.6, y1], [x0 + 0.4, y0], [x0, y0]]); poly(g, [[x1, y1], [x1 - 0.6, y1], [x1 - 0.4, y0], [x1, y0]]);
    g.fillStyle = ink('rgba(255,255,255,0.2)', 'print'); poly(g, [[x0 + 0.6, y1], [x0 + 1.3, y1], [x0 + 0.4, y0 + 0.9], [x0 + 0.4, y0 + 0.2]]);
    g.fillStyle = ink(B.frame, 'print'); for (let k = 1; k < n; k++) rect(g, x0 + (x1 - x0) * k / n - 0.05, y0, 0.1, y1 - y0);
    g.fillStyle = ink(B.plinth); rect(g, x0 - 0.25, y0 - 0.22, x1 - x0 + 0.5, 0.14);
  };
  win(-9.6, 1.1, -1.4, 4.3, 3); win(0.4, 2.0, 3.0, 4.3, 2);
  // things seen through the big window: the arc lamp and the top of the sofa
  g.fillStyle = ink('rgba(60,40,20,0.2)', 'print'); rect(g, -7.6, 1.1, 5.0, 0.55); g.strokeStyle = ink('rgba(120,90,40,0.35)', 'print'); g.lineWidth = 0.06; g.beginPath(); g.moveTo(-8.6, 1.1); g.quadraticCurveTo(-8.7, 3.8, -7.4, 3.5); g.stroke();
  // the roof slab and its shadow
  g.fillStyle = ink('rgba(80,60,40,0.18)', 'print'); rect(g, -W, H - 0.3, 2 * W, 0.3);
  g.fillStyle = ink(B.fascia); rect(g, -W - 0.35, H - 0.02, 2 * W + 0.7, 0.55);
  g.fillStyle = ink(B.renderDk, 'print'); rect(g, -W - 0.35, H - 0.02, 2 * W + 0.7, 0.07);
  // planters: concrete troughs of lavender and grasses, the olive's pot
  g.fillStyle = ink(B.concrete); rect(g, -10.6, 0, 3.6, 0.95); g.fillStyle = ink('#a9a294', 'print'); rect(g, -10.6, 0.85, 3.6, 0.1);
  g.fillStyle = ink(B.leafDk); blob(g, [[-10.5, 0.9], [-7.1, 0.9], [-7.2, 1.35], [-7.8, 1.6], [-8.7, 1.45], [-9.4, 1.7], [-10.2, 1.5]], 0.8);
  g.strokeStyle = ink(B.leaf, 'print'); for (let i = 0; i < 26; i++) { const x = -10.4 + i * 0.13; stroke(g, [[x, 0.95], [x + Math.sin(i * 2.1) * 0.12, 1.3 + (i % 4) * 0.08]], 0.03); }
  g.fillStyle = ink('#9a86c0', 'print'); for (let i = 0; i < 12; i++) { const x = -10.2 + i * 0.27; for (let k = 0; k < 4; k++) ell(g, x + k * 0.01, 1.45 + (i % 3) * 0.06 + k * 0.07, 0.035, 0.05); }
  g.fillStyle = ink('#6a4a2e'); limb(g, [8.85, 0.9], [8.8, 3.0], 0.16, 0.12); limb(g, [8.82, 2.4], [8.3, 3.1], 0.08, 0.06);
  g.fillStyle = ink(B.leafDk); ell(g, 8.8, 3.6, 1.0, 0.85); g.fillStyle = ink('#7d9a5a'); ell(g, 8.6, 3.75, 0.75, 0.62);
  g.fillStyle = ink('#a8bd88', 'print'); for (const [x, y, a] of [[8.3, 3.9, 0.4], [8.9, 4.1, -0.3], [8.7, 3.4, 0.2], [9.3, 3.6, -0.5], [8.1, 3.5, 0.6], [9.0, 3.85, 0.1]]) ell(g, x, y, 0.16, 0.06, a);
  g.fillStyle = ink(B.concrete); rect(g, 8.3, 0, 1.1, 1.0);
}
function frontBistro(g, ink) {   // 20 wide: cream stone, a deep green shopfront, a striped awning, lit windows, lanterns
  const W = 10, H = 5.7;
  g.fillStyle = ink(B.stone); rect(g, -W, 0, 2 * W, H);
  g.strokeStyle = ink('rgba(150,130,100,0.35)', 'print'); g.lineWidth = 0.025;
  for (let y = 0.6, row = 0; y < H; y += 0.6, row++) { stroke(g, [[-W, y], [W, y]], 0.025); for (let x = -W + (row % 2) * 0.9; x < W; x += 1.8) stroke(g, [[x, y - 0.6], [x, y]], 0.025); }
  g.fillStyle = ink(B.stoneDk); rect(g, -W - 0.2, H - 0.1, 2 * W + 0.4, 0.3); g.fillStyle = ink(B.stone); rect(g, -W - 0.35, H + 0.18, 2 * W + 0.7, 0.25);
  // the sign board
  g.fillStyle = ink(B.greenDk); rect(g, -6.2, 4.45, 12.4, 1.05); g.fillStyle = ink(B.green); rect(g, -6.05, 4.55, 12.1, 0.85);
  text(g, ink, 'Bistro', -0.58, 4.97, 0.62, B.gold, { italic: true }); text(g, ink, '9', 0.77, 4.97, 0.74, B.gold);
  g.fillStyle = ink(B.gold, 'print'); rect(g, 1.18, 4.66, 0.03, 0.62); poly(g, [[1.21, 5.28], [1.53, 5.18], [1.21, 5.08]]);
  g.fillStyle = ink(B.gold, 'print'); rect(g, -5.6, 4.62, 0.03, 0.66); rect(g, 5.57, 4.62, 0.03, 0.66);
  // the shopfront: pilasters, two big lit windows with café curtains, the door
  g.fillStyle = ink(B.greenDk); rect(g, -8.6, 0, 17.2, 4.3);
  const win = (x0, x1, word) => {
    g.fillStyle = ink(B.green); rect(g, x0 - 0.15, 1.05, x1 - x0 + 0.3, 3.0);
    const gr = g.createLinearGradient(0, 1.2, 0, 3.9); gr.addColorStop(0, '#f6dca4'); gr.addColorStop(1, '#e6b46e');
    g.fillStyle = ink(gr, 'print'); rect(g, x0, 1.2, x1 - x0, 2.7);
    g.fillStyle = ink('rgba(255,236,190,0.9)', 'print'); for (const x of [x0 + 1.2, x1 - 1.2]) { ell(g, x, 3.3, 0.22, 0.3); }
    g.fillStyle = ink('rgba(90,40,30,0.25)', 'print'); for (const x of [x0 + 0.9, x0 + 2.2, x1 - 1.6]) ell(g, x, 2.3, 0.24, 0.3);   // diners, softly
    g.fillStyle = ink('rgba(250,246,236,0.95)', 'print'); rect(g, x0, 1.2, x1 - x0, 1.15);
    g.fillStyle = ink('rgba(200,190,170,0.6)', 'print'); for (let x = x0 + 0.15; x < x1; x += 0.3) ell(g, x, 2.33, 0.13, 0.06);
    g.fillStyle = ink(B.brass, 'print'); rect(g, x0, 2.36, x1 - x0, 0.05);
    g.fillStyle = ink(B.green, 'print'); rect(g, (x0 + x1) / 2 - 0.06, 1.2, 0.12, 2.7);
    text(g, ink, word, (x0 + x1) / 2, 3.05, 0.4, B.gold, { track: 0.06, outline: B.greenDk });
    g.fillStyle = ink(B.greenLt); rect(g, x0 - 0.15, 0.15, x1 - x0 + 0.3, 0.82);
    g.strokeStyle = ink(B.gold, 'print'); g.lineWidth = 0.025; g.strokeRect(x0 + 0.15, 0.3, (x1 - x0) / 2 - 0.3, 0.52); g.strokeRect((x0 + x1) / 2 + 0.15, 0.3, (x1 - x0) / 2 - 0.3, 0.52);
  };
  win(-7.9, -1.9, 'BISTRO'); win(1.9, 7.9, 'STEAK · FRITES');
  g.fillStyle = ink(B.green); rect(g, -1.4, 0.05, 2.8, 3.95);
  const gr = g.createLinearGradient(0, 1.6, 0, 3.6); gr.addColorStop(0, '#f6dca4'); gr.addColorStop(1, '#e6b46e');
  g.fillStyle = ink(gr, 'print'); rect(g, -1.1, 1.9, 2.2, 1.8);
  g.fillStyle = ink(B.green, 'print'); rect(g, -0.04, 1.9, 0.08, 1.8);
  g.fillStyle = ink(B.greenLt, 'print'); rect(g, -1.1, 0.25, 2.2, 1.45);
  g.fillStyle = ink(B.brass); rrect(g, 0.75, 1.5, 0.08, 0.8, 0.4); g.fillStyle = ink(B.brass, 'print'); rect(g, -1.2, 0.05, 2.4, 0.08);
  g.fillStyle = ink(B.greenDk); for (const x of [-8.6, 8.15]) rect(g, x, 0, 0.45, 4.3);
  // the awning: oxblood and cream stripes over the whole front, a scalloped edge
  g.fillStyle = ink(B.cream); poly(g, [[-8.9, 4.4], [8.9, 4.4], [9.1, 3.75], [-9.1, 3.75]]);
  g.fillStyle = ink(B.oxblood, 'print'); for (let x = -9.0; x < 9.0; x += 0.7) poly(g, [[x + 0.02, 4.4], [x + 0.37, 4.4], [x + 0.37 + (x + 0.2) * 0.012, 3.75], [x + 0.02 + (x + 0.2) * 0.012, 3.75]]);
  g.fillStyle = ink(B.oxblood); g.beginPath(); g.moveTo(-9.1, 3.78); for (let x = -9.1; x < 9.09; x += 0.7) g.arc(x + 0.35, 3.78, 0.35, PI, 0, true); g.lineTo(9.1, 3.78); g.closePath(); g.fill();
  // wall lanterns and the two potted topiaries
  for (const x of [-9.35, 9.35]) {
    g.fillStyle = ink(B.brass); rect(g, x - 0.05, 2.7, 0.1, 0.3); poly(g, [[x - 0.32, 3.4], [x + 0.32, 3.4], [x, 3.62]]);
    g.fillStyle = ink('#ffe6b0'); poly(g, [[x - 0.26, 3.4], [x + 0.26, 3.4], [x + 0.2, 2.75], [x - 0.2, 2.75]]);
    g.strokeStyle = ink(B.brass, 'print'); stroke(g, [[x, 3.38], [x, 2.78]], 0.02);
  }
}
function frontGym(g, ink) {   // 20 wide: charcoal panels, a long glass front showing the treadmills, the teal sign
  const W = 10, H = 5.6;
  g.fillStyle = ink(B.char); rect(g, -W, 0, 2 * W, H);
  g.strokeStyle = ink('rgba(255,255,255,0.08)', 'print'); for (let x = -W + 1.8; x < W; x += 1.8) stroke(g, [[x, 0.3], [x, H]], 0.02); stroke(g, [[-W, 2.9], [W, 2.9]], 0.02);
  g.fillStyle = ink(B.charDk); rect(g, -W, 0, 2 * W, 0.32);
  g.fillStyle = ink(B.charDk); rect(g, -W - 0.3, H - 0.05, 2 * W + 0.6, 0.4);
  // the sign: a teal band with the mark and the name
  g.fillStyle = ink(B.teal); rect(g, -7.2, 4.6, 14.4, 0.85); g.fillStyle = ink(B.tealDk, 'print'); rect(g, -7.2, 4.6, 14.4, 0.08);
  gymLogo(g, ink, -5.4, 5.0, 0.62, '#f1f2f2');
  text(g, ink, "MR.TREE'S STUDIO", 0.7, 5.02, 0.52, '#f1f2f2', { font: 'Helvetica, Arial, sans-serif', track: 0.06 });
  // the glass front: mullions, the bright room, runners on treadmills seen through it
  const x0 = -8.8, x1 = 5.0, y0 = 0.32, y1 = 4.35;
  g.fillStyle = ink(B.black); rect(g, x0 - 0.15, y0, x1 - x0 + 0.3, y1 - y0 + 0.15);
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#9fb6ba'); gr.addColorStop(1, '#d2e3e2');
  g.fillStyle = ink(gr, 'print'); rect(g, x0, y0, x1 - x0, y1 - y0);
  g.fillStyle = ink('#f2fbfa', 'print'); for (let x = x0 + 0.6; x < x1; x += 1.8) rect(g, x, y1 - 0.3, 1.0, 0.08);
  g.fillStyle = ink('rgba(40,60,66,0.4)', 'print'); for (const x of [-7.6, -4.6, -1.6, 1.4]) { rect(g, x, y0 + 0.15, 2.0, 0.35); rect(g, x + 1.7, y0 + 0.4, 0.14, 1.6); ell(g, x + 0.8, 2.75, 0.24, 0.27); poly(g, [[x + 0.5, 2.48], [x + 1.1, 2.48], [x + 1.05, 1.5], [x + 0.55, 1.5]]); rect(g, x + 0.5, 0.5, 0.18, 1.0); rect(g, x + 0.95, 0.75, 0.18, 0.8); }
  g.fillStyle = ink('rgba(255,255,255,0.3)', 'print'); for (const x of [-8.2, -3.0, 2.0]) poly(g, [[x, y1], [x + 0.9, y1], [x - 0.6, y0], [x - 1.5, y0]].map(([a, b]) => [Math.max(x0, Math.min(x1, a)), b]));
  g.fillStyle = ink(B.black, 'print'); for (let x = x0 + 2.76; x < x1 - 0.1; x += 2.76) rect(g, x - 0.06, y0, 0.12, y1 - y0);
  // the door, the teal stripe, a planter
  g.fillStyle = ink(B.black); rect(g, 5.8, 0.32, 2.7, 3.9);
  const dg = g.createLinearGradient(0, 0.4, 0, 4.1); dg.addColorStop(0, '#9fb6ba'); dg.addColorStop(1, '#d2e3e2');
  g.fillStyle = ink(dg, 'print'); rect(g, 5.95, 0.45, 2.4, 3.65); g.fillStyle = ink(B.steel); rect(g, 6.1, 2.0, 2.1, 0.1);
  text(g, ink, 'PUSH', 7.15, 2.4, 0.16, '#2c2f33', { font: 'Helvetica, Arial, sans-serif' });
  g.fillStyle = ink(B.teal); rect(g, 8.9, 0.32, 0.5, H - 0.4);
  g.fillStyle = ink(B.concrete); rect(g, -9.8, 0, 1.0, 0.9); g.fillStyle = ink(B.leaf); for (let k = 0; k < 6; k++) limb(g, [-9.3, 0.85], [-9.8 + k * 0.2, 1.8 + (k % 2) * 0.2], 0.1, 0.02);
}

// =====================================================================================================================
// the registry
// =====================================================================================================================
export const PROPS = {
  // home
  sofa: { w: 6.2, h: 2.3, d: 2.2, draw: sofa, name: 'White leather sofa' },
  armchair: { w: 2.8, h: 2.5, d: 2.2, draw: armchair, name: 'Brown leather armchair' },
  tv: { w: 5.4, h: 4.0, d: 1.0, draw: tvFront, name: 'TV and console (front)' },
  tvBack: { w: 5.8, h: 4.3, d: 1.0, draw: tvBack, name: 'TV and console (from behind, glowing)' },
  coffeeTable: { w: 3.4, h: 2.2, d: 1.8, draw: coffeeTable, name: 'Glass coffee table' },
  diningTable: { w: 5.6, h: 2.6, d: 2.6, draw: diningTable, name: 'Dark wood dining table' },
  chairWhite: { w: 1.5, h: 2.7, d: 1.2, draw: (g, ink) => chairWhite(g, ink), name: 'Dining chair (front)' },
  chairWhiteBack: { w: 1.5, h: 2.7, d: 1.2, draw: (g, ink) => chairWhite(g, ink, true), name: 'Dining chair (back)' },
  kitchen: { w: 7.0, h: 4.7, d: 1.6, draw: kitchen, name: 'Marble kitchen' },
  island: { w: 4.6, h: 2.5, d: 2.0, draw: island, name: 'Marble island and stools' },
  bedDaughter: { w: 5.4, h: 2.5, d: 2.6, draw: (g, ink) => bed(g, ink, { accent: B.blush }), name: "Daughter's bed" },
  bedSon: { w: 5.4, h: 2.5, d: 2.6, draw: (g, ink) => bed(g, ink, { accent: B.navy }), name: "Son's bed" },
  bedMaster: { w: 8.0, h: 3.0, d: 4.0, draw: (g, ink) => bed(g, ink, { big: true, accent: B.caramel }), name: 'Master bed and bench' },
  nightstand: { w: 1.4, h: 2.3, d: 1.0, draw: nightstand, name: 'Nightstand and lamp' },
  wardrobe: { w: 3.1, h: 4.5, d: 1.2, draw: wardrobe, name: 'Wardrobe' },
  deskSon: { w: 3.3, h: 3.1, d: 1.4, draw: (g, ink) => desk(g, ink, 'son'), name: "Son's desk" },
  deskDaughter: { w: 3.3, h: 3.1, d: 1.4, draw: (g, ink) => desk(g, ink, 'daughter'), name: "Daughter's desk" },
  floorLamp: { w: 2.4, h: 4.0, d: 1.0, draw: floorLamp, name: 'Arc floor lamp' },
  plant: { w: 1.4, h: 3.3, d: 1.0, draw: plant, name: 'Fiddle-leaf fig' },
  mailbox: { w: 1.0, h: 2.2, d: 0.6, draw: mailbox, name: 'Mailbox' },
  // bistro
  booth: { w: 4.9, h: 3.1, d: 1.6, draw: booth, name: 'Green leather booth' },
  table4: { w: 4.0, h: 2.2, d: 2.2, draw: (g, ink) => tableCloth(g, ink, true), name: 'Table for four' },
  table2: { w: 2.5, h: 2.1, d: 1.6, draw: (g, ink) => tableCloth(g, ink, false), name: 'Table for two' },
  bistroChair: { w: 1.4, h: 2.6, d: 1.1, draw: (g, ink) => bistroChair(g, ink), name: 'Bentwood chair (front)' },
  bistroChairBack: { w: 1.4, h: 2.6, d: 1.1, draw: (g, ink) => bistroChair(g, ink, true), name: 'Bentwood chair (back)' },
  lantern: { w: 1.8, h: 3.0, d: 0.8, draw: lantern, name: 'Crystal lantern' },
  kitchenWindow: { w: 4.7, h: 3.8, d: 0.5, draw: (g, ink) => kitchenWindow(g, ink), name: 'Kitchen window (click: steam)' },
  steam0: { w: 1.6, h: 1.4, d: 0.2, draw: (g, ink) => steamPuff(g, ink, 0), name: 'Steam 1' },
  steam1: { w: 1.6, h: 1.4, d: 0.2, draw: (g, ink) => steamPuff(g, ink, 1), name: 'Steam 2' },
  steam2: { w: 1.6, h: 1.4, d: 0.2, draw: (g, ink) => steamPuff(g, ink, 2), name: 'Steam 3' },
  hostStand: { w: 1.5, h: 2.9, d: 0.9, draw: hostStand, name: 'Host stand' },
  menuBoard: { w: 1.5, h: 2.6, d: 1.0, draw: menuBoard, name: 'Chalk menu board' },
  topiary: { w: 1.3, h: 2.5, d: 1.0, draw: topiary, name: 'Potted topiary' },
  steakPlate: { w: 1.1, h: 0.42, d: 0.8, draw: steakPlate, name: 'Steak, served' },
  // gym
  treadmill: { w: 4.3, h: 3.1, d: 1.4, draw: treadmill, name: 'Treadmill' },
  weightRack: { w: 4.7, h: 2.4, d: 1.2, draw: weightRack, name: 'Dumbbell rack' },
  bench: { w: 2.8, h: 1.1, d: 1.0, draw: bench, name: 'Weight bench' },
  kettlebells: { w: 2.0, h: 0.8, d: 0.8, draw: kettlebells, name: 'Kettlebells' },
  exerciseBall: { w: 1.4, h: 1.4, d: 1.3, draw: exerciseBall, name: 'Exercise ball' },
  waterCooler: { w: 1.0, h: 2.7, d: 0.8, draw: waterCooler, name: 'Water cooler' },
  reception: { w: 4.7, h: 2.8, d: 1.6, draw: reception, name: 'Front desk' },
  matBasket: { w: 1.5, h: 1.8, d: 1.0, draw: matBasket, name: 'Rolled mats' },
  // the fronts
  frontHome: { w: 22.8, h: 5.8, d: 0.3, draw: frontHome, name: 'The home, front' },
  frontBistro: { w: 21.0, h: 6.5, d: 0.3, draw: frontBistro, name: 'Bistro 9, front' },
  frontGym: { w: 20.6, h: 6.0, d: 0.3, draw: frontGym, name: "Mr.Tree's Studio, front" },
};

/** One prop's cutout as [pts, paint]. mirror: flip it (a treadmill facing the other way). */
export function propPiece(name, { mirror = false } = {}) {
  const P = PROPS[name], m = mirror ? -1 : 1;
  const draw = (g, ink) => { g.save(); g.scale(m, 1); g.lineCap = 'round'; g.lineJoin = 'round'; P.draw(g, ink); g.restore(); };
  const big = P.w > 10, res = big ? 36 : P.w > 4 ? 70 : 110;
  const [pts, paint] = P2.drawnPiece(draw, { w: P.w, h: P.h, res, simplify: 0.7, finish: false, name: `prop ${name}${mirror ? ' mirrored' : ''}` });
  return [pts, (Pp) => { paint(Pp); Pp.marks('dot', { color: '#2a1608', alpha: 0.06, size: 0.02, density: 0.3 }); Pp.innerShade('#3a2010', { alpha: 0.14, blurPx: 6 }); }];
}
export function propCard(name, { pxPerUnit = 60, sheet = null, seed = 7, mirror = false } = {}) {
  const [pts, paint] = propPiece(name, { mirror });
  return P2.printCard(pts, { pxPerUnit, sheet: sheet || golferSheet(), seed, tooth: 0.16, paint: (P) => { paint(P); P.rim({ width: 0.05 + PROPS[name].h * 0.006 }); } });
}

// =====================================================================================================================
// FLOORS AND WALLS (printed): the floor of a plan, seen from above, and the inside of a wall, seen square on
// =====================================================================================================================
/** paint a floor finish over a rectangle (x0, y0, x1, y1 in plan units, y = depth into the building) */
export function floorFinish(g, kind, x0, y0, x1, y1, seed = 1) {
  const r = rng(seed);
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  if (kind === 'marble') {
    g.fillStyle = B.marble; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const s = 2.4; g.fillStyle = 'rgba(200,188,165,0.18)';
    for (let x = x0, i = 0; x < x1; x += s, i++) for (let y = y0, j = 0; y < y1; y += s, j++) if ((i + j) % 2) g.fillRect(x, y, s, s);
    g.strokeStyle = 'rgba(160,148,128,0.4)'; g.lineWidth = 0.035; g.beginPath(); for (let x = x0; x <= x1; x += s) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0; y <= y1; y += s) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
    const ink = (c) => c; veins(g, ink, x0, y0, x1, y1, { seed, n: Math.round((x1 - x0) * (y1 - y0) / 6), color: 'rgba(140,130,115,0.3)', w: 0.03 });
  } else if (kind === 'hex') {   // cream hexagon mosaic with a charcoal flower every so often, a charcoal border
    g.fillStyle = '#ece4d3'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const s = 0.26, h = s * Math.sqrt(3), P = new Path2D(), D = new Path2D();
    for (let j = 0, y = y0; y < y1 + h; y += h / 2, j++) for (let x = x0 + (j % 2) * 1.5 * s; x < x1 + 3 * s; x += 3 * s) {
      const path = ((Math.floor(x / 1.56) + Math.floor(y / 1.35)) % 3 === 0 && j % 4 < 2) ? D : P;
      path.moveTo(x + s * 0.92, y); for (let k = 1; k <= 6; k++) path.lineTo(x + Math.cos(k * PI / 3) * s * 0.92, y + Math.sin(k * PI / 3) * s * 0.92);
    }
    g.fillStyle = '#f4eee2'; g.fill(P); g.fillStyle = '#3a3836'; g.fill(D);
    g.strokeStyle = '#3a3836'; g.lineWidth = 0.32; g.strokeRect(x0 + 0.35, y0 + 0.35, x1 - x0 - 0.7, y1 - y0 - 0.7);
  } else if (kind === 'rubber') {
    g.fillStyle = B.rubber; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const cols = ['rgba(47,143,138,0.55)', 'rgba(220,220,220,0.35)', 'rgba(224,122,95,0.4)'];
    for (const c of cols) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < (x1 - x0) * (y1 - y0) * 3; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); g.moveTo(x, y); g.arc(x, y, 0.035, 0, PI * 2); } g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.03; g.beginPath(); for (let x = x0; x <= x1; x += 2) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0; y <= y1; y += 2) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
  } else if (kind === 'oak') {
    g.fillStyle = B.oakLt; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let y = y0, row = 0; y < y1; y += 0.5, row++) for (let x = x0 - (row % 3) * 1.1; x < x1; x += 3.3) { g.fillStyle = `rgba(150,100,50,${0.06 + r() * 0.12})`; g.fillRect(x, y, 3.25, 0.46); }
    g.strokeStyle = 'rgba(120,80,40,0.35)'; g.lineWidth = 0.02; g.beginPath(); for (let y = y0; y < y1; y += 0.5) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
  } else if (kind === 'lightOak') {   // pale oak boards running across the room, staggered joints, a soft grain
    g.fillStyle = '#e6d0aa'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let y = y0, row = 0; y < y1; y += 0.42, row++) for (let x = x0 - ((row * 1.37) % 2.8); x < x1; x += 2.8) {
      g.fillStyle = `rgba(${170 + r() * 30},${125 + r() * 25},${70 + r() * 20},${0.06 + r() * 0.12})`; g.fillRect(x, y, 2.76, 0.39);
      g.strokeStyle = 'rgba(150,105,55,0.18)'; g.lineWidth = 0.012; g.beginPath(); for (let k = 0; k < 2; k++) { const yy = y + 0.1 + k * 0.16 + r() * 0.05; g.moveTo(x + 0.1, yy); g.bezierCurveTo(x + 0.9, yy + 0.04, x + 1.8, yy - 0.04, x + 2.6, yy + 0.02); } g.stroke();
      g.fillStyle = 'rgba(140,95,50,0.35)'; g.fillRect(x + 2.76, y, 0.03, 0.39);
    }
    g.strokeStyle = 'rgba(140,95,50,0.3)'; g.lineWidth = 0.02; g.beginPath(); for (let y = y0; y < y1; y += 0.42) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
  } else if (kind === 'stone') {   // the paving outside a door
    g.fillStyle = '#d8d0c0'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = 'rgba(140,128,108,0.5)'; g.lineWidth = 0.04; g.beginPath(); for (let x = x0; x <= x1; x += 1.6) { g.moveTo(x, y0); g.lineTo(x, y1); } for (let y = y0; y <= y1; y += 1.6) { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
  }
  g.restore();
}
/** a rug, a mat: a soft rectangle printed on a floor (cx, cy centre, w x d) */
export function rug(g, cx, cy, w, d, color, { border = null, stripes = false } = {}) {
  g.save(); g.fillStyle = 'rgba(40,25,10,0.15)'; g.fillRect(cx - w / 2 + 0.08, cy - d / 2 - 0.08, w, d);
  g.fillStyle = color; g.beginPath(); g.roundRect ? g.roundRect(cx - w / 2, cy - d / 2, w, d, 0.15) : g.rect(cx - w / 2, cy - d / 2, w, d); g.fill();
  if (border) { g.strokeStyle = border; g.lineWidth = 0.12; g.strokeRect(cx - w / 2 + 0.25, cy - d / 2 + 0.25, w - 0.5, d - 0.5); }
  if (stripes) { g.fillStyle = 'rgba(255,255,255,0.14)'; for (let x = cx - w / 2 + 0.3; x < cx + w / 2; x += 0.6) g.fillRect(x, cy - d / 2, 0.2, d); }
  g.restore();
}

/** the inside of a wall, seen square on: x 0..len along the wall, y 0..h (y up). kind: 'home' | 'bistro' | 'gym' */
export function wallInside(g, kind, len, h, { art = false, mirror = false, seed = 1 } = {}) {
  const ink = (c) => c;
  if (kind === 'home') {
    g.fillStyle = B.wallIn; g.fillRect(0, 0, len, h);
    g.fillStyle = B.wallInDk; g.fillRect(0, 0, len, 0.22); g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, h - 0.15, len, 0.15);
    if (art) {   // a large framed abstract: caramel, navy and cream shapes
      const x = len / 2 - 2.2, y = 2.6; g.fillStyle = B.darkWood; g.fillRect(x - 0.12, y - 0.12, 4.64, 2.14);
      g.fillStyle = '#f6f0e4'; g.fillRect(x, y, 4.4, 1.9);
      g.fillStyle = B.caramel; g.beginPath(); g.arc(x + 1.3, y + 0.9, 0.6, 0, PI * 2); g.fill();
      g.fillStyle = B.navy; g.fillRect(x + 2.2, y + 0.3, 1.3, 1.3); g.fillStyle = B.blush; g.beginPath(); g.ellipse(x + 3.0, y + 0.6, 0.6, 0.35, 0, 0, PI * 2); g.fill();
    }
  } else if (kind === 'bistro') {   // patterned tiles to the dado, a brass rail, warm cream above with framed mirrors
    g.fillStyle = '#efe3c9'; g.fillRect(0, 0, len, h);
    const s = 0.5, top = 2.4;
    for (let x = 0, i = 0; x < len; x += s, i++) for (let y = 0, j = 0; y < top; y += s, j++) {
      g.fillStyle = B.tileA; g.fillRect(x, y, s, s);
      g.fillStyle = B.tileB; g.beginPath(); g.moveTo(x + s / 2, y + 0.05); g.lineTo(x + s - 0.05, y + s / 2); g.lineTo(x + s / 2, y + s - 0.05); g.lineTo(x + 0.05, y + s / 2); g.closePath(); g.fill();
      g.fillStyle = (i + j) % 2 ? B.tileC : B.tileD; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.17, 0, PI * 2); g.fill();
      g.fillStyle = B.tileA; for (const [cx, cy] of [[x, y], [x + s, y], [x, y + s], [x + s, y + s]]) { g.beginPath(); g.arc(cx, cy, s * 0.14, 0, PI * 2); g.fill(); }
      g.strokeStyle = 'rgba(80,60,40,0.25)'; g.lineWidth = 0.015; g.strokeRect(x, y, s, s);
    }
    g.fillStyle = B.brass; g.fillRect(0, top, len, 0.1); g.fillStyle = B.chairWood; g.fillRect(0, 0, len, 0.25);
    if (art) for (let x = 1.6; x < len - 1.2; x += 4.2) {   // arched mirrors in dark frames
      g.fillStyle = B.chairWood; g.beginPath(); g.moveTo(x - 0.75, 2.75); g.lineTo(x - 0.75, 4.0); g.arc(x, 4.0, 0.75, PI, 0, true); g.lineTo(x + 0.75, 2.75); g.closePath(); g.fill();
      const gr = g.createLinearGradient(x - 0.6, 2.9, x + 0.6, 4.6); gr.addColorStop(0, '#d9dcd8'); gr.addColorStop(1, '#f3eedf');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 0.62, 2.88); g.lineTo(x - 0.62, 4.0); g.arc(x, 4.0, 0.62, PI, 0, true); g.lineTo(x + 0.62, 2.88); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(x - 0.4, 3.0); g.lineTo(x - 0.1, 3.0); g.lineTo(x - 0.45, 3.9); g.closePath(); g.fill();
    }
  } else if (kind === 'gym') {   // charcoal below, white above, a teal stripe, mirrors on the back wall
    g.fillStyle = '#eef0f0'; g.fillRect(0, 0, len, h); g.fillStyle = B.charLt; g.fillRect(0, 0, len, 1.2); g.fillStyle = B.teal; g.fillRect(0, 1.2, len, 0.22);
    if (art) {
      for (let x = 0.5; x < len - 0.5; x += 3.1) { g.fillStyle = B.steelDk; g.fillRect(x - 0.06, 1.5, 3.02, 3.0); const gr = g.createLinearGradient(x, 1.5, x + 3, 4.5); gr.addColorStop(0, '#c9d7da'); gr.addColorStop(1, '#eef4f4'); g.fillStyle = gr; g.fillRect(x, 1.56, 2.9, 2.88); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(x + 0.4, 4.44); g.lineTo(x + 1.0, 4.44); g.lineTo(x + 0.2, 1.56); g.lineTo(x - 0.0, 1.56); g.closePath(); g.fill(); }
    }
  }
  if (mirror) {}   // (walls are symmetric enough)
}

// =====================================================================================================================
// THE PLANS: rooms, walls and where everything stands (x across the front from the left corner, z in from the front)
// =====================================================================================================================
// item: [prop, x, z, opts]  (opts: y lift, mirror). people: [who, view, pose, x, z, opts] for the preview.
// walls: [x0, z0, x1, z1, h] inside partitions (half height, so the camera sees every room); door: gap in the front.
export const PLANS = {
  home: {
    name: 'The home', w: 22, d: 26, wallH: 5.2, kind: 'home', front: 'frontHome', door: { x: 17.0, w: 2.2 },
    rooms: [
      { name: 'Living room', x0: 0, z0: 0, x1: 22, z1: 8.5, floor: 'marble' },
      { name: 'Dining', x0: 0, z0: 8.5, x1: 14, z1: 13.5, floor: 'marble' },
      { name: 'Kitchen', x0: 14, z0: 8.5, x1: 22, z1: 13.5, floor: 'marble' },
      { name: 'Hall', x0: 9.5, z0: 13.5, x1: 12.5, z1: 20, floor: 'marble' },
      { name: "Daughter's room", x0: 0, z0: 13.5, x1: 9.5, z1: 20, floor: 'marble' },
      { name: "Son's room", x0: 12.5, z0: 13.5, x1: 22, z1: 20, floor: 'marble' },
      { name: 'Master bedroom', x0: 0, z0: 20, x1: 22, z1: 26, floor: 'marble' },
    ],
    rugs: [[9, 4.2, 8.4, 5.2, '#e9dfcc', B.caramel], [4.8, 17.4, 4.8, 3.2, '#efe8db', null], [17.2, 17.4, 4.8, 3.2, '#e4e0d6', null], [11, 23.4, 9, 4, '#e9dfcc', B.caramel]],
    walls: [[0, 13.5, 9.5, 13.5, 2.6], [12.5, 13.5, 14, 13.5, 2.6], [14, 13.5, 22, 13.5, 2.6], [9.5, 13.5, 9.5, 15.0, 2.6], [9.5, 17.6, 9.5, 20, 2.6], [12.5, 13.5, 12.5, 15.0, 2.6], [12.5, 17.6, 12.5, 20, 2.6],
      [0, 20, 9.8, 20, 2.6], [12.2, 20, 22, 20, 2.6]],
    items: [
      ['tvBack', 9, 1.0], ['coffeeTable', 9, 3.4], ['sofa', 9, 5.9], ['armchair', 14.2, 5.2], ['floorLamp', 3.6, 6.4], ['plant', 20.6, 6.8],
      ['chairWhite', 7.4, 12.2], ['chairWhite', 9.6, 12.2], ['chairWhite', 11.8, 12.2], ['diningTable', 9.6, 11.0], ['chairWhiteBack', 7.4, 9.7], ['chairWhiteBack', 11.8, 9.7],
      ['kitchen', 18.2, 13.32], ['island', 18.0, 10.4],
      ['wardrobe', 2.0, 15.0], ['bedDaughter', 4.8, 18.4], ['deskDaughter', 7.4, 14.6],
      ['wardrobe', 20.0, 15.0], ['bedSon', 17.4, 18.4], ['deskSon', 14.8, 14.6],
      ['nightstand', 6.0, 24.4], ['bedMaster', 9.6, 24.4], ['plant', 19.8, 22.0], ['wardrobe', 16.2, 25.0], ['nightstand', 2.6, 21.2],
    ],
    people: [['wife', 'front', 'sit', 8.0, 5.6], ['son', 'front', 'read', 14.2, 4.9], ['cat', null, 'curl', 10.4, 5.7, { y: 0.95 }], ['daughter', 'side', 'sleep', 4.4, 18.2, { y: 0.98 }], ['golfer', 'back', 'stand', 16.6, 3.2]],
    labels: [['Living', 3.2, 1.5], ['Dining', 2.6, 10.8], ['Kitchen', 20.4, 9.2], ['Hall', 11, 16.8], ["Daughter's room", 4.75, 19.2], ["Son's room", 17.25, 19.2], ['Master bedroom', 11, 25.3]],
  },
  bistro: {
    name: 'Bistro 9', w: 20, d: 16, wallH: 5.6, kind: 'bistro', front: 'frontBistro', door: { x: 10, w: 2.4 }, beams: [8.4, 13.4],
    rooms: [{ name: 'Dining room', x0: 0, z0: 0, x1: 20, z1: 16, floor: 'lightOak' }],
    rugs: [],
    walls: [],
    items: [
      ['kitchenWindow', 14.8, 15.84], ['booth', 3.4, 15.0], ['table4', 3.4, 13.4], ['bistroChairBack', 2.4, 12.0], ['bistroChairBack', 4.4, 12.0],
      ['booth', 8.8, 15.0], ['table4', 8.8, 13.4], ['bistroChairBack', 7.8, 12.0], ['bistroChairBack', 9.8, 12.0],
      ['bistroChair', 3.0, 9.4], ['bistroChair', 5.0, 9.4], ['table4', 4.0, 8.4], ['bistroChairBack', 3.0, 7.1], ['bistroChairBack', 5.0, 7.1],
      ['bistroChair', 9.5, 9.4], ['bistroChair', 11.5, 9.4], ['table4', 10.5, 8.4], ['bistroChairBack', 9.5, 7.1], ['bistroChairBack', 11.5, 7.1],
      ['bistroChair', 18.0, 9.4], ['table4', 17.0, 8.4], ['bistroChairBack', 16.0, 7.1], ['bistroChairBack', 18.0, 7.1],
      ['bistroChair', 3.6, 4.0], ['table2', 3.6, 3.0], ['bistroChair', 16.6, 4.0], ['table2', 16.6, 3.0], ['hostStand', 13.0, 1.6],
      ['lantern', 4.0, 8.4, { y: 2.6 }], ['lantern', 10.5, 8.4, { y: 2.6 }], ['lantern', 17.0, 8.4, { y: 2.6 }], ['lantern', 6.1, 13.4, { y: 2.6 }],
    ],
    people: [['dinerA', 'front', 'eat', 2.4, 14.6], ['dinerB', 'front', 'sit', 4.4, 14.6], ['dinerC', 'front', 'eat', 9.5, 9.0], ['dinerD', 'front', 'sit', 11.5, 9.0], ['dinerC', 'back', 'sit', 2.4, 12.3],
      ['golfer-seat', 'front', 'eat', 16.0, 9.0], ['wife', 'front', 'eat', 18.0, 9.0], ['son', 'back', 'sit', 16.0, 7.4], ['daughter', 'back', 'sit', 18.0, 7.4],
      ['waiter', 'side', 'stepL', 13.6, 11.2, { carry: true }], ['waitress', 'front', 'stand', 7.0, 5.4], ['dinerB', 'front', 'sit', 3.6, 4.4]],
    labels: [['Booths', 6.1, 15.4], ['Kitchen window', 14.8, 14.6], ['Tables', 10.5, 10.6], ['Host', 13.0, 0.6], ['Door', 10, -0.8]],
  },
  gym: {
    name: "Mr.Tree's Studio", w: 20, d: 16, wallH: 5.6, kind: 'gym', front: 'frontGym', door: { x: 17.2, w: 2.6 },
    rooms: [{ name: 'Gym floor', x0: 0, z0: 0, x1: 20, z1: 16, floor: 'rubber' }, { name: 'Studio', x0: 7.5, z0: 9, x1: 20, z1: 16, floor: 'oak' }],
    rugs: [[10.8, 11.2, 4.2, 1.4, B.sage], [15.8, 11.2, 4.2, 1.4, B.lavender], [10.8, 14.0, 4.2, 1.4, B.coral], [15.8, 14.0, 4.2, 1.4, B.sky2]],
    walls: [],
    items: [
      ['treadmill', 3.4, 13.4, { mirror: true }], ['treadmill', 3.4, 10.0, { mirror: true }], ['treadmill', 3.4, 6.6, { mirror: true }],
      ['weightRack', 10.2, 6.4], ['bench', 10.2, 4.4], ['kettlebells', 13.4, 6.6], ['matBasket', 19.0, 15.2], ['exerciseBall', 18.9, 9.6], ['waterCooler', 19.2, 6.0], ['reception', 13.4, 2.0], ['plant', 0.9, 1.4],
    ],
    people: [['gymC', 'side', 'stepL', 3.65, 13.2, { facing: 'left', y: 0.52 }], ['golfer', 'side', 'runL', 3.65, 9.8, { facing: 'left', y: 0.52 }], ['gymD', 'side', 'stepR', 3.65, 6.4, { facing: 'left', y: 0.52 }],
      ['instructor', 'front', 'stepL', 13.3, 12.6], ['gymB', 'side', 'lunge', 10.8, 13.9], ['gymD', 'front', 'armsUp', 15.8, 13.9], ['gymB', 'front', 'armsUp', 15.8, 11.1], ['gymA', 'front', 'curl', 12.4, 5.2]],
    labels: [['Treadmills', 3.4, 15.2], ['Weights', 10.2, 7.8], ['Yoga mats', 13.3, 15.3], ['Front desk', 13.4, 0.7], ['Door', 17.2, -0.8]],
  },
};
