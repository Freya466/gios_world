// A wooden music box, synthesised: steel comb tines (a sine fundamental with the comb's inharmonic cantilever partials,
// 1 : 6.27 : 17.55, each decaying faster), plucked by pins on a turning cylinder, heard through a small wooden case
// (two body resonances and a short boxy reverb) and a soft room. Four original tunes, one for each place, all happy and
// calm, cross-fading as he moves between them: the course's waltz in F (with the slight drag of a wound spring), a slow
// rocking lullaby in C at home, a gently swung jazz tune in F at Bistro 9, and a bouncy tune in G at the gym. No paper
// sounds: the music is the whole soundtrack.
export class MusicBox {
  constructor() { this.ctx = null; this.on = false; this.timer = null; this.place = 'course'; this.players = []; this.T = {}; }
  _build() {
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const out = ctx.createGain(); out.gain.value = 0.0; out.connect(ctx.destination); this.out = out;
    // the wooden case: a warm low body mode, a woody mid mode, a gentle top roll-off
    const body1 = ctx.createBiquadFilter(); body1.type = 'peaking'; body1.frequency.value = 240; body1.Q.value = 1.4; body1.gain.value = 5;
    const body2 = ctx.createBiquadFilter(); body2.type = 'peaking'; body2.frequency.value = 820; body2.Q.value = 2.2; body2.gain.value = 3.5;
    const top = ctx.createBiquadFilter(); top.type = 'lowpass'; top.frequency.value = 5200; top.Q.value = 0.5;
    const dry = ctx.createGain(); dry.gain.value = 0.82;
    this.input = ctx.createGain();
    this.input.connect(body1); body1.connect(body2); body2.connect(top); top.connect(dry); dry.connect(out);
    // reverb: the box (short, dense) + the room (soft, ~1.8 s)
    const ir = (dur, decay, seed) => {
      const n = Math.round(ctx.sampleRate * dur), b = ctx.createBuffer(2, n, ctx.sampleRate); let s = seed;
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = ((s / 2147483647) * 2 - 1) * Math.pow(1 - i / n, decay); } }
      return b;
    };
    const room = ctx.createConvolver(); room.buffer = ir(1.9, 3.2, 7);
    const roomLP = ctx.createBiquadFilter(); roomLP.type = 'lowpass'; roomLP.frequency.value = 2600;
    const wet = ctx.createGain(); wet.gain.value = 0.32;
    top.connect(room); room.connect(roomLP); roomLP.connect(wet); wet.connect(out);
  }
  // one tine: fundamental + comb partials; higher tines ring shorter; a soft pin 'tick' is the tine's own attack
  _tine(midi, when, vel = 1, dest = this.input) {
    const ctx = this.ctx, f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = ctx.createGain(); g.connect(dest);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = Math.max(-0.5, Math.min(0.5, (midi - 78) / 28)); g.disconnect(); g.connect(pan); pan.connect(dest); }
    const decay = Math.max(0.9, 3.6 - (midi - 60) * 0.075);   // seconds to ~-60 dB
    const parts = [[1, 1, decay], [6.27, 0.13, decay * 0.22], [17.55, 0.045, decay * 0.07], [2.0, 0.05, decay * 0.5]];
    for (const [ratio, amp, dec] of parts) {
      const fr = f * ratio; if (fr > 15000) continue;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr * (1 + (Math.random() - 0.5) * 0.0012);
      const a = ctx.createGain(); a.gain.setValueAtTime(0, when);
      a.gain.linearRampToValueAtTime(amp * vel * 0.16, when + 0.0025);
      a.gain.setTargetAtTime(0, when + 0.003, dec / 6.9);
      o.connect(a); a.connect(g); o.start(when); o.stop(when + dec + 0.1);
    }
  }
  // ---- the tunes: events [grid step, midi, velocity]; len in steps; dt = seconds per step -------------------------
  _tune(key) {
    if (this.T[key]) return this.T[key];
    const build = { course: courseTune, home: homeTune, bistro: bistroTune, gym: gymTune }[key] || courseTune;
    return (this.T[key] = build());
  }
  _player(key, when, fadeIn) {
    const T = this._tune(key), g = this.ctx.createGain(); g.connect(this.input);
    if (fadeIn) { g.gain.setValueAtTime(0, when); g.gain.setTargetAtTime(T.gain, when, 0.7); } else g.gain.value = T.gain;
    const P = { key, T, g, idx: 0, loopStart: when + 0.15, dt: T.dt * (this.slow || 1), dying: 0 };
    this.players.push(P); return P;
  }
  _tick() {
    if (!this.on) return;
    const ctx = this.ctx, now = ctx.currentTime, horizon = now + 0.6;
    for (const P of this.players) {
      if (P.dying && now > P.dying) continue;
      const T = P.T;
      while (true) {
        const e = T.ev[P.idx], st = e[0];
        // swing: an off-beat eighth lands late (T.swing of the way through its beat); the spring drags at the end
        let pos = st;
        if (T.swing && st % 2 === 1) pos = st - 1 + 2 * T.swing;
        const drag = T.drag ? (st / T.len) ** 3 * T.drag : 0;
        const t = P.loopStart + pos * P.dt * (1 + drag) + (Math.random() - 0.5) * 0.008;
        if (t > horizon) break;
        if (!P.dying || t < P.dying) this._tine(e[1], Math.max(t, now + 0.01), e[2], P.g);
        P.idx++;
        if (P.idx >= T.ev.length) { P.idx = 0; P.loopStart += T.len * P.dt * (1 + (T.drag ? T.drag * 0.5 : 0)) + T.dt * (T.gap ?? 2); P.dt = T.dt * (this.slow || 1); }
      }
    }
    // the faded tunes go once their last notes have rung out
    this.players = this.players.filter((P) => { if (P.dying && now > P.dying + 4) { P.g.disconnect(); return false; } return true; });
  }
  start() {
    if (!this.ctx) this._build();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.on) return; this.on = true;
    const now = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now); this.out.gain.setTargetAtTime(this.vol ?? 0.9, now, 0.6);
    for (const P of this.players) P.g.disconnect();
    this.players = []; this._player(this.place, now, false);
    this._tick(); this.timer = setInterval(() => this._tick(), 150);
  }
  /** Where he is: 'course' | 'home' | 'bistro' | 'gym'. The tune changes with a ~2.5 s cross-fade. */
  setPlace(key) {
    if (key === this.place) return;
    this.place = key;
    if (!this.on || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const P of this.players) if (!P.dying) { P.dying = now + 2.6; P.g.gain.cancelScheduledValues(now); P.g.gain.setTargetAtTime(0, now, 0.75); }
    this._player(key, now + 0.35, true);
  }
  /** 0 day .. 1 night: softer and a touch slower (the tempo changes at the start of the next pass). */
  setNight(n) {
    const vol = 0.9 * (1 - 0.32 * n), slow = 1 + 0.12 * n;
    if (Math.abs(vol - (this.vol ?? 0.9)) < 0.01 && slow === this.slow) return;
    this.vol = vol; this.slow = slow;
    if (this.on && this.ctx) { const now = this.ctx.currentTime; this.out.gain.cancelScheduledValues(now); this.out.gain.setTargetAtTime(vol, now, 0.8); }
  }
  stop() {
    if (!this.on) return; this.on = false; clearInterval(this.timer);
    const players = this.players; this.players = []; setTimeout(() => players.forEach((P) => P.g.disconnect()), 1500);
    const now = this.ctx.currentTime; this.out.gain.cancelScheduledValues(now); this.out.gain.setTargetAtTime(0, now, 0.25);
  }
}

// ---- the scores ------------------------------------------------------------------------------------------------------
const sortEv = (ev) => ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

// The course: a 3/4 waltz in F major, eighth-note grid (6 per bar), ~74 bpm, with the spring's drag.
function courseTune() {
  const chords = {   // root midi, chord tones (bass register)
    F: [53, [53, 60, 65, 69]], Dm: [50, [50, 57, 62, 65]], Bb: [46, [46, 53, 58, 62]], C: [48, [48, 55, 60, 64]],
    Gm: [55, [55, 62, 67, 70]], Am: [57, [57, 64, 69, 72]], C7: [48, [48, 55, 58, 64]],
  };
  const prog = ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Gm', 'C7', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C7', 'F', 'F'];
  // melody per bar: [eighth offset, scale degree of F major (0 = F5, 4 = C6, -1 = E5), length in eighths]
  const M = [
    [[0, 4, 3], [3, 2, 1], [4, 0, 2]], [[0, 5, 3], [3, 4, 1], [4, 2, 2]], [[0, 3, 2], [2, 1, 2], [4, -2, 2]], [[0, -1, 4], [4, 1, 2]],
    [[0, 4, 3], [3, 5, 1], [4, 4, 2]], [[0, 6, 3], [3, 4, 1], [4, 2, 2]], [[0, 1, 3], [3, 3, 1], [4, 5, 2]], [[0, 4, 6]],
    [[0, 5, 2], [2, 2, 2], [4, 5, 2]], [[0, 7, 3], [3, 5, 1], [4, 3, 2]], [[0, 4, 2], [2, 7, 2], [4, 2, 2]], [[0, 1, 4], [4, -1, 2]],
    [[0, 3, 2], [2, 5, 2], [4, 7, 2]], [[0, 6, 3], [3, 5, 1], [4, 4, 2]], [[0, 0, 6]], [[0, -3, 2], [2, 0, 2], [4, 2, 2]],
  ];
  const SC = [0, 2, 4, 5, 7, 9, 11], deg = (d) => 77 + 12 * Math.floor(d / 7) + SC[((d % 7) + 7) % 7];
  const ev = [];
  prog.forEach((name, bar) => {
    const [root, tones] = chords[name], b0 = bar * 6;
    ev.push([b0, root + 12, 0.8]);                               // bass tine (an octave up: a music box has no deep bass)
    ev.push([b0 + 2, tones[1] + 12, 0.42]); ev.push([b0 + 2, tones[2] + 12, 0.34]);
    ev.push([b0 + 4, tones[1] + 12, 0.38]); ev.push([b0 + 4, tones[3] + 12, 0.3]);
    for (const [o, d, len] of M[bar]) {
      ev.push([b0 + o, deg(d), 0.95]);
      if (len >= 4) ev.push([b0 + o + 3, deg(d) + 12, 0.22]);   // a high shimmer over long notes
    }
  });
  return { ev: sortEv(ev), len: prog.length * 6, dt: 0.27, drag: 0.06, gain: 1 };
}

// Home: a slow rocking lullaby in C major, 6/8 (6 eighths a bar), soft, sparse broken chords.
function homeTune() {
  const chords = { C: [48, 52, 55], Am: [45, 48, 52], F: [41, 45, 48], G: [43, 47, 50], Em: [40, 43, 47] };
  const prog = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'Em', 'F', 'C', 'F', 'G', 'C', 'C'];
  // [eighth, degree of C major (0 = C5, 7 = C6), length]
  const M = [
    [[0, 4, 3], [3, 5, 1], [4, 4, 2]], [[0, 2, 3], [3, 0, 3]], [[0, 3, 2], [2, 5, 2], [4, 7, 2]], [[0, 6, 4], [4, 4, 2]],
    [[0, 4, 3], [3, 5, 1], [4, 4, 2]], [[0, 6, 3], [3, 7, 3]], [[0, 8, 2], [2, 7, 2], [4, 5, 2]], [[0, 4, 6]],
    [[0, 7, 3], [3, 5, 1], [4, 7, 2]], [[0, 6, 3], [3, 4, 3]], [[0, 5, 2], [2, 3, 2], [4, 5, 2]], [[0, 4, 4], [4, 2, 2]],
    [[0, 3, 3], [3, 5, 1], [4, 7, 2]], [[0, 8, 3], [3, 6, 1], [4, 4, 2]], [[0, 7, 6]], [[0, 2, 2], [2, 4, 4]],
  ];
  const SC = [0, 2, 4, 5, 7, 9, 11], deg = (d) => 72 + 12 * Math.floor(d / 7) + SC[((d % 7) + 7) % 7];
  const ev = [];
  prog.forEach((name, bar) => {
    const [r, t3, t5] = chords[name], b0 = bar * 6;
    ev.push([b0, r + 24, 0.55]); ev.push([b0 + 2, t5 + 24, 0.26]); ev.push([b0 + 3, t3 + 36, 0.2]); ev.push([b0 + 4, r + 36, 0.22]);
    for (const [o, d, len] of M[bar]) {
      ev.push([b0 + o, deg(d), 0.72]);
      if (len >= 6) ev.push([b0 + o + 3, deg(d) + 12, 0.16]);
    }
  });
  return { ev: sortEv(ev), len: prog.length * 6, dt: 0.36, drag: 0.04, gain: 1.0, gap: 3 };
}

// Bistro 9: a gently swung jazz tune in F, 4/4 (8 eighths a bar, swung), ~110 bpm: seventh chords, a walking line on
// the low tines, off-beat comping, a few blue notes and chromatic steps in the melody.
function bistroTune() {
  const C = {   // root, third, fifth, seventh (bass register)
    Fmaj7: [53, 57, 60, 64], Dm7: [50, 53, 57, 60], Gm7: [55, 58, 62, 65], C7: [48, 52, 55, 58], Am7: [57, 60, 64, 67],
    D7: [50, 54, 57, 60], F7: [53, 57, 60, 63], Bbmaj7: [46, 50, 53, 57], Bbm6: [46, 49, 53, 55],
  };
  // bars: a chord, or [chord, chord] for two in a bar
  const prog = ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Am7', 'D7', 'Gm7', 'C7', 'Fmaj7', 'F7', 'Bbmaj7', 'Bbm6', 'Am7', 'D7', ['Gm7', 'C7'], 'Fmaj7'];
  // melody: [eighth, semitones above F5, length]
  const M = [
    [[0, 7, 2], [3, 4, 1], [4, 7, 1], [5, 9, 3]],
    [[0, 12, 2], [2, 9, 1], [3, 7, 1], [4, 5, 2], [6, 4, 2]],
    [[1, 2, 1], [2, 5, 1], [3, 9, 3], [6, 10, 1], [7, 9, 1]],
    [[0, 7, 4], [5, 4, 1], [6, 3, 1], [7, 2, 1]],
    [[0, 4, 2], [2, 7, 2], [4, 11, 3], [7, 12, 1]],
    [[0, 13, 2], [2, 12, 1], [3, 9, 1], [4, 7, 2], [6, 4, 2]],
    [[0, 5, 2], [2, 2, 1], [3, 5, 1], [4, 9, 2], [6, 7, 2]],
    [[0, 4, 5], [6, 2, 1], [7, 4, 1]],
    [[0, 7, 2], [3, 4, 1], [4, 7, 1], [5, 9, 3]],
    [[0, 12, 2], [2, 10, 2], [4, 9, 1], [5, 7, 1], [6, 3, 2]],
    [[0, 2, 2], [2, 5, 2], [4, 9, 2], [6, 11, 2]],
    [[0, 12, 3], [3, 8, 1], [4, 7, 2], [6, 5, 2]],
    [[0, 4, 2], [2, 7, 1], [3, 11, 1], [4, 12, 4]],
    [[0, 13, 2], [2, 12, 1], [3, 9, 1], [4, 7, 2], [6, 4, 2]],
    [[0, 5, 2], [2, 9, 2], [4, 7, 2], [6, 4, 1], [7, 2, 1]],
    [[0, 0, 4], [4, 4, 1], [5, 7, 3]],
  ];
  const ev = [], halves = [];
  prog.forEach((b) => { if (Array.isArray(b)) halves.push([b[0], 4], [b[1], 4]); else halves.push([b, 8]); });
  let pos = 0;
  halves.forEach(([name, n], i) => {
    const [r, t3, t5, t7] = C[name], next = C[halves[(i + 1) % halves.length][0]][0];
    // the walking line, an octave up: root, third, fifth, a half step into the next chord (quarters)
    const walk = n === 8 ? [r, t3, t5, next - 1] : [r, t5];
    walk.forEach((m, k) => ev.push([pos + k * 2, m + 12, k === 0 ? 0.6 : 0.42]));
    // comping: the shell (third and seventh) on the off-beat of 1 and on 3, swung
    ev.push([pos + 1, t3 + 24, 0.26], [pos + 1, t7 + 24, 0.22]);
    if (n === 8) ev.push([pos + 5, t3 + 24, 0.24], [pos + 5, t7 + 24, 0.2]);
    pos += n;
  });
  M.forEach((bar, b) => { for (const [o, s, len] of bar) { ev.push([b * 8 + o, 77 + s, 0.9]); if (len >= 4) ev.push([b * 8 + o + 2, 77 + s + 12, 0.18]); } });
  return { ev: sortEv(ev), len: prog.length * 8, dt: 0.27, swing: 0.64, gain: 1.0, gap: 0 };
}

// Mr.Tree's Studio: a bouncy tune in G major, 4/4 on a sixteenth grid (16 a bar), ~130 bpm: a pumping off-beat
// chord, a syncopated bass tine, a bright pentatonic tune.
function gymTune() {
  const C = { G: [43, 47, 50], D: [50, 54, 57], Em: [52, 55, 59], C: [48, 52, 55] };
  const prog = ['G', 'D', 'Em', 'C', 'G', 'D', 'Em', 'C', 'C', 'D', 'G', 'Em', 'C', 'D', 'G', 'G'];
  // [sixteenth, semitones above G5, length]
  const M = [
    [[0, 7, 2], [2, 9, 2], [4, 12, 4], [10, 9, 2], [12, 7, 4]],
    [[0, 9, 2], [2, 7, 2], [4, 4, 4], [8, 2, 4], [12, 7, 4]],
    [[0, 4, 2], [2, 7, 2], [4, 9, 4], [8, 12, 2], [10, 11, 2], [12, 9, 4]],
    [[0, 7, 6], [6, 4, 2], [8, 2, 4], [12, 0, 4]],
    [[0, 7, 2], [2, 9, 2], [4, 12, 4], [10, 9, 2], [12, 7, 4]],
    [[0, 9, 2], [2, 7, 2], [4, 14, 4], [8, 12, 2], [10, 11, 2], [12, 7, 4]],
    [[0, 12, 4], [4, 9, 2], [6, 7, 2], [8, 9, 4], [12, 4, 4]],
    [[0, 2, 4], [4, 4, 4], [8, 7, 8]],
    [[0, 16, 2], [2, 14, 2], [4, 12, 4], [8, 9, 4], [12, 12, 4]],
    [[0, 14, 4], [4, 12, 2], [6, 9, 2], [8, 7, 8]],
    [[0, 12, 2], [2, 14, 2], [4, 16, 4], [8, 14, 2], [10, 12, 2], [12, 9, 4]],
    [[0, 7, 4], [4, 9, 4], [8, 4, 8]],
    [[0, 4, 2], [2, 7, 2], [4, 9, 4], [8, 12, 4], [12, 9, 4]],
    [[0, 14, 2], [2, 12, 2], [4, 9, 2], [6, 7, 2], [8, 9, 4], [12, 11, 4]],
    [[0, 12, 8], [8, 7, 2], [10, 9, 2], [12, 12, 4]],
    [[0, 12, 4], [4, 0, 4], [8, 7, 2], [10, 9, 2], [12, 11, 4]],
  ];
  const ev = [];
  prog.forEach((name, bar) => {
    const [r, t3, t5] = C[name], b0 = bar * 16;
    ev.push([b0, r + 24, 0.62], [b0 + 6, r + 24, 0.4], [b0 + 8, t5 + 12, 0.5]);
    for (const k of [2, 6, 10, 14]) ev.push([b0 + k, t3 + 24, 0.24], [b0 + k, t5 + 24, 0.2]);
    for (const [o, s, len] of M[bar]) { ev.push([b0 + o, 79 + s, 0.88]); if (len >= 8) ev.push([b0 + o + 4, 79 + s + 12, 0.16]); }
  });
  return { ev: sortEv(ev), len: prog.length * 16, dt: 0.115, gain: 1.05, gap: 0 };
}
