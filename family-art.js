// family-art.js — the golfer's family as flat paper cutouts, in his style (golfer-art.js): his wife, their teenage
// son and daughter, and a round grey British Shorthair. Units as his: y up, feet on y = 0, x = 0 the centre line, an
// adult drawn on his frame (hip 1.5, shoulder 2.4, head 3.0) and scaled to each one's height.
// People: views front / side (drawn facing right; 'left' mirrors) / back. Poses: stand, stepL / stepR (walking: his
// or her LEFT / RIGHT leg forward), sit (hands in the lap: watching TV), eat (fork up), read (an open book), sleep
// (lying under a blanket, side view only). The cat: side stand / walkA / walkB, front sit, back sit, curl (asleep).
import * as P2 from './lib/paperkit-2d.js';
import { SHAPES, golferSheet, HERO_H } from './golfer-art.js';
const { ell, blob, limb, stroke, big, at, rrect } = SHAPES;
const PI = Math.PI;

const DENIM0 = { jeans: '#4f6f9c', jeansDk: '#3e5a84', jeansFar: '#3a527a', jeansLt: '#6a89b4', stitch: 'rgba(240,210,150,0.75)' };
const WHITE0 = { shirt: '#f6f2e8', shirtDk: '#e3ddd0' };
// the working palettes: a figure's own top and bottom (PEOPLE) are swapped in for the length of one drawing
const DENIM = { ...DENIM0 }, WHITE = { ...WHITE0 };
let CARRY = false;   // the waiter's plate, for one drawing
export const FAMILY = {
  wife: { name: 'Wife', scale: 0.93, skin: '#ecc7a6', skinDk: '#d8a983', cheek: 'rgba(222,120,110,0.42)', lip: '#b8443e', hair: '#8c3d1f', hairLt: '#a8542d', hairDk: '#6a2c15',
    style: 'bob', jacket: '#25345a', jacketDk: '#1a2644', sleeves: 'long', shoe: '#7a4a2e', shoeLt: '#a06a46', sole: '#4a2c1a', lashes: true },
  son: { name: 'Son', scale: 0.9, skin: '#c48a5c', skinDk: '#a86f45', cheek: 'rgba(200,110,80,0.35)', lip: '#6e2c22', hair: '#1f1a17', hairLt: '#3a322c', hairDk: '#141110',
    style: 'buzz', jacket: null, sleeves: 'short', shoe: '#f2eee6', shoeLt: '#c9c2b4', sole: '#8a8378', lashes: false },
  daughter: { name: 'Daughter', scale: 0.88, skin: '#dcae86', skinDk: '#c39066', cheek: 'rgba(222,120,110,0.4)', lip: '#b0524a', hair: '#3c2519', hairLt: '#573726', hairDk: '#2a190f',
    style: 'long', jacket: null, sleeves: 'long', shoe: '#f2eee6', shoeLt: '#c9c2b4', sole: '#8a8378', lashes: true },
};

// The background people of the restaurant and the gym, on the same figure: top / bottom swap the white shirt and the
// jeans; vest (a waistcoat over shirt sleeves), bowtie, apron, headset; hair style buzz / short / bob / long / pony.
const BLACK = { jeans: '#2b2a29', jeansDk: '#211f1e', jeansFar: '#1b1a19', jeansLt: '#3a3836', stitch: 'rgba(0,0,0,0)' };
const LEGGING = { jeans: '#2c2f36', jeansDk: '#23262b', jeansFar: '#1d2025', jeansLt: '#3d414a', stitch: 'rgba(0,0,0,0)' };
const top = (shirt) => ({ shirt, shirtDk: P2.shade(shirt, -0.14) });
const sneaker = { shoe: '#f2eee6', shoeLt: '#c9c2b4', sole: '#8a8378' }, black = { shoe: '#24201d', shoeLt: '#4a433d', sole: '#141110' };
const face0 = { cheek: 'rgba(214,118,96,0.36)', lip: '#8a3a30', lashes: false };
export const PEOPLE = {
  waiter: { name: 'Waiter', scale: 0.96, ...face0, skin: '#d9a47c', skinDk: '#bf8a62', hair: '#2b2420', hairLt: '#3f352f', hairDk: '#1d1815', style: 'short',
    jacket: '#22201f', jacketDk: '#151413', vest: true, bowtie: '#151413', apron: '#1d1c1b', sleeves: 'long', bottom: BLACK, ...black },
  waitress: { name: 'Waitress', scale: 0.92, ...face0, lip: '#b0443e', lashes: true, skin: '#f0cdb0', skinDk: '#dcae8c', hair: '#5a3a24', hairLt: '#74503a', hairDk: '#40281a', style: 'pony', tie: '#151413',
    jacket: '#22201f', jacketDk: '#151413', vest: true, bowtie: '#151413', apron: '#1d1c1b', sleeves: 'long', bottom: BLACK, ...black },
  dinerA: { name: 'Diner', scale: 0.97, ...face0, skin: '#e8bf9c', skinDk: '#d0a07c', hair: '#c9c4bc', hairLt: '#e2ded8', hairDk: '#a8a39b', style: 'short',
    sleeves: 'long', top: top('#3c4f6e'), bottom: { jeans: '#c2ad86', jeansDk: '#ab966f', jeansFar: '#9c8862', jeansLt: '#d3c09c', stitch: 'rgba(0,0,0,0)' }, shoe: '#6a4228', shoeLt: '#8a5a38', sole: '#3a2414' },
  dinerB: { name: 'Diner', scale: 0.92, ...face0, lip: '#b8443e', lashes: true, skin: '#f2d2b6', skinDk: '#dcb294', hair: '#d8b56a', hairLt: '#e8cc8a', hairDk: '#b8944c', style: 'bob',
    sleeves: 'long', top: top('#8fa27a'), bottom: BLACK, ...black },
  dinerC: { name: 'Diner', scale: 0.98, ...face0, skin: '#8a5a3a', skinDk: '#6f472c', hair: '#1a1614', hairLt: '#2e2724', hairDk: '#100d0c', style: 'buzz',
    sleeves: 'long', top: top('#7a2e2e'), ...black },
  dinerD: { name: 'Diner', scale: 0.91, ...face0, lip: '#b0443e', lashes: true, skin: '#e7c09a', skinDk: '#cfa47c', hair: '#1c1714', hairLt: '#332a25', hairDk: '#120e0c', style: 'long',
    sleeves: 'long', top: top('#c99a3a'), ...sneaker },
  instructor: { name: 'Instructor', scale: 0.93, ...face0, lip: '#b0443e', lashes: true, skin: '#e0b28a', skinDk: '#c8966e', hair: '#b98a4a', hairLt: '#d0a463', hairDk: '#94693a', style: 'pony', tie: '#2f8f8a',
    sleeves: 'short', top: top('#2f8f8a'), bottom: LEGGING, headset: true, ...sneaker },
  gymA: { name: 'Gym-goer', scale: 0.97, ...face0, skin: '#c99872', skinDk: '#ae7d58', hair: '#4a3222', hairLt: '#634634', hairDk: '#341f13', style: 'short',
    sleeves: 'short', top: top('#e07a5f'), bottom: { jeans: '#6b6f76', jeansDk: '#5a5e65', jeansFar: '#4f5359', jeansLt: '#80848b', stitch: 'rgba(0,0,0,0)' }, ...sneaker },
  gymB: { name: 'Gym-goer', scale: 0.91, ...face0, lip: '#9c4038', lashes: true, skin: '#9c6b47', skinDk: '#835637', hair: '#1c1714', hairLt: '#332a25', hairDk: '#120e0c', style: 'pony', tie: '#e07a5f',
    sleeves: 'short', top: top('#9f8fc4'), bottom: LEGGING, ...sneaker },
  gymC: { name: 'Gym-goer', scale: 0.99, ...face0, skin: '#6f4a30', skinDk: '#5a3a24', hair: '#141110', hairLt: '#2a2420', hairDk: '#0c0a09', style: 'buzz',
    sleeves: 'short', top: top('#e0b44a'), bottom: LEGGING, ...sneaker },
  gymD: { name: 'Gym-goer', scale: 0.9, ...face0, lip: '#b0443e', lashes: true, skin: '#f0cdb0', skinDk: '#dcae8c', hair: '#8c3d1f', hairLt: '#a8542d', hairDk: '#6a2c15', style: 'bob',
    sleeves: 'short', top: top('#7fb0cf'), bottom: LEGGING, ...sneaker },
};

// ---------- heads ----------
function face(g, ink, S, x, y, { side = false, closed = false, down = false } = {}) {
  // eyes: [x, rx] pairs; side = the three-quarter face (far eye narrower, set toward the far cheek)
  const eyes = side ? [[x + 0.06, 0.052], [x + 0.3, 0.04]] : [[x - 0.15, 0.054], [x + 0.15, 0.054]];
  g.fillStyle = ink(S.cheek, 'print'); for (const [ex] of eyes) ell(g, ex + (side ? -0.06 : (ex < x ? -0.1 : 0.1)), y - 0.13, side && ex > x + 0.2 ? 0.05 : 0.09, 0.06);
  g.strokeStyle = ink('#2a1b14', 'print'); g.lineCap = 'round';
  if (closed || down) for (const [ex, rx] of eyes) { g.lineWidth = 0.03; g.beginPath(); g.ellipse(ex, y - (down ? 0.03 : 0.01), rx * 1.15, 0.045, 0, 0.15, PI - 0.15); g.stroke(); }
  else {
    g.fillStyle = ink('#2a1b14', 'print'); for (const [ex, rx] of eyes) ell(g, ex, y - 0.02, rx, 0.076);
    g.fillStyle = ink('#fff8ea', 'print'); for (const [ex, rx] of eyes) ell(g, ex + rx * 0.35, y + 0.005, 0.015, 0.017);
  }
  if (S.lashes && !closed) { g.strokeStyle = ink('#2a1b14', 'print'); for (const [ex, rx] of eyes) { const o = ex < x + 0.2 && !side ? -1 : 1, sx = side ? 1 : o; stroke(g, [[ex + sx * rx * 0.9, y + 0.03], [ex + sx * (rx + 0.05), y + 0.07]], 0.022); } }
  g.strokeStyle = ink(S.hairDk, 'print');
  for (const [ex, rx] of eyes) stroke(g, [[ex - rx - 0.03, y + 0.09], [ex, y + 0.115], [ex + rx + 0.03, y + 0.09]], S.lashes ? 0.026 : 0.034);
  if (side) { g.fillStyle = ink(S.skinDk, 'print'); g.beginPath(); g.moveTo(x + 0.21, y - 0.03); g.quadraticCurveTo(x + 0.27, y - 0.12, x + 0.22, y - 0.15); g.quadraticCurveTo(x + 0.18, y - 0.14, x + 0.21, y - 0.03); g.fill(); }
  else { g.fillStyle = ink(S.skinDk, 'print'); ell(g, x, y - 0.12, 0.045, 0.035); }
  const mx = side ? x + 0.2 : x, mw = side ? 0.14 : 0.15;
  if (closed) { g.strokeStyle = ink(S.lip, 'print'); stroke(g, [[mx - mw * 0.5, y - 0.26], [mx, y - 0.29], [mx + mw * 0.5, y - 0.26]], 0.026); return; }
  g.fillStyle = ink(S.lip, 'print'); g.beginPath(); g.moveTo(mx - mw, y - 0.22); g.quadraticCurveTo(mx, y - 0.4, mx + mw, y - 0.22); g.quadraticCurveTo(mx, y - 0.27, mx - mw, y - 0.22); g.fill();
  g.fillStyle = ink('#fbf4e6', 'print'); g.beginPath(); g.moveTo(mx - mw * 0.8, y - 0.235); g.quadraticCurveTo(mx, y - 0.285, mx + mw * 0.8, y - 0.235); g.quadraticCurveTo(mx, y - 0.262, mx - mw * 0.8, y - 0.235); g.fill();
}
/** hair behind the head (the long fall, the back of a bob), drawn before the face */
function hairBehind(g, ink, S, x, y, view) {
  g.fillStyle = ink(S.hairDk);
  if (S.style === 'pony') {   // the tail, out from the back of the head and down to the shoulders
    if (view === 'side') { blob(g, [[x - 0.36, y + 0.3], [x - 0.6, y + 0.22], [x - 0.8, y - 0.3], [x - 0.74, y - 0.72], [x - 0.56, y - 0.5], [x - 0.5, y - 0.1]], 0.8); g.fillStyle = ink(S.tie || '#2f8f8a'); ell(g, x - 0.5, y + 0.2, 0.08, 0.1); }
    return;
  }
  if (S.style === 'long') {
    if (view === 'side') blob(g, [[x - 0.5, y + 0.3], [x + 0.05, y + 0.45], [x - 0.05, y - 0.5], [x - 0.3, y - 1.12], [x - 0.62, y - 1.05], [x - 0.6, y - 0.2]], 0.7);
    else blob(g, [[x - 0.52, y + 0.3], [x + 0.52, y + 0.3], [x + 0.6, y - 0.55], [x + 0.56, y - 1.08], [x - 0.56, y - 1.08], [x - 0.6, y - 0.55]], 0.65);
  } else if (S.style === 'bob') {
    if (view === 'side') blob(g, [[x - 0.52, y + 0.3], [x + 0.05, y + 0.45], [x - 0.02, y - 0.32], [x - 0.3, y - 0.4], [x - 0.56, y - 0.3]], 0.7);
    else blob(g, [[x - 0.52, y + 0.3], [x + 0.52, y + 0.3], [x + 0.56, y - 0.3], [x + 0.4, y - 0.4], [x - 0.4, y - 0.4], [x - 0.56, y - 0.3]], 0.65);
  }
}
function headFront(g, ink, S, x, y, o = {}) {
  if (!o.noBack) hairBehind(g, ink, S, x, y, 'front');
  if (S.style === 'buzz' || S.style === 'short' || S.style === 'pony') { g.fillStyle = ink(S.skin); ell(g, x - 0.42, y - 0.02, 0.09, 0.13); ell(g, x + 0.42, y - 0.02, 0.09, 0.13); }
  g.fillStyle = ink(S.skin); ell(g, x, y, 0.42, 0.46);
  face(g, ink, S, x, y, o);
  g.fillStyle = ink(S.hair);
  if (S.style === 'short') {   // a crop with a soft quiff swept up at the front
    g.beginPath(); g.ellipse(x, y + 0.04, 0.46, 0.52, 0, 0.1, PI - 0.1); g.quadraticCurveTo(x - 0.3, y + 0.28, x - 0.05, y + 0.34); g.quadraticCurveTo(x + 0.3, y + 0.3, x + 0.45, y + 0.1); g.closePath(); g.fill();
    g.fillStyle = ink(S.hairLt); blob(g, [[x - 0.34, y + 0.36], [x - 0.1, y + 0.62], [x + 0.3, y + 0.6], [x + 0.36, y + 0.42], [x, y + 0.4]], 0.8);
    g.strokeStyle = ink('rgba(255,235,210,0.18)', 'print'); for (const k of [-0.2, 0, 0.2]) stroke(g, [[x + k - 0.06, y + 0.4], [x + k + 0.06, y + 0.56]], 0.014);
  } else if (S.style === 'buzz') {   // a close crop: a thin dark cap with a soft hairline
    g.beginPath(); g.ellipse(x, y + 0.02, 0.45, 0.5, 0, 0.12, PI - 0.12); g.quadraticCurveTo(x - 0.3, y + 0.3, x, y + 0.31); g.quadraticCurveTo(x + 0.3, y + 0.3, x + 0.44, y + 0.08); g.closePath(); g.fill();
    g.fillStyle = ink('rgba(255,255,255,0.08)', 'print'); for (let i = 0; i < 40; i++) { const a = 0.3 + i / 40 * (PI - 0.6), r = 0.36 + (i % 3) * 0.04; ell(g, x + Math.cos(a) * r, y + 0.05 + Math.sin(a) * r * 1.05, 0.012, 0.012); }
  } else {
    // the crown, the parting on HER left (our right, x > 0), the sweep across the brow toward our left
    const p = x + 0.16, low = S.style === 'bob' ? y - 0.34 : S.style === 'pony' ? y + 0.02 : y - 0.5;
    g.beginPath(); g.moveTo(x - 0.5, low); g.quadraticCurveTo(x - 0.56, y + 0.4, x - 0.1, y + 0.5); g.quadraticCurveTo(p, y + 0.54, p, y + 0.5);
    g.quadraticCurveTo(x + 0.52, y + 0.42, x + 0.5, low); g.lineTo(x + 0.38, low + 0.02); g.quadraticCurveTo(x + 0.4, y + 0.1, x + 0.26, y + 0.24);
    g.quadraticCurveTo(x + 0.02, y + 0.12, x - 0.36, y + 0.1); g.quadraticCurveTo(x - 0.4, y - 0.1, x - 0.38, low + 0.02); g.closePath(); g.fill();
    g.fillStyle = ink(S.hairLt); g.beginPath(); g.moveTo(p - 0.02, y + 0.48); g.quadraticCurveTo(x - 0.1, y + 0.38, x - 0.4, y + 0.1); g.quadraticCurveTo(x - 0.05, y + 0.22, p - 0.06, y + 0.4); g.closePath(); g.fill();
    g.strokeStyle = ink('rgba(255,225,200,0.22)', 'print'); for (const k of [-0.25, -0.05, 0.3]) stroke(g, [[x + k, y + 0.42], [x + k * 1.25, low + 0.2]], 0.014);
    if (S.style === 'long') { g.fillStyle = ink(S.hair); blob(g, [[x - 0.5, y - 0.3], [x - 0.36, y - 0.32], [x - 0.42, y - 1.05], [x - 0.58, y - 1.0]], 0.8); blob(g, [[x + 0.36, y - 0.3], [x + 0.5, y - 0.3], [x + 0.58, y - 1.0], [x + 0.42, y - 1.05]], 0.8); }
  }
}
function headBack(g, ink, S, x, y) {
  g.fillStyle = ink(S.skin); ell(g, x - 0.42, y - 0.02, 0.09, 0.13); ell(g, x + 0.42, y - 0.02, 0.09, 0.13); ell(g, x, y, 0.42, 0.46);
  g.fillStyle = ink(S.hair);
  if (S.style === 'buzz' || S.style === 'short') { g.beginPath(); g.ellipse(x, y + 0.02, S.style === 'short' ? 0.46 : 0.44, S.style === 'short' ? 0.54 : 0.5, 0, -0.35, PI + 0.35); g.closePath(); g.fill(); g.fillStyle = ink('rgba(255,255,255,0.08)', 'print'); for (let i = 0; i < 40; i++) ell(g, x - 0.35 + (i % 8) * 0.1, y - 0.1 + Math.floor(i / 8) * 0.12, 0.012, 0.012); return; }
  if (S.style === 'pony') {   // pulled back smooth, the tail hanging down the middle
    g.beginPath(); g.ellipse(x, y + 0.02, 0.45, 0.52, 0, -0.5, PI + 0.5); g.closePath(); g.fill();
    g.fillStyle = ink(S.hairDk); blob(g, [[x - 0.17, y + 0.05], [x + 0.17, y + 0.05], [x + 0.22, y - 0.5], [x + 0.08, y - 0.88], [x - 0.08, y - 0.88], [x - 0.22, y - 0.5]], 0.8);
    g.fillStyle = ink(S.tie || '#2f8f8a'); rrect(g, x - 0.12, y - 0.02, 0.24, 0.1, 0.5);
    g.strokeStyle = ink('rgba(30,10,4,0.3)', 'print'); for (const k of [-0.25, 0, 0.25]) stroke(g, [[x + k, y + 0.42], [x + k * 0.3, y + 0.08]], 0.016);
    return;
  }
  const low = S.style === 'bob' ? y - 0.42 : y - 1.1;
  blob(g, [[x - 0.5, y + 0.36], [x, y + 0.55], [x + 0.5, y + 0.36], [x + 0.58, low + 0.3], [x + 0.5, low], [x - 0.5, low], [x - 0.58, low + 0.3]], 0.7);
  g.fillStyle = ink(S.hairLt); blob(g, [[x - 0.18, y + 0.45], [x + 0.2, y + 0.45], [x + 0.26, low + 0.25], [x - 0.24, low + 0.25]], 0.7);
  g.strokeStyle = ink('rgba(30,10,4,0.3)', 'print'); for (const k of [-0.3, -0.12, 0.08, 0.28]) stroke(g, [[x + k, y + 0.3], [x + k * 1.15, low + 0.08]], 0.016);
  if (S.style === 'long') { g.fillStyle = ink(S.hairDk, 'print'); g.fillRect(x - 0.5, low + 0.02, 1.0, 0.03); }
}
function headSide(g, ink, S, x, y, o = {}) {
  hairBehind(g, ink, S, x, y, 'side');
  g.fillStyle = ink(S.skin); ell(g, x - 0.3, y - 0.03, 0.085, 0.125);
  g.fillStyle = ink(S.skin); ell(g, x, y, 0.42, 0.46);
  face(g, ink, S, x, y, { ...o, side: true });
  g.fillStyle = ink(S.hair);
  if (S.style === 'buzz' || S.style === 'short') {
    g.beginPath(); g.ellipse(x - 0.02, y + 0.02, 0.45, 0.5, 0, 0.2, PI + 0.5); g.quadraticCurveTo(x - 0.3, y - 0.05, x - 0.18, y + 0.12); g.quadraticCurveTo(x + 0.1, y + 0.32, x + 0.42, y + 0.18); g.closePath(); g.fill();
    if (S.style === 'short') { g.fillStyle = ink(S.hairLt); blob(g, [[x - 0.3, y + 0.42], [x + 0.05, y + 0.62], [x + 0.42, y + 0.5], [x + 0.44, y + 0.3], [x + 0.1, y + 0.4]], 0.8); }
    return;
  }
  const low = S.style === 'bob' ? y - 0.36 : S.style === 'pony' ? y + 0.05 : y - 0.5;
  blob(g, [[x - 0.52, y + 0.2], [x - 0.3, y + 0.52], [x + 0.2, y + 0.52], [x + 0.46, y + 0.24], [x + 0.2, y + 0.18], [x - 0.12, y + 0.1], [x - 0.2, low + 0.05], [x - 0.5, low]], 0.7);
  g.fillStyle = ink(S.hairLt); blob(g, [[x - 0.3, y + 0.46], [x + 0.18, y + 0.48], [x + 0.4, y + 0.24], [x + 0.1, y + 0.28], [x - 0.2, y + 0.2]], 0.7);
  g.strokeStyle = ink('rgba(255,225,200,0.2)', 'print'); for (const k of [-0.42, -0.3]) stroke(g, [[x + k, y + 0.35], [x + k + 0.04, low + 0.12]], 0.014);
}

// ---------- bodies ----------
const sleeveCol = (S, dk) => (S.jacket && !S.vest ? (dk ? S.jacketDk : S.jacket) : dk ? WHITE.shirtDk : WHITE.shirt);
/** an arm, shoulder -> elbow -> hand; short sleeves end above the elbow */
function arm(g, ink, S, Sh, El, Ha, dk = false) {
  g.fillStyle = ink(sleeveCol(S, dk));
  if (S.sleeves === 'short') {
    const mid = [Sh[0] + (El[0] - Sh[0]) * 0.55, Sh[1] + (El[1] - Sh[1]) * 0.55];
    g.fillStyle = ink(dk ? S.skinDk : S.skin); limb(g, mid, El, 0.21, 0.2); limb(g, El, Ha, 0.2, 0.18);
    g.fillStyle = ink(sleeveCol(S, dk)); limb(g, Sh, mid, 0.29, 0.27);
  } else { limb(g, Sh, El, 0.27, 0.25); limb(g, El, Ha, 0.25, 0.23); if (S.jacket) { g.fillStyle = ink(WHITE.shirt); const d = [Ha[0] - El[0], Ha[1] - El[1]], l = Math.hypot(...d); ell(g, Ha[0] - d[0] / l * 0.09, Ha[1] - d[1] / l * 0.09, 0.11, 0.1); } }
  g.fillStyle = ink(dk ? S.skinDk : S.skin); ell(g, Ha[0], Ha[1], 0.12, 0.13);
}
function torsoFront(g, ink, S) {
  g.fillStyle = ink(WHITE.shirt); blob(g, [[-0.46, 2.36], [-0.38, 2.54], [0.38, 2.54], [0.46, 2.36], [0.42, 1.48], [-0.42, 1.48]], 0.5);
  g.strokeStyle = ink('rgba(150,140,120,0.45)', 'print'); stroke(g, [[0, 2.36], [0, 1.55]], 0.014);
  g.fillStyle = ink('rgba(150,140,120,0.6)', 'print'); for (const y of [2.2, 1.98, 1.76]) ell(g, 0.0, y, 0.022, 0.022);
  if (S.jacket) {   // an open navy jacket with lapels, the white shirt down the middle
    for (const s of [-1, 1]) {
      g.fillStyle = ink(S.jacket); blob(g, [[s * 0.47, 2.36], [s * 0.38, 2.55], [s * 0.15, 2.55], [s * 0.1, 1.86], [s * 0.14, 1.36], [s * 0.47, 1.36]], 0.4);
      g.fillStyle = ink(S.jacketDk); g.beginPath(); g.moveTo(s * 0.15, 2.55); g.lineTo(s * 0.26, 2.5); g.lineTo(s * 0.2, 2.18); g.lineTo(s * 0.11, 1.9); g.closePath(); g.fill();
    }
    g.fillStyle = ink('#c9b27a', 'print'); ell(g, -0.17, 1.62, 0.025, 0.025);
    g.fillStyle = ink('rgba(255,255,255,0.12)', 'print'); g.fillRect(-0.4, 1.5, 0.18, 0.025); g.fillRect(0.22, 1.5, 0.18, 0.025);
  }
  g.fillStyle = ink(S.skin); blob(g, [[-0.12, 2.45], [0.12, 2.45], [0.12, 2.7], [-0.12, 2.7]], 0.5);
  g.fillStyle = ink(WHITE.shirt); g.beginPath(); g.moveTo(-0.16, 2.6); g.lineTo(-0.02, 2.4); g.lineTo(-0.26, 2.46); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0.16, 2.6); g.lineTo(0.02, 2.4); g.lineTo(0.26, 2.46); g.closePath(); g.fill();
  if (S.bowtie) { g.fillStyle = ink(S.bowtie); g.beginPath(); g.moveTo(0, 2.44); g.lineTo(-0.17, 2.52); g.lineTo(-0.17, 2.36); g.closePath(); g.moveTo(0, 2.44); g.lineTo(0.17, 2.52); g.lineTo(0.17, 2.36); g.closePath(); g.fill(); ell(g, 0, 2.44, 0.05, 0.05); }
}
function torsoBack(g, ink, S) {
  g.fillStyle = ink(S.jacket || WHITE.shirt); blob(g, [[-0.46, 2.36], [-0.38, 2.54], [0.38, 2.54], [0.46, 2.36], [0.44, 1.38], [-0.44, 1.38]], 0.5);
  g.strokeStyle = ink(S.jacket ? 'rgba(140,160,210,0.3)' : 'rgba(150,140,120,0.4)', 'print'); stroke(g, [[0, 2.4], [0, 1.42]], 0.016); stroke(g, [[-0.42, 2.18], [0.42, 2.18]], 0.012);
  g.fillStyle = ink(S.skin); blob(g, [[-0.12, 2.45], [0.12, 2.45], [0.12, 2.7], [-0.12, 2.7]], 0.5);
  g.fillStyle = ink(WHITE.shirt); blob(g, [[-0.2, 2.5], [0.2, 2.5], [0.17, 2.62], [-0.17, 2.62]], 0.5);
}
function torsoSide(g, ink, S) {
  g.fillStyle = ink(WHITE.shirt); blob(g, [[-0.29, 2.38], [-0.13, 2.48], [0.2, 2.58], [0.35, 2.4], [0.33, 1.48], [-0.29, 1.48]], 0.5);
  if (S.jacket) {
    g.fillStyle = ink(S.jacket); blob(g, [[-0.32, 2.38], [-0.13, 2.5], [0.14, 2.56], [0.2, 2.2], [0.28, 1.36], [-0.32, 1.36]], 0.4);
    g.fillStyle = ink(S.jacketDk); g.beginPath(); g.moveTo(0.14, 2.56); g.lineTo(0.27, 2.44); g.lineTo(0.24, 2.1); g.lineTo(0.19, 2.15); g.closePath(); g.fill();
    g.strokeStyle = ink('rgba(140,160,210,0.3)', 'print'); stroke(g, [[-0.1, 2.3], [-0.12, 1.45]], 0.014);
  } else { g.strokeStyle = ink('rgba(150,140,120,0.45)', 'print'); stroke(g, [[0.31, 2.3], [0.3, 1.55]], 0.014); }
  g.fillStyle = ink(S.skin); blob(g, [[-0.08, 2.45], [0.17, 2.45], [0.19, 2.72], [-0.08, 2.72]], 0.5);
  g.fillStyle = ink(WHITE.shirt); g.beginPath(); g.moveTo(-0.12, 2.48); g.lineTo(0.14, 2.62); g.lineTo(0.25, 2.42); g.lineTo(0.08, 2.5); g.closePath(); g.fill();
}
// jeans and shoes, front view: the seat of the jeans, a leg (lift: the foot off the ground, walking)
function hipsFront(g, ink) {
  g.fillStyle = ink(DENIM.jeans); blob(g, [[-0.43, 1.6], [0.43, 1.6], [0.42, 1.1], [-0.42, 1.1]], 0.4);
  g.fillStyle = ink(DENIM.jeansDk); rrect(g, -0.43, 1.5, 0.86, 0.1, 0.4);
  g.fillStyle = ink('#c9a24a', 'print'); ell(g, 0, 1.55, 0.03, 0.03);
}
function legFront(g, ink, S, side, lift = 0, back = false) {
  g.fillStyle = ink(lift ? DENIM.jeansDk : DENIM.jeans); limb(g, [side * 0.22, 1.45], [side * 0.25, 0.26 + lift], 0.38, 0.32);
  g.strokeStyle = ink(DENIM.stitch, 'print'); g.setLineDash([0.035, 0.03]); stroke(g, [[side * 0.34, 1.35], [side * 0.36, 0.34 + lift]], 0.012); g.setLineDash([]);
  g.fillStyle = ink(DENIM.jeansLt); blob(g, [[side * 0.25 - 0.17, 0.18 + lift], [side * 0.25 + 0.17, 0.18 + lift], [side * 0.25 + 0.17, 0.3 + lift], [side * 0.25 - 0.17, 0.3 + lift]], 0.4);
  const sx = side * 0.27;
  if (back && lift) { g.fillStyle = ink(S.shoe); ell(g, sx, 0.12 + lift, 0.17, 0.12); g.fillStyle = ink(S.sole); ell(g, sx, 0.1 + lift, 0.13, 0.08); return; }
  g.fillStyle = ink(S.shoe); blob(g, [[sx - 0.19, lift], [sx + 0.19, lift], [sx + 0.19, 0.12 + lift], [sx + 0.1, 0.2 + lift], [sx - 0.1, 0.2 + lift], [sx - 0.19, 0.12 + lift]], 0.7);
  g.fillStyle = ink(back ? S.sole : S.shoeLt); if (back) rrect(g, sx - 0.17, lift, 0.34, 0.06, 0.4); else ell(g, sx, 0.14 + lift, 0.08, 0.045);
}
const big3 = (g, cx, cy, fn) => big(g, cx, cy, fn);   // heads are drawn 1.13x about the neck, as his
function apronFront(g, ink, S) {
  if (!S.apron) return;
  g.fillStyle = ink(S.apron); blob(g, [[-0.46, 1.56], [0.46, 1.56], [0.5, 0.6], [-0.5, 0.6]], 0.3);
  g.strokeStyle = ink('rgba(255,255,255,0.12)', 'print'); stroke(g, [[-0.42, 1.4], [0.42, 1.4]], 0.02); stroke(g, [[0.1, 1.38], [0.1, 1.05]], 0.012);
}
function apronSide(g, ink, S, s) {
  if (!S.apron) return;
  g.fillStyle = ink(S.apron); blob(g, [[0.0, 1.56], [0.36, 1.56], [0.48 + s * 0.06, 0.62], [0.05, 0.6]], 0.3);
}
/** a plate of steak held up on the flat of a hand at (x, y) */
export function steakOnPlate(g, ink, x, y, w = 0.8) {
  g.fillStyle = ink('#f7f3ea'); ell(g, x, y, w / 2, w * 0.13);
  g.fillStyle = ink('#e6dfd2', 'print'); ell(g, x, y + 0.01, w * 0.36, w * 0.08);
  g.fillStyle = ink('#7a3b22'); blob(g, [[x - w * 0.26, y + 0.02], [x + w * 0.12, y + 0.02], [x + w * 0.16, y + w * 0.14], [x - w * 0.22, y + w * 0.17]], 0.7);
  g.strokeStyle = ink('#4a2010', 'print'); for (const k of [-0.16, -0.06, 0.04]) stroke(g, [[x + w * k, y + w * 0.05], [x + w * (k + 0.07), y + w * 0.14]], 0.02);
  g.fillStyle = ink('#e7b84a'); for (const k of [0.18, 0.24, 0.3]) rrect(g, x + w * k - 0.02, y + 0.02, 0.05, w * 0.16, 0.4);
  g.fillStyle = ink('#6f8f4a'); ell(g, x - w * 0.02, y + w * 0.17, 0.05, 0.035);
}

// ---------- views ----------
const STEP = { stand: 0, stepL: 1, stepR: -1 };
function personFront(g, ink, S, pose) {
  if (pose === 'sit' || pose === 'eat' || pose === 'read') return sitFront(g, ink, S, pose);
  const s = STEP[pose] || 0;   // +1: her LEFT leg (our right) forward: lifted a little toward us
  // arms swing a little: the arm opposite the forward leg comes forward (hand nearer the middle)
  big3(g, 0, 2.62, () => hairBehind(g, ink, S, 0, 3.0, 'front'));   // long hair falls behind the shoulders
  hipsFront(g, ink);
  legFront(g, ink, S, -1, s < 0 ? 0.1 : 0); legFront(g, ink, S, 1, s > 0 ? 0.1 : 0);
  apronFront(g, ink, S);
  torsoFront(g, ink, S);
  if (pose === 'armsUp') { for (const side of [-1, 1]) arm(g, ink, S, [side * 0.45, 2.38], [side * 0.62, 2.95], [side * 0.22, 3.62]); }
  else if (pose === 'curl') {
    for (const side of [-1, 1]) {
      arm(g, ink, S, [side * 0.45, 2.38], [side * 0.6, 1.92], [side * 0.6, 2.36]);
      g.fillStyle = ink('#2a2c30'); rrect(g, side * 0.6 - 0.32, 2.3, 0.14, 0.2, 0.3); rrect(g, side * 0.6 + 0.18, 2.3, 0.14, 0.2, 0.3);
      g.fillStyle = ink('#b8bfc4'); rrect(g, side * 0.6 - 0.2, 2.37, 0.4, 0.06, 0.4); g.fillStyle = ink(S.skin); ell(g, side * 0.6, 2.4, 0.11, 0.11);
    }
  } else for (const side of [-1, 1]) {
    const fwd = s && side === -s;
    if (CARRY && side === 1) { arm(g, ink, S, [0.45, 2.38], [0.66, 1.98], [0.62, 2.2]); steakOnPlate(g, ink, 0.64, 2.26, 0.78); continue; }
    arm(g, ink, S, [side * 0.45, 2.38], [side * 0.57, 1.98], [side * (fwd ? 0.42 : 0.62), fwd ? 1.56 : 1.5]);
  }
  big3(g, 0, 2.62, () => headFront(g, ink, S, 0, 3.0, { noBack: true }));
  if (S.headset) { g.strokeStyle = ink('#2a2c30', 'print'); stroke(g, [[-0.5, 3.0], [-0.42, 2.72], [-0.2, 2.68]], 0.025); g.fillStyle = ink('#2a2c30', 'print'); ell(g, -0.2, 2.68, 0.035, 0.035); }
}
function personBack(g, ink, S, pose) {
  if (pose === 'sit' || pose === 'eat' || pose === 'read') return sitBack(g, ink, S);
  const s = -(STEP[pose] || 0);   // from behind her left is our left
  hipsFront(g, ink);
  g.fillStyle = ink(DENIM.jeansDk, 'print'); for (const sd of [-1, 1]) blob(g, [[sd * 0.3 - 0.1, 1.28], [sd * 0.3 + 0.1, 1.28], [sd * 0.3 + 0.1, 1.4], [sd * 0.3 - 0.1, 1.4]], 0.4);
  legFront(g, ink, S, -1, s < 0 ? 0.14 : 0, true); legFront(g, ink, S, 1, s > 0 ? 0.14 : 0, true);
  torsoBack(g, ink, S);
  if (S.apron) { g.fillStyle = ink(S.apron); rrect(g, -0.45, 1.46, 0.9, 0.08, 0.4); ell(g, -0.1, 1.5, 0.1, 0.07); ell(g, 0.1, 1.5, 0.1, 0.07); limb(g, [0, 1.48], [-0.08, 1.2], 0.05, 0.04); limb(g, [0, 1.48], [0.1, 1.22], 0.05, 0.04); }
  const up = pose === 'armsUp';
  for (const side of [-1, 1]) arm(g, ink, S, [side * 0.45, 2.38], up ? [side * 0.62, 2.95] : [side * 0.57, 1.98], up ? [side * 0.22, 3.62] : [side * 0.61, 1.5]);
  big3(g, 0, 2.62, () => headBack(g, ink, S, 0, 3.0));
}
function personSide(g, ink, S, pose) {
  if (pose === 'sleep') return sleepSide(g, ink, S);
  if (pose === 'sit' || pose === 'eat' || pose === 'read') return sitSide(g, ink, S, pose);
  if (pose === 'lunge') return lungeSide(g, ink, S);
  const s = STEP[pose] || 0;    // +1: her left (near) leg forward
  const leg = (mode, far) => {
    const c = far ? DENIM.jeansFar : DENIM.jeans, dx = far ? 0.06 : 0, sh = far ? P2.shade(S.shoe, -0.18) : S.shoe;
    g.fillStyle = ink(c);
    if (mode === 'stand') { limb(g, [dx, 1.5], [0.03 + dx, 0.27], 0.42, 0.33); g.fillStyle = ink(sh); blob(g, [[-0.16 + dx, 0], [0.34 + dx, 0], [0.37 + dx, 0.07], [0.26 + dx, 0.17], [-0.15 + dx, 0.2]], 0.6); return; }
    if (mode === 'fwd') {   // reaching forward, heel down
      const K = [0.26 + dx, 0.86], A = [0.36 + dx, 0.22];
      limb(g, [dx, 1.5], K, 0.42, 0.36); limb(g, K, A, 0.36, 0.31);
      g.fillStyle = ink(sh); g.save(); g.translate(A[0], A[1]); g.rotate(0.22); blob(g, [[-0.14, -0.14], [0.36, -0.14], [0.38, -0.06], [0.26, 0.04], [-0.12, 0.06]], 0.6); g.restore(); return;
    }
    const K = [-0.1 + dx, 0.84], A = [-0.36 + dx, 0.24];   // behind, pushing off the toe
    limb(g, [dx, 1.5], K, 0.42, 0.36); limb(g, K, A, 0.36, 0.31);
    g.fillStyle = ink(sh); g.save(); g.translate(A[0] + 0.24, 0.0); g.rotate(-0.38); blob(g, [[-0.42, 0.0], [0.04, 0.0], [0.06, 0.07], [-0.06, 0.17], [-0.4, 0.2]], 0.6); g.restore();
  };
  const armS = (mode, far) => {
    const Sh = [0.03, 2.36];
    if (mode === 'stand') arm(g, ink, S, Sh, [0.06, 1.96], [0.1, 1.52], far);
    else if (mode === 'fwd') arm(g, ink, S, Sh, [0.14, 1.96], [0.42, 1.68], far);
    else arm(g, ink, S, Sh, [-0.14, 1.98], [-0.3, 1.62], far);
  };
  armS(!s ? 'stand' : s > 0 ? 'fwd' : 'back', true);
  leg(!s ? 'stand' : s < 0 ? 'fwd' : 'back', true);
  leg(!s ? 'stand' : s > 0 ? 'fwd' : 'back', false);
  g.fillStyle = ink(DENIM.jeans); blob(g, [[-0.3, 1.6], [0.34, 1.6], [0.34, 1.2], [-0.3, 1.2]], 0.4);
  g.fillStyle = ink(DENIM.jeansDk); rrect(g, -0.3, 1.5, 0.64, 0.1, 0.4);
  apronSide(g, ink, S, s);
  torsoSide(g, ink, S);
  if (CARRY) { arm(g, ink, S, [0.03, 2.36], [0.16, 1.98], [0.56, 2.08]); steakOnPlate(g, ink, 0.66, 2.14, 0.74); }
  else armS(!s ? 'stand' : s > 0 ? 'back' : 'fwd', false);
  big3(g, 0.07, 2.62, () => headSide(g, ink, S, 0.07, 3.0));
  if (S.headset) { g.strokeStyle = ink('#2a2c30', 'print'); stroke(g, [[-0.25, 2.98], [0.0, 2.7], [0.32, 2.66]], 0.025); }
}
/** a yoga lunge (warrior), side view: the near knee bent forward, the far leg stretched back, arms out front and back */
function lungeSide(g, ink, S) {
  const H = 1.2;   // the hips drop
  arm(g, ink, S, [0.03, H + 0.86], [-0.4, H + 0.9], [-0.86, H + 0.94], true);
  g.fillStyle = ink(DENIM.jeansFar); limb(g, [0.0, H], [-0.6, 0.62], 0.42, 0.36); limb(g, [-0.6, 0.62], [-1.12, 0.2], 0.36, 0.3);
  g.fillStyle = ink(P2.shade(S.shoe, -0.18)); g.save(); g.translate(-1.18, 0.2); g.rotate(-0.5); blob(g, [[-0.1, -0.08], [0.36, -0.08], [0.38, 0.0], [0.26, 0.1], [-0.08, 0.12]], 0.6); g.restore();
  g.fillStyle = ink(DENIM.jeans); limb(g, [0.05, H], [0.66, H - 0.12], 0.42, 0.36); limb(g, [0.66, H - 0.12], [0.62, 0.26], 0.36, 0.31);
  g.fillStyle = ink(S.shoe); blob(g, [[0.46, 0], [0.96, 0], [0.99, 0.07], [0.88, 0.17], [0.47, 0.2]], 0.6);
  g.fillStyle = ink(DENIM.jeans); blob(g, [[-0.3, H + 0.1], [0.34, H + 0.1], [0.34, H - 0.3], [-0.3, H - 0.3]], 0.4);
  at(g, 0, H - 1.5, () => { torsoSide(g, ink, S); arm(g, ink, S, [0.03, 2.36], [0.45, 2.38], [0.9, 2.42]); big3(g, 0.07, 2.62, () => headSide(g, ink, S, 0.07, 3.0)); });
}

// ---------- sitting (sofa, dining chair or bed edge: the furniture is its own piece), eating, reading ----------
function book(g, ink, x, y, w, ang = 0, col = '#a8453a') {   // an open book: the cover, then two pages
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = ink(col); rrect(g, -w / 2 - 0.04, -0.2, w + 0.08, 0.42, 0.3);
  g.fillStyle = ink('#fbf6ea'); blob(g, [[-w / 2, -0.17], [-0.01, -0.14], [-0.01, 0.2], [-w / 2, 0.17]], 0.3); blob(g, [[0.01, -0.14], [w / 2, -0.17], [w / 2, 0.17], [0.01, 0.2]], 0.3);
  g.strokeStyle = ink('rgba(90,80,70,0.45)', 'print'); for (let k = 0; k < 4; k++) { stroke(g, [[-w / 2 + 0.05, 0.1 - k * 0.07], [-0.06, 0.12 - k * 0.07]], 0.012); stroke(g, [[0.06, 0.12 - k * 0.07], [w / 2 - 0.05, 0.1 - k * 0.07]], 0.012); }
  g.restore();
}
function fork(g, ink, x, y, ang) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.fillStyle = ink('#c9ced0'); limb(g, [0, -0.02], [0, 0.32], 0.035, 0.03); rrect(g, -0.06, 0.3, 0.12, 0.08, 0.3);
  for (const dx of [-0.045, -0.015, 0.015, 0.045]) rrect(g, dx - 0.01, 0.36, 0.02, 0.1, 0.3);
  g.fillStyle = ink('#7a3b22'); blob(g, [[-0.09, 0.38], [0.09, 0.37], [0.1, 0.48], [-0.08, 0.5]], 0.6);
  g.restore();
}
function sitFront(g, ink, S, pose) {
  const T = [0, -0.18];
  at(g, T[0], T[1], () => {
    big3(g, 0, 2.62, () => hairBehind(g, ink, S, 0, 3.0, 'front'));
    g.fillStyle = ink(sleeveCol(S, true)); for (const s of [-1, 1]) limb(g, [s * 0.45, 2.38], [s * 0.58, 1.98], 0.27, 0.25);
    torsoFront(g, ink, S);
    big3(g, 0, 2.62, () => headFront(g, ink, S, 0, 3.0, { down: pose === 'read', noBack: true }));
  });
  g.fillStyle = ink(DENIM.jeans); blob(g, [[-0.46, 1.0], [0.46, 1.0], [0.47, 1.34], [-0.47, 1.34]], 0.5);
  g.fillStyle = ink(DENIM.jeansLt); ell(g, -0.23, 1.12, 0.2, 0.16); ell(g, 0.23, 1.12, 0.2, 0.16);
  for (const s of [-1, 1]) {
    g.fillStyle = ink(DENIM.jeansDk); limb(g, [s * 0.24, 1.08], [s * 0.26, 0.24], 0.34, 0.3);
    g.fillStyle = ink(S.shoe); blob(g, [[s * 0.27 - 0.19, 0], [s * 0.27 + 0.19, 0], [s * 0.27 + 0.19, 0.12], [s * 0.27 + 0.1, 0.21], [s * 0.27 - 0.1, 0.21], [s * 0.27 - 0.19, 0.12]], 0.7);
    g.fillStyle = ink(S.shoeLt); ell(g, s * 0.27, 0.14, 0.08, 0.045);
  }
  at(g, T[0], T[1], () => {
    if (pose === 'eat') {
      arm(g, ink, S, [-0.58, 1.98], [-0.58, 1.98], [-0.28, 2.42]); fork(g, ink, -0.25, 2.46, -0.5);
      arm(g, ink, S, [0.58, 1.98], [0.58, 1.98], [0.32, 1.8]);
    } else if (pose === 'read') {
      for (const s of [-1, 1]) arm(g, ink, S, [s * 0.58, 1.98], [s * 0.58, 1.98], [s * 0.34, 1.86]);
      book(g, ink, 0, 1.95, 0.64);
      g.fillStyle = ink(S.skin); ell(g, -0.34, 1.86, 0.11, 0.12); ell(g, 0.34, 1.86, 0.11, 0.12);
    } else for (const s of [-1, 1]) arm(g, ink, S, [s * 0.58, 1.98], [s * 0.58, 1.98], [s * 0.2, 1.56]);
  });
}
function sitSide(g, ink, S, pose) {
  const T = [-0.2, -0.18];
  at(g, T[0], T[1], () => arm(g, ink, S, [0.05, 2.34], [0.26, 1.98], [0.62, 1.7], true));
  at(g, T[0], T[1], () => {
    g.fillStyle = ink(DENIM.jeansFar); limb(g, [0.07, 1.5], [0.78, 1.42], 0.42, 0.36); limb(g, [0.78, 1.42], [0.82, 0.42], 0.35, 0.3);
    g.fillStyle = ink(P2.shade(S.shoe, -0.18)); blob(g, [[0.66, 0.18], [1.14, 0.18], [1.17, 0.25], [1.06, 0.35], [0.68, 0.38]], 0.6);
    g.fillStyle = ink(DENIM.jeans); limb(g, [0.0, 1.5], [0.72, 1.4], 0.42, 0.36); limb(g, [0.72, 1.4], [0.75, 0.42], 0.35, 0.3);
    g.fillStyle = ink(DENIM.jeansLt); ell(g, 0.73, 1.42, 0.17, 0.15);
    g.fillStyle = ink(S.shoe); blob(g, [[0.58, 0.18], [1.06, 0.18], [1.08, 0.25], [0.98, 0.35], [0.6, 0.38]], 0.6);
    g.fillStyle = ink(DENIM.jeansDk); blob(g, [[-0.3, 1.3], [0.2, 1.3], [0.2, 1.62], [-0.3, 1.62]], 0.5);
    torsoSide(g, ink, S);
    big3(g, 0.07, 2.62, () => headSide(g, ink, S, 0.07, 3.0, { down: pose === 'read' }));
    if (pose === 'eat') { arm(g, ink, S, [0.02, 2.36], [0.2, 1.95], [0.46, 2.38]); fork(g, ink, 0.48, 2.42, 0.35); }
    else if (pose === 'read') { book(g, ink, 0.66, 2.02, 0.5, -0.9); arm(g, ink, S, [0.02, 2.36], [0.24, 1.96], [0.56, 1.84]); }
    else arm(g, ink, S, [0.02, 2.36], [0.24, 1.98], [0.58, 1.62]);
  });
}
function sitBack(g, ink, S) {   // seen from behind on a sofa: the seat of the jeans, back, shoulders, head
  const T = [0, -0.18];
  at(g, T[0], T[1], () => {
    g.fillStyle = ink(DENIM.jeans); blob(g, [[-0.46, 1.62], [0.46, 1.62], [0.48, 1.2], [-0.48, 1.2]], 0.5);
    g.fillStyle = ink(sleeveCol(S, true)); for (const s of [-1, 1]) limb(g, [s * 0.45, 2.38], [s * 0.6, 1.96], 0.27, 0.25);
    torsoBack(g, ink, S);
    big3(g, 0, 2.62, () => headBack(g, ink, S, 0, 3.0));
  });
}
function sleepSide(g, ink, S) {   // lying on the back under a blanket, head on a pillow to our left; eyes shut
  g.fillStyle = ink('#fbf7ee'); blob(g, [[-1.72, 0.0], [-0.7, 0.0], [-0.62, 0.36], [-0.78, 0.5], [-1.66, 0.5], [-1.8, 0.3]], 0.7);
  g.strokeStyle = ink('rgba(150,140,120,0.4)', 'print'); stroke(g, [[-1.6, 0.1], [-0.8, 0.1]], 0.014);
  at(g, -1.12, 0.68, () => { g.rotate(PI / 2); big3(g, 0, 0, () => headSide(g, ink, S, 0, 0, { closed: true })); });
  // the blanket: cream with a folded-down band and a stripe, over the shoulder to the toes
  g.fillStyle = ink('#efe6d2'); blob(g, [[-0.86, 0.0], [1.9, 0.0], [1.96, 0.36], [1.72, 0.62], [1.2, 0.56], [0.4, 0.66], [-0.4, 0.8], [-0.84, 0.64]], 0.6);
  g.fillStyle = ink('#f8f3e8'); blob(g, [[-0.86, 0.36], [-0.5, 0.4], [-0.4, 0.82], [-0.84, 0.66]], 0.6);
  g.fillStyle = ink('#b9a27a', 'print'); g.beginPath(); g.moveTo(-0.32, 0.0); g.lineTo(-0.2, 0.0); g.lineTo(-0.27, 0.78); g.lineTo(-0.39, 0.8); g.closePath(); g.fill();
  g.fillStyle = ink(S.skin); ell(g, -0.6, 0.76, 0.12, 0.1);
  g.fillStyle = ink('rgba(60,50,40,0.5)', 'print'); g.font = 'italic 0.26px Georgia'; g.save(); g.scale(1, -1); g.fillText('z', -0.64, -1.18); g.font = 'italic 0.18px Georgia'; g.fillText('z', -0.42, -1.42); g.restore();
}

const PERSON = { front: personFront, side: personSide, back: personBack };
/** One family member's cutout as [pts, paint]. who: 'wife' | 'son' | 'daughter'. */
export function familyPiece(who, view, pose, { facing = 'right', carry = false } = {}) {
  const S = FAMILY[who] || PEOPLE[who], fn = PERSON[view], mirror = view === 'side' && facing === 'left' ? -1 : 1;
  const pn = mirror < 0 ? ({ stepL: 'stepR', stepR: 'stepL' })[pose] || pose : pose;
  const sleep = pose === 'sleep', w = sleep ? 4.6 : 3.2, h = sleep ? 1.9 : pose === 'armsUp' ? 4.4 : 4.0;
  const draw = (g, ink) => {
    Object.assign(WHITE, WHITE0, S.top || {}); Object.assign(DENIM, DENIM0, S.bottom || {}); CARRY = carry;
    g.save(); if (sleep) g.translate(0, 0.06); g.scale(mirror * S.scale, S.scale); g.lineCap = 'round'; g.lineJoin = 'round';
    try { fn(g, ink, S, pn); } finally { g.restore(); Object.assign(WHITE, WHITE0); Object.assign(DENIM, DENIM0); CARRY = false; }
  };
  const [pts, paint] = P2.drawnPiece(draw, { w, h, res: 110, simplify: 0.7, finish: false, name: `${who} ${view} ${pose} ${mirror < 0 ? 'left' : 'right'}${carry ? ' carrying' : ''}` });
  return [pts, (P) => { paint(P); P.marks('dot', { color: '#2a1608', alpha: 0.07, size: 0.02, density: 0.35 }); P.innerShade('#3a2010', { alpha: 0.16, blurPx: 6 }); }];
}

// ---------- the cat: a round grey British Shorthair with copper eyes ----------
export const CAT = { fur: '#8f969d', furDk: '#767d85', furLt: '#a9afb5', eye: '#d98a2b', nose: '#c98a8a', pad: '#6a6f75' };
const K = CAT;
function catHeadFront(g, ink, x, y, { closed = false } = {}) {
  g.fillStyle = ink(K.furDk); g.beginPath(); g.moveTo(x - 0.36, y + 0.12); g.lineTo(x - 0.3, y + 0.42); g.lineTo(x - 0.14, y + 0.26); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x + 0.36, y + 0.12); g.lineTo(x + 0.3, y + 0.42); g.lineTo(x + 0.14, y + 0.26); g.closePath(); g.fill();
  g.fillStyle = ink(K.fur); ell(g, x, y, 0.42, 0.34);
  g.fillStyle = ink(K.furLt); ell(g, x - 0.12, y - 0.1, 0.14, 0.11); ell(g, x + 0.12, y - 0.1, 0.14, 0.11);
  if (closed) { g.strokeStyle = ink('#3a3630', 'print'); for (const s of [-1, 1]) { g.lineWidth = 0.025; g.beginPath(); g.ellipse(x + s * 0.15, y + 0.06, 0.07, 0.03, 0, PI + 0.2, -0.2); g.stroke(); } }
  else { g.fillStyle = ink(K.eye, 'print'); ell(g, x - 0.15, y + 0.06, 0.075, 0.075); ell(g, x + 0.15, y + 0.06, 0.075, 0.075);
    g.fillStyle = ink('#1e1a16', 'print'); ell(g, x - 0.15, y + 0.06, 0.025, 0.055); ell(g, x + 0.15, y + 0.06, 0.025, 0.055);
    g.fillStyle = ink('#fffaf0', 'print'); ell(g, x - 0.13, y + 0.09, 0.014, 0.014); ell(g, x + 0.17, y + 0.09, 0.014, 0.014); }
  g.fillStyle = ink(K.nose, 'print'); g.beginPath(); g.moveTo(x - 0.04, y - 0.04); g.lineTo(x + 0.04, y - 0.04); g.lineTo(x, y - 0.08); g.closePath(); g.fill();
  g.strokeStyle = ink('rgba(240,236,228,0.8)', 'print'); for (const s of [-1, 1]) for (const k of [0, 1]) stroke(g, [[x + s * 0.2, y - 0.1 - k * 0.04], [x + s * 0.44, y - 0.06 - k * 0.1]], 0.01);
}
function catSide(g, ink, pose) {
  const walk = pose === 'walkA' ? 1 : pose === 'walkB' ? -1 : 0;
  // tail (far), far legs, body, near legs, head facing +x turned a little toward us
  g.fillStyle = ink(K.furDk); limb(g, [-0.62, 0.62], [-0.98, 0.95], 0.2, 0.17, [-0.95, 0.6]);
  const legs = (far) => {
    g.fillStyle = ink(far ? K.furDk : K.fur);
    const f = far ? -walk : walk, d = far ? 0.06 : 0;
    limb(g, [0.38 + d, 0.42], [0.42 + d + f * 0.12, 0.06], 0.17, 0.15); limb(g, [-0.42 + d, 0.42], [-0.44 + d - f * 0.12, 0.06], 0.2, 0.15);
  };
  legs(true);
  g.fillStyle = ink(K.fur); ell(g, -0.04, 0.5, 0.62, 0.34);
  g.fillStyle = ink(K.furLt); ell(g, 0.12, 0.38, 0.36, 0.16);
  g.strokeStyle = ink('rgba(90,96,104,0.35)', 'print'); for (const k of [-0.3, -0.1, 0.1]) stroke(g, [[k, 0.8], [k - 0.04, 0.6]], 0.02);
  legs(false);
  at(g, 0.56, 0.86 + (walk ? 0.02 : 0), () => { g.scale(0.82, 0.82); catHeadFront(g, ink, 0, 0); });
}
function catFrontSit(g, ink) {
  g.fillStyle = ink(K.furDk); limb(g, [0.3, 0.12], [0.62, 0.2], 0.16, 0.14, [0.6, 0.02]);
  g.fillStyle = ink(K.fur); ell(g, 0, 0.5, 0.46, 0.5);
  g.fillStyle = ink(K.furLt); ell(g, 0, 0.56, 0.24, 0.3);
  g.fillStyle = ink(K.fur); rrect(g, -0.26, 0.0, 0.18, 0.4, 0.6); rrect(g, 0.08, 0.0, 0.18, 0.4, 0.6);
  g.strokeStyle = ink('rgba(90,96,104,0.4)', 'print'); for (const s of [-1, 1]) stroke(g, [[s * 0.17, 0.02], [s * 0.17, 0.08]], 0.012);
  catHeadFront(g, ink, 0, 1.08);
}
function catBackSit(g, ink) {
  g.fillStyle = ink(K.fur); ell(g, 0, 0.5, 0.48, 0.5);
  g.fillStyle = ink(K.furDk); limb(g, [0.05, 0.06], [-0.5, 0.18], 0.17, 0.14, [-0.3, -0.04]);
  g.strokeStyle = ink('rgba(90,96,104,0.35)', 'print'); for (const k of [0.3, 0.5, 0.7]) stroke(g, [[-0.3, k], [0.3, k]], 0.02);
  g.fillStyle = ink(K.furDk); g.beginPath(); g.moveTo(-0.36, 1.18); g.lineTo(-0.3, 1.5); g.lineTo(-0.12, 1.32); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0.36, 1.18); g.lineTo(0.3, 1.5); g.lineTo(0.12, 1.32); g.closePath(); g.fill();
  g.fillStyle = ink(K.fur); ell(g, 0, 1.08, 0.42, 0.34);
}
function catCurl(g, ink) {   // asleep, curled in a round loaf with the tail wrapped round, eyes shut
  g.fillStyle = ink(K.fur); ell(g, 0, 0.32, 0.66, 0.32);
  g.fillStyle = ink(K.furDk); limb(g, [-0.6, 0.18], [0.34, 0.05], 0.2, 0.16, [-0.2, -0.04]);
  g.strokeStyle = ink('rgba(90,96,104,0.35)', 'print'); for (const k of [-0.3, -0.1, 0.1]) stroke(g, [[k, 0.6], [k + 0.04, 0.4]], 0.02);
  at(g, 0.4, 0.42, () => { g.scale(0.72, 0.72); catHeadFront(g, ink, 0, 0, { closed: true }); });
}
const CATS = { stand: catSide, walkA: catSide, walkB: catSide, sit: catFrontSit, sitBack: catBackSit, curl: catCurl };
/** The cat's cutout as [pts, paint]: pose stand / walkA / walkB (side), sit (front), sitBack, curl. */
export function catPiece(pose, { facing = 'right' } = {}) {
  const mirror = facing === 'left' ? -1 : 1, fn = CATS[pose];
  const draw = (g, ink) => { g.save(); g.translate(0, 0.1); g.scale(mirror, 1); g.lineCap = 'round'; g.lineJoin = 'round'; fn(g, ink, pose); g.restore(); };
  const [pts, paint] = P2.drawnPiece(draw, { w: 2.6, h: 2.0, res: 160, simplify: 0.7, finish: false, name: `cat ${pose} ${facing}` });
  return [pts, (P) => { paint(P); P.marks('dot', { color: '#2a1608', alpha: 0.06, size: 0.02, density: 0.3 }); P.innerShade('#3a2010', { alpha: 0.14, blurPx: 6 }); }];
}
export function familyCard(who, view, pose, { pxPerUnit = 100, facing = 'right', sheet = null, seed = 5, carry = false } = {}) {
  const [pts, paint] = who === 'cat' ? catPiece(pose, { facing }) : familyPiece(who, view, pose, { facing, carry });
  return P2.printCard(pts, { pxPerUnit, sheet: sheet || golferSheet(), seed, tooth: 0.18, paint: (P) => { paint(P); P.rim({ width: 0.015 * HERO_H }); } });
}
