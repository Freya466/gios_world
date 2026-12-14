// A wooden music box, synthesised: steel comb tines (a sine fundamental with the comb's inharmonic cantilever partials,
// 1 : 6.27 : 17.55, each decaying faster), plucked by pins on a turning cylinder, heard through a small wooden case
// (two body resonances and a short boxy reverb) and a soft room. An original waltz in F major, looped, with the slight
// drag of a wound spring. No paper sounds: the music is the whole soundtrack.
export class MusicBox {
  constructor() { this.ctx = null; this.on = false; this.next = 0; this.step = 0; this.timer = null; }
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
  _tine(midi, when, vel = 1) {
    const ctx = this.ctx, f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = ctx.createGain(); g.connect(this.input);
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = Math.max(-0.5, Math.min(0.5, (midi - 78) / 28)); g.disconnect(); g.connect(pan); pan.connect(this.input); }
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
  // the score: 3/4 waltz, eighth-note grid (6 per bar). melody notes [step, midi, len]; bass on beats.
  _score() {
    if (this.S) return this.S;
    const chords = {   // root midi, chord tones (bass register)
      F: [53, [53, 60, 65, 69]], Dm: [50, [50, 57, 62, 65]], Bb: [46, [46, 53, 58, 62]], C: [48, [48, 55, 60, 64]],
      Gm: [55, [55, 62, 67, 70]], Am: [57, [57, 64, 69, 72]], C7: [48, [48, 55, 58, 64]],
    };
    const prog = ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Gm', 'C7', 'Dm', 'Bb', 'F', 'C', 'Bb', 'C7', 'F', 'F'];
    // melody per bar, as [eighth offset, semitones above F4 (+12 = F5), length in eighths]; high register (music box)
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
      ev.push([b0, root - 12 + 24, 0.8]);                         // bass tine (an octave up: a music box has no deep bass)
      ev.push([b0 + 2, tones[1] + 12, 0.42]); ev.push([b0 + 2, tones[2] + 12, 0.34]);
      ev.push([b0 + 4, tones[1] + 12, 0.38]); ev.push([b0 + 4, tones[3] + 12, 0.3]);
      for (const [o, s, len] of M[bar]) {
        ev.push([b0 + o, deg(s), 0.95]);
        if (len >= 4) ev.push([b0 + o + 3, deg(s) + 12, 0.22]);   // a high shimmer over long notes
      }
    });
    ev.sort((a, b) => a[0] - b[0]);
    this.S = { ev, len: prog.length * 6 };
    return this.S;
  }
  start() {
    if (!this.ctx) this._build();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.on) return; this.on = true;
    const now = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now); this.out.gain.setTargetAtTime(this.vol ?? 0.9, now, 0.6);
    this.next = now + 0.15; this.step = 0;
    const S = this._score(); let eighth = 0.27 * (this.slow || 1);   // ~74 bpm waltz (a little slower at night)
    let idx = 0, loopStart = this.next;
    const tick = () => {
      if (!this.on) return;
      const horizon = this.ctx.currentTime + 0.6;
      while (true) {
        const e = S.ev[idx];
        // the spring's drag: the last bars of each pass slow very slightly
        const drag = (e[0] / S.len) ** 3 * 0.06;
        const t = loopStart + e[0] * eighth * (1 + drag) + (Math.random() - 0.5) * 0.008;
        if (t > horizon) break;
        this._tine(e[1], Math.max(t, this.ctx.currentTime + 0.01), e[2]);
        idx++;
        if (idx >= S.ev.length) { idx = 0; loopStart += S.len * eighth * 1.03 + eighth * 2; eighth = 0.27 * (this.slow || 1); }
      }
    };
    tick(); this.timer = setInterval(tick, 150);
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
    const now = this.ctx.currentTime; this.out.gain.cancelScheduledValues(now); this.out.gain.setTargetAtTime(0, now, 0.25);
  }
}
