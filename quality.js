// How much this device draws. Three tiers, picked by device (a computer: high; a tablet or phone: medium; a device
// that says it has little memory: low) unless ?q=high|medium|low or the saved setting (the gear menu) says otherwise.
//  pr      the most screen pixels per CSS pixel (the adaptive scale may go down to minPr while frames run slow)
//  shadow  the shadow map's size
//  ground  the printed ground's resolution, against the computer's (its memory goes with the square)
//  cards   the cards' print resolution, against the computer's (a pre-drawn sheet is scaled down to it)
//  blur    the lens blur round him (off: everything sharp, a much lighter frame)
//  taps    the blur's sample count, against the computer's;  msaa  the edge smoothing samples
// A load that never finished (a phone that ran out of memory and reloaded the page) steps the automatic tier down
// one, for next time.
const KEY = 'gio.quality', CAP = 'gio.qualityCap', BOOT = 'gio.booting';
export const TIERS = {
  high: { pr: 2, minPr: 1.2, shadow: 4096, ground: 1, cards: 1, blur: true, taps: 1, msaa: 4 },
  medium: { pr: 2, minPr: 1, shadow: 2048, ground: 0.62, cards: 0.8, blur: true, taps: 0.7, msaa: 4 },
  low: { pr: 1.5, minPr: 0.85, shadow: 1024, ground: 0.45, cards: 0.62, blur: false, taps: 0.6, msaa: 2 },
};
const ORDER = ['high', 'medium', 'low'];
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } } };

export function deviceKind() {
  const ua = navigator.userAgent, touch = (navigator.maxTouchPoints || 0) > 1;
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch);
  const phone = /iPhone|iPod/.test(ua) || /Android.+Mobile/.test(ua) || (touch && !iPad && Math.min(screen.width, screen.height) < 600);
  return phone ? 'phone' : iPad || (touch && /Android/.test(ua)) ? 'tablet' : 'computer';
}

export function pickQuality() {
  const q = new URLSearchParams(location.search).get('q');
  const chosen = ORDER.includes(q) ? q : ORDER.includes(store.get(KEY)) ? store.get(KEY) : 'auto';
  const kind = deviceKind();
  let auto = kind === 'computer' ? 'high' : 'medium';
  if (navigator.deviceMemory && navigator.deviceMemory <= 3) auto = 'low';
  // the last load died before it finished (within the last two minutes): one tier lower from now on
  const boot = Number(store.get(BOOT) || 0);
  if (boot && Date.now() - boot < 120000) { const cap = ORDER[Math.min(2, Math.max(ORDER.indexOf(store.get(CAP) || 'high'), ORDER.indexOf(auto)) + 1)]; store.set(CAP, cap); }
  const cap = store.get(CAP);
  if (ORDER.includes(cap) && ORDER.indexOf(cap) > ORDER.indexOf(auto)) auto = cap;
  const tier = chosen === 'auto' ? auto : chosen;
  store.set(BOOT, String(Date.now()));
  return { tier, chosen, auto, kind, ...TIERS[tier] };
}
/** The page is up: the load finished, so no step down next time. */
export function bootDone() { store.set(BOOT, null); }
/** The gear menu's choice ('auto' or a tier): saved, then the page reloads (sizes are set when the world is built). */
export function chooseQuality(v) { store.set(KEY, v === 'auto' ? null : v); if (v === 'auto') store.set(CAP, null); }
/** The GPU gave up (its memory ran out): one tier lower, then reload. */
export function stepDown(current) { store.set(CAP, ORDER[Math.min(2, ORDER.indexOf(current) + 1)]); }
