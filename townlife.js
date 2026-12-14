// Life in the town: the people who move and the things he can do there, all in the pop-up way (a card folds flat
// where it was and rises where it goes next).
//  * the home: the wife, son and daughter each settle into something for a while (the TV on the sofa, a meal at the
//    dining table, a book, a nap on their own bed) and then fold away and pop up somewhere else; the cat wanders the
//    living room, sits, and curls up on the floor or the sofa
//  * "Bring family": they leave what they are doing and follow him on foot in a loose line; in the cart they ride
//    folded flat in the back, on a map trip they fold away and pop up beside him; back home "Leave family here"
//  * Bistro 9: tap the waiter (or "Order a steak"): he sits at the free table, the waiter fetches a steak from the
//    kitchen pass and serves it, and he eats; with the family along they sit with him and everyone gets a steak.
//    Tap the kitchen window for a puff of steam
//  * Mr.Tree's Studio: "Run on the treadmill" on the free middle one; the instructor walks round the yoga mats and the
//    class changes pose together; the other runners run
import { familyPiece, catPiece } from './family-art.js';
import { propPiece } from './buildings-art.js';
import { golferPiece, ridePiece } from './golfer-art.js';
import { SC } from './town.js';

const PI = Math.PI;
const inRect = ([a, b, c, d], x, z, m = 0) => x > a - m && x < c + m && z > b - m && z < d + m;

export function createTownLife(H, ctx) {
  const { THREE, walk } = H;
  const { TOWN, YAW, pickView, chip, WALK, RUN } = ctx;
  const S = Object.fromEntries(TOWN.sites.map((s) => [s.key, s]));
  const HOME = S.home, BIS = S.bistro, GYM = S.gym;
  const rnd = Math.random, _c = new THREE.Vector3(), _v = new THREE.Vector3();

  // ---- the cutouts (keys shared with town.js's prints) -------------------------------------------------------------
  const fam = (who, view, pose, carry = false) => [`f:${who}:${view}:${pose}:right:${carry}`, () => familyPiece(who, view, pose, { carry })];
  const famL = (who, view, pose) => [`f:${who}:${view}:${pose}:left:false`, () => familyPiece(who, view, pose, { facing: 'left' })];
  const cat = (pose) => [`c:${pose}`, () => catPiece(pose)];
  const prop = (name) => [`p:${name}:false`, () => propPiece(name)];
  const golT = (pose) => [`g:side:${pose}:left`, () => golferPiece('side', pose, { facing: 'left' })];
  const seat = (pose) => [`s:front:${pose}`, () => ridePiece('seat', 'front', pose)];

  // ---- an actor: one hinge whose card swaps (like the hero's); it moves by moving the hinge ------------------------
  function actor({ site = null, x = 0, z = 0, y = 0, height = 4, scale = 1, faceCam = false } = {}) {
    const node = new THREE.Group(), body = new THREE.Group(); node.add(body);
    const world = !site;
    const h = H.popup(null, null, { node, parent: site ? site.root : null, x, z: world ? z : -z, yaw: YAW, height, scale });
    h.reset(0); h.group.visible = false;
    const A = { h, node, body, site, world, cards: new Map(), shown: null, x, z, y, want: 0, faceCam, heading: 0, view: 'front', phase: 0, flip: 1 };
    A.prep = ([key, make]) => { let m = A.cards.get(key); if (!m) { m = TOWN.cardFor(key, make); m.visible = false; body.add(m); A.cards.set(key, m); } return m; };
    A.show = (card, flip = 1) => {
      const m = A.prep(card);
      if (A.shown !== m) { if (A.shown) A.shown.visible = false; m.visible = true; A.shown = m; }
      body.scale.x = flip; A.flip = flip; return m;
    };
    A.at = (px, pz, py = A.y) => {
      A.x = px; A.z = pz; A.y = py;
      h.group.position.set(px, (world ? 0.02 : 0.05) + py, world ? pz : -pz); h.x = px; h.z = world ? pz : -pz;
    };
    A.rise = (on, delay = 0) => { on = on ? 1 : 0; if (A.want === on) return; A.want = on; h.set(on, delay); };
    A.flat = () => !A.want && h.p < 0.04;
    A.wpos = () => (world ? [A.x, A.z] : site.toWorld(A.x, A.z));
    A.camA = () => { const [wx, wz] = A.wpos(); H.camera.getWorldPosition(_c); return Math.atan2(_c.x - wx, _c.z - wz); };
    A.tick = () => { h.group.visible = !!A.want || h.p > 0.03; if (A.faceCam && h.group.visible) h.group.rotation.y = A.camA(); };
    A.at(x, z, y);
    return A;
  }
  // a walker's card: the view its heading gives against the lens, the side card flipped for the left, two steps
  // alternating by distance (set(view, pose) gives the cutout)
  function walkCard(A, set, moved, { stride = 0.9, step = true } = {}) {
    A.phase += moved / stride;
    const [view, facing] = pickView(A.view, A.heading, A.camA()); A.view = view;
    const pose = step && moved > 1e-5 ? ((Math.floor(A.phase) & 1) ? 'stepR' : 'stepL') : 'stand';
    A.show(set(view, pose), view === 'side' && facing === 'left' ? -1 : 1);
  }
  // move a room actor toward a plan point at speed v; returns true on arrival
  function goTo(A, [tx, tz], v, dt, set) {
    const dx = tx - A.x, dz = tz - A.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { walkCard(A, set, 0); return true; }
    const s = Math.min(d, v * dt);
    A.heading = Math.atan2(dx, -dz);   // plan z runs into the room, away from the lens: world -z
    A.at(A.x + dx / d * s, A.z + dz / d * s); walkCard(A, set, s);
    return s >= d - 1e-6;
  }
  const inside = (s, m = 0) => !!s.wantOpen && !!s.parts && inRect([s.x0, s.zB, s.x1, s.zF + 1.2], ctx.heroPos().x, ctx.heroPos().z, m);
  const ACTORS = [];
  const mk = (o) => { const A = actor(o); ACTORS.push(A); return A; };

  // =====================================================================================================================
  // THE HOME
  // =====================================================================================================================
  const SPOTS = [
    { id: 'sofaL', x: 7.3, z: 5.1, acts: ['tv', 'read'] }, { id: 'sofaM', x: 9.0, z: 5.55, acts: ['tv'] }, { id: 'sofaR', x: 10.7, z: 5.55, acts: ['tv', 'read'] },
    { id: 'arm', x: 14.2, z: 4.9, acts: ['read'] },
    { id: 'dinL', x: 7.4, z: 11.85, acts: ['eat'] }, { id: 'dinM', x: 9.6, z: 11.85, acts: ['eat'] }, { id: 'dinR', x: 11.8, z: 11.85, acts: ['eat'] },
    { id: 'bedW', x: 8.6, z: 24.15, y: 1.25, acts: ['sleep'], who: 'wife' },
    { id: 'bedD', x: 4.4, z: 18.2, y: 0.98, acts: ['sleep'], who: 'daughter' },
    { id: 'bedS', x: 17.0, z: 18.2, y: 0.98, acts: ['sleep'], who: 'son' },
  ];
  const ACT_CARD = { tv: (w) => fam(w, 'front', 'sit'), read: (w) => fam(w, 'front', 'read'), eat: (w) => fam(w, 'front', 'eat'), sleep: (w) => fam(w, 'side', 'sleep') };
  const WHO = ['wife', 'son', 'daughter'];
  const START = { wife: ['tv', 'sofaL'], son: ['read', 'arm'], daughter: ['sleep', 'bedD'] };
  const taken = new Set();
  const FAM = { mode: 'home' };   // home | follow | ride | seat
  const members = WHO.map((who, i) => {
    const [act, id] = START[who], sp = SPOTS.find((q) => q.id === id); taken.add(id);
    const A = mk({ site: HOME, x: sp.x, z: sp.z, y: sp.y || 0 });
    return { who, i, A, act, spot: sp, next: 12 + rnd() * 16, changing: false };
  });
  let NIGHT = false;   // at night they mostly sleep or watch TV
  function pickActivity(m) {
    const acts = (NIGHT ? ['sleep', 'sleep', 'tv', 'sleep', 'tv', 'read'] : ['tv', 'eat', 'read', 'sleep']).filter((a) => a !== m.act);
    for (let tries = 0; tries < 12; tries++) {
      const act = acts[Math.floor(rnd() * acts.length)];
      const free = SPOTS.filter((q) => q.acts.includes(act) && !taken.has(q.id) && (!q.who || q.who === m.who));
      if (free.length) return [act, free[Math.floor(rnd() * free.length)]];
    }
    return [m.act, m.spot];
  }
  function settle(m, act, sp) { taken.delete(m.spot.id); m.act = act; m.spot = sp; taken.add(sp.id); m.A.at(sp.x, sp.z, sp.y || 0); }
  // the cat: walks between spots on the living-room floor, sits, curls up; now and then it pops up curled on the sofa
  const CAT_SPOTS = [[3.5, 2.6], [5.4, 3.6], [13.4, 2.9], [16.4, 3.6], [18.6, 5.2], [16.8, 7.4], [13.2, 7.6], [4.4, 7.4], [2.6, 5.0], [12.6, 4.2], [19.2, 2.4]];
  const kitty = { A: mk({ site: HOME, x: 11.7, z: 5.7, y: 0.95, height: 1.5 }), state: 'rest', pose: 'curl', t: 6 + rnd() * 6, to: null, sofa: true };

  function updateHome(dt) {
    const open = !!HOME.wantOpen && !!HOME.parts;
    members.forEach((m, k) => {
      const home = FAM.mode === 'home';
      if (!open || !home) { m.A.rise(0); m.changing = false; return; }
      if (m.changing) { if (m.A.flat()) { const [act, sp] = pickActivity(m); settle(m, act, sp); m.changing = false; m.A.show(ACT_CARD[m.act](m.who)); m.A.rise(1, 0.12); } return; }
      if (!m.A.want) { m.A.show(ACT_CARD[m.act](m.who)); m.A.rise(1, 0.45 + k * 0.12); }
      m.next -= dt;
      if (m.next < 0) { m.next = 15 + rnd() * 20; m.changing = true; m.A.rise(0); }
    });
    // the cat
    const c = kitty, A = c.A;
    if (!open) { A.rise(0); return; }
    if (c.state === 'hop') { if (A.flat()) { c.state = 'rest'; if (c.sofa) { A.at(11.7, 5.7, 0.95); c.pose = 'curl'; } else { const p = CAT_SPOTS[Math.floor(rnd() * CAT_SPOTS.length)]; A.at(p[0], p[1], 0); c.pose = 'sit'; } A.show(cat(c.pose)); A.rise(1, 0.1); } return; }
    if (!A.want) { A.show(cat(c.pose)); A.rise(1, 0.6); }
    c.t -= dt;
    if (c.state === 'rest') {
      if (c.t < 0) {
        if (c.sofa || rnd() < 0.18) { c.sofa = !c.sofa; c.state = 'hop'; c.t = 6 + rnd() * 8; A.rise(0); return; }   // on and off the sofa: a fold and a pop
        c.state = 'walk'; c.to = CAT_SPOTS[Math.floor(rnd() * CAT_SPOTS.length)];
      }
    } else if (c.state === 'walk') {
      const dx = c.to[0] - A.x, dz = c.to[1] - A.z, d = Math.hypot(dx, dz), s = Math.min(d, 1.3 * dt);
      if (d > 0.05) { A.at(A.x + dx / d * s, A.z + dz / d * s, 0); A.phase += s / 0.32; A.show(cat((Math.floor(A.phase) & 1) ? 'walkB' : 'walkA'), dx < 0 ? -1 : 1); }
      if (d - s < 0.05) { c.state = 'rest'; c.pose = ['sit', 'stand', 'curl', 'sit'][Math.floor(rnd() * 4)]; A.show(cat(c.pose), A.flip); if (c.pose === 'sit') A.body.scale.x = 1; c.t = 4 + rnd() * 7; }
    }
  }

  // ---- the family on foot: following him in a loose line --------------------------------------------------------------
  const followers = WHO.map((who, i) => ({ who, i, A: mk({ x: 0, z: 0, scale: SC, faceCam: true }), pos: new THREE.Vector3(), stuck: 0, hop: false }));
  const fset = (who) => (view, pose) => fam(who, view, pose);
  const trail = [];   // his recent positions, newest first
  const heroXZ = () => { const p = ctx.heroPos(); return [p.x, p.z]; };
  function trailPoint(dist) {
    let [px, pz] = heroXZ();
    for (const [x, z] of trail) { const d = Math.hypot(x - px, z - pz); if (d >= dist) { const k = dist / d; return [px + (x - px) * k, pz + (z - pz) * k]; } dist -= d; px = x; pz = z; }
    return [px, pz];
  }
  // a spot near (x, z) for the i-th follower to pop up on: behind him as the lens sees it, on open ground
  function spotFor(i, x, z) {
    H.camera.getWorldPosition(_c);
    const a = Math.atan2(x - _c.x, z - _c.z);   // away from the lens
    for (const [r, da] of [[2.2, 0.0], [2.4, 0.9], [2.4, -0.9], [3.4, 0.45], [3.4, -0.45], [3.0, 1.6], [3.0, -1.6], [1.8, 2.4], [1.8, -2.4]].slice(i % 3)) {
      const ang = a + da + (i - 1) * 0.75, sx = x + Math.sin(ang) * r, sz = z + Math.cos(ang) * r;
      if (ctx.openAt(sx, sz)) return [sx, sz];
    }
    return ctx.spotNear(x + (i - 1) * 1.6, z - 1.5) || [x + (i - 1) * 1.4, z];
  }
  function popFollowers(x, z, delay = 0.2) {
    trail.length = 0;
    followers.forEach((f, i) => { const [sx, sz] = spotFor(i, x, z); f.pos.set(sx, 0, sz); f.A.at(sx, sz); f.A.heading = Math.atan2(x - sx, z - sz); f.stuck = 0; f.hop = false; walkCard(f.A, fset(f.who), 0); f.A.rise(1, delay + i * 0.14); });
  }
  const foldFollowers = () => followers.forEach((f) => f.A.rise(0));
  function updateFollowers(dt) {
    if (FAM.mode !== 'follow') { foldFollowers(); return; }
    const [hx, hz] = heroXZ();
    if (!trail.length || Math.hypot(trail[0][0] - hx, trail[0][1] - hz) > 0.3) { trail.unshift([hx, hz]); if (trail.length > 220) trail.pop(); }
    if (ctx.hidden()) return;   // folded with him (a trip): they wait
    followers.forEach((f, i) => {
      const A = f.A;
      if (f.hop) { if (A.flat()) popOne(f); return; }
      if (!A.want) return;
      const [tx, tz] = trailPoint((i + 1) * 2.3), dx = tx - f.pos.x, dz = tz - f.pos.z, d = Math.hypot(dx, dz);
      const toHero = Math.hypot(hx - f.pos.x, hz - f.pos.z);
      let moved = 0;
      if (d > 0.4 && toHero > 1.5 + i * 0.9) {
        const v = Math.min(RUN * 1.12, Math.max(WALK * 0.75, d * 1.9)), s = Math.min(d - 0.2, v * dt), x0 = f.pos.x, z0 = f.pos.z;
        walk.move(f.pos, dx / d * s, dz / d * s);
        moved = Math.hypot(f.pos.x - x0, f.pos.z - z0);
        if (moved > 1e-4) A.heading = Math.atan2(f.pos.x - x0, f.pos.z - z0);
        f.stuck = moved < s * 0.3 ? f.stuck + dt : 0;
      } else f.stuck = 0;
      A.at(f.pos.x, f.pos.z); walkCard(A, fset(f.who), moved, { stride: 1.05 });
      if (f.stuck > 1.2 || toHero > 20) { f.hop = true; A.rise(0); }   // left behind or stuck: fold, and pop up beside him
    });
  }
  function popOne(f) { const [hx, hz] = heroXZ(), [sx, sz] = spotFor(f.i, hx, hz); f.pos.set(sx, 0, sz); f.A.at(sx, sz); f.stuck = 0; f.hop = false; f.A.rise(1, 0.1); }
  function bring() {
    if (FAM.mode !== 'home') return;
    FAM.mode = 'follow'; members.forEach((m) => { m.A.rise(0); m.changing = false; });
    const [hx, hz] = heroXZ(); popFollowers(hx, hz, 0.45);
  }
  function leave() {
    if (FAM.mode !== 'follow') return;
    FAM.mode = 'home'; foldFollowers();
    members.forEach((m) => { const [act, sp] = pickActivity(m); settle(m, act, sp); m.next = 15 + rnd() * 20; });
  }

  // =====================================================================================================================
  // BISTRO 9
  // =====================================================================================================================
  const waiter = { A: mk({ site: BIS, x: 13.6, z: 11.2 }), q: [], carry: false, idle: 0 };
  const wset = (view, pose) => fam('waiter', view, pose, waiter.carry);
  const WAIT_ROUTE = [[13.6, 13.6], [13.6, 11.0], [6.6, 11.0], [13.6, 11.0]];
  const seatHero = mk({ site: BIS, x: 16.0, z: 9.0 });
  const famSeats = { wife: mk({ site: BIS, x: 18.0, z: 9.0 }), son: mk({ site: BIS, x: 16.0, z: 7.4 }), daughter: mk({ site: BIS, x: 18.0, z: 7.4 }) };
  const SEAT_CARD = { wife: (p) => fam('wife', 'front', p), son: () => fam('son', 'back', 'sit'), daughter: () => fam('daughter', 'back', 'sit') };
  const plates = [[16.0, 8.32, 1.46], [18.0, 8.32, 1.46], [16.35, 8.1, 1.36], [17.65, 8.1, 1.36]].map(([x, z, y]) => mk({ site: BIS, x, z, y, height: 0.5 }));
  let LOCK = null;   // { kind: 'seat' | 'tread', step: 'fold' | 'in' | 'out', t, fam, served, eatT }
  const EAT = { hero: 'sit', wife: 'sit', tH: 0, tW: 0.6 };

  function serve() {   // the waiter: to the kitchen pass, a steak, to his table
    waiter.q = [{ go: [13.6, 11.0] }, { go: [13.9, 14.1] }, { wait: 1.0 }, { fn: () => { waiter.carry = true; } }, { go: [13.6, 11.0] }, { go: [14.3, 9.3] }, { face: 1 },
      { fn: () => { if (LOCK && LOCK.kind === 'seat') { LOCK.served = true; plates.forEach((p, k) => { if (k === 0 || (LOCK.fam && k < 4)) { p.show(prop('steakPlate')); p.rise(1, 0.1 + k * 0.18); } }); } } },
      { wait: 1.3 }, { fn: () => { waiter.carry = false; } }];
    waiter.serving = true;
  }
  function updateWaiter(dt) {
    const w = waiter, A = w.A;
    if (!BIS.wantOpen || !BIS.parts) { A.rise(0); return; }
    if (!A.want) { walkCard(A, wset, 0); A.rise(1, 0.6); }
    if (!w.q.length) { w.serving = false; w.idle = (w.idle + 1) % WAIT_ROUTE.length; w.q.push({ go: WAIT_ROUTE[w.idle] }, { wait: 1.2 + rnd() * 2.4 }); }
    const s = w.q[0];
    if (s.go) { if (goTo(A, s.go, 2.0, dt, wset)) w.q.shift(); }
    else if (s.wait !== undefined) { s.wait -= dt; walkCard(A, wset, 0); if (s.wait <= 0) w.q.shift(); }
    else if (s.face) { A.heading = PI / 2; walkCard(A, wset, 0); w.q.shift(); }
    else if (s.fn) { s.fn(); walkCard(A, wset, 0); w.q.shift(); }
  }
  function order() {
    if (LOCK || ctx.busy() || !inside(BIS)) return;
    LOCK = { kind: 'seat', step: 'fold', t: 0, fam: FAM.mode === 'follow', served: false };
    ctx.foldHero(false, 0); ctx.steer(null);
    if (LOCK.fam) { FAM.mode = 'seat'; foldFollowers(); }
    serve();
  }
  // steam from the kitchen pass: puffs that rise, swell and fold away
  const STEAM = [], pool = [];
  function steam(slow = 1) {   // slow: a test stretches the puffs' lives to look at them
    if (!BIS.wantOpen) return;
    for (let k = 0; k < 9; k++) STEAM.push({ t: -k * 0.34 * slow, x: 14.8 + (rnd() - 0.5) * 2.8, g: null, life: (2.3 + rnd() * 0.6) * slow });
  }
  function updateSteam(dt) {
    for (let i = STEAM.length - 1; i >= 0; i--) {
      const p = STEAM[i]; p.t += dt; if (p.t < 0) continue;
      if (!p.g) {
        p.g = pool.pop();
        if (!p.g) { p.g = new THREE.Group(); ['steam0', 'steam1', 'steam2'].forEach((n) => { const m = TOWN.cardFor(...prop(n)); m.castShadow = false; m.receiveShadow = false; p.g.add(m); }); }
        BIS.root.add(p.g); p.g.visible = true;
      }
      const u = p.t / p.life, f = Math.min(2, Math.floor(u * 3)), sz = 1.4 + 1.4 * u, k = u < 0.12 ? u / 0.12 : u > 0.82 ? Math.max(0, (1 - u) / 0.18) : 1;
      p.g.children.forEach((m, j) => { m.visible = j === f; });
      p.g.position.set(p.x + Math.sin(p.t * 2 + p.x) * 0.2, 1.6 + u * 3.0, -(15.84 - 0.9));
      p.g.scale.set(sz, sz * k + 0.001, sz);
      if (u >= 1) { p.g.visible = false; BIS.root.remove(p.g); pool.push(p.g); STEAM.splice(i, 1); }
    }
  }

  // =====================================================================================================================
  // MR.TREE'S STUDIO
  // =====================================================================================================================
  const tread = mk({ site: GYM, x: 3.65, z: 9.8, y: 0.52 });
  const TREAD_AT = GYM.toWorld(3.65, 9.8);
  const runners = [['gymC', 3.65, 13.2], ['gymD', 3.65, 6.4]].map(([who, x, z], i) => ({ who, A: mk({ site: GYM, x, z, y: 0.52 }), t: i * 0.17 }));
  const inst = { A: mk({ site: GYM, x: 13.3, z: 9.9 }), q: [], k: 0 };
  const iset = (view, pose) => fam('instructor', view, pose);
  const LOOP = [[8.5, 9.9], [18.3, 9.9], [18.3, 15.25], [8.5, 15.25]];
  const klass = [['gymB', 10.8, 13.9, 1], ['gymD', 15.8, 13.9, -1], ['gymB', 15.8, 11.1, 1]].map(([who, x, z, side], i) => ({ who, side, A: mk({ site: GYM, x, z }), i }));
  const CLASS_POSES = ['armsUp', 'lunge', 'stand'];
  let classT = 0;
  function updateGym(dt) {
    const open = !!GYM.wantOpen && !!GYM.parts;
    // the runners: the two steps, quickly
    runners.forEach((r, i) => {
      if (!open) { r.A.rise(0); return; }
      r.t += dt; r.A.show(famL(r.who, 'side', (Math.floor(r.t / 0.3) & 1) ? 'stepR' : 'stepL'));
      if (!r.A.want) r.A.rise(1, 0.5 + i * 0.1);
      r.A.body.position.y = Math.abs(Math.sin(r.t / 0.3 * PI)) * 0.06;
    });
    // the instructor: round the mats, pausing at a corner now and then
    const I = inst, A = I.A;
    if (!open) { A.rise(0); } else {
      if (!A.want) { walkCard(A, iset, 0); A.rise(1, 0.7); }
      if (!I.q.length) { I.k = (I.k + 1) % LOOP.length; I.q.push({ go: LOOP[I.k] }); if (rnd() < 0.5) I.q.push({ wait: 1.5 + rnd() * 2, look: true }); }
      const s = I.q[0];
      if (s.go) { if (goTo(A, s.go, 1.5, dt, iset)) I.q.shift(); }
      else { s.wait -= dt; if (s.look) { A.view = 'front'; A.heading = 0; } walkCard(A, iset, 0); if (s.wait <= 0) I.q.shift(); }
    }
    // the class: the same move together, one beat apart
    classT += dt;
    klass.forEach((c) => {
      if (!open) { c.A.rise(0); return; }
      const pose = CLASS_POSES[Math.floor(Math.max(0, classT - c.i * 0.25) / 4.5) % 3];
      c.A.show(pose === 'lunge' ? fam(c.who, 'side', 'lunge') : fam(c.who, 'front', pose), pose === 'lunge' ? c.side : 1);
      if (!c.A.want) c.A.rise(1, 0.55 + c.i * 0.1);
    });
  }
  function treadOn() {
    if (LOCK || ctx.busy() || !inside(GYM) || Math.hypot(ctx.heroPos().x - TREAD_AT[0], ctx.heroPos().z - TREAD_AT[1]) > 5) return;
    LOCK = { kind: 'tread', step: 'fold', t: 0 }; ctx.foldHero(false, 0); ctx.steer(null);
  }

  // =====================================================================================================================
  // HIS PLACES: sitting down to eat, the treadmill
  // =====================================================================================================================
  function placeHidden(x, z) { if (ctx.place(x, z) == null) { const s = ctx.spotNear(x, z); if (s) ctx.place(s[0], s[1]); } ctx.setHeroVisible(false); }
  function release(quiet = false) {
    if (!LOCK || LOCK.step === 'out') return;
    if (LOCK.step === 'fold' && !quiet) return;   // still folding: a moment
    if (LOCK.kind === 'seat') {
      seatHero.rise(0); Object.values(famSeats).forEach((a) => a.rise(0)); plates.forEach((p) => p.rise(0));
      if (waiter.serving) { waiter.q = []; waiter.carry = false; waiter.serving = false; }
    } else tread.rise(0);
    if (quiet) { ctx.setHeroVisible(true); if (LOCK.fam) FAM.mode = 'follow'; LOCK = null; return; }
    LOCK.step = 'out'; LOCK.t = 0;
  }
  function updateLock(dt) {
    if (!LOCK) return;
    LOCK.t += dt;
    if (LOCK.step === 'fold' && LOCK.t > 0.42) {
      if (LOCK.kind === 'seat') {
        const [x, z] = BIS.toWorld(15.0, 10.8); placeHidden(x, z);
        EAT.hero = 'sit'; EAT.wife = 'sit'; EAT.tH = 0; EAT.tW = 0.7;
        seatHero.show(seat('sit')); seatHero.rise(1, 0);
        if (LOCK.fam) WHO.forEach((w, k) => { famSeats[w].show(SEAT_CARD[w]('sit')); famSeats[w].rise(1, 0.12 + k * 0.12); });
      } else {
        const [x, z] = GYM.toWorld(6.6, 9.8); placeHidden(x, z);
        tread.show(golT('runL')); tread.rise(1, 0);
      }
      LOCK.step = 'in'; LOCK.t = 0;
    } else if (LOCK.step === 'in') {
      if (LOCK.kind === 'seat') {
        if (LOCK.served) {   // eating: fork up, fork down, each at their own pace
          EAT.tH -= dt; if (EAT.tH < 0) { EAT.hero = EAT.hero === 'eat' ? 'sit' : 'eat'; EAT.tH = EAT.hero === 'eat' ? 0.9 + rnd() * 0.5 : 1.2 + rnd() * 1.2; seatHero.show(seat(EAT.hero)); }
          if (LOCK.fam) { EAT.tW -= dt; if (EAT.tW < 0) { EAT.wife = EAT.wife === 'eat' ? 'sit' : 'eat'; EAT.tW = EAT.wife === 'eat' ? 0.9 + rnd() * 0.5 : 1.4 + rnd() * 1.4; famSeats.wife.show(SEAT_CARD.wife(EAT.wife)); } }
        }
        if (!BIS.wantOpen) { seatHero.rise(0); Object.values(famSeats).forEach((a) => a.rise(0)); plates.forEach((p) => p.rise(0)); }   // the map: the room folds
        else { if (!seatHero.want) { seatHero.rise(1, 0.4); if (LOCK.fam) Object.values(famSeats).forEach((a) => a.rise(1, 0.5)); if (LOCK.served) plates.forEach((p, k) => { if (k === 0 || (LOCK.fam && k < 4)) p.rise(1, 0.6); }); } }
      } else {
        LOCK.run = (LOCK.run || 0) + dt;
        tread.show(golT((Math.floor(LOCK.run / 0.19) & 1) ? 'runR' : 'runL'));
        tread.body.position.y = Math.abs(Math.sin(LOCK.run / 0.19 * PI)) * 0.08;
        if (!GYM.wantOpen) tread.rise(0); else if (!tread.want) tread.rise(1, 0.4);
      }
    } else if (LOCK.step === 'out' && LOCK.t > 0.32) {
      const [x, z] = LOCK.kind === 'seat' ? BIS.toWorld(14.2, 5.8) : GYM.toWorld(6.6, 9.8);
      if (ctx.place(x, z) == null) { const s = ctx.spotNear(x, z); if (s) ctx.place(s[0], s[1]); }
      ctx.setHeroVisible(true); ctx.foldHero(true, 0.02);
      if (LOCK.fam) { FAM.mode = 'follow'; const [hx, hz] = heroXZ(); popFollowers(hx, hz, 0.25); }
      LOCK = null; ctx.steerNow();
    }
  }

  // ---- the action chip ------------------------------------------------------------------------------------------------
  function action() {
    if (ctx.busy()) return null;
    if (LOCK) return LOCK.step === 'in' ? (LOCK.kind === 'seat' ? ['Get up', () => release()] : ['Step off', () => release()]) : null;
    if (inside(BIS)) return ['Order a steak', order];
    const p = ctx.heroPos();
    if (inside(GYM) && Math.hypot(p.x - TREAD_AT[0], p.z - TREAD_AT[1]) < 4.6) return ['Run on the treadmill', treadOn];
    if (inside(HOME)) return FAM.mode === 'follow' ? ['Leave family here', leave] : FAM.mode === 'home' ? ['Bring family', bring] : null;
    return null;
  }
  let chipNow = null, chipFn = null;
  function updateChip() {
    const a = action(), label = a ? a[0] : null; chipFn = a ? a[1] : null;
    if (label !== chipNow) { chipNow = label; if (label) { chip.textContent = label; chip.title = `${label} (F)`; } chip.classList.toggle('show', !!label); }
    chip.classList.toggle('up', ctx.rideShown());
  }
  chip.addEventListener('click', (e) => { e.stopPropagation(); chipFn?.(); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat) chipFn?.(); });

  // ---- taps in the rooms: the waiter, the kitchen window ----------------------------------------------------------------
  const cv = H.renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  cv.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  cv.addEventListener('click', (e) => {
    if (ctx.mapOn() || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || !BIS.wantOpen) return;
    const r = cv.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, H.camera);
    const kw = BIS.inside.find((h) => h.item && h.item.name === 'kitchenWindow');
    const targets = [waiter.A.h.group, ...(kw ? [kw.group] : [])].filter((o) => o.visible);
    const hit = ray.intersectObjects(targets, true)[0];
    let onWaiter = !!hit && isUnder(hit.object, waiter.A.h.group);
    if (!hit && waiter.A.h.group.visible) {   // a near miss on a small figure still counts
      const [wx, wz] = waiter.A.wpos(); _v.set(wx, 2.2, wz).project(H.camera);
      onWaiter = Math.hypot((_v.x + 1) / 2 * r.width + r.left - e.clientX, (1 - _v.y) / 2 * r.height + r.top - e.clientY) < 44;
    }
    if (onWaiter) { if (!LOCK) order(); }
    else if (hit && kw && isUnder(hit.object, kw.group)) steam();
  });
  const isUnder = (o, g) => { for (let q = o; q; q = q.parent) if (q === g) return true; return false; };

  // ---- the prints, made ahead a few a frame while he is near (no hitch when they first show) --------------------------
  const prep = (site, A, cards) => cards.forEach((c) => TOWN.queue(site, () => A.prep(c)));
  const VIEWS = ['front', 'side', 'back'], STEPS = ['stand', 'stepL', 'stepR'];
  members.forEach((m) => prep('home', m.A, ['tv', 'read', 'eat', 'sleep'].map((a) => ACT_CARD[a](m.who))));
  prep('home', kitty.A, ['curl', 'sit', 'stand', 'walkA', 'walkB'].map(cat));
  followers.forEach((f) => prep('home', f.A, VIEWS.flatMap((v) => STEPS.map((p) => fam(f.who, v, p)))));
  prep('bistro', waiter.A, [false, true].flatMap((c) => VIEWS.flatMap((v) => STEPS.map((p) => fam('waiter', v, p, c)))));
  prep('bistro', seatHero, [seat('sit'), seat('eat')]);
  WHO.forEach((w) => prep('bistro', famSeats[w], w === 'wife' ? [SEAT_CARD.wife('sit'), SEAT_CARD.wife('eat')] : [SEAT_CARD[w]()]));
  plates.forEach((p) => prep('bistro', p, [prop('steakPlate')]));
  ['steam0', 'steam1', 'steam2'].forEach((n) => TOWN.queue('bistro', () => TOWN.cardFor(...prop(n))));
  prep('gym', tread, [golT('runL'), golT('runR')]);
  runners.forEach((r) => prep('gym', r.A, [famL(r.who, 'side', 'stepL'), famL(r.who, 'side', 'stepR')]));
  prep('gym', inst.A, VIEWS.flatMap((v) => STEPS.map((p) => iset(v, p))));
  klass.forEach((c) => prep('gym', c.A, [fam(c.who, 'side', 'lunge'), fam(c.who, 'front', 'armsUp'), fam(c.who, 'front', 'stand')]));

  return {
    update(dt) {
      updateHome(dt); updateFollowers(dt); updateWaiter(dt); updateGym(dt); updateLock(dt); updateSteam(dt);
      for (const A of ACTORS) A.tick();
      updateChip();
    },
    locked: () => !!LOCK,
    release,
    // day or night: a change soon (each in their own time), then the night's habits
    setNight(on) { NIGHT = !!on; members.forEach((m) => { m.next = Math.min(m.next, 2 + rnd() * 7); }); },
    // the cart: they fold into the back seat with him and pop up beside it when he steps out
    onCart(step) {
      if (step === 'in' && FAM.mode === 'follow') { FAM.mode = 'ride'; foldFollowers(); }
      else if (step === 'out' && FAM.mode === 'ride') { FAM.mode = 'follow'; const [hx, hz] = heroXZ(); popFollowers(hx, hz, 0.35); }
    },
    // a map trip: they fold away with him and pop up beside him where he lands
    onTrip(step) {
      if (step === 'fold') { if (LOCK) release(true); if (FAM.mode === 'follow') foldFollowers(); }
      else if (step === 'land' && FAM.mode === 'follow') { const [hx, hz] = heroXZ(); popFollowers(hx, hz, 0.3); }
    },
    reset() { if (LOCK) release(true); FAM.mode = 'home'; foldFollowers(); },
    // for the tests
    state: () => ({ fam: FAM.mode, lock: LOCK && { kind: LOCK.kind, step: LOCK.step, served: !!LOCK.served, fam: !!LOCK.fam }, chip: chipNow,
      members: members.map((m) => ({ who: m.who, act: m.act, spot: m.spot.id, up: +m.A.h.p.toFixed(2) })), cat: { state: kitty.state, pose: kitty.pose, up: +kitty.A.h.p.toFixed(2) },
      followers: followers.map((f) => ({ x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1), up: +f.A.h.p.toFixed(2), view: f.A.view })),
      waiter: { x: +waiter.A.x.toFixed(1), z: +waiter.A.z.toFixed(1), carry: waiter.carry, up: +waiter.A.h.p.toFixed(2), q: waiter.q.length },
      seat: +seatHero.h.p.toFixed(2), plates: plates.map((p) => +p.h.p.toFixed(2)), steam: STEAM.length, tread: +tread.h.p.toFixed(2),
      inst: { x: +inst.A.x.toFixed(1), z: +inst.A.z.toFixed(1), view: inst.A.view, up: +inst.A.h.p.toFixed(2) }, klass: klass.map((c) => +c.A.h.p.toFixed(2)) }),
    order, steam, bring, leave, treadOn, waiter, inside: (k) => inside(S[k]),
    waiterScreen: () => { const [wx, wz] = waiter.A.wpos(); _v.set(wx, 2.2, wz).project(H.camera); return [_v.x, _v.y]; },
    kitchenScreen: () => { const [wx, wz] = BIS.toWorld(14.8, 15.84); _v.set(wx, 2.6 * SC, wz).project(H.camera); return [_v.x, _v.y]; },
  };
}
