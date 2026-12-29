// Every sound is synthesised here; there are no audio files.
let ac, master, music, sfx, tone0, verb, noise, muted = false, last = {}, hum; const mix = { music: 0.7, fx: 0.8 };
export const audio = {
  start() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.55; const c = ac.createDynamicsCompressor(); c.threshold.value = -13; c.knee.value = 12; c.ratio.value = 7; c.attack.value = 0.004; c.release.value = 0.16; master.connect(c).connect(ac.destination);
    const n = ac.sampleRate * 2; noise = ac.createBuffer(1, n, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    verb = ac.createConvolver(); const ir = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3); } verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.35; verb.connect(vg).connect(master);
    sfx = ac.createGain(); sfx.gain.value = mix.fx * 1.25; sfx.connect(master); music = ac.createGain(); music.gain.value = mix.music * 0.85; tone0 = ac.createBiquadFilter(); tone0.type = 'lowpass'; tone0.frequency.value = 9000; music.connect(tone0); tone0.connect(master); const mv = ac.createGain(); mv.gain.value = 0.8; tone0.connect(mv).connect(verb);
    const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = 41; o2.frequency.value = 41.6; f.frequency.value = 120; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(sfx); o.start(); o2.start(); hum = { o, o2, f, g };
    this.score();
  },
  // Volumes from the settings screen, 0 to 1.
  levels(m, f) { mix.music = m; mix.fx = f; if (!ac) return; music.gain.setTargetAtTime(m * 0.85, ac.currentTime, 0.1); sfx.gain.setTargetAtTime(f * 1.25, ac.currentTime, 0.1); },
  get muted() { return muted; },
  // Silent while the page is in the background.
  sleep(v) { if (ac) v ? ac.suspend() : ac.resume(); },
  mute(v = !muted) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.55, ac.currentTime, 0.05); return muted; },
  engine(on, thr = 0) { if (!hum) return; const t = ac.currentTime; hum.g.gain.setTargetAtTime(on ? 0.05 + thr * 0.07 : 0, t, 0.3); hum.f.frequency.setTargetAtTime(90 + thr * 200, t, 0.3); hum.o.frequency.setTargetAtTime(38 + thr * 16, t, 0.4); hum.o2.frequency.setTargetAtTime(38.7 + thr * 16.2, t, 0.4); },
  tone(f0, f1, dur, vol, type = 'sine', wet = 0, delay = 0) { if (!ac || vol < 0.004) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(sfx); if (wet) { const w = ac.createGain(); w.gain.value = mix.fx * 1.25; g.connect(w).connect(verb); } o.start(t); o.stop(t + dur + 0.05); },
  hiss(f0, f1, dur, vol, q = 1, wet = 0, type = 'lowpass') { if (!ac || vol < 0.004) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(sfx); if (wet) { const w = ac.createGain(); w.gain.value = mix.fx * 1.25; g.connect(w).connect(verb); } s.start(t, Math.random()); s.stop(t + dur + 0.05); },
  play(k, v = 1) {
    if (!ac) return; const now = ac.currentTime; if (now - (last[k] || -1) < 0.045) return; last[k] = now;
    if (k === 'lance') { this.tone(610, 480, 0.34, 0.09 * v, 'sawtooth'); this.tone(1224, 930, 0.3, 0.05 * v, 'triangle', 1); this.hiss(4200, 1800, 0.3, 0.05 * v, 4, 0, 'bandpass'); }
    else if (k === 'ember') { this.tone(190, 120, 0.4, 0.13 * v, 'sawtooth'); this.hiss(900, 300, 0.4, 0.13 * v, 3, 0, 'bandpass'); }
    else if (k === 'cannon') { this.tone(420, 90, 0.16, 0.13 * v, 'square'); this.hiss(2400, 400, 0.12, 0.08 * v); }
    else if (k === 'nova') { this.tone(160, 52, 0.6, 0.3 * v, 'sine', 1); this.tone(880, 220, 0.5, 0.07 * v, 'triangle', 1); this.hiss(1500, 200, 0.5, 0.14 * v); }
    else if (k === 'boom') { this.hiss(1100, 45, 1.5, 0.75 * v, 0.7, 1); this.tone(95, 26, 1.1, 0.55 * v); }
    else if (k === 'bigboom') { this.hiss(1500, 30, 3.4, 1 * v, 0.7, 1); this.tone(75, 18, 3, 0.8 * v); }
    else if (k === 'shield') { this.tone(300, 210, 0.22, 0.1 * v, 'triangle'); this.hiss(2600, 1300, 0.16, 0.06 * v, 6, 0, 'bandpass'); }
    else if (k === 'hull') { this.hiss(700, 90, 0.3, 0.35 * v); this.tone(120, 45, 0.25, 0.25 * v, 'square'); }
    else if (k === 'alarm') { this.tone(520, 520, 0.16, 0.08, 'square'); this.tone(390, 390, 0.2, 0.08, 'square', 0, 0.2); }
    else if (k === 'ability') { this.tone(330, 660, 0.35, 0.14, 'triangle', 1); this.tone(495, 990, 0.45, 0.09, 'sine', 1, 0.06); }
    else if (k === 'toll') { for (const [m, a, d] of [[1, 0.16, 2.6], [2.01, 0.09, 1.9], [2.76, 0.06, 1.3], [5.4, 0.035, 0.7]]) this.tone(233 * m, 232 * m, d, a * v, 'sine', 1); }
    else if (k === 'charge') { this.tone(60, 480, 2.4, 0.2 * v, 'sawtooth', 1); }
    else if (k === 'mega') { this.tone(110, 90, 3, 0.28 * v, 'sawtooth', 1); this.hiss(2600, 700, 3, 0.3 * v, 2, 1, 'bandpass'); }
    else if (k === 'spool') { this.tone(48, 620, 2.7, 0.2, 'sawtooth', 1); this.tone(96, 1240, 2.7, 0.07, 'triangle', 1); this.hiss(200, 5000, 2.7, 0.12, 2, 1, 'bandpass'); }
    else if (k === 'leap') { this.hiss(6000, 60, 1.6, 0.8, 0.8, 1); this.tone(900, 28, 1.3, 0.45); this.tone(62, 24, 2, 0.6); }
    else if (k === 'tube') { this.hiss(700, 900, 3.4, 0.22, 1.5, 0, 'bandpass'); this.tone(82, 98, 3.4, 0.16, 'sawtooth', 1); }
    else if (k === 'arrive') { this.hiss(3000, 90, 1.3, 0.6, 0.8, 1); this.tone(300, 40, 1, 0.5); }
    else if (k === 'step') { this.hiss(420, 120, 0.09, 0.09 * v, 1); this.tone(92, 60, 0.07, 0.05 * v); }
    else if (k === 'door') { this.hiss(2600, 700, 0.32, 0.09, 1.5, 0, 'bandpass'); this.tone(180, 260, 0.2, 0.03, 'triangle'); }
    else if (k === 'scan') this.tone(1200, 1500, 0.12, 0.05, 'sine', 1);
    else if (k === 'click') this.tone(760, 620, 0.06, 0.07, 'triangle');
    else if (k === 'comms') { this.tone(980, 980, 0.05, 0.05); this.tone(1310, 1310, 0.07, 0.05, 'sine', 0, 0.07); }
    else if (k === 'win') [262, 330, 392, 523].forEach((f, i) => this.tone(f, f, 1.6, 0.12, 'triangle', 1, i * 0.16));
    else if (k === 'lose') [262, 233, 196, 147].forEach((f, i) => this.tone(f, f * 0.98, 1.8, 0.12, 'triangle', 1, i * 0.25));
  },
  // The score. Every star system has its own key and mood; instruments join and leave with what is happening.
  // Exploring: pads, a low drone and a bell that wanders. Travelling adds plucked strings. Battle adds bass and drums.
  heat: 0, pace: 0, key: 0, indoors: false,
  place(n) { this.key = [0, 3, -2, 5, -4, 2, -5, 1, 4, -1, 6, -3, 0][n % 13]; this.mode = n % 3; },
  score() {
    // Three moods of four chords, as scale steps above the key note.
    const MOODS = [[[0, 7, 14, 16], [-4, 8, 12, 15], [-2, 5, 14, 17], [-7, 7, 12, 14]], [[0, 7, 10, 15], [-4, 3, 8, 15], [3, 7, 10, 14], [-2, 5, 10, 14]], [[0, 7, 11, 16], [2, 9, 11, 18], [-3, 7, 12, 16], [-5, 7, 11, 14]]], SCALE = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 4, 7, 11]], STEP = 0.156;
    const hz = n => 55 * Math.pow(2, (n + this.key) / 12); let step = 0, at = ac.currentTime + 0.1, chord = MOODS[0][0], bell = 24, warm = 0;
    const voice = (type, f, t, len, vol, { a = 0.01, cut = 0, q = 0.7, det = 0, end = 0 } = {}) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); if (end) { g.gain.setValueAtTime(vol, Math.max(t + a, t + len - end)); g.gain.linearRampToValueAtTime(0, t + len); } else g.gain.exponentialRampToValueAtTime(0.0006, t + len); if (cut) { const l = ac.createBiquadFilter(); l.Q.value = q; l.frequency.setValueAtTime(cut * 0.5, t); l.frequency.linearRampToValueAtTime(cut, t + len * 0.4); l.frequency.linearRampToValueAtTime(cut * 0.45, t + len); o.connect(l).connect(g); } else o.connect(g); g.connect(music); o.start(t); o.stop(t + len + 0.05); };
    const noiseHit = (t, len, vol, f, type = 'highpass') => { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; l.type = type; l.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0006, t + len); s.connect(l).connect(g).connect(music); s.start(t, Math.random()); s.stop(t + len + 0.02); };
    const drum = (t, vol) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(128, t); o.frequency.exponentialRampToValueAtTime(41, t + 0.16); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0006, t + 0.34); o.connect(g).connect(music); o.start(t); o.stop(t + 0.36); };
    const play = (n, t) => {
      const mood = MOODS[this.mode || 0], scale = SCALE[this.mode || 0], bar = n % 64, H = this.heat, calm = 1 - Math.min(1, H * 1.3);
      if (bar === 0) { chord = mood[(n / 64) % 4 | 0]; const len = STEP * 64 + 2.6; chord.forEach((c, i) => { for (const d of [-6, 6]) voice(i ? 'sawtooth' : 'triangle', hz(c + 12), t, len, (i ? 0.062 : 0.05) * (1 - H * 0.25), { a: 2.4, end: 3, cut: 900 + H * 700 + i * 140, det: d + i }); }); voice('sine', hz(chord[0]), t, len, 0.09, { a: 1.6, end: 2.6 }); }
      // the bell takes small steps through the scale and lands on chord notes at the turn of the phrase
      if (calm > 0.25 && n % 8 === 0 && (bar === 16 || bar === 40 || Math.random() < 0.34)) { const deg = scale.indexOf(((bell % 12) + 12) % 12), oct = Math.floor(bell / 12); let k = (deg < 0 ? 0 : deg) + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0], o = oct; if (k < 0) { k += 5; o--; } if (k > 4) { k -= 5; o++; } o = Math.min(3, Math.max(2, o)); bell = bar === 40 ? chord[2] + 24 : o * 12 + scale[k]; const f = hz(bell + 12); voice('sine', f, t, 3.4, 0.13 * calm); voice('sine', f * 2.01, t, 1.5, 0.04 * calm); voice('sine', f * 5.4, t, 0.35, 0.012 * calm); }
      if (this.pace > 0.3 && H < 0.5 && n % 2 === 0) { const order = [0, 2, 1, 3, 2, 1, 3, 2]; voice('triangle', hz(chord[order[(n / 2) % 8]] + 24), t, 0.5, 0.085 * Math.min(1, this.pace), { cut: 2600 }); }
      warm += (H - warm) * 0.06; if (warm > 0.12) {
        const w = Math.min(1, warm * 1.15), s16 = n % 16; if ([0, 3, 6, 10, 12].includes(s16)) voice('sawtooth', hz(chord[0] + (s16 === 10 ? 12 : 0)), t, 0.27, 0.3 * w, { cut: 700 + w * 1000, q: 4 }), voice('sawtooth', hz(chord[0] + 24), t, 0.2, 0.13 * w, { cut: 2600, q: 2 }); if (s16 === 0 || s16 === 6 || (s16 === 11 && n % 32 > 15)) { drum(t, 0.85 * w); noiseHit(t, 0.03, 0.12 * w, 2200, 'bandpass'); } if (s16 === 8) { noiseHit(t, 0.22, 0.42 * w, 1500, 'bandpass'); drum(t, 0.34 * w); } if (n % 2) noiseHit(t, 0.05, 0.1 * w, 6000); if (n % 64 > 55) drum(t, 0.17 * w * ((n % 64) - 54) / 8);
        voice('square', hz(chord[[0, 2, 3, 2, 1, 3, 2, 3][n % 8]] + 24), t, 0.13, 0.08 * w, { cut: 2400 });
        if (w > 0.5 && [0, 5, 10].includes(n % 32)) for (const d of [-7, 7]) voice('sawtooth', hz(chord[[1, 2, 3][(n % 32) / 5]] + 24), t, 0.8, 0.15 * w, { cut: 2600, det: d });
      }
    };
    setInterval(() => { if (ac.state !== 'running') { at = ac.currentTime + 0.1; return; } tone0.frequency.setTargetAtTime(this.indoors ? 1100 : 9000, ac.currentTime, 0.4); if (at < ac.currentTime) at = ac.currentTime + 0.05; while (at < ac.currentTime + 0.35) { play(step++, at); at += STEP; } }, 110);
  },
};
