// Play golf: one hole a round, from whichever tee he walks up to.
//
// Near a tee (on foot) a "Play golf" chip starts a round: a ball sits on that tee, the camera swings round behind him
// to look down the hole, and a scorecard counts the strokes. Near the ball a "Hit" chip turns the joystick into the
// swing: pull it back like a slingshot (the ball goes the other way), the pull is the power (the meter beside the
// stick fills green to red), let go to hit; let go near the middle, or tap Cancel, and nothing is played. The ball
// flies in a paper arc and rolls, or splashes (a stroke, dropped at the water's edge), or goes out of bounds (a
// stroke, played again from where it was), or sits in sand (half distance next time). On the green the putter rolls
// it along the ground; slow enough over the cup and it drops. A pin in the map marks where it lies.
//
// createGolf(ctx) -> { update(dt), onStick(stick, down) -> true if the swing took the stick, cam() -> the camera's
// wanted yaw (deg) / pitch / distance factor during a round or null, locked(), state(), start(i), end(), best }

const TAU = Math.PI * 2;
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const NAMES = { '-3': 'Albatross!', '-2': 'Eagle!', '-1': 'Birdie!', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' };

export function createGolf(ctx) {
  const { H, THREE, HOLES, $, store } = ctx;
  const P = () => window.__papercraft;
  const G = { on: false, hole: -1, strokes: 0, ball: null, phase: 'idle', aim: 0, aiming: false, drag: null, power: 0, lineYaw: 0, msgT: 0, endT: 0, result: null, prev: null, lie: 'tee', movedGolfer: null, holeLen: 0 };
  const best = store.get('best') || {};

  // ---- the page: chips, scorecard, power meter, the ball's pin and arrow, messages -------------------------------
  const el = (tag, attrs = {}, html = '') => { const e = document.createElement(tag); Object.assign(e, attrs); if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
  const playBtn = el('button', { className: 'chip golfchip', id: 'golfbtn', type: 'button', title: 'Play this hole' }, 'Play golf');
  const hitBtn = el('button', { className: 'chip golfchip', id: 'hitbtn', type: 'button', title: 'Hit the ball: then pull the joystick back' }, 'Hit');
  const endBtn = el('button', { className: 'chip', id: 'endbtn', type: 'button', title: 'Stop playing this hole' }, 'End game');
  const card = el('button', { id: 'scard', type: 'button', title: 'Scorecard: tap for your best scores' });
  const table = el('div', { id: 'stable', role: 'dialog', ariaLabel: 'Best scores' });
  const meter = el('div', { id: 'power', ariaHidden: 'true' }, '<i></i><b>Power</b>');
  const msg = el('div', { id: 'gmsg', role: 'status' });
  const ballPin = el('button', { id: 'ballpin', type: 'button', title: 'Your ball: tap to go to it', ariaLabel: 'Your golf ball on the map' },
    '<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39 C15 39 3 23 3 14 A12 12 0 0 1 27 14 C27 23 15 39 15 39 Z" fill="#fbf6e8" stroke="#3b2a1a" stroke-width="1.6"/><circle cx="15" cy="14" r="6" fill="#fff" stroke="#9a8a6a" stroke-width="1"/><circle cx="13" cy="12" r=".9" fill="#c9bfa8"/><circle cx="16.5" cy="13" r=".9" fill="#c9bfa8"/><circle cx="14.5" cy="16" r=".9" fill="#c9bfa8"/></svg>');
  const arrow = el('div', { id: 'ballarrow', ariaHidden: 'true' }, '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#fbf6e8" stroke="#6b4a2c" stroke-width="1.6"/><path d="M20 8 L28 22 H23 V31 H17 V22 H12 Z" fill="#3b2a1a"/></svg>');
  const meterFill = meter.querySelector('i');

  // ---- the 3D bits: the ball, its shadow, the cup, the aim dots ---------------------------------------------------
  const ballTex = (() => {   // a dimpled white ball, lit from the upper left, printed on a little card
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const sh = g.createRadialGradient(46, 40, 6, 64, 64, 64); sh.addColorStop(0, '#ffffff'); sh.addColorStop(0.62, '#f4f1e8'); sh.addColorStop(1, '#cfc9ba');
    g.fillStyle = sh; g.beginPath(); g.arc(64, 64, 63, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.clip();
    for (let row = -6; row <= 6; row++) for (let col = -6; col <= 6; col++) {
      const x0 = col * 11 + (row % 2 ? 5.5 : 0), y0 = row * 9.5, r = Math.hypot(x0, y0) / 60; if (r > 1) continue;
      const k = Math.sqrt(1 - r * r), x = 64 + x0 * (0.75 + 0.25 * k), y = 64 + y0 * (0.75 + 0.25 * k), rad = 3.9 * (0.45 + 0.55 * k);
      g.fillStyle = 'rgba(120, 112, 96, 0.5)'; g.beginPath(); g.ellipse(x + 0.6, y + 0.6, rad, rad * (0.6 + 0.4 * k), Math.atan2(y0, x0), 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.7)'; g.beginPath(); g.ellipse(x - 0.5, y - 0.5, rad * 0.55, rad * 0.4 * (0.6 + 0.4 * k), Math.atan2(y0, x0), 0, Math.PI * 2); g.fill();
    }
    g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const ballMat = new THREE.MeshBasicMaterial({ map: ballTex, transparent: true });   // unlit: a bright white ball in any light
  const ballMesh = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 24), ballMat);
  const rim = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshBasicMaterial({ color: 0x6b5a40 })); rim.position.z = -0.01;
  ballMesh.add(rim, disc); ballMesh.visible = false; H.scene.add(ballMesh);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({ color: 0x2e2a10, transparent: true, opacity: 0.35, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.visible = false; H.scene.add(shadow);
  const cup = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: 0x2a2414 }));
  cup.rotation.x = -Math.PI / 2; cup.visible = false; H.scene.add(cup);
  const DOTS = 26, dotGeo = new THREE.CircleGeometry(0.14, 10), dotMat = new THREE.MeshBasicMaterial({ color: 0xfbf4e2, transparent: true, opacity: 0.9, depthWrite: false });
  const dots = Array.from({ length: DOTS }, () => { const m = new THREE.Mesh(dotGeo, dotMat); m.rotation.x = -Math.PI / 2; m.visible = false; H.scene.add(m); return m; });
  const land = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.95, 28), new THREE.MeshBasicMaterial({ color: 0xfbf4e2, transparent: true, opacity: 0.85, depthWrite: false }));
  land.rotation.x = -Math.PI / 2; land.visible = false; H.scene.add(land);
  const splash = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  splash.rotation.x = -Math.PI / 2; H.scene.add(splash); let splashT = 0;

  // ---- the course, as the ball sees it ---------------------------------------------------------------------------
  const hole = () => HOLES[G.hole];
  const onOwnGreen = (x, z, m = 0) => { const h = hole(); return Math.hypot((x - h.green[0]) / (h.gr[0] + m), (z - h.green[1]) / (h.gr[1] + m)) < 1.06; };
  const lieAt = (x, z) => {
    if (ctx.ob(x, z)) return 'ob';
    if (ctx.inLake(x, z)) return 'water';
    if (G.hole >= 0 && onOwnGreen(x, z)) return 'green';
    if (ctx.onGreen(x, z)) return 'fairway';   // another hole's green plays like fairway
    if (ctx.inBunker(x, z)) return 'sand';
    if (ctx.onFairway(x, z)) return 'fairway';
    if (ctx.onTee(x, z)) return 'fairway';
    return 'rough';
  };
  const toCup = () => { const h = hole(); return [h.flag[0] - G.ball.x, h.flag[1] - G.ball.z]; };
  const club = () => (G.lie === 'green' ? 'putter' : G.lie === 'tee' ? 'driver' : 'iron');
  const maxDist = () => {
    const c = club();
    if (c === 'putter') { const [cx, cz] = toCup(); return Math.max(4, Math.min(24, Math.hypot(cx, cz) * 1.8 + 1)); }   // a full pull rolls it ~2x as far as the cup: short putts get fine control
    const base = c === 'driver' ? Math.max(30, Math.min(62, G.holeLen * 0.56 + 4)) : 40;
    return base * (G.lie === 'sand' ? 0.5 : G.lie === 'rough' ? 0.85 : 1);
  };

  // ---- starting and ending a round ---------------------------------------------------------------------------------
  function nearTee() {
    const p = P().heroPos; let bi = -1, bd = 7;
    HOLES.forEach((h, i) => { const d = Math.hypot(p.x - h.tee[0], p.z - h.tee[1]); if (d < bd) { bd = d; bi = i; } });
    return bi;
  }
  function start(i) {
    const h = HOLES[i];
    G.on = true; G.hole = i; G.strokes = 0; G.lie = 'tee'; G.phase = 'rest'; G.result = null; G.endT = 0;
    G.holeLen = Math.hypot(h.flag[0] - h.tee[0], h.flag[1] - h.tee[1]);
    G.ball = { x: h.tee[0], z: h.tee[1], y: 0.3, vx: 0, vz: 0, vy: 0 };
    G.prev = [G.ball.x, G.ball.z];
    G.lineYaw = lineYawFrom(G.ball.x, G.ball.z);
    cup.position.set(h.flag[0], 0.035, h.flag[1]); cup.visible = true;
    // the golfer on this tee steps aside and waits
    G.movedGolfer = null;
    for (const m of ctx.MOVERS) if (m.type === 'swing' && Math.hypot(m.h.x - h.tee[0], m.h.z - h.tee[1]) < 4) {
      const px = -Math.sin(h.teeDir), pz = Math.cos(h.teeDir), d = 6.5;
      G.movedGolfer = { m, x: m.h.group.position.x, z: m.h.group.position.z };
      m.h.group.position.x += px * d; m.h.group.position.z += pz * d; m.paused = true;
    }
    document.body.classList.add('golf');
    say(`Hole ${i + 1} · Par ${h.par}`, 1.8);
    ctx.onRound?.(true);
    renderCard();
  }
  function end(record = false) {
    if (!G.on) return;
    if (record && G.result) {
      const k = String(G.hole + 1), s = G.result.strokes;
      if (!best[k] || s < best[k]) { best[k] = s; store.set('best', best); }
    }
    G.on = false; G.phase = 'idle'; G.aiming = false; G.drag = null;
    ballMesh.visible = false; shadow.visible = false; cup.visible = false; hideAim(); meter.classList.remove('show');
    if (G.movedGolfer) { const { m, x, z } = G.movedGolfer; m.h.group.position.x = x; m.h.group.position.z = z; m.paused = false; G.movedGolfer = null; }
    document.body.classList.remove('golf', 'aiming');
    ctx.onRound?.(false);
    renderCard();
  }
  const lineYawFrom = (x, z) => { const h = hole(); return Math.atan2(h.flag[0] - x, h.flag[1] - z); };   // heading convention: atan2(dx, dz)

  // ---- aiming and the swing ---------------------------------------------------------------------------------------
  function beginAim() {
    if (!G.on || G.phase !== 'rest') return;
    G.aiming = true; G.drag = null; G.power = 0;
    G.aim = lineYawFrom(G.ball.x, G.ball.z); G.lineYaw = G.aim;
    // he steps up to the ball: beside it (a right-hander stands to its left, seen from behind), a touch back, so the
    // lens behind him sees the ball at his side
    const fx = Math.sin(G.aim), fz = Math.cos(G.aim), lx = fz, lz = -fx;   // (lx, lz): screen left, looking along the aim
    const ax = G.ball.x + lx * 1.5 - fx * 0.35, az = G.ball.z + lz * 1.5 - fz * 0.35;
    P().steer(null); P().place(ax, az); ctx.setHeading(G.aim);
    document.body.classList.add('aiming');
    showAim(0); meterFill.style.clipPath = 'inset(100% 0 0 0)';
    say(club() === 'putter' ? 'Pull back to putt, let go to strike · lean the pull a little to fine-tune the aim' : 'Pull back to swing, let go to hit · lean the pull a little to fine-tune the aim', 3.2);
  }
  function cancelAim() { G.aiming = false; G.drag = null; G.power = 0; document.body.classList.remove('aiming'); meter.classList.remove('show'); hideAim(); ctx.resetStick(); }
  // the stick while aiming: screen-relative, the ball goes opposite the pull
  // The pull (0..1, from where the finger first touched) sets the power on a curve: the first half of the travel is
  // the gentle shots, so short putts and chips are easy to judge. The aim starts at the flag (or wherever the last
  // drag left it) and turns only a little for a small sideways move, more the further round the pull goes: fine
  // adjustments near straight back, a big turn when the pull swings well round. Slide back to the middle and let go
  // to keep the new aim without hitting, then pull straight back to play it.
  const powerOf = (l) => { const k = Math.max(0, (l - 0.05) / 0.95); return Math.pow(k, club() === 'putter' ? 1.6 : 1.35); };
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function onStick(s, down) {
    if (!G.aiming) return false;
    if (down) {
      const l = Math.min(1, Math.hypot(s[0], s[1]));
      if (!G.drag) G.drag = { yaw: ctx.camYaw(), base: G.aim };
      G.pull = l; G.power = powerOf(l);
      if (l > 0.16) {
        const Y = G.drag.yaw, rx = Math.cos(Y), rz = -Math.sin(Y), ux = -Math.sin(Y), uz = -Math.cos(Y);
        const wx = -s[0] * rx + s[1] * ux, wz = -s[0] * rz + s[1] * uz;
        const d = wrapA(Math.atan2(wx, wz) - Math.atan2(ux, uz));                 // how far round from straight back
        const want = G.drag.base + d * (0.2 + 0.8 * Math.pow(Math.abs(d) / Math.PI, 1.6));
        G.aim = wrapA(G.aim + wrapA(want - G.aim) * 0.6);                           // eased: no jumps from a shaky thumb
        ctx.setHeading(G.aim);
      }
      meter.classList.add('show'); meterFill.style.clipPath = `inset(${(1 - G.power) * 100}% 0 0 0)`;
      showAim(Math.max(0.001, G.power));
      return true;
    }
    // let go: hit, or (back near the middle) keep the aim and play nothing
    const pw = G.power, pull = G.pull || 0; G.drag = null; G.pull = 0; meter.classList.remove('show');
    if (pull < 0.12 || pw <= 0) { showAim(0); G.power = 0; return true; }
    hit(pw);
    return true;
  }
  function hit(pw) {
    G.aiming = false; document.body.classList.remove('aiming'); hideAim();
    G.strokes++; G.prev = [G.ball.x, G.ball.z]; G.lineYaw = G.aim;   // the lens keeps looking along the shot
    ctx.swing();
    const c = club(), D = pw * maxDist();
    G.putt = c === 'putter';
    G.aim += (Math.random() - 0.5) * pw * (c === 'driver' ? 0.09 : c === 'iron' ? 0.05 : 0.012);   // a little spray, more on a full swing
    const dx = Math.sin(G.aim), dz = Math.cos(G.aim);
    if (c === 'putter') {   // along the ground: the speed that stops it at D on the green
      const dec = 5.5; G.ball.vx = dx * Math.sqrt(2 * dec * D); G.ball.vz = dz * Math.sqrt(2 * dec * D);
      G.phase = 'roll'; G.rollDec = dec;
    } else {
      const T = 0.85 + D / 42, apex = D * (c === 'driver' ? 0.15 : 0.24);
      G.fly = { x0: G.ball.x, z0: G.ball.z, dx, dz, D, T, apex, t: 0, wait: 0.28 };   // a beat for the swing before it leaves
      G.phase = 'fly';
    }
    renderCard();
  }
  const aimPts = (pw) => {   // where this shot would go: the arc's ground track (or the putt's roll), then the landing
    const D = Math.max(0.6, pw * maxDist()), dx = Math.sin(G.aim), dz = Math.cos(G.aim);
    return { D, dx, dz };
  };
  function showAim(pw) {
    const { D, dx, dz } = aimPts(pw || 0.18), putt = club() === 'putter', n = putt ? Math.max(4, Math.min(DOTS, Math.round(D / 0.8))) : DOTS;
    for (let i = 0; i < DOTS; i++) {
      const m = dots[i]; if (i >= n) { m.visible = false; continue; }
      const u = (i + 1) / (n + 1), d = D * u;
      m.position.set(G.ball.x + dx * d, 0.05, G.ball.z + dz * d); m.visible = true;
      m.scale.setScalar(pw ? 1 : 0.8);
    }
    dotMat.opacity = pw ? 0.92 : 0.55;
    land.visible = !!pw && !putt; land.position.set(G.ball.x + dx * D, 0.05, G.ball.z + dz * D);
  }
  function hideAim() { for (const m of dots) m.visible = false; land.visible = false; }

  // ---- the ball in play -------------------------------------------------------------------------------------------
  function penalty(text, to) {
    G.strokes++; say(text, 2.2);
    G.phase = 'drop'; G.dropT = 1.1; G.dropTo = to; renderCard();
  }
  function settle() {
    const b = G.ball;
    b.vx = 0; b.vz = 0; b.y = 0.3;
    G.lie = lieAt(b.x, b.z); if (G.lie === 'water' || G.lie === 'ob') G.lie = 'rough';
    G.phase = 'rest'; G.lineYaw = lineYawFrom(b.x, b.z);
    const [cx, cz] = toCup();
    if (Math.hypot(cx, cz) < 0.55) { holeOut(); return; }   // a ball width from the cup: it drops (a gimme)
    if (G.strokes >= 10) { G.result = { strokes: 10, text: 'Picked up · 10+' }; finish(false); return; }
    renderCard();
  }
  function holeOut() {
    const h = hole(), s = G.strokes, d = s - h.par;
    G.phase = 'sink'; G.sinkT = 0;
    G.result = { strokes: s, text: s === 1 ? 'Hole in one!' : (NAMES[d] || `+${d}`) };
    ctx.waveFlag(G.hole);
    finish(true);
  }
  function finish(holed) {
    const k = String(G.hole + 1), s = G.result.strokes;
    const isBest = holed && (!best[k] || s < best[k]);
    say(`${G.result.text}${holed ? ` · ${s} stroke${s === 1 ? '' : 's'}` : ''}${isBest ? ' · new best' : ''}`, 3.2, true);
    G.endT = 3.4; G.holed = holed; renderCard();
  }
  function stepBall(dt) {
    const b = G.ball;
    if (G.phase === 'fly') {
      const f = G.fly;
      if (f.wait > 0) { f.wait -= dt; return; }
      f.t += dt; const u = Math.min(1, f.t / f.T);
      const x = f.x0 + f.dx * f.D * u, z = f.z0 + f.dz * f.D * u, y = 0.3 + 4 * f.apex * u * (1 - u);
      // a tree in the way: it clips the leaves, drops, and bounces back a little
      const tree = y < 9 ? ctx.treeAt(x, z) : null;
      if (tree && u > 0.04) { b.x = x; b.z = z; b.y = y; b.vx = -f.dx * 3; b.vz = -f.dz * 3; b.vy = 0; G.phase = 'fall'; say('Clipped a tree', 1.4); return; }
      b.x = x; b.z = z; b.y = y;
      if (u >= 1) landAt(f.D);
      return;
    }
    if (G.phase === 'fall') {
      b.vy -= 30 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.z += b.vz * dt;
      if (b.y <= 0.3) { b.y = 0.3; landAt(2); }
      return;
    }
    if (G.phase === 'roll') {
      const sp = Math.hypot(b.vx, b.vz);
      const here = lieAt(b.x, b.z);
      if (here === 'water') { splashAt(b.x, b.z); penalty('Splash! +1 stroke', edgeBack(b.x, b.z)); return; }
      if (here === 'ob') { penalty('Out of bounds · +1 stroke', G.prev); return; }
      if (here === 'sand' && G.rollDec < 20) { b.vx *= 0.2; b.vz *= 0.2; G.rollDec = 40; }
      // over the cup: slow enough and it drops; quicker, it lips out a little
      const h = hole(), cx = h.flag[0] - b.x, cz = h.flag[1] - b.z, cd = Math.hypot(cx, cz);
      if (cd < 0.45) { if (sp < (G.putt ? 7.5 : 4)) { b.x = h.flag[0]; b.z = h.flag[1]; holeOut(); return; } const a = 0.35 * Math.sign(cx * b.vz - cz * b.vx || 1); const c = Math.cos(a), s = Math.sin(a); [b.vx, b.vz] = [b.vx * c - b.vz * s, b.vx * s + b.vz * c]; b.vx *= 0.8; b.vz *= 0.8; }
      const dec = here === 'green' ? G.rollDec : here === 'fairway' ? Math.max(G.rollDec, 9) : here === 'sand' ? 40 : Math.max(G.rollDec, 16);
      const ns = Math.max(0, sp - dec * dt);
      if (ns < 0.05) { settle(); return; }
      b.vx *= ns / sp; b.vz *= ns / sp; b.x += b.vx * dt; b.z += b.vz * dt;
      return;
    }
    if (G.phase === 'drop') {
      G.dropT -= dt;
      if (G.dropT <= 0) { b.x = G.dropTo[0]; b.z = G.dropTo[1]; b.y = 0.3; settle(); }
      return;
    }
    if (G.phase === 'sink') { G.sinkT += dt; b.y = 0.3 - Math.min(0.6, G.sinkT * 1.6); }
  }
  function landAt(D) {
    const b = G.ball, here = lieAt(b.x, b.z);
    if (here === 'water') { splashAt(b.x, b.z); penalty('Splash! +1 stroke', edgeBack(b.x, b.z)); return; }
    if (here === 'ob') { penalty('Out of bounds · +1 stroke', G.prev); return; }
    if (here === 'sand') { settle(); say('In the sand', 1.4); return; }
    const k = here === 'green' ? 0.22 : here === 'fairway' ? 0.14 : 0.05;
    const sp = Math.max(0.01, Math.hypot(G.fly?.dx ?? b.vx, G.fly?.dz ?? b.vz));
    const dx = (G.phase === 'fall' ? b.vx : G.fly.dx) / sp, dz = (G.phase === 'fall' ? b.vz : G.fly.dz) / sp;
    const roll = D * k, dec = here === 'green' ? 5.5 : here === 'fairway' ? 9 : 16, v0 = Math.sqrt(2 * dec * roll);
    b.vx = dx * v0; b.vz = dz * v0; G.rollDec = here === 'green' ? 5.5 : 0; G.phase = 'roll';
  }
  const edgeBack = (x, z) => {   // the water's edge where it went in, back toward where it came from
    const [px, pz] = G.prev, d = Math.hypot(x - px, z - pz) || 1, ux = (px - x) / d, uz = (pz - z) / d;
    for (let s = 0; s < d + 40; s += 0.5) { const qx = x + ux * s, qz = z + uz * s; if (!ctx.inLake(qx, qz, 1.6) && !ctx.ob(qx, qz)) return [qx + ux * 1.2, qz + uz * 1.2]; }
    return G.prev;
  };
  function splashAt(x, z) { splash.position.set(x, 0.08, z); splashT = 1; }

  // ---- messages and the scorecard ---------------------------------------------------------------------------------
  function say(text, secs, big = false) { msg.textContent = text; msg.classList.toggle('big', big); msg.classList.add('show'); G.msgT = secs; }
  function renderCard() {
    if (!G.on) { card.classList.remove('show'); return; }
    const h = hole(), k = String(G.hole + 1);
    const lie = G.phase === 'rest' ? ({ tee: 'on the tee', green: 'on the green', sand: 'in the sand', fairway: 'on the fairway', rough: 'in the rough' })[G.lie] : '';
    card.innerHTML = `<b>Hole ${G.hole + 1}</b> · Par ${h.par} · <b>${G.strokes}</b> stroke${G.strokes === 1 ? '' : 's'}${lie ? `<small>${lie}${best[k] ? ` · best ${best[k]}` : ''}</small>` : ''}`;
    card.classList.add('show');
  }
  function renderTable() {
    const rows = HOLES.map((h, i) => `<tr><td>${i + 1}</td><td>${h.par}</td><td>${best[i + 1] ?? '–'}</td></tr>`).join('');
    const tot = HOLES.reduce((s, h, i) => s + (best[i + 1] || 0), 0), all = HOLES.every((h, i) => best[i + 1]);
    table.innerHTML = `<div class="card"><button type="button" class="x" aria-label="Close">×</button><h2>Best scores</h2><table><thead><tr><th>Hole</th><th>Par</th><th>Best</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td>Total</td><td>${HOLES.reduce((s, h) => s + h.par, 0)}</td><td>${all ? tot : '–'}</td></tr></tfoot></table><p>Kept on this device.</p></div>`;
    table.querySelector('.x').addEventListener('click', () => table.classList.remove('open'));
  }
  card.addEventListener('click', (e) => { e.stopPropagation(); renderTable(); table.classList.add('open'); });
  table.addEventListener('pointerdown', (e) => { if (e.target === table) table.classList.remove('open'); });

  // ---- buttons -----------------------------------------------------------------------------------------------------
  playBtn.addEventListener('click', (e) => { e.stopPropagation(); const i = nearTee(); if (i >= 0 && !G.on) start(i); });
  hitBtn.addEventListener('click', (e) => { e.stopPropagation(); if (G.aiming) cancelAim(); else beginAim(); });
  endBtn.addEventListener('click', (e) => { e.stopPropagation(); if (G.aiming) cancelAim(); end(false); say('Round ended', 1.4); });
  ballPin.addEventListener('click', (e) => { e.stopPropagation(); if (!G.on || !ctx.mapReady()) return; const s = ctx.spotNear(G.ball.x - Math.sin(G.lineYaw) * 2, G.ball.z - Math.cos(G.lineYaw) * 2); if (s) ctx.travelTo(s[0], s[1]); });

  // ---- every step --------------------------------------------------------------------------------------------------
  const _v = new THREE.Vector3(), _c = new THREE.Vector3();
  function update(dt) {
    const p = P().heroPos, busy = ctx.busy(), map = ctx.mapK() > 0;
    if (G.on) {
      stepBall(dt);
      const b = G.ball;
      ballMesh.visible = G.phase !== 'sink' || b.y > -0.2; ballMesh.position.set(b.x, b.y, b.z);
      H.camera.getWorldPosition(_c); ballMesh.lookAt(_c.x, ballMesh.position.y, _c.z);
      const s = map ? 2.6 : 1; ballMesh.scale.setScalar(s);
      shadow.visible = b.y > 0.45; shadow.position.set(b.x, 0.04, b.z); shadow.scale.setScalar(1 + Math.max(0, b.y - 0.3) * 0.04);
      if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) end(G.holed); }
      // the ball's lie, as he walks away and back: the hit chip and the camera's line of play
      if (G.aiming && (busy || map)) cancelAim();
    }
    if (splashT > 0) { splashT -= dt * 1.2; const k = 1 - splashT; splash.scale.setScalar(1 + k * 5); splash.material.opacity = Math.max(0, splashT) * 0.9; }
    if (G.msgT > 0) { G.msgT -= dt; if (G.msgT <= 0) msg.classList.remove('show'); }
    const onFoot = !ctx.riding() && !busy;
    playBtn.classList.toggle('show', !G.on && onFoot && !map && nearTee() >= 0);
    const near = G.on && G.phase === 'rest' && G.endT <= 0 && Math.hypot(p.x - G.ball.x, p.z - G.ball.z) < 5.6;
    hitBtn.classList.toggle('show', (near || G.aiming) && onFoot && !map);
    hitBtn.textContent = G.aiming ? 'Cancel' : club() === 'putter' && G.on ? 'Putt' : 'Hit';
    hitBtn.classList.toggle('on', G.aiming);
    // the ball's pin in the map, and an arrow at the screen's edge when it is out of view
    const c = H.renderer.domElement.getBoundingClientRect();
    if (G.on && ctx.mapK() > 0.05) {
      _v.set(G.ball.x, 1.5, G.ball.z).project(H.camera);
      ballPin.style.opacity = Math.min(1, ctx.mapK() * 1.5); ballPin.style.pointerEvents = ctx.mapK() > 0.95 ? 'auto' : 'none';
      ballPin.style.left = `${c.left + (_v.x + 1) / 2 * c.width}px`; ballPin.style.top = `${c.top + (1 - _v.y) / 2 * c.height}px`;
    } else { ballPin.style.opacity = 0; ballPin.style.pointerEvents = 'none'; }
    if (G.on && !map && G.phase !== 'sink') {
      _v.set(G.ball.x, G.ball.y, G.ball.z).project(H.camera);
      const off = _v.z > 1 || Math.abs(_v.x) > 0.92 || Math.abs(_v.y) > 0.88;
      if (off && G.phase === 'rest') {
        let x = _v.x, y = _v.y; if (_v.z > 1) { x = -x; y = -y; }
        const m = Math.max(Math.abs(x) / 0.86, (y > 0 ? y / 0.62 : -y / 0.7), 1e-3); x /= m; y /= m;
        arrow.style.opacity = 1; arrow.style.left = `${c.left + (x + 1) / 2 * c.width}px`; arrow.style.top = `${c.top + (1 - y) / 2 * c.height}px`;
        arrow.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(x, y)}rad)`;
      } else arrow.style.opacity = 0;
    } else arrow.style.opacity = 0;
  }

  // the camera during a round: behind him, looking down the line of play (along the aim while aiming); held still
  // while the swing is pulled (the aim is read against it). Yaw in the harness's degrees: where the lens looks from.
  const camYawDeg = () => {
    if (!G.on) return null;
    if (G.drag) return G.drag.yaw * 180 / Math.PI;
    return (G.aiming ? G.aim : G.lineYaw) * 180 / Math.PI + 180;
  };

  return {
    update, onStick, start, end, best,
    ballPos: () => (ballMesh.visible ? ballMesh.position : null),
    camYawDeg,
    locked: () => G.aiming,
    active: () => G.on,
    state: () => ({ on: G.on, hole: G.hole + 1, strokes: G.strokes, phase: G.phase, lie: G.lie, aiming: G.aiming, ball: G.ball && [+G.ball.x.toFixed(2), +G.ball.y.toFixed(2), +G.ball.z.toFixed(2)], aim: G.aim, result: G.result, club: G.on ? club() : null, max: G.on ? maxDist() : 0 }),
    beginAim, cancelAim, hit, _G: G,
  };
}
