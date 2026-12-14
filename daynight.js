// Day and night: a toggle, not a clock. Day -> night runs 7 s through a sunset; night -> day runs 7 s through a sunrise.
// The light is the harness's moods (key, fill, sky, shadow colour, haze, grade) blended here; everything that glows at
// night is faked (no extra lights, so nothing recompiles): lit window panes on the building fronts, warm pools on the
// ground at their doors, cart headlights, a glow round the golf ball, fireflies by the lakes, and a band of paper stars
// with a paper moon across the top of the screen (the camera never looks up at the sky, so the stars hang there).
// Night life: the birds roost, half the background golfers go home, the family mostly sleeps or watches TV, the
// music box plays a little softer and slower. Inside a building at night its lamps are on: a warm indoor light.

const RUN = 7;   // seconds each way

const DAY0 = { key: '#ffdcb2', ki: 3.0, dir: [-0.8, 0.95, 0.55], fill: '#f0e2c4', fi: 0.8, sky: '#fff0da', skyG: '#b39a78', si: 0.42, leak: '#8a6634', wrap: 0.3, glow: 0.35 };
const SUNSET = { key: '#ffbe86', ki: 2.8, dir: [-0.92, 0.4, 0.42], fill: '#9c8cc4', fi: 1.0, sky: '#f6d0b4', skyG: '#7a6070', si: 0.7, leak: '#7a4062', wrap: 0.34, glow: 0.9,
  post: { haze: '#e8a890', hazeAmount: 0.28, exposure: 0.86, tint: [1.04, 0.985, 0.975], saturation: 1.0, vignette: 0.08, vignetteColor: '#3a1830', shadowTint: '#3a2044', aoTint: '#3c2438' } };
const DAWN = { key: '#ffc6a2', ki: 2.5, dir: [-0.9, 0.42, 0.45], fill: '#a49ccc', fi: 1.0, sky: '#ffd6c4', skyG: '#76666e', si: 0.75, leak: '#86566e', wrap: 0.34, glow: 0.8,
  post: { haze: '#ecbcae', hazeAmount: 0.3, exposure: 0.88, tint: [1.05, 0.98, 0.99], saturation: 0.98, vignette: 0.07, vignetteColor: '#3a2434', shadowTint: '#3a2444', aoTint: '#3e2a3a' } };
const NIGHT = { key: '#b4c6ff', ki: 1.6, dir: [-0.55, 0.9, 0.45], fill: '#6f86c8', fi: 0.95, sky: '#4c64b4', skyG: '#262a46', si: 0.85, leak: '#24348a', wrap: 0.4, glow: 1.4,
  post: { haze: '#17234c', hazeAmount: 0.5, exposure: 0.94, tint: [0.96, 0.98, 1.05], saturation: 1.0, vignette: 0.16, vignetteColor: '#090b22', shadowTint: '#141c48', aoTint: '#1a2046' } };
// inside a lit room at night: warm lamplight on the cards, the dark outside kept
const INDOOR = { key: '#ffc888', ki: 2.1, dir: [-0.8, 0.95, 0.55], fill: '#b09880', fi: 0.7, sky: '#e8c8a0', skyG: '#4a3a3a', si: 0.4, leak: '#5a3420', wrap: 0.36, glow: 1.4,
  post: { haze: '#1a1628', hazeAmount: 0.55, exposure: 0.86, tint: [1.03, 0.99, 0.96], saturation: 1.0, vignette: 0.26, vignetteColor: '#120a14', shadowTint: '#2c1a1c', aoTint: '#2c1c18' } };

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function createDayNight(ctx) {
  const { H, THREE, life, store, music } = ctx;
  const POSTKEYS = ['haze', 'hazeAmount', 'exposure', 'tint', 'saturation', 'vignette', 'vignetteColor', 'shadowTint', 'aoTint'];
  let DAY = null;            // the world's own day light, read once the lens exists
  const S = { T: 0, want: 0, mid: SUNSET, inside: 0, n: -1, last: '', bg0: null, golfersOff: false, famNight: null };
  const cA = new THREE.Color(), cB = new THREE.Color();
  const mixC = (a, b, k) => '#' + cA.set(a).lerp(cB.set(b), k).getHexString();
  const lerp = (a, b, k) => a + (b - a) * k;
  function blend(A, B, k) {   // two complete moods -> one
    const r = { post: {} };
    for (const key of Object.keys(DAY)) {
      if (key === 'post') continue;
      const a = A[key], b = B[key];
      r[key] = typeof a === 'number' ? lerp(a, b, k) : Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : mixC(a, b, k);
    }
    for (const key of POSTKEYS) {
      const a = A.post[key], b = B.post[key];
      r.post[key] = typeof a === 'number' ? lerp(a, b, k) : Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : mixC(a, b, k);
    }
    return r;
  }
  const full = (m) => ({ ...DAY, ...m, post: { ...DAY.post, ...(m.post || {}) } });

  // ---- glows: one soft round texture, additive, dark-safe ----------------------------------------------------------
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const addMat = (color, map = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
  const glows = [];          // { m: material, k: strength, f: () => extra factor }
  const glow = (mat, k, f = null) => { glows.push({ m: mat, k, f }); return mat; };

  // lit windows: panes on each building front (in the front card's own units: x across from its middle, y up)
  const PANES = {
    home: [[-9.6, 1.1, -1.4, 4.3], [0.4, 2.0, 3.0, 4.3], [4.42, 2.5, 4.62, 2.68], [7.6, 2.5, 7.8, 2.68]],
    bistro: [[-7.9, 1.2, -1.9, 3.9], [1.9, 1.2, 7.9, 3.9], [-1.1, 1.9, 1.1, 3.7]],
    gym: [[-8.8, 0.32, 5.0, 4.35], [5.95, 0.45, 8.35, 4.1]],
  };
  const paneMat = glow(addMat('#ffb54a'), 0.62), haloMat = glow(addMat('#ffa040', tex), 0.32);
  const pools = [];
  for (const s of ctx.sites) {   // a warm pool on the forecourt, in front of the door
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow(addMat('#ffb060', tex), 0.42));
    m.rotation.x = -Math.PI / 2; m.position.set(s.doorX, 0.09, s.zF + 3.4); m.scale.set(s.W * 0.75, 9, 1); m.renderOrder = 2; m.frustumCulled = false;
    H.scene.add(m); pools.push(m);
  }
  function lightWindows(s) {
    const pv = s.parts?.front, card = pv && pv.children[0];
    if (!card || s._panes) return;
    s._panes = new THREE.Group(); s._panes.position.z = 0.09;
    for (const [x0, y0, x1, y1] of PANES[s.key] || []) {
      const w = x1 - x0, h = y1 - y0;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat); p.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); s._panes.add(p);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(w + 2.6, h + 2.2), haloMat); halo.position.set((x0 + x1) / 2, (y0 + y1) / 2, -0.01); s._panes.add(halo);
    }
    card.add(s._panes);
  }

  // cart headlights: a bright pair of dots and a pool of light on the ground ahead
  const beamMat = glow(addMat('#ffe2a0', tex), 0.38);
  const lights = [];
  function headlights() {
    const g = new THREE.Group(), dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#fff0c0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    dot.scale.set(1.0, 1.0, 1); dot.position.y = 0.9; glows.push({ m: dot.material, k: 0.75 });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMat); beam.rotation.x = -Math.PI / 2; beam.scale.set(4.2, 7.5, 1); beam.position.y = 0.1; beam.renderOrder = 2;
    g.add(dot, beam); g.visible = false; H.scene.add(g); return { g, dot, beam, px: null, pz: null, a: 0 };
  }
  for (let i = 0; i < ctx.carts().length; i++) lights.push(headlights());

  // the golf ball's halo
  const ballHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#fff8dc', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  ballHalo.scale.set(2.2, 2.2, 1); glows.push({ m: ballHalo.material, k: 0.85 }); H.scene.add(ballHalo);

  // ---- the stars and the moon: a paper band across the top of the screen ------------------------------------------
  // Drawn once into two canvases (no CSS filters, no per-star layers: Safari repaints those every frame over the
  // game): all the stars dim, and a few bright ones on a second layer whose opacity alone breathes (compositor only).
  const sky = document.createElement('div'); sky.id = 'stars'; sky.setAttribute('aria-hidden', 'true');
  const cvA = document.createElement('canvas'), cvB = document.createElement('canvas'); cvB.className = 'tw';
  sky.append(cvA, cvB); document.body.appendChild(sky);
  function starPath(g, x, y, R, rot) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? R * 0.42 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath();
  }
  function drawSky() {
    const W = innerWidth, Hh = Math.round(innerHeight * 0.34), dpr = Math.min(2, devicePixelRatio || 1);
    let rs = 7; const r = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
    for (const cv of [cvA, cvB]) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); cv.style.width = W + 'px'; cv.style.height = Hh + 'px'; }
    const gA = cvA.getContext('2d'), gB = cvB.getContext('2d');
    for (const g of [gA, gB]) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, Hh); }
    const n = Math.round(Math.min(60, Math.max(22, W / 30)));
    for (let i = 0; i < n; i++) {
      const R = 2.6 + r() * 4.2, x = r() * W, y = Hh * (0.04 + Math.pow(r(), 1.6) * 0.66), rot = r() * 1.2, bright = r() < 0.35;
      const g = bright ? gB : gA;
      g.save(); g.shadowColor = 'rgba(255, 236, 170, 0.85)'; g.shadowBlur = 5; g.fillStyle = '#f6ecc8'; g.globalAlpha = bright ? 1 : 0.55 + r() * 0.4;
      starPath(g, x, y, R, rot); g.fill(); g.restore();
    }
    // the moon: a paper crescent (below the buttons on a narrow screen)
    const narrow = W <= 600, mr = narrow ? 19 : 23, mx = W * (narrow ? 0.44 : 0.64) + mr, my = (narrow ? 70 : 14) + mr + 10;
    gA.save(); gA.shadowColor = 'rgba(255, 236, 180, 0.6)'; gA.shadowBlur = 14; gA.fillStyle = '#f7eccb';
    gA.beginPath(); gA.arc(mx, my, mr, 0, Math.PI * 2); gA.fill(); gA.restore();
    gA.save(); gA.globalCompositeOperation = 'destination-out'; gA.beginPath(); gA.arc(mx + mr * 0.45, my - mr * 0.3, mr * 0.78, 0, Math.PI * 2); gA.fill(); gA.restore();
  }
  let skyDrawn = false, skyOp = -1;
  addEventListener('resize', () => { skyDrawn = false; });

  // ---- the toggle -----------------------------------------------------------------------------------------------
  const btn = ctx.button;
  function show() { const night = S.want === 1; btn.setAttribute('aria-pressed', String(night)); btn.title = night ? 'Night: tap for day' : 'Day: tap for night'; btn.setAttribute('aria-label', night ? 'Switch to day' : 'Switch to night'); document.body.classList.toggle('night', night); }
  function set(night, instant = false) {
    const w = night ? 1 : 0;
    if (S.T === (1 - w)) S.mid = night ? SUNSET : DAWN;     // a fresh run picks its own sky; a reversed one keeps its colours
    S.want = w; if (instant) { S.T = w; S.mid = night ? SUNSET : DAWN; }
    store.set('night', !!night); show();
  }
  btn.addEventListener('click', () => set(S.want !== 1));
  addEventListener('keydown', (e) => { if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !(e.target instanceof HTMLInputElement)) set(S.want !== 1); });

  // ---- each frame -----------------------------------------------------------------------------------------------
  let hazeNow = null;
  function update(dt) {
    const post = window.__papercraft?.post; if (!post) return;
    if (!DAY) {
      DAY = { ...DAY0, post: {} }; for (const k of POSTKEYS) DAY.post[k] = Array.isArray(post.o[k]) ? [...post.o[k]] : post.o[k];
      for (const m of [SUNSET, DAWN, NIGHT, INDOOR]) Object.assign(m, full(m));
      S.bg0 = H.scene.background.clone(); hazeNow = DAY.post.hazeAmount;
      // get the glows' shaders ready now, so the first night does not stall while the GPU builds them
      try {
        const warm = new THREE.Group(), pl = new THREE.PlaneGeometry(1, 1);
        warm.add(new THREE.Mesh(pl, paneMat), new THREE.Mesh(pl, haloMat), new THREE.Mesh(pl, beamMat)); warm.position.copy(H.camera.position);
        const was = [ballHalo.visible, lights[0]?.g.visible];
        H.scene.add(warm); ballHalo.visible = true; if (lights[0]) lights[0].g.visible = true;
        H.renderer.compile(H.scene, H.camera);
        H.scene.remove(warm); ballHalo.visible = was[0]; if (lights[0]) lights[0].g.visible = was[1];
      } catch { /* compiled on first use instead */ }
    }
    if (S.T !== S.want) S.T = S.want > S.T ? Math.min(1, S.T + dt / RUN) : Math.max(0, S.T - dt / RUN);
    const T = S.T, mapE = ctx.mapE();
    const n = smooth(0.4, 0.9, T);        // how night it is, for the glows and the night life
    const inT = ctx.insideK() * smooth(0.45, 0.95, T);
    S.inside += (inT - S.inside) * Math.min(1, dt * 3);
    const sig = `${T.toFixed(4)}|${S.inside.toFixed(3)}`;
    if (sig !== S.last) {
      S.last = sig;
      let m = T <= 0.5 ? blend(DAY, S.mid, smooth(0, 1, T / 0.5)) : blend(S.mid, NIGHT, smooth(0, 1, (T - 0.5) / 0.5));
      if (S.inside > 0.002) m = blend(m, INDOOR, S.inside);
      if (T === 0 && S.inside <= 0.002) H.mixMood('day'); else H.mixMood(m);
      hazeNow = T === 0 && S.inside <= 0.002 ? DAY.post.hazeAmount : m.post.hazeAmount;
      post.o.hazeAmount = hazeNow * (1 - mapE);   // the map view keeps its own (no) haze
      H.scene.background.copy(S.bg0).lerp(cB.set('#17213a'), n * 0.8);
    }
    // glows
    if (n !== S.n || n > 0) {
      S.n = n;
      for (const gl of glows) gl.m.opacity = gl.k * n * (gl.f ? gl.f() : 1);
      for (const s of ctx.sites) {
        if (n > 0) lightWindows(s);
        if (s._panes) { const o = s.open?.p ?? 0; s._panes.visible = n > 0.01 && o < 0.6; }
      }
      pools.forEach((m, i) => { const s = ctx.sites[i]; m.visible = n > 0.01 && !!s.parts; });
    }
    // headlights follow the carts
    const carts = ctx.carts();
    carts.forEach((c, i) => {
      const L = lights[i]; if (!L) return;
      L.g.visible = n > 0.01 && c.on;
      if (!L.g.visible) { L.px = null; return; }
      let a = c.heading;
      if (a == null) { if (L.px != null && Math.hypot(c.x - L.px, c.z - L.pz) > 0.02) L.a = Math.atan2(c.x - L.px, c.z - L.pz); a = L.a; }
      L.px = c.x; L.pz = c.z;
      const sx = Math.sin(a), sz = Math.cos(a);
      L.g.position.set(c.x, 0, c.z);
      L.dot.position.set(sx * 1.4, 0.9, sz * 1.4);
      L.beam.position.set(sx * 5.2, 0.1, sz * 5.2); L.beam.rotation.set(-Math.PI / 2, 0, a);   // long axis along the heading
    });
    // the ball
    const b = ctx.ball();
    ballHalo.visible = n > 0.01 && !!b; if (b) ballHalo.position.set(b.x, b.y + 0.05, b.z);
    // the stars and the moon
    const op = Math.round(n * (1 - mapE) * 50) / 50;   // only when it changes (no style writes every frame)
    if (op !== skyOp) { skyOp = op; sky.style.opacity = String(op); sky.style.display = op > 0 ? 'block' : 'none'; sky.classList.toggle('on', op > 0); }
    if (op > 0 && !skyDrawn) { skyDrawn = true; drawSky(); }
    // night life (switched at the middle of the change)
    const night = n > 0.5;
    if (night !== S.golfersOff) { S.golfersOff = night; for (const node of ctx.golfersOff) node.visible = !night; }
    if (night !== S.famNight) { S.famNight = night; ctx.familyNight?.(night); }
    life.setNight(n);
    music?.setNight?.(n);
  }

  return {
    update, set, show,
    get night() { return S.want === 1; },
    hazeAmount: () => (hazeNow == null ? null : hazeNow),
    state: () => ({ T: S.T, want: S.want, n: S.n, inside: S.inside }),
  };
}
