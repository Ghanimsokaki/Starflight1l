import * as THREE from 'three';
import { ABILITIES, SIGNATURES, SIG_ICON } from './data.js';
const $ = id => document.getElementById(id), v = new THREE.Vector3();
const set = (el, k, val) => { if (el['_' + k] !== val) { el['_' + k] = val; if (k === 'text') el.textContent = val; else if (k === 'cls') el.className = val; else el.style[k] = val; } };
const NOVA_ICON = 'M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z';
export const POWERS = [['guns', 'Weapons', 'Z'], ['shields', 'Shields', 'X'], ['engines', 'Engines', 'C'], ['crew', 'Systems', 'V'], ['even', 'Balanced', 'B']];

export class HUD {
  constructor(game, icons) {
    this.g = game; this.icons = icons; this.marks = new Map(); this.nums = [];
    for (const [k, n, key] of POWERS) { const b = document.createElement('button'); b.dataset.k = k; b.innerHTML = `<span>${n}</span><kbd>${key}</kbd>`; b.onclick = () => game.setPower(k); $('power').append(b); }
    for (let i = 0; i < 26; i++) { const s = document.createElement('span'); s.style.opacity = 0; $('nums').append(s); this.nums.push({ s, t: 0, p: new THREE.Vector3() }); }
  }
  begin() {
    const g = this.g, box = $('skills'); box.textContent = ''; $('marks').textContent = ''; this.marks.clear(); for (const s of g.ships) this.spawn(s); this.btn = [];
    const mk = (name, icon, key, tip, cls, fn) => { const b = document.createElement('button'); b.className = cls; b.dataset.tip = tip; b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${icon}"/></svg><span>${name}</span><div class="cd"></div><div class="n"></div><kbd>${key}</kbd>`; b.addEventListener('pointerdown', e => { e.preventDefault(); fn(); }); box.append(b); return { b, cd: b.querySelector('.cd'), n: b.querySelector('.n'), base: cls }; };
    this.nova = mk('Nova', NOVA_ICON, 'Space', 'Torpedo. Best where a shield is down', 'nova', () => g.playerNova());
    g.slots.forEach((id, i) => { const d = ABILITIES[id] || SIGNATURES[id]; this.btn.push(mk(d.name, d.icon || SIG_ICON, i + 1, d.tip, ABILITIES[id] ? '' : 'sig', () => g.use(i))); });
    $('comms').className = ''; $('warn').className = ''; this.labels(this.mode);
  }
  labels(mode) { this.mode = mode; if (!this.btn) return; const pad = mode === 'pad'; const set = (o, t) => o.b.querySelector('kbd').textContent = t; set(this.nova, pad ? 'A' : 'Space'); this.btn.forEach((o, i) => set(o, pad ? ['X', 'Y', 'B', '↑', '→', '↓', '←'][i] : i + 1)); }
  world(text) { const g = this.g; set($('track'), 'text', text); const n = this.over || g.job || g.near; if (!n) return; set($('prompt').firstElementChild, 'text', this.mode === 'pad' ? 'LB' : 'F'); set($('prompt').children[1], 'text', n.label); set($('prompt').lastElementChild, 'width', this.over ? (this.overK || 0) + '%' : g.job ? Math.round(g.job.t / g.job.time * 100) + '%' : '0%'); }
  spawn(s) { if (s.isPlayer || this.marks.has(s)) return; const d = document.createElement('div'); d.innerHTML = '<span></span><div class="b"><i></i></div>'; d.style.display = 'none'; $('marks').append(d); this.marks.set(s, { d, t: d.firstChild, i: d.querySelector('i') }); }
  gone(s) { this.marks.get(s)?.d.remove(); this.marks.delete(s); }
  say(who, text) { const c = $('comms'); c.firstElementChild.textContent = who; c.lastElementChild.textContent = text; c.className = 'on' + (who.includes('Tithe') ? ' foe' : ''); this.ct = 4 + text.length * 0.055; }
  warn(t) { const w = $('warn'); w.textContent = t; w.className = 'on'; this.wt = 1.8; }
  hurt() { this.ht = 0.5; }
  number(p, n, cls) { const q = this.nums[this.ni = ((this.ni || 0) + 1) % 26]; q.t = 0.9; q.p.copy(p); q.p.y += 8; q.s.textContent = n; q.s.className = cls; q.dx = (Math.random() - 0.5) * 50; }
  dial(cv, s, icon, foe) {
    const c = cv.getContext('2d'), W = cv.width, m = W / 2; c.clearRect(0, 0, W, W); if (icon?.complete && icon.naturalWidth) { c.save(); c.translate(m, m); c.rotate(-Math.PI / 2); c.globalAlpha = 0.95; const k = W * 0.62; c.drawImage(icon, -k / 2, -k / 2, k, k); c.restore(); }
    s.sh.forEach((h, i) => { const f = h / s.shMax, a = -Math.PI / 2 + i * Math.PI / 2, g = 0.09; c.lineWidth = W * 0.05; c.strokeStyle = '#ffffff22'; c.beginPath(); c.arc(m, m, W * 0.44, a - Math.PI / 4 + g, a + Math.PI / 4 - g); c.stroke(); if (f > 0.01) { c.strokeStyle = foe ? '#' + s.tint.getHexString() : f > 0.35 ? '#' + s.tint.getHexString() : '#ffc65c'; const w = (Math.PI / 4 - g) * f; c.beginPath(); c.arc(m, m, W * 0.44, a - w, a + w); c.stroke(); } });
  }
  frame(dt, cam, W, H, follow) {
    const g = this.g, p = g.player, t = p.target; this.k = (this.k || 0) + 1;
    if ((this.ct -= dt) < 0) $('comms').classList.remove('on'); if ((this.wt -= dt) < 0) $('warn').classList.remove('on'); this.ht = Math.max(0, (this.ht || 0) - dt); set($('hurt'), 'opacity', String(this.ht > 0 ? 0.55 : p.hull < p.hullMax * 0.3 ? 0.35 : 0));
    set($('goal'), 'text', g.goal || (g.free ? g.system.name : '')); const pr = g.mission.protect && g.ships.filter(s => !s.dead && g.mission.protect.includes(s.type)); set($('protect'), 'text', pr ? pr.map(s => `${s.name || s.def.name} ${Math.ceil(s.hull / s.hullMax * 100)}%`).join('\n') : '');
    // Status dials redraw at a third of the frame rate.
    if (this.k % 3 === 0) {
      this.dial($('ocv'), p, this.icons[p.type]); set($('ohull'), 'width', (p.hull / p.hullMax * 100).toFixed(1) + '%'); set($('ohull'), 'background', p.hull < p.hullMax * 0.3 ? 'var(--ember)' : 'var(--ink)'); set($('ohtxt'), 'text', g.touch ? `Hull ${Math.ceil(p.hull)}` : `Hull ${Math.ceil(p.hull)} · Charge ${Math.round(p.energy)}%`);
      set($('target'), 'cls', t ? '' : 'off');
      if (t) { this.dial($('tcv'), t, this.icons[t.type], true); set($('tname'), 'text', t.name || t.def.name); const sealed = g.sealed(t); set($('tcls'), 'text', sealed ? 'Shielded by its anchors' : t.def.cls); set($('thull'), 'width', (t.hull / t.hullMax * 100).toFixed(1) + '%'); const n = p.def.weapons.filter(w => w.kind !== 'nova'), b = n.filter(w => p.bears(w, t)).length; set($('tinfo'), 'text', `${(p.pos.distanceTo(t.pos) / 100).toFixed(1)} km · ${b} of ${n.length} guns bear${['burn', 'frost', 'stun', 'beacon', 'weak'].filter(k => t.fx[k] > 0).map(k => ' · ' + ({ burn: 'burning', frost: 'frozen', stun: 'stunned', beacon: 'marked', weak: 'weakened' })[k]).join('')}`); }
      for (const b of $('power').children) { const k = b.dataset.k, on = p.focus === k; set(b, 'cls', on ? 'on' : ''); const val = k === 'even' ? (on ? '100%' : '0%') : p.power[k] + '%'; if (b._p !== val) { b._p = val; b.style.setProperty('--p', val); } }
      this.radar(p, t);
    }
    const down = t && t.sh[t.facing(p.pos)] < t.shMax * 0.15, rd = g.novaReady(); this.cool(this.nova, Math.max(0, p.novaCd), p.def.weapons.find(w => w.kind === 'nova').cd, rd && down ? 'hot' : rd ? 'act' : '');
    g.slots.forEach((id, i) => { const d = ABILITIES[id] || SIGNATURES[id]; this.cool(this.btn[i], Math.max(0, p.cd[id] || 0), d.cd * p.mod.cd, p.fx[id] > 0 ? 'act' : ''); });
    set($('throttle'), 'cls', p.cruise ? 'cr' : ''); set($('throttle').firstElementChild, 'height', p.throttle * 100 + '%'); set($('spd'), 'text', String(Math.round(p.speed)));
    this.markers(p, t, cam, W, H, follow);
    for (const q of this.nums) { if (q.t <= 0) continue; q.t -= dt; v.copy(q.p).project(cam); if (v.z > 1 || q.t <= 0) { q.s.style.opacity = 0; continue; } q.s.style.opacity = Math.min(1, q.t * 3); q.s.style.transform = `translate(${(v.x * 0.5 + 0.5) * W + q.dx * (1 - q.t)}px,${(-v.y * 0.5 + 0.5) * H - (0.9 - q.t) * 60}px)`; }
  }
  cool(o, left, max, cls) { set(o.b, 'cls', (o.base + ' ' + cls).trim()); set(o.cd, 'height', Math.min(100, left / max * 100).toFixed(0) + '%'); set(o.n, 'text', left > 0.5 ? String(Math.ceil(left)) : ''); }
  markers(p, t, cam, W, H) {
    for (const [s, m] of this.marks) {
      v.copy(s.pos); const sel = s === t || s === this.g.marker, d = p.pos.distanceTo(s.pos); v.project(cam); const front = v.z < 1, on = front && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.95;
      if (!on) { if (!sel) { set(m.d, 'display', 'none'); continue; } let x = v.x, y = -v.y; if (!front) { x = -x; y = -y; } const a = Math.atan2(y * H, x * W), k = Math.min(W * 0.42 / Math.abs(Math.cos(a) || 1e-6), H * 0.33 / Math.abs(Math.sin(a) || 1e-6)); set(m.d, 'display', 'block'); set(m.d, 'cls', s.side === 'foe' ? 'edge' : 'edge goal'); m.d.style.setProperty('--a', a + 'rad'); m.d.style.transform = `translate(${W / 2 + Math.cos(a) * k}px,${H * 0.47 + Math.sin(a) * k}px)`; continue; }
      if (s.type === 'dart' || (s.def.inert && !sel && !s.place) || (s.place && !sel && (d > (s.link ? 9000 : this.g.system?.deep ? 2400 : 4200) || s.scanned)) || (this.g.free && !sel && !s.place && !s.elite && d > 2600)) { set(m.d, 'display', 'none'); continue; }
      const px = s.r / Math.max(1, cam.position.distanceTo(s.pos)) * H * 0.95; set(m.d, 'display', 'block'); set(m.d, 'cls', sel ? (s.side === 'foe' ? 'sel' : 'sel goal') : s.place && s.side !== 'foe' ? 'ally place' : s.side); if (sel) m.d.style.setProperty('--w', Math.max(34, Math.min(H * 0.6, px * 2)) + 'px');
      set(m.t, 'text', s.side === 'ally' || s.elite ? (s.name || s.def.name) + (s.place && d > 900 ? ` ${(d / 100).toFixed(0)} km` : '') : ''); set(m.i, 'width', (s.hull / s.hullMax * 100).toFixed(0) + '%'); m.d.style.transform = `translate(${((v.x * 0.5 + 0.5) * W).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * H - (sel ? 0 : Math.min(px, 160) * 0.5)).toFixed(1)}px)`;
    }
  }
  radar(p, t) {
    const cv = $('radar'), c = cv.getContext('2d'), m = 150; c.clearRect(0, 0, 300, 300); c.fillStyle = 'rgba(9,11,20,.72)'; c.beginPath(); c.arc(m, m, 148, 0, 7); c.fill(); c.strokeStyle = '#f4ecdb33'; c.lineWidth = 2; for (const r of [148, 74]) { c.beginPath(); c.arc(m, m, r, 0, 7); c.stroke(); }
    c.fillStyle = '#4b9bff22'; c.beginPath(); c.moveTo(m, m); c.arc(m, m, 146, -Math.PI / 2 - 0.8, -Math.PI / 2 + 0.8); c.fill();
    const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), dot = (q, col, r) => { const x = q.x - p.pos.x, z = q.z - p.pos.z, f = x * cy - z * sy, s = x * sy + z * cy, d = Math.hypot(f, s), k = Math.min(1, d / (this.g.free ? (this.g.system.deep ? 5200 : 3400) : 1900)) * 142 / (d || 1); c.fillStyle = col; c.beginPath(); c.arc(m + s * k, m - f * k, r, 0, 7); c.fill(); };
    for (const r of this.g.world.rocks) if (r.r > 25 && Math.hypot(r.p.x - p.pos.x, r.p.z - p.pos.z) < 1850) dot(r.p, '#8a7a6e66', 3);
    for (const s of this.g.ships) if (!s.dead && !s.isPlayer) dot(s.pos, s === this.g.marker ? '#ffc65c' : s.def.style === 'static' && s.side === 'ally' ? '#f4ecdb' : s.side === 'foe' ? '#ff6a33' : '#4b9bff', s === t ? 9 : s.r > 60 ? 7 : 5); for (const q of this.g.shots) if (q.kind === 'nova' && q.src.side === 'foe') dot(q.p, '#ffc65c', 3);
    c.fillStyle = '#f4ecdb'; c.beginPath(); c.moveTo(m, m - 11); c.lineTo(m + 7, m + 8); c.lineTo(m - 7, m + 8); c.fill();
  }
}
