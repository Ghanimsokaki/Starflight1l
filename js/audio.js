// Every sound is synthesised here; there are no audio files.
let ac, master, music, verb, noise, muted = false, last = {}, hum;
export const audio = {
  start() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.55; const c = ac.createDynamicsCompressor(); master.connect(c).connect(ac.destination);
    const n = ac.sampleRate * 2; noise = ac.createBuffer(1, n, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    verb = ac.createConvolver(); const ir = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3); } verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.35; verb.connect(vg).connect(master);
    music = ac.createGain(); music.gain.value = 0.16; music.connect(verb); music.connect(master);
    const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = 41; o2.frequency.value = 41.6; f.frequency.value = 120; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(master); o.start(); o2.start(); hum = { o, o2, f, g };
    this.score();
  },
  mute(v = !muted) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.55, ac.currentTime, 0.05); return muted; },
  engine(on, thr = 0) { if (!hum) return; const t = ac.currentTime; hum.g.gain.setTargetAtTime(on ? 0.05 + thr * 0.07 : 0, t, 0.3); hum.f.frequency.setTargetAtTime(90 + thr * 200, t, 0.3); hum.o.frequency.setTargetAtTime(38 + thr * 16, t, 0.4); hum.o2.frequency.setTargetAtTime(38.7 + thr * 16.2, t, 0.4); },
  tone(f0, f1, dur, vol, type = 'sine', wet = 0, delay = 0) { if (!ac || vol < 0.004) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g).connect(master); if (wet) g.connect(verb); o.start(t); o.stop(t + dur + 0.05); },
  hiss(f0, f1, dur, vol, q = 1, wet = 0, type = 'lowpass') { if (!ac || vol < 0.004) return; const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(f).connect(g).connect(master); if (wet) g.connect(verb); s.start(t, Math.random()); s.stop(t + dur + 0.05); },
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
  // A slow generative score: a drone chord that wanders, with a pulse that rises in combat.
  heat: 0,
  score() {
    const chords = [[73.4, 110, 146.8, 220], [65.4, 98, 164.8, 196], [58.3, 87.3, 146.8, 174.6], [55, 110, 130.8, 207.7]]; let i = 0, beat = 0;
    const pad = () => { if (ac.state === 'running') chords[i++ % 4].forEach((f, k) => { const t = ac.currentTime, o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = (k - 1.5) * 5; l.frequency.setValueAtTime(160, t); l.frequency.linearRampToValueAtTime(420 + this.heat * 700, t + 4); l.frequency.linearRampToValueAtTime(150, t + 9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.26, t + 2.8); g.gain.linearRampToValueAtTime(0, t + 9.4); o.connect(l).connect(g).connect(music); o.start(t); o.stop(t + 9.6); }); };
    pad(); setInterval(pad, 8000);
    setInterval(() => { beat++; if (ac.state !== 'running' || this.heat < 0.15) return; const r = chords[(i + 3) % 4][0]; if ([0, 3, 6, 8, 11, 14].includes(beat % 16)) this.tone(r * 2, r * 1.96, 0.24, 0.1 * this.heat, 'sawtooth'); if (beat % 8 === 0) { this.tone(110, 38, 0.3, 0.3 * this.heat); } if (beat % 16 === 12) this.hiss(900, 200, 0.3, 0.12 * this.heat, 1, 1); }, 170);
  },
};
