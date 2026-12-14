// Photo mode: a camera button (top right) hides every control and pin; dragging still swings the camera and pinch /
// wheel / + - still zoom. Two toggles: a cream paper frame with "Gio's World" and the date, and the golfer shown or
// hidden (for scenery). The shutter flashes white, then shows the photo with "Save photo": the share sheet on an iPhone
// or iPad (Save Image), a download elsewhere. While in photo mode the picture renders at full detail.

export function createPhoto(ctx) {
  const { H, hero } = ctx;
  const el = (tag, props = {}, html = '') => { const e = Object.assign(document.createElement(tag), props); if (html) e.innerHTML = html; return e; };
  const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.2h3l1.6-2.4h6.8L17 8.2h3a1.2 1.2 0 0 1 1.2 1.2v8.6A1.2 1.2 0 0 1 20 19.2H4a1.2 1.2 0 0 1-1.2-1.2V9.4A1.2 1.2 0 0 1 4 8.2z" fill="#3b2a1a"/><circle cx="12" cy="13.4" r="3.7" fill="#f3ead3"/><circle cx="12" cy="13.4" r="2.3" fill="#3b2a1a"/></svg>';
  const btn = el('button', { className: 'chip', id: 'photobtn', type: 'button', title: 'Photo mode (P)', ariaLabel: 'Photo mode' }, CAM);
  const ui = el('div', { id: 'photoui' });
  const frameT = el('button', { className: 'ptog', type: 'button', title: 'A paper frame round the photo' }, '<i></i>Frame');
  const golfT = el('button', { className: 'ptog', type: 'button', title: 'Show or hide Gio' }, '<i></i>Gio');
  const close = el('button', { className: 'chip', id: 'photox', type: 'button', title: 'Leave photo mode (Esc)', ariaLabel: 'Leave photo mode' }, '×');
  const shutter = el('button', { id: 'shutter', type: 'button', title: 'Take the photo', ariaLabel: 'Take the photo' }, '<span></span>');
  const tip = el('div', { id: 'phototip' }, 'Drag to look around · pinch or scroll to zoom');
  const tg = el('div', { id: 'phototogs' }); tg.append(frameT, golfT);
  ui.append(tg, close, shutter, tip);
  const flash = el('div', { id: 'flash' });
  const prev = el('div', { id: 'photoprev', role: 'dialog', ariaLabel: 'Your photo' });
  const img = el('img', { alt: 'Your photo of Gio\'s World' });
  const save = el('button', { className: 'pbtn main', type: 'button' }, 'Save photo');
  const back = el('button', { className: 'pbtn', type: 'button' }, 'Back');
  const row = el('div', { className: 'prow' }); row.append(back, save);
  const card = el('div', { className: 'pcard' }); card.append(img, row); prev.append(card);
  document.body.append(btn, ui, flash, prev);

  const S = { on: false, frame: true, golfer: true, blob: null, url: null, pending: null, wrapped: false, heroWas: true };
  const setTog = () => { frameT.setAttribute('aria-pressed', String(S.frame)); golfT.setAttribute('aria-pressed', String(S.golfer)); hero.group.visible = S.golfer; };
  frameT.addEventListener('click', (e) => { e.stopPropagation(); S.frame = !S.frame; setTog(); });
  golfT.addEventListener('click', (e) => { e.stopPropagation(); S.golfer = !S.golfer; setTog(); });

  function enter() {
    if (S.on || !ctx.canEnter()) return;
    S.on = true; ctx.onEnter?.(); S.heroWas = hero.group.visible; S.golfer = true;   // Gio in the shot each time; the frame choice is kept
    document.body.classList.add('photo'); setTog();
    try { H.holdScale(1); } catch { /* keeps its scale */ }
  }
  function exit() {
    if (!S.on) return;
    S.on = false; hidePrev(); document.body.classList.remove('photo');
    hero.group.visible = S.heroWas;
    try { H.holdScale(null); } catch { /* */ }
  }
  btn.addEventListener('click', (e) => { e.stopPropagation(); enter(); });
  close.addEventListener('click', (e) => { e.stopPropagation(); exit(); });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.target instanceof HTMLInputElement) return;
    if (e.code === 'KeyP') { if (S.on) exit(); else enter(); }
    else if (e.code === 'Escape' && S.on) { if (prev.classList.contains('open')) hidePrev(); else exit(); }
  });

  // ---- the shutter: catch the very next frame as it is drawn (the canvas is only readable right then) ----------------
  function grab() {
    return new Promise((res) => {
      const post = window.__papercraft?.post; if (!post) return res(null);
      if (!S.wrapped) {
        const render = post.render.bind(post);
        post.render = (t) => { render(t); if (S.pending) { const f = S.pending; S.pending = null; f(); } };
        S.wrapped = true;
      }
      S.pending = () => {
        const src = H.renderer.domElement, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
        c.getContext('2d').drawImage(src, 0, 0); res(c);
      };
    });
  }
  function compose(shot) {
    const W = shot.width, Hh = shot.height, m = Math.min(W, Hh);
    const b = S.frame ? Math.round(m * 0.035) : 0, cap = S.frame ? Math.round(m * 0.1) : 0;
    const out = document.createElement('canvas'); out.width = W + 2 * b; out.height = Hh + b + cap;
    const g = out.getContext('2d');
    if (S.frame) {   // cream card with a little tooth
      g.fillStyle = '#f3ead3'; g.fillRect(0, 0, out.width, out.height);
      let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < (out.width * out.height) / 900; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(120, 90, 50, 0.06)' : 'rgba(255, 255, 255, 0.35)'; g.fillRect(rnd() * out.width, rnd() * out.height, 1.6, 1.6); }
    }
    g.drawImage(shot, b, b);
    // the night sky band is page paint over the canvas: lay it into the photo too
    const sky = document.getElementById('stars'), op = sky && sky.style.display !== 'none' ? +sky.style.opacity || 0 : 0;
    if (op > 0) {
      const k = W / innerWidth, bandH = innerHeight * 0.34 * k;
      g.save(); g.beginPath(); g.rect(b, b, W, Hh); g.clip(); g.globalAlpha = op;
      const gr = g.createLinearGradient(0, b, 0, b + bandH);
      gr.addColorStop(0, '#0c1534'); gr.addColorStop(0.38, 'rgba(14, 22, 54, 0.78)'); gr.addColorStop(0.72, 'rgba(16, 24, 56, 0.3)'); gr.addColorStop(1, 'rgba(16, 24, 56, 0)');
      g.fillStyle = gr; g.fillRect(b, b, W, bandH);
      for (const cv of sky.querySelectorAll('canvas')) g.drawImage(cv, b, b, W, (cv.height / cv.width) * W);
      g.restore();
    }
    if (S.frame) {
      g.strokeStyle = 'rgba(70, 50, 25, 0.35)'; g.lineWidth = Math.max(1, m * 0.002); g.strokeRect(b - 0.5, b - 0.5, W + 1, Hh + 1);
      const fs = Math.round(cap * 0.38), y = Hh + b + cap * 0.56;
      g.fillStyle = '#3b2a1a'; g.textBaseline = 'middle';
      g.font = `italic ${fs}px Georgia, 'Times New Roman', serif`; g.textAlign = 'left'; g.fillText("Gio's World", b, y);
      const d = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
      g.font = `italic ${Math.round(fs * 0.6)}px Georgia, 'Times New Roman', serif`; g.textAlign = 'right'; g.fillStyle = '#6b4a2c'; g.fillText(d, out.width - b, y);
    }
    return out;
  }
  async function take() {
    if (!S.on || S.busy) return; S.busy = true;
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    const shot = await grab(); if (!shot) { S.busy = false; return; }
    const out = compose(shot);
    out.toBlob((blob) => {
      S.busy = false; if (!blob) return;
      if (S.url) URL.revokeObjectURL(S.url);
      S.blob = blob; S.url = URL.createObjectURL(blob); img.src = S.url; prev.classList.add('open');
    }, 'image/jpeg', 0.92);
  }
  shutter.addEventListener('click', (e) => { e.stopPropagation(); take(); });
  function hidePrev() { prev.classList.remove('open'); }
  back.addEventListener('click', (e) => { e.stopPropagation(); hidePrev(); });
  save.addEventListener('click', async (e) => {
    e.stopPropagation(); if (!S.blob) return;
    const t = new Date(), p2 = (n) => String(n).padStart(2, '0');
    const name = `gios-world-${t.getFullYear()}${p2(t.getMonth() + 1)}${p2(t.getDate())}-${p2(t.getHours())}${p2(t.getMinutes())}.jpg`;
    const file = new File([S.blob], name, { type: 'image/jpeg' });
    // the share sheet where there is one (iPhone / iPad: Save Image); otherwise a download
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "Gio's World" }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
    }
    const a = el('a', { href: S.url, download: name }); document.body.append(a); a.click(); a.remove();
  });

  return { enter, exit, take, get on() { return S.on; }, state: () => ({ on: S.on, frame: S.frame, golfer: S.golfer, preview: prev.classList.contains('open'), size: S.blob?.size || 0 }), _compose: compose, _grab: grab };
}
