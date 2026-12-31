// The battle: ships, steering, weapons, shields, abilities, AI and the mission script runner.
import * as THREE from 'three';
import { FLEET, FOES, NEUTRAL, ABILITIES, SIGNATURES, DIFFS, SYSTEMS, deepAt, SCANS } from './data.js';
import { shieldMesh, plume, glare, SMOKE, SPARK, FLAME, FLASH, STAR, ARC, MUZZLE } from './fx.js';
import { move, movers } from './motion.js';
import { clock, sheet } from './materials.js';
import { audio } from './audio.js';
import { LIVERY, EMBERS, glowOf } from './liveries.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
const BLUE = new THREE.Color(0.25, 0.62, 1), EMBER = new THREE.Color(1, 0.3, 0.08), NOVA = new THREE.Color(0.75, 0.88, 1), TEAL = new THREE.Color(0.3, 1, 0.85), GOLD = new THREE.Color(1, 0.75, 0.3), FIRE = new THREE.Color(1, 0.34, 0.07), SOOT = new THREE.Color(0.1, 0.09, 0.09), ACID = new THREE.Color(0.4, 1, 0.35);
const OPEN = new Set(['gate', 'hoop', 'race', 'loom', 'armillary']); // you can fly through these
const STATUS = [['burn', new THREE.Color(1, 0.6, 0.1)], ['frost', new THREE.Color(0.6, 0.9, 1)], ['stun', new THREE.Color(0.2, 1, 0.85)], ['beacon', new THREE.Color(0.35, 1, 0.5)], ['weak', new THREE.Color(0.8, 1, 0.3)], ['dazzle', new THREE.Color(0.9, 0.95, 1)], ['rust', new THREE.Color(1, 0.45, 0.25)], ['hold', new THREE.Color(1, 0.88, 0.5)], ['venom', new THREE.Color(0.55, 1, 0.2)], ['numb', new THREE.Color(0.3, 0.75, 1)], ['rebirth', new THREE.Color(1, 0.6, 0.15)]];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = a => (Math.random() - 0.5) * 2 * a;
const t1 = V(), t2 = V(), eul = new THREE.Euler();
let uid = 0;

export class Ship {
  constructor(game, type, def, side, model, pos, yaw = 0) {
    Object.assign(this, { game, type, def, side, id: ++uid, pos: pos.clone(), yaw, pitch: 0, roll: 0, vel: V(), speed: 0, throttle: 0, dead: false, target: null, wt: def.weapons.map(() => Math.random()), fx: {}, energy: 100, lastHit: 99, think: Math.random(), way: V(), phase: 0 });
    const boss = side === 'foe', k = boss ? game.diff : 1, hk = boss ? (0.6 + 0.4 * game.diff) * 1.55 : 1;
    this.mod = { dmg: k * (boss ? 1.75 : 1), hull: hk, shield: hk, speed: 1, cd: 1 };
    this.power = { guns: 50, shields: 50, engines: 50, crew: 50 }; this.focus = 'even';
    this.obj = new THREE.Group(); this.obj.add(model.obj); this.ext = model.ext; this.off = model.off; this.r = Math.max(model.ext.x, model.ext.z); this.drives = model.drives;
    const hex = glowOf(type) || (def.scav ? 0x7dff5a : EMBERS[type]?.[0]) || 0x4a9cff; this.tint = new THREE.Color(hex); this.power1 = LIVERY[type]?.power[2]; this.shell = shieldMesh(model.ext, hex); this.obj.add(this.shell); this.wounds = []; this.trails = []; this.plumes = []; this.spins = movers(model.obj);
    if (def.speed) for (const d of this.drives) { const r = Math.min(d.r || this.ext.y * 0.3, 7), p = plume(r, hex); p.position.copy(d); this.obj.add(p); this.plumes.push(p); this.trails.push(game.fx.trail(r * 0.75, this.tint)); }
    game.scene.add(this.obj); this.reset(); this.sync(0);
  }
  reset() { this.hullMax = this.hull = this.def.hull * this.mod.hull; this.shMax = this.def.shield * this.mod.shield; this.sh = [1, 1, 1, 1].map(() => this.shMax); }
  get fwd() { const c = Math.cos(this.pitch); return V(c * Math.cos(this.yaw), Math.sin(this.pitch), -c * Math.sin(this.yaw)); }
  lvl(k) { return 0.5 + this.power[k] / 100; }
  local(p, out = V()) { return out.subVectors(p, this.pos).applyQuaternion(t2q.copy(this.obj.quaternion).invert()); }
  // 0 fore, 1 starboard, 2 aft, 3 port
  facing(p) { const l = this.local(p, t1), a = Math.atan2(l.z, l.x); return Math.abs(a) < 45 * D ? 0 : Math.abs(a) > 135 * D ? 2 : a > 0 ? 1 : 3; }
  bears(w, tgt) { const l = this.local(tgt.pos, t1), d = l.length(); if (d - tgt.r * 0.6 > w.range) return false; if (w.arc >= Math.PI) return true; const c = (l.x * Math.cos(w.dir) + l.z * Math.sin(w.dir)) / (d || 1); return Math.acos(clamp(c, -1, 1)) <= w.arc; }
  muzzle(tgt) { const l = this.local(tgt.pos).normalize(); l.set(l.x * this.ext.x * 0.72, clamp(l.y, -0.5, 0.5) * this.ext.y * 0.5, l.z * this.ext.z * 0.72); return l; }
  world(l, out = V()) { return out.copy(l).applyQuaternion(this.obj.quaternion).add(this.pos); }
  sync(dt) { this.obj.position.copy(this.pos); this.obj.quaternion.setFromEuler(eul.set(this.roll, this.yaw, this.pitch, 'YZX')); this.obj.updateMatrixWorld(); }
}
const t2q = new THREE.Quaternion();

export class Game {
  constructor(scene, fx, world, models, hooks) { Object.assign(this, { scene, fx, world, models, hooks, arena: 4000, ships: [], shots: [], wells: [], diff: 1, state: 'menu', input: { yaw: 0, pitch: 0 }, auto: true, stats: {} }); }
  add(type, side, pos, yaw) {
    const def = FLEET[type] || FOES[type] || NEUTRAL[type], s = new Ship(this, type, def, side, this.models(type), pos, yaw); this.ships.push(s); this.hooks.spawn?.(s); return s;
  }
  remove(s) { for (const t of s.trails) this.fx.untrail(t); s.trails = []; this.scene.remove(s.obj); s.shell.material.dispose(); this.hooks.gone?.(s); }
  clear() { this.dropWrecks(); for (const s of this.ships) this.remove(s); this.ships = []; this.shots = []; this.wells = []; this.queue = []; this.fx.clear(); }

  begin(mission, shipId, diffId, up) {
    this.clear(); this.mission = mission; this.diff = DIFFS[diffId].k; this.t = 0; this.pay = 0; this.kills = 0; this.dealt = 0; this.wave = 0; this.step = 0; this.wait = 0; this.goal = ''; this.sweep = null; this.auto = true; this.marker = null; this.scan = 0; this.warping = false;
    if (!mission.open) this.world.set(mission.sky, mission.id.length + mission.name.length, mission.rocks || 0);
    const p = this.player = this.add(shipId, 'ally', V(0, 0, 0), 0); p.isPlayer = true;
    p.mod = { dmg: 1 + up.guns * 0.10, hull: 1 + up.hull * 0.12, shield: 1 + up.shields * 0.12, speed: 1 + up.engines * 0.07, cd: 1 - up.crew * 0.07 }; p.reset(); p.throttle = 0.5;
    this.arena = 4000; this.free = false; this.inside = false; this.happening = null; this.race = null; this.near = null; this.job = null; p.cd = {}; this.slots = [...Object.keys(ABILITIES), p.def.sig]; p.novaCd = 0;
    const spots = [[-90, 0, 130], [-90, 10, -140], [-190, -10, 60], [-210, 20, -190]]; let i = 0;
    for (const a of mission.allies) { const id = a === shipId ? 'antisolar' : a, s = this.add(id, 'ally', V(...spots[i++]), 0); s.def = { ...s.def, style: ['scout', 'frigate'].includes(id) ? 'chaser' : 'broadside' }; s.mod.dmg = 0.42; s.wing = V(...spots[i - 1]); }
    for (let k = 0; k < (mission.haulers || 0); k++) { const h = this.add('hauler', 'ally', V(260 + k * 40, -30 + k * 12, (k - 1) * 150), 0); h.throttle = 0.6; h.name = ['Marigold', 'Second Kindness', 'Oft Mended'][k]; }
    this.build(mission);
    this.state = 'play'; this.hooks.begin?.();
  }
  build(m) {
    for (const [ty, pos, name, link] of [...(m.structures || []), ...(m.places || [])]) { const s = this.add(ty, ty === 'spire' ? 'foe' : 'ally', V(...pos), ty === 'gate' || ty === 'yard' ? 0.4 : Math.random() * 6); s.sync(0); s.place = true; if (name) s.name = name; if (link) { s.link = link; const sun = new THREE.Color(SYSTEMS.find(q => q.id === link).sky.sun); s.obj.traverse(o => { if (o.name === 'sun') { o.material = o.material.clone(); o.material.uniforms.t = clock; o.material.uniforms.tG = sheet.grain; o.material.uniforms.c = { value: sun }; } }); { const g = glare(sun.getHex(), 760, 'sun'); g.material.opacity = 0.2; s.obj.add(g); } } }
    for (const r of this.world.rocks) for (const s of this.ships) { const m2 = s.r + r.r + 40; if (s.pos.distanceTo(r.p) < m2) { r.p.y += m2 * 1.6 * (r.p.y < s.pos.y ? -1 : 1); r.moved = true; } } this.world.moveRocks?.();
  }
  // Leave this system for another: only the player's ship survives the jump.
  travel(sys, from) {
    const p = this.player; this.dropWrecks(); for (const s of this.ships) if (s !== p) this.remove(s); this.ships = [p]; this.shots = []; this.wells = []; this.queue = []; this.sweep = null; this.marker = null; this.fx.clear(); for (const t of p.trails) t.reset(); p.target = null; p.cruise = false; p.throttle = 0.45; p.lastHit = 99; p.wounds = [];
    this.arena = sys.deep ? 7600 : 5600; this.free = true; this.near = this.job = null; p.pos.set(0, 0, 0); p.yaw = p.pitch = 0;
    if (sys.deep && from) { p.pos.set(...deepAt(from)); const out = p.pos.clone().negate().setY(0).normalize(); p.pos.addScaledVector(out, 430); p.yaw = Math.atan2(-out.z, out.x); } else if (from?.pos) { p.pos.set(...from.pos); p.pos.add(V(-(from.r || 220) - 260, 30, 60)); }
    p.sync(0);
    this.system = sys; this.secure = this.secured?.(sys.id); this.surveyed = new Set(); this.set = false; this.quiet = 0; this.happening = null; this.calm = 0; this.race = null; this.mission = { id: 'voyage', open: true, danger: sys.danger, steps: this.secure ? [] : sys.steps }; this.step = 0; this.wait = 0; this.scan = 0; this.raid = 60; this.goal = ''; this.world.set(sys.sky, SYSTEMS.indexOf(sys) + 2, sys.rocks || 0);
    const w = this.add(p.type === 'scout' ? 'frigate' : 'scout', 'ally', p.pos.clone().add(V(-90, 0, 130)), p.yaw); w.def = { ...w.def, style: 'chaser' }; w.mod.dmg = 0.42; w.wing = V(-90, 0, 130);
    for (let k = 0; k < (sys.traffic || 0); k++) { const h = this.add('hauler', 'ally', V(300 + k * 260, -90 + k * 34, (k % 2 ? 1 : -1) * (240 + k * 40)), k % 2 ? 0 : Math.PI); h.throttle = 0.6; h.lane = k % 2 ? 1 : -1; h.name = ['Marigold', 'Second Kindness', 'Oft Mended', 'Long Way Round'][k]; }
    this.build(sys); if (sys.deep) this.secure = true;
    (sys.extra || []).forEach((t, k) => { const h = this.add(t, 'ally', V(rnd(2400), rnd(160), rnd(2400)), Math.random() * 6.28); h.throttle = 0.7; h.lane = Math.random() < 0.5 ? 1 : -1; h.bend = Math.random() * 6.28; });
    for (const g of sys.patrols || []) this.patrol(g);
  }
  foes() { return this.ships.filter(s => s.side === 'foe' && !s.dead); }
  sealed(s) { return s.type === 'throne' && this.ships.some(a => a.type === 'anchor' && !a.dead && a.boss === s); }
  hostile(a, b) { return a.side !== b.side && !b.dead && !b.def.inert && !(b.fx.ghost > 0); }

  // ---- mission script -------------------------------------------------------------------------
  script(dt) {
    const M = this.mission; if (this.state !== 'play') return;
    if (this.player.dead) return this.finish(false, 'Your ship was lost.');
    if (M.protect && !this.ships.some(s => !s.dead && M.protect.includes(s.type))) return this.finish(false, M.haulers ? 'All three haulers were lost.' : 'The Lantern Relay was lost.');
    if (M.endless) {
      if (!this.foes().length) { this.wait -= dt; if (this.wait <= 0) { this.wave++; const w = this.wave; this.goal = `Wave ${w}`; this.hooks.wave?.(w); const sp = (t, c) => c > 0 && this.spawn([t, Math.floor(c), 1500, Math.random() * 360]); sp('splinter', Math.min(8, 2 + w)); sp('thorn', Math.min(6, w * 0.7)); sp('brand', Math.min(4, (w - 2) / 2)); sp('scythe', Math.min(4, (w - 3) / 2)); if (w > 3) sp('moth', Math.min(8, w - 1)); if (w % 3 === 0) sp('flail', Math.min(3, w / 4 + 0.5)); if (w % 5 === 0) sp('basilica', 1); if (w % 8 === 0) sp('throne', 1); if (w > 1) { this.player.hull = Math.min(this.player.hullMax, this.player.hull + this.player.hullMax * 0.25); } this.wait = 4; } }
      return;
    }
    for (let guard = 0; guard < 20; guard++) {
      const s = M.steps[this.step]; if (!s) return M.open ? this.roam(dt) : this.finish(true);
      if (s.say) this.hooks.say?.(s.say[0], this.touch && s.touch || s.say[1]);
      if (s.goal) this.goal = s.goal;
      if (s.spawn) this.spawn(s.spawn);
      if (s.wait) { this.wait += dt; if (this.wait < s.wait) return; this.wait = 0; }
      if (s.scan) {
        const p = this.player, o = this.ships.filter(q => q.type === s.scan && !q.dead).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0];
        if (o) { this.marker = o; const near = o.pos.distanceTo(p.pos) < o.r + 260; if (near) { this.scan += dt; this.sf = (this.sf || 0) - dt; if (this.sf <= 0) { this.sf = 0.35; const q = V(rnd(0.6), rnd(0.6), rnd(0.6)).multiply(o.ext); this.fx.beam(() => p.pos, () => o.world(q), TEAL, 3, 0.4); audio.play('scan'); } }
          this.goal = near ? `${s.goal} ${Math.min(100, Math.round(this.scan / s.time * 100))}%` : s.goal; if (this.scan < s.time) return; } this.scan = 0; this.marker = null; this.goal = '';
      }
      if (s.reach) { const o = this.ships.find(q => q.type === s.of); if (o && o.pos.distanceTo(this.player.pos) > s.reach) { this.marker = o; return; } this.marker = null; }
      if (s.until === 'clear' && this.foes().some(f => f.type !== 'spire' && (!M.open || f.scripted))) return;
      if (s.until === 'spires' && this.foes().filter(f => f.type === 'spire').length > s.left) return;
      if (s.until === 'anchors' && this.foes().some(f => f.type === 'anchor')) return;
      this.step++;
    }
  }
  // A group that keeps to its own stretch of space until something comes close.
  patrol(group, far = 0) {
    const p = this.player.pos, home = V(); let n = 0; do { const a = Math.random() * 6.28, d = (0.36 + Math.random() * 0.5) * this.arena; home.set(Math.cos(a) * d, rnd(220), Math.sin(a) * d); } while (home.distanceTo(p) < 1900 + far && n++ < 30);
    for (let i = 0; i < group.length; i += 2) for (let k = 0; k < group[i + 1]; k++) { const s = this.add(group[i], 'foe', home.clone().add(V(rnd(170), rnd(60), rnd(170))), Math.random() * 6.28); s.home = home; s.way.copy(home); s.throttle = 0.4; }
  }
  // Enemies (or friends) the captain asked for. Called foes know where you are.
  call(types, side = 'foe', dist = 1150) {
    const p = this.player, base = Math.random() * 6.28, out = []; types.forEach((t, i) => { const a = base + (i - (types.length - 1) / 2) * 0.2, q = p.pos.clone().add(V(Math.cos(a) * dist, rnd(110), Math.sin(a) * dist)); if (q.length() > this.arena * 0.96) q.setLength(this.arena * 0.96); const s = this.add(t, side, q, Math.atan2(q.z - p.pos.z, p.pos.x - q.x)); s.throttle = 0.9; s.called = true; const inb = p.pos.clone().sub(q).normalize(); s.pos.addScaledVector(inb, -760); s.push = inb.multiplyScalar(1520 + i * 90); if (side === 'foe') { s.target = p; s.home = q.clone(); if (t === 'throne') for (let k = 0; k < 4; k++) { const an = this.add('anchor', 'foe', q.clone(), 0); an.boss = s; an.k = k; an.called = true; } } else { s.def = { ...s.def, style: ['scout', 'frigate', 'zenith', 'umbra', 'solstice'].includes(t) ? 'chaser' : 'broadside' }; s.mod.dmg = 0.42; s.wing = V(-150 - 60 * (i % 3), rnd(30), (i % 2 ? 1 : -1) * (150 + 70 * i)); } this.fx.ring(s.pos, s.tint, s.r * 2.2, 0.5, false); this.fx.beam(s.pos.clone(), q.clone(), s.tint, s.r * 0.4, 0.5); out.push(s); }); return out;
  }
  dismiss() { let n = 0; for (const s of [...this.ships]) if (s.called && !s.dead) { this.fx.ring(s.pos, s.tint, s.r * 3, 0.6, false); s.dead = true; this.remove(s); n++; } this.ships = this.ships.filter(s => !s.dead || s.isPlayer); if (this.player.target?.dead) this.player.target = null; return n; }
  // Things that happen in open space whether or not you went looking.
  event(dt) {
    const E = this.happening, p = this.player; if (E) { E.t -= dt; if (E.kind === 'distress') { if (E.ship.dead) { this.happening = null; if (this.marker === E.ship) this.marker = null; this.hooks.say?.('Rhee, operations', `We lost the ${E.ship.name}. We were too late.`); } else if (E.foes.every(f => f.dead)) { this.happening = null; if (this.marker === E.ship) this.marker = null; E.ship.home = null; this.hooks.event?.(55, 25, `${E.ship.name} saved`); this.hooks.say?.(E.ship.name, 'You came out of nowhere. Thank you, Captain.'); } } else if (E.kind === 'bounty' && E.foe.dead) { this.happening = null; this.hooks.event?.(110, 45, `${E.foe.name} destroyed`); } else if (E.kind === 'bounty' && E.t < 0 && !p.target) { this.happening = null; } return; }
    this.calm = this.foes().some(f => f.pos.distanceTo(p.pos) < 1500) ? 0 : (this.calm || 0) + dt; if (this.calm < (this.nextEvent ??= 35 + Math.random() * 30) || !this.secure) return; this.calm = 0; this.nextEvent = 60 + Math.random() * 60; const d = this.system.danger, a = Math.random() * 6.28, at = p.pos.clone().add(V(Math.cos(a) * 1750, rnd(120), Math.sin(a) * 1750)); if (at.length() > this.arena * 0.9) at.setLength(this.arena * 0.9);
    if (Math.random() < 0.55) { const t = ['courier', 'hauler', 'miner', 'liner'].find(q => this.has(q)); if (!t) return; const s = this.add(t, 'ally', at, a); s.name = ['Tin Whistle', 'Early Bird', 'Marguerite', 'Borrowed Time', 'Soft Landing', 'Warm Regards', 'Little Sister', 'Overdue', 'Honest Mistake', 'Plum'][Math.floor(Math.random() * 10)]; s.throttle = 0.3; const kinds = (d > 1 && this.has('thorn') ? ['thorn', 'splinter', 'splinter'] : ['magpie', 'magpie', 'magpie']).filter(k => this.has(k)); if (!kinds.length) return; const foes = kinds.map((k, i) => { const f = this.add(k, 'foe', at.clone().add(V(Math.cos(i * 2.1) * 420, rnd(60), Math.sin(i * 2.1) * 420)), 0); f.target = s; f.home = at.clone(); return f; }); this.happening = { kind: 'distress', ship: s, foes, t: 200 }; this.marker = s; this.set = true; this.hooks.say?.(s.name, 'Any ship, any ship. They are cutting us open. Please hurry.'); this.hooks.warn?.('Distress call'); }
    else { const can = (d > 3 ? ['scythe', 'censer', 'flail', 'veil', 'vulture'] : d > 1 ? ['rook', 'thorn', 'maul', 'jackdaw', 'veil', 'vulture'] : ['rook', 'jackdaw', 'thorn']).filter(q => this.has(q)), t = can[Math.floor(Math.random() * can.length)]; if (!t) return; const f = this.add(t, 'foe', at, a); f.name = ['Old Hunger', 'The Tax Collector', 'Mother Rust', 'Nine Teeth', 'Cold Supper', 'Sweet Marie', 'The Long Goodbye', 'Grandfather Knife', 'Bad Penny', 'Second Helping', 'The Quiet One', 'Lady Ruin'][Math.floor(Math.random() * 12)]; f.obj.scale.setScalar(1.35); f.ext.multiplyScalar(1.35); f.r *= 1.35; f.hullMax *= 2.1; f.hull = f.hullMax; f.shMax *= 1.6; f.sh = f.sh.map(() => f.shMax); f.mod.dmg *= 1.25; f.home = at.clone(); f.elite = true; this.happening = { kind: 'bounty', foe: f, t: 160 }; this.hooks.say?.('Rhee, operations', `${f.name} is out there, about ${Math.round(at.distanceTo(p.pos) / 100)} kilometres off. There is a price on that ship.`); this.hooks.warn?.(`Wanted: ${f.name}`); }
  }
  // What the captain could do right here: dock, scan, enter a system, leave one, survey a world.
  look() {
    const p = this.player; this.near = null; if (!this.free || p.dead || this.warping) return; let best = 1e9; const quiet = p.lastHit > 3;
    for (const s of this.ships) { if (s.dead || (!s.place && !s.def.dock)) continue; const d = s.pos.distanceTo(p.pos) - s.r; if (d > best) continue; const name = s.name || s.def.name;
      if (s.link && d < 380) this.near = { act: 'enter', s, label: `Enter ${name}` }; else if (s.def.dock && d < 340 && quiet) this.near = { act: 'dock', s, label: `Dock at ${name}` }; else if (s.type === 'race' && d < 260 && quiet && !this.race && this.secure) this.near = { act: 'race', s, label: `Race the ${name.replace(/^The /, '')}` }; else if (s.type === 'gate' && d < 240 && quiet) this.near = { act: 'chart', s, label: 'Use the Aperture' }; else if (SCANS.includes(s.type) && d < 280 && !s.scanned) this.near = { act: 'scan', s, label: `Scan ${name}`, time: 3.5 }; else continue; best = d; }
    if (this.near) return; if (!this.system.deep && p.pos.length() > this.arena * 0.9) { this.near = { act: 'leave', label: `Leave ${this.system.name} for open space` }; return; }
    const f = p.fwd, L = this.world.far; this.system.sky.bodies.forEach((b, i) => { if (this.surveyed?.has(i)) return; t1.set(...b.pos).add(L.position).sub(p.pos); const d = t1.length(); if (Math.acos(clamp(t1.dot(f) / d, -1, 1)) < 0.1 + b.r / d) this.near = { act: 'survey', body: i, label: `Survey ${this.system.worlds?.[i] || 'world'}`, time: 3 }; });
  }
  // Ring races: fly through every hoop in order, against the clock.
  startRace(s) {
    let h = 0; for (const c of s.name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const R = () => (h = (h * 48271) % 2147483647) / 2147483647; let a = this.player.yaw, q = this.player.pos.clone().addScaledVector(this.player.fwd, 120), len = 0; const hoops = [];
    for (let i = 0; i < 8; i++) { a += (R() - 0.5) * 1.5; if (q.length() > this.arena * 0.72) a = Math.atan2(q.z, -q.x); const step = 520 + R() * 260, n = q.clone().add(V(Math.cos(a) * step, (R() - 0.5) * 240 - q.y * 0.3, -Math.sin(a) * step)); for (const b of this.world.rocks) if (b.p.distanceTo(n) < b.r + 90) n.y += b.r + 110; for (const o of this.ships) if (o.place && o.pos.distanceTo(n) < o.r + 130) n.y += o.r + 150; len += n.distanceTo(q); const o = this.add('hoop', 'ally', n, a); o.pitch = Math.atan2(n.y - q.y, step); o.sync(0); hoops.push(o); q = n; }
    this.race = { name: s.name, hoops, i: 0, t: -3, len, gold: len / 118, silver: len / 92 }; this.marker = hoops[0]; this.set = false; this.player.cruise = false; this.hooks.warn?.('Three'); this.happening = null; this.calm = -999;
  }
  endRace(done) { const R = this.race; if (!R) return; for (const o of R.hoops) if (!o.dead) { o.dead = true; this.remove(o); } this.race = null; this.calm = 0; if (R.hoops.includes(this.marker)) this.marker = null; if (done) this.hooks.race?.(R.name, R.t, R.t < R.gold ? 2 : R.t < R.silver ? 1 : 0); else this.hooks.warn?.('Race over'); }
  raceTick(dt) {
    const R = this.race, p = this.player; if (!R) return; const was = Math.ceil(-R.t); R.t += dt; if (R.t < 0) { const n = Math.ceil(-R.t); if (n !== was) { this.hooks.warn?.(['Go!', 'One', 'Two', 'Three'][n]); audio.play('click'); } p.speed *= Math.exp(-dt * 3); return; } if (was === 1 || (was === 0 && R.t < dt * 1.5)) { this.hooks.warn?.('Go!'); audio.play('ability'); } p.cruise = false; const o = R.hoops[R.i], d = o.pos.distanceTo(p.pos);
    if (d < 78) { this.fx.ring(o.pos, GOLD, 120, 0.7, false); this.fx.burst(o.pos, GOLD, 16, 70, 6, 0.7, { drag: 1 }); audio.play('scan'); audio.play('click'); o.dead = true; this.remove(o); R.i++; if (R.i >= R.hoops.length) return this.endRace(true); this.marker = R.hoops[R.i]; } else if (d > 2600 || R.t > 150) this.endRace(false);
  }
  interact() { const n = this.near; if (!n || this.job) return null; if (n.time) { this.job = { ...n, t: 0 }; return null; } return n; }
  work(dt) {
    this.lookT = (this.lookT || 0) - dt; if (this.lookT <= 0) { this.lookT = 0.2; this.look(); } const j = this.job; if (!j) return; const p = this.player, same = this.near && this.near.act === j.act && this.near.s === j.s && this.near.body === j.body;
    if (!same) { this.job = null; this.hooks.warn?.('Scan lost'); return; } j.t += dt; if (j.s) { j.f = (j.f || 0) - dt; if (j.f <= 0) { j.f = 0.35; const o = V(rnd(0.6), rnd(0.6), rnd(0.6)).multiply(j.s.ext), s = j.s; this.fx.beam(() => p.pos, () => s.world(o), TEAL, 3, 0.4); audio.play('scan'); } } else if (Math.random() < dt * 4) audio.play('scan');
    if (j.t >= j.time) { this.job = null; this.near = null; if (j.s) j.s.scanned = true; else this.surveyed.add(j.body); if (j.s?.type === 'cache') { this.fx.burst(j.s.pos, GOLD, 20, 60, 8, 0.8, { drag: 1 }); j.s.dead = true; this.remove(j.s); } this.hooks.found?.(j); }
  }
  course(dir = 1) { const p = this.player, l = this.ships.filter(s => s.place && !s.dead).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos)); if (!l.length) return null; if (this.race || (this.goal && this.marker && !this.set)) return this.marker; const i = this.set ? l.indexOf(this.marker) : -1; this.marker = l[(i + 1) % l.length]; if (i === l.length - 1) { this.marker = null; this.set = false; return null; } this.set = true; return this.marker; }
  roam(dt) {
    if (!this.secure) { this.secure = true; this.pay += 60 + this.mission.danger * 45; this.goal = 'System secure. Warp when ready'; this.hooks.secure?.(this.system); }
    this.goal = this.race ? `Hoop ${this.race.i + 1} of ${this.race.hoops.length} \u00b7 ${Math.max(0, this.race.t).toFixed(1)} s` : this.set && this.marker ? `Course: ${this.marker.name || this.marker.def.name}` : ''; this.quiet += dt; if (this.quiet > 45) { this.quiet = 0; const P = this.system.patrols || []; if (P.length && this.foes().length < P.length * 2) this.patrol(P[Math.floor(Math.random() * P.length)], 600); } return;
    this.raid -= dt; if (this.raid <= 0) { this.raid = 70 + Math.random() * 40; const d = this.mission.danger, a = Math.random() * 360; this.spawn(['splinter', 2 + d, 1500, a]); this.spawn(['thorn', Math.ceil(d / 2), 1500, a + 20]); if (d > 3) this.spawn(['scythe', 1, 1600, a - 20]); this.hooks.say?.('Rhee, operations', 'Raiders dropping in. Fight or warp, your call.'); }
  }
  spawn([type, n, dist, deg]) {
    const base = deg * D - this.player.yaw;
    for (let i = 0; i < n; i++) {
      const a = base + (i - (n - 1) / 2) * 0.16, p = this.player.pos.clone().add(V(Math.cos(a) * dist, rnd(130), Math.sin(a) * dist)); if (p.length() > this.arena * 0.92) p.setLength(this.arena * 0.92);
      const s = this.add(type, 'foe', p, Math.atan2(p.z - this.player.pos.z, -(p.x - this.player.pos.x))); s.throttle = 0.8; s.scripted = true; this.fx.ring(p, s.tint, s.r * 1.7, 0.5, false); this.fx.burst(p, EMBER, 16, s.r * 2, s.r * 0.5, 0.8, { drag: 2 });
      if (type === 'throne') for (let k = 0; k < 4; k++) { const an = this.add('anchor', 'foe', p.clone(), 0); an.boss = s; an.k = k; }
    }
  }
  finish(win, why = '') { if (this.state !== 'play') return; this.state = win ? 'won' : 'lost'; this.why = why; audio.play(win ? 'win' : 'lose'); this.hooks.finish?.(win, why); }

  // ---- damage -----------------------------------------------------------------------------------
  hit(tgt, amt, from, kind, src, quiet) {
    if (tgt.dead || this.state === 'menu') return;
    if (this.sealed(tgt)) amt *= 0.08;
    if (tgt.fx.aegis > 0) amt *= 0.3; if (tgt.fx.marked > 0) amt *= 1.6; if (tgt.fx.surge > 0) amt *= 0.6; if (tgt.def.style === 'haul' || tgt.type === 'relay') amt *= 0.45;
    const pw = kind !== 'echo' && kind !== 'grav' && kind !== 'rock' ? src?.power1 : null; if (tgt.fx.beacon > 0) amt *= 1.15; if (src?.fx?.weak > 0) amt *= 0.75; if (tgt.fx.wall > 0) amt *= 0.2; if (pw === 'crit' && Math.random() < 1 / 6) { amt *= 3; this.fx.ring(tgt.pos, src.tint, tgt.r * 1.6, 0.35); } if (pw === 'reap' && tgt.hull < tgt.hullMax * 0.4) amt *= 2; if (tgt.fx.blind > 0) amt *= 1.4; if (pw === 'vain' && tgt.target === src) amt *= 1.33; if (pw === 'debt') amt *= 2 - src.hull / src.hullMax; if (pw === 'toll' && (src.tolls = (src.tolls || 0) + 1) % 8 === 0) { amt *= 5; this.fx.ring(tgt.pos, src.tint, tgt.r * 3, 0.7); this.fx.part(tgt.pos, V(), src.tint, tgt.r * 5, 0.4, { k: STAR }); if (src.isPlayer) audio.play('toll', 0.8); } if (pw === 'ramp') { src.fury = src.furyOn === tgt ? Math.min(0.6, (src.fury || 0) + 0.04) : 0; src.furyOn = tgt; amt *= 1 + src.fury; }
    const f = tgt.facing(from), nova = kind === 'nova', sh = tgt.sh[f], dir = tgt.local(from).normalize(); let hull = amt * 0.08; if (sh > 0 && pw === 'pierce') hull += amt * 0.33;
    if (sh > 0) { const k = (nova ? 0.4 : 1) * (pw === 'shatter' ? 1.6 : 1), abs = amt * 0.92 * k; if (abs > sh) { tgt.sh[f] = 0; hull += (abs - sh) / k; if (tgt.isPlayer) this.hooks.say && this.hooks.warn?.(['Fore', 'Starboard', 'Aft', 'Port'][f] + ' shield down'); } else tgt.sh[f] = sh - abs; if (!quiet) tgt.shell.hit(dir); }
    else hull = amt * (nova ? 1.25 : 1);
    tgt.hull -= hull; tgt.lastHit = 0; const p = tgt.world(dir.multiply(tgt.ext).multiplyScalar(0.6));
    const vol = clamp(1 - p.distanceTo(this.player.pos) / 1800, 0, 1);
    if (!quiet) { if (sh > 0) audio.play('shield', vol * 0.8); else { if (amt > 14 && tgt.r > 20 && Math.random() < 0.5) { tgt.wounds.push({ p: tgt.local(p), n: 0 }); if (tgt.wounds.length > 7) tgt.wounds.shift(); } audio.play('hull', vol * 0.7); } if (vol > 0) this.fx.impact(p, t1.subVectors(p, tgt.pos).normalize().clone(), src?.tint || EMBER, clamp(amt / 90, 0.05, 1), sh > 0); }
    if (src?.isPlayer) { this.dealt += amt; if (!quiet) this.hooks.number?.(p, amt, sh > 0 ? 'sh' : 'hu', tgt); }
    if (src?.def.drain && tgt.energy !== undefined) { tgt.energy = Math.max(0, tgt.energy - src.def.drain); if (Math.random() < 0.5) this.fx.part(p, t2.subVectors(src.pos, p).multiplyScalar(1.8).clone(), src.tint, 10, 0.5); }
    if (src?.def.thief && tgt.isPlayer && this.pay > 0) { const k = Math.min(3, this.pay); this.pay -= k; if (!src.loot) this.hooks.say?.('Rhee, operations', `That ${src.def.name} is stripping our salvage! Break it open and we get it all back.`); src.loot = (src.loot || 0) + k; }
    if (tgt.isPlayer) this.taken = (this.taken || 0) + hull + (amt - hull > 0 ? (amt - hull) * 0.4 : 0);
    if (tgt.isPlayer && !quiet) { this.fx.shake = Math.min(1, this.fx.shake + amt / 300); this.hooks.hurt?.(f, amt / tgt.hullMax); }
    if (src && !tgt.isPlayer && this.hostile(tgt, src) && Math.random() < 0.15) tgt.target = src;
    if (pw && !this.sealed(tgt)) this.effect(src, tgt, amt, pw);
    if (tgt.hull <= 0) this.kill(tgt, src);
  }
  // What each fleet ship's guns do beyond plain damage.
  effect(src, tgt, amt, pw) {
    const near = (r, n) => this.ships.filter(o => o !== tgt && this.hostile(src, o) && o.pos.distanceTo(tgt.pos) < r + o.r).slice(0, n), big = tgt.type === 'throne';
    if (pw === 'siphon') { const i = src.sh.indexOf(Math.min(...src.sh)); src.sh[i] = Math.min(src.shMax, src.sh[i] + amt * 0.2); if (Math.random() < 0.4) this.fx.part(tgt.pos, t2.subVectors(src.pos, tgt.pos).multiplyScalar(1.6).clone(), src.tint, 16, 0.6); }
    else if (pw === 'static' && Math.random() < 0.14 && !big) { tgt.fx.stun = 1.6; this.fx.ring(tgt.pos, src.tint, tgt.r * 2, 0.4); }
    else if (pw === 'burn') { tgt.fx.burn = 4; tgt.burnBy = src; tgt.burnFor = Math.min(26, 6 + amt * 0.16); }
    else if (pw === 'frost' && !big) tgt.fx.frost = 3;
    else if (pw === 'beacon') tgt.fx.beacon = 5;
    else if (pw === 'blast') for (const o of near(170, 4)) { this.hit(o, amt * 0.3, tgt.pos, 'echo', src); this.fx.part(o.pos, V(), src.tint, 40, 0.3); }
    else if (pw === 'arc') for (const o of near(420, 1)) { const a = tgt.pos.clone(); this.fx.beam(() => a, () => o.pos, src.tint, 4, 0.22); this.hit(o, amt * 0.4, tgt.pos, 'echo', src); }
    else if (pw === 'echo2') { const f = src.pos.clone(); this.later(1, () => { if (!tgt.dead && !src.dead) { this.hit(tgt, amt * 0.33, f, 'echo', src); this.fx.part(tgt.pos, V(), src.tint, tgt.r * 0.9, 0.3, { a: 0.6 }); } }); }
    else if (pw === 'quick' && src.isPlayer) { src.novaCd -= 0.22; for (const k in src.cd) if (src.cd[k] > 0) src.cd[k] -= 0.12; }
    else if (pw === 'ward') { for (const o of this.ships) if (o.side === src.side && !o.dead && !o.place && o.pos.distanceTo(src.pos) < 900) { const i = o.sh.indexOf(Math.min(...o.sh)); o.sh[i] = Math.min(o.shMax, o.sh[i] + amt * 0.13); } }
    else if (pw === 'pull' && !big && tgt.def.speed) { (tgt.push ||= V()).addScaledVector(t2.subVectors(src.pos, tgt.pos).normalize(), Math.min(60, amt * 0.9)); if (tgt.push.length() > 170) tgt.push.setLength(170); }
    else if (pw === 'weaken') tgt.fx.weak = 4;
    else if (pw === 'slip') src.slip = Math.min(1, (src.slip || 0) + 0.09);
    else if (pw === 'venom') { tgt.venom = tgt.fx.venom > 0 ? Math.min(10, (tgt.venom || 0) + 1) : 1; tgt.fx.venom = 5; tgt.venomBy = src; }
    else if (pw === 'numb' && !big) tgt.fx.numb = 4;
    else if (pw === 'kindle') { const lit = o => { o.fx.burn = 4; o.burnBy = src; o.burnFor = Math.min(24, 6 + amt * 0.15); }; lit(tgt); if (Math.random() < 0.2) for (const o of near(360, 1)) { lit(o); const a = tgt.pos.clone(); for (let k = 0; k < 7; k++) this.fx.part(a.clone().lerp(o.pos, k / 7), V(rnd(8), rnd(8), rnd(8)), src.tint, 13, 0.6, { k: FLAME, grow: 8 }); } }
    else if (pw === 'heads' && Math.random() < 1 / 3) { const l = V(src.ext.x * 0.8, rnd(0.6) * src.ext.y, rnd(0.8) * src.ext.z); this.later(0.12, () => { if (tgt.dead || src.dead) return; this.fx.beam(() => src.world(l), () => tgt.pos, src.tint, 6, 0.3); this.hit(tgt, amt * 0.9, src.pos, 'echo', src); }); }
    else if (pw === 'dread' && !big && tgt.hull < tgt.hullMax * 0.5 && Math.random() < 0.18) { tgt.fx.stun = 1.6; this.fx.part(tgt.pos, V(), src.tint, tgt.r * 2.4, 0.4, { a: 0.4 }); }
    else if (pw === 'dazzle') tgt.fx.dazzle = 3;
    else if (pw === 'rust') tgt.fx.rust = 4;
    else if (pw === 'tempo') src.tempo = Math.min(1, (src.tempo || 0) + 0.07);
    else if (pw === 'glean') src.energy = Math.min(100, src.energy + 1.6);
    else if (pw === 'mend') src.hull = Math.min(src.hullMax, src.hull + amt * 0.1);
  }
  kill(s, src) {
    if (s.dead) return;
    if (s.fx.rebirth > 0) { s.fx.rebirth = 0; s.reborn = false; s.hull = s.hullMax * 0.6; s.sh = s.sh.map(() => s.shMax); s.fx.surge = 3; for (const k of ['burn', 'venom', 'frost']) s.fx[k] = 0; this.fx.explode(s.pos, s.r * 1.3, s.tint, true); this.fx.ring(s.pos, GOLD, 520, 1.2, true); audio.play('bigboom'); audio.play('arrive'); this.fx.shake = 1; if (s.isPlayer) this.hooks.warn?.('Reborn'); for (const o of [...this.ships]) if (this.hostile(s, o) && o.pos.distanceTo(s.pos) < 500 + o.r) this.hit(o, 640 * s.mod.dmg, s.pos, 'blast', s); return; }
    s.dead = true; s.hull = 0; const big = s.r > 110 || s.type === 'throne', c = s.tint, vol = clamp(1.1 - s.pos.distanceTo(this.player.pos) / 2500, 0, 1);
    const slow = s.r > 26 && s.def.speed && !s.decoy && s.type !== 'throne'; if (!slow) this.blast(s, big, vol); else audio.play('boom', vol * 0.6);
    if (s.type === 'throne') { for (let i = 1; i < 9; i++) this.later(i * 0.35, () => { this.fx.explode(s.pos.clone().add(V(rnd(160), rnd(80), rnd(160))), 50, i % 2 ? GOLD : EMBER); audio.play('boom', 0.9); }); this.sweep = null; for (const a of this.ships) if (a.type === 'anchor' && !a.dead) this.kill(a); }
    if (src?.power1 === 'volatile') { const at = s.pos.clone(), c2 = src.tint; this.later(0.12, () => { this.fx.explode(at, 34 + s.r * 0.4, c2); for (const o of this.ships) if (o.side !== src.side && !o.dead && !o.def.inert && o.pos.distanceTo(at) < 300 + o.r) this.hit(o, 210 + s.r, at, 'echo', src); }); }
    if (s.side === 'foe') { const pay = Math.round((s.called ? 0.5 : 1) * (s.def.pay || 0) * (0.7 + 0.3 * this.diff) * (src?.power1 === 'glean' ? 1.34 : 1)) + (s.loot || 0); this.pay += pay; this.kills++; this.hooks.slain?.(s, pay, src); if (this.free) this.hooks.kill?.(s); }
    for (const o of this.ships) if (o !== s && !o.dead && o.pos.distanceTo(s.pos) < s.r * 1.8 && s.r > 40 && o.side !== s.side) this.hit(o, s.def.hull * 0.08, s.pos, 'blast');
    if (slow) this.breakUp(s, big); else if (s.isPlayer) s.obj.visible = false; else this.remove(s);
    if (this.player.target === s) { this.player.target = null; this.cycle(); }
  }
  blast(s, big, vol) { if (s.side === 'foe' && s.r > 52) this.hooks.big?.(s); this.fx.explode(s.pos, s.r * (big ? 0.8 : 1), s.tint, big, s.vel.clone().multiplyScalar(0.3)); audio.play(big ? 'bigboom' : 'boom', vol); if (vol > 0.4) this.fx.shake = Math.min(1, this.fx.shake + s.r / 130); }
  // Larger ships go in stages: fires run along the hull while it rolls, then the core lets go.
  breakUp(s, big) {
    this.hooks.gone?.(s); for (const t of s.trails) this.fx.untrail(t); s.trails = []; for (const q of s.plumes) q.visible = false; s.shell.visible = false; const last = big ? 3.4 : Math.min(2, 0.55 + s.r / 90);
    (this.wrecks ||= []).push({ s, t: 0, last, big, pop: 0, roll: rnd(0.9), turn: rnd(0.4) });
  }
  wreckTick(dt) {
    if (!this.wrecks?.length) return; for (const W of this.wrecks) {
      const s = W.s; W.t += dt; W.pop -= dt; s.vel.multiplyScalar(Math.exp(-dt * 0.5)); s.pos.addScaledVector(s.vel, dt); s.roll += W.roll * dt * (0.4 + W.t); s.yaw += W.turn * dt; s.sync(dt);
      if (W.pop <= 0) { W.pop = 0.07 + Math.random() * 0.13; const q = s.world(V(rnd(0.85), rnd(0.6), rnd(0.8)).multiply(s.ext)), r = s.r * (0.16 + Math.random() * 0.2), o = t1.subVectors(q, s.pos).normalize().clone(); this.fx.boom(q, r * 4, s.tint, 0.8, s.vel); this.fx.part(q, V(), s.tint, r * 5, 0.16, { k: FLASH }); this.fx.spray(q, o, FIRE, 14, 110, 1.8, 0.9, 0.5); if (Math.random() < 0.4) audio.play('boom', 0.3 * clamp(1 - q.distanceTo(this.player.pos) / 1500, 0, 1)); }
      if (Math.random() < dt * 30) { const q = s.world(V(rnd(0.8), rnd(0.6), rnd(0.7)).multiply(s.ext)); this.fx.part(q, s.vel.clone().multiplyScalar(0.4), FIRE, s.r * 0.16, 0.7, { k: FLAME, grow: s.r * 0.2 }); this.fx.part(q, s.vel.clone().multiplyScalar(0.3), SOOT, s.r * 0.18, 2.2, { k: SMOKE, grow: s.r * 0.5, a: 0.5 }); }
      if (W.t >= W.last) { W.done = true; this.blast(s, W.big, clamp(1.1 - s.pos.distanceTo(this.player.pos) / 2500, 0, 1)); if (s.isPlayer) s.obj.visible = false; else { this.scene.remove(s.obj); s.shell.material.dispose(); } }
    } this.wrecks = this.wrecks.filter(W => !W.done);
  }
  dropWrecks() { for (const W of this.wrecks || []) if (!W.s.isPlayer) { this.scene.remove(W.s.obj); W.s.shell.material.dispose(); } this.wrecks = []; }
  later(t, f) { (this.queue ||= []).push({ t: this.t + t, f }); }

  // ---- weapons ----------------------------------------------------------------------------------
  fire(s, i, tgt) {
    const w = s.def.weapons[i]; let dmg = w.dmg * s.mod.dmg * s.lvl('guns') * (0.55 + 0.45 * s.energy / 100); if (s.fx.overburn > 0) dmg *= 1.8; if (s.fx.ambush > 0) dmg *= 3;
    const d = s.pos.distanceTo(tgt.pos), vol = clamp(1 - s.pos.distanceTo(this.player.pos) / 1600, 0, 1), col = s.tint, l = s.muzzle(tgt); if (i % 2) l.z *= 0.8;
    if (s.fx.ghost > 0) { s.fx.ghost = 0; s.fx.ambush = 4; }
    if ((s.fx.dazzle > 0 && Math.random() < 0.34) || (tgt.slip > 0 && Math.random() < 0.3 * tgt.slip)) { const p = s.world(l), at = tgt.pos.clone().add(V(rnd(1), rnd(0.7), rnd(1)).normalize().multiplyScalar(tgt.r * 1.6 + 30)); at.addScaledVector(t1.subVectors(at, p).normalize(), 240); if (w.kind === 'lance') this.fx.beam(() => s.world(l), at, col, 5, 0.3); else this.fx.part(p, t1.subVectors(at, p).normalize().multiplyScalar(900).clone(), col, 5, 0.5, { k: SPARK }); return; }
    if (w.kind === 'lance') {
      dmg *= clamp(1.15 - d / w.range * 0.55, 0.5, 1.1) * (0.9 + Math.random() * 0.2); const o = V(rnd(1), rnd(0.6), rnd(1)).multiply(tgt.ext).multiplyScalar(0.35), wd = s.side === 'foe' ? 7 : 6; let last = tgt.pos.clone();
      this.fx.beam(() => s.world(l), () => tgt.dead ? last : last.copy(tgt.world(o)), col, wd * (s.fx.overburn > 0 ? 1.6 : 1), 0.42); this.fx.part(s.world(l), V(), col, 30, 0.3); this.fx.part(s.world(l), V(), col, 24, 0.2, { k: FLASH }); this.hit(tgt, dmg, s.pos, 'lance', s); audio.play(s.side === 'foe' ? 'ember' : 'lance', vol * (s.isPlayer ? 1 : 0.5)); s.energy = Math.max(0, s.energy - (s.isPlayer ? 3.2 : 0));
    } else if (w.kind === 'cannon') { const p = s.world(l); this.fx.part(p, s.vel, col, 17, 0.09, { k: FLASH }); this.shots.push({ kind: 'cannon', p, dir: s.fwd, tgt, src: s, dmg, sp: 1050, life: 1.6, col }); audio.play('cannon', vol * (s.isPlayer ? 0.9 : 0.35)); s.energy = Math.max(0, s.energy - (s.isPlayer ? 1.5 : 0)); }
    else this.nova(s, tgt, dmg, vol);
  }
  nova(s, tgt, dmg, vol = 1, spread) {
    const p = s.world(V(s.ext.x * 0.9, -s.ext.y * 0.2, 0)), dir = s.fwd; if (spread) { dir.applyAxisAngle(V(0, 1, 0), spread * 0.35); dir.y += rnd(0.25); dir.normalize(); }
    this.shots.push({ kind: 'nova', p, dir, tgt, src: s, dmg, sp: s.side === 'foe' ? 210 : 340, life: 9, col: s.tint, turn: s.side === 'foe' ? 0.9 : 2.6 }); audio.play('nova', vol * (s.isPlayer ? 1 : 0.6)); this.fx.part(p, V(), s.tint, 40, 0.25, { a: 0.7 }); this.fx.part(p, V(), s.tint, 56, 0.2, { k: FLASH }); this.fx.spray(p, dir, s.tint, 14, 130, 2, 0.6, 0.5);
  }
  playerNova() { const s = this.player, i = s.def.weapons.findIndex(w => w.kind === 'nova'); if (this.state !== 'play' || s.novaCd > 0) return false; if (!s.target) this.cycle(); if (!s.target || !s.bears(s.def.weapons[i], s.target)) { this.hooks.warn?.(s.target ? 'Bring the target ahead to fire Novas' : 'No target'); s.novaCd = Math.max(s.novaCd, 0.4); return false; } this.fire(s, i, s.target); s.novaCd = s.def.weapons[i].cd; return true; }
  novaReady() { const s = this.player, w = s.def.weapons.find(w => w.kind === 'nova'); return s.novaCd <= 0 && s.target && s.bears(w, s.target); }

  shotsTick(dt) {
    for (const q of this.shots) {
      q.life -= dt; const alive = q.tgt && !q.tgt.dead && !(q.tgt.fx.ghost > 0);
      if (alive) { t2.subVectors(q.tgt.pos, q.p); const d = t2.length(); t2.divideScalar(d || 1); if (q.kind === 'cannon') q.dir.copy(t2); else { const k = clamp(q.turn * dt * (1 + Math.max(0, 300 - d) / 150), 0, 1); q.dir.lerp(t2, k).normalize(); }
        if (d < q.tgt.r * 0.55 + q.sp * dt) { this.hit(q.tgt, q.dmg, q.src.dead ? q.p : q.kind === 'nova' ? q.p : q.src.pos, q.kind, q.src); if (q.kind === 'nova') { this.fx.explode(q.p, 15, q.col); audio.play('boom', 0.45 * clamp(1 - q.p.distanceTo(this.player.pos) / 1600, 0, 1)); } q.life = 0; continue; } }
      q.p.addScaledVector(q.dir, q.sp * dt);
      if (q.kind === 'cannon') { this.fx.part(q.p, t2.copy(q.dir).multiplyScalar(q.sp), q.col, 5.5, 0.05, { k: SPARK }); this.fx.part(q.p, V(), q.col, 9, 0.05, { a: 0.7 }); }
      else { const a = this.t * 0.9 + q.life; this.fx.part(q.p, V(), q.col, 44, 0.05, { k: STAR, rot: a }); this.fx.part(q.p, V(), q.col, 30, 0.05, { k: STAR, rot: -a * 1.7 }); this.fx.part(q.p, V(), q.col, 30, 0.05); for (let k = 0; k < 2; k++) this.fx.part(t1.copy(q.p).addScaledVector(q.dir, -k * q.sp * dt / 2), V(rnd(7), rnd(7), rnd(7)), q.col, 9, 0.75, { k: FLAME, grow: 12, a: 0.75 }); if (Math.random() < 0.5) this.fx.part(q.p, V(rnd(26), rnd(26), rnd(26)).addScaledVector(q.dir, q.sp * 0.3), q.col, 1.4, 0.7, { k: SPARK }); }
    }
    this.shots = this.shots.filter(q => q.life > 0);
  }

  // ---- player commands --------------------------------------------------------------------------
  cycle(dir = 1) { const p = this.player, rank = s => s.pos.distanceTo(p.pos) + (this.sealed(s) ? 9000 : 0), f = this.foes().filter(s => !this.free || s.pos.distanceTo(p.pos) < 1650 || s.type === 'throne').sort((a, b) => rank(a) - rank(b)); if (!f.length) { p.target = null; return; } const i = f.indexOf(p.target); p.target = f[(i + dir + f.length) % f.length]; }
  setPower(k) { const p = this.player; p.focus = k; for (const q in p.power) p.power[q] = k === 'even' ? 50 : q === k ? 95 : 35; audio.play('click'); }
  use(i) {
    const s = this.player, id = this.slots[i], sig = !ABILITIES[id], def = ABILITIES[id] || SIGNATURES[id]; if (!def || this.state !== 'play' || s.cd[id] > 0) return false;
    if (['spread', 'snare', 'lock', 'blink', 'starfall', 'align', 'swallow', 'verdict', 'coil', 'sting'].includes(id) && !s.target) { this.cycle(); if (!s.target) { this.hooks.warn?.('No target'); return false; } }
    s.cd[id] = def.cd * s.mod.cd * (1.3 - s.power.crew * 0.006); audio.play('ability'); const crew = 0.8 + s.power.crew * 0.004;
    if (id === 'overburn') s.fx.overburn = 8;
    else if (id === 'spread') for (let k = 0; k < 5; k++) this.later(k * 0.12, () => !s.dead && this.nova(s, s.target, 150 * s.mod.dmg * s.lvl('guns'), 0.8, k - 2));
    else if (id === 'surge') { s.sh = s.sh.map(v => Math.min(s.shMax, v + s.shMax * 0.55 * crew)); s.fx.surge = 4; }
    else if (id === 'crews') s.fx.crews = 8;
    else if (id === 'kick') s.fx.kick = 6;
    else if (id === 'snare') { this.wells.push({ p: s.target.pos.clone(), t: 8, r: 380, dmg: 22 * s.mod.dmg * crew }); this.fx.ring(s.target.pos, BLUE, 380, 1, true); }
    else if (id === 'ghost') { s.fx.ghost = 8; for (const o of this.ships) if (o.target === s) o.target = null; }
    else if (id === 'barrage') s.fx.barrage = 6;
    else if (id === 'aegis') { for (const o of this.ships) if (o.side === 'ally' && !o.dead) o.fx.aegis = 8; this.fx.ring(s.pos, BLUE, 700, 1.4, true); }
    else if (id === 'wing') for (let k = 0; k < 4; k++) { const d = this.add('dart', 'ally', s.world(V(-30, -10, (k - 1.5) * 16)), s.yaw); d.throttle = 1; d.speed = 120; d.mod.dmg = s.mod.dmg; d.ttl = 45; }
    else if (id === 'lock') { s.target.fx.marked = 10; const o = s.target; for (let k = 0; k < 9; k++) this.later(k * 1.1, () => !o.dead && this.fx.ring(o.pos, GOLD, o.r * 2, 0.6)); }
    else if (id === 'tide') { this.fx.ring(s.pos, TEAL, 850, 1.2, true); this.fx.ring(s.pos, BLUE, 600, 0.9, true); audio.play('arrive'); for (const o of this.foes()) { const d = o.pos.distanceTo(s.pos); if (d < 800 && o.def.speed && o.type !== 'throne') { (o.push ||= V()).subVectors(o.pos, s.pos).normalize().multiplyScalar(520 * (1.2 - d / 1000)); this.hit(o, 190 * s.mod.dmg * crew, s.pos, 'grav', s); } } }
    else if (id === 'storm') { const l = this.foes().filter(o => o.pos.distanceTo(s.pos) < 1500); for (let k = 0; k < 18; k++) this.later(k * 0.09, () => { const live = l.filter(o => !o.dead); if (s.dead || !live.length) return; const o = live[k % live.length], a = k * 1.1, p = s.pos.clone().add(V(Math.cos(a) * s.r * 0.5, 6, Math.sin(a) * s.r * 0.5)); this.shots.push({ kind: 'nova', p, dir: V(Math.cos(a), 0.5, Math.sin(a)).normalize(), tgt: o, src: s, dmg: 62 * s.mod.dmg * s.lvl('guns'), sp: 420, life: 5, col: s.tint, turn: 4.5 }); audio.play('cannon', 0.8); }); }
    else if (id === 'rewind') { const b = s.past?.[0]; if (b) { s.hull = Math.max(s.hull, b.hull); s.sh = s.sh.map((v, i) => Math.max(v, b.sh[i])); } this.fx.ring(s.pos, GOLD, 260, 1, false); this.fx.ring(s.pos, GOLD, 180, 0.7, true); for (let i = 0; i < 40; i++) { const a = i * 0.5, o = V(Math.cos(a) * s.r * 2, (i - 20) * 2, Math.sin(a) * s.r * 2); this.fx.part(o.clone().add(s.pos), V(-o.z, 0, o.x).multiplyScalar(1.4), GOLD, 9, 0.9); } }
    else if (id === 'sling') { const f = s.fwd, from = s.pos.clone(); (s.push ||= V()).copy(f).multiplyScalar(1700); this.fx.shake = 0.6; audio.play('leap'); this.fx.ring(s.pos, s.tint, 160, 0.6, false); for (const o of this.foes()) { const k = t1.subVectors(o.pos, from).dot(f); if (k > -40 && k < 900 && t1.addScaledVector(f, -k).length() < o.r + 110) this.later(Math.max(0.02, k / 1900), () => { if (!o.dead) { this.hit(o, 330 * s.mod.dmg * s.lvl('guns'), from, 'blast', s); this.fx.explode(o.pos, 16, s.tint); } }); } }
    else if (id === 'starfall') { const o = s.target, at = o.pos.clone(); for (let k = 0; k < 14; k++) this.later(0.25 + k * 0.17, () => { const c = (o.dead ? at : at.copy(o.pos)).clone().add(V(rnd(150), rnd(60), rnd(150))), top = c.clone().add(V(rnd(200), 900, rnd(200))); this.fx.beam(top, c, s.tint, 14, 0.22); this.fx.explode(c, 26, s.tint); audio.play('boom', 0.6); for (const e of this.foes()) if (e.pos.distanceTo(c) < 130 + e.r) this.hit(e, 82 * s.mod.dmg * crew, c, 'blast', s); }); }
    else if (id === 'second') { this.fx.ring(s.pos, s.tint, 900, 1.4, true); for (const o of this.ships) if (o.side === 'ally' && !o.dead && !o.place && o.pos.distanceTo(s.pos) < 950) { o.fx.crews = 10; this.fx.burst(o.pos, s.tint, 12, 40, 8, 1, { drag: 1 }); } for (const k in s.cd) if (k !== 'second') s.cd[k] *= 0.45; }
    else if (id === 'paper') { s.fx.paper = 14; for (let k = 0; k < 3; k++) { const a = (k - 1) * 0.8, d = this.add(s.type, 'ally', s.pos.clone().addScaledVector(s.fwd.applyAxisAngle(V(0, 1, 0), a), 160 + s.r), s.yaw + a); d.def = { ...d.def, weapons: [], style: 'chaser' }; d.power1 = null; d.hullMax = d.hull = 650; d.ttl = 14; d.throttle = 1; d.speed = 200; d.decoy = true; this.fx.ring(d.pos, s.tint, 120, 0.6); } for (const o of this.foes()) if (o.type !== 'throne') { o.target = null; o.think = 0; } }
    else if (id === 'bulwark') { this.fx.ring(s.pos, s.tint, 900, 1.3, true); for (const o of this.ships) if (o.side === 'ally' && !o.dead && o.pos.distanceTo(s.pos) < 950) o.fx.wall = 7; }
    else if (id === 'skim') { for (let k = 0; k < 3; k++) this.later(0.02 + k * 0.3, () => { if (s.dead) return; const at = s.pos.clone(); this.fx.explode(at, 24, s.tint); audio.play('boom', 0.5); audio.play('leap', 0.5); for (const o of this.foes()) if (o.pos.distanceTo(at) < 200 + o.r) this.hit(o, 240 * s.mod.dmg * crew, at, 'blast', s); s.pos.addScaledVector(s.fwd, 290); for (const t of s.trails) t.reset(); s.sync(0); this.fx.ring(s.pos, s.tint, s.r * 4, 0.4); this.fx.wave(s.pos, 110, 0.5, 0.7); this.fx.burst(s.pos, s.tint, 14, 120, 1.6, 0.6, { k: SPARK, drag: 1 }); }); }
    else if (id === 'verdict') { const o = s.target, a = s.hull / s.hullMax, b = o.hull / o.hullMax; if (b <= a + 0.04) { s.cd[id] = 1; this.hooks.warn?.('They are already worse off than you'); return false; } const k = o.r > 110 ? 0.4 : 1, na = a + (b - a) * k, nb = b - (b - a) * k; s.hull = na * s.hullMax; o.hull = Math.max(1, nb * o.hullMax); const i = s.sh.reduce((x, y) => x + y) / 4 / s.shMax, j = o.sh.reduce((x, y) => x + y) / 4 / (o.shMax || 1); if (j > i) { s.sh = s.sh.map(() => s.shMax * j); o.sh = o.sh.map(() => o.shMax * i); } audio.play('toll', 1); for (const [c, w] of [[s.tint, 16], [NOVA, 6]]) this.fx.beam(() => s.pos, () => o.pos, c, w, 0.9); for (const q of [s, o]) { this.fx.ring(q.pos, s.tint, q.r * 3, 0.9); this.fx.part(q.pos, V(), s.tint, q.r * 5, 0.5, { k: STAR }); } }
    else if (id === 'coil') { if (s.target.pos.distanceTo(s.pos) > 1000) { s.cd[id] = 1; this.hooks.warn?.('Too far away'); return false; } s.fx.coil = 6; s.coilOn = s.target; s.coilT = 0; this.fx.ring(s.target.pos, s.tint, s.target.r * 3, 0.6); }
    else if (id === 'sting') { const o = s.target; if (o.pos.distanceTo(s.pos) > 1100) { s.cd[id] = 1; this.hooks.warn?.('Too far away'); return false; } const tip = () => s.world(V(s.ext.x * 0.1, s.ext.y * 0.95, 0)), top = o.pos.clone().add(V(0, 260 + o.r, 0)); audio.play('charge', 0.5); this.fx.beam(tip, () => top, s.tint, 9, 0.34); this.fx.part(top, V(), s.tint, 90, 0.4, { k: STAR }); this.later(0.3, () => { if (o.dead) return; this.fx.beam(() => top, () => o.pos, s.tint, 34, 0.5); this.fx.beam(() => top, () => o.pos, NOVA, 12, 0.5); this.fx.explode(o.pos, 34, s.tint); this.fx.wave(o.pos, 200, 0.7, 1); this.fx.shake = Math.max(this.fx.shake, 0.6); audio.play('mega'); o.fx.stun = o.type === 'throne' ? 2.5 : 8; this.hit(o, 880 * s.mod.dmg * crew, top, 'blast', s); }); }
    else if (id === 'display') { s.fx.display = 5; s.eyeT = 0; audio.play('arrive'); this.fx.ring(s.pos, s.tint, s.r * 4, 0.9); }
    else if (id === 'rebirth') { s.fx.rebirth = 25; s.reborn = true; this.fx.ring(s.pos, s.tint, s.r * 5, 1); this.fx.burst(s.pos, s.tint, 30, 70, 12, 1, { k: FLAME, grow: 14, drag: 1.5 }); }
    else if (id === 'manyheads') { const l = this.foes().filter(o => o.pos.distanceTo(s.pos) < 1700 && !this.sealed(o)).sort((a, b) => a.pos.distanceTo(s.pos) - b.pos.distanceTo(s.pos)); if (!l.length) { s.cd[id] = 1; this.hooks.warn?.('No target'); return false; } s.hull = Math.min(s.hullMax, s.hull + s.hullMax * 0.18 * crew); for (let k = 0; k < 5; k++) this.later(k * 0.11, () => { const live = l.filter(o => !o.dead); if (s.dead || !live.length) return; this.nova(s, live[k % live.length], 195 * s.mod.dmg * s.lvl('guns'), 0.8, k - 2); }); }
    else if (id === 'breath') { s.fx.breath = 4; s.brT = 0; audio.play('mega'); audio.play('charge', 0.6); }
    else if (id === 'noon') { s.fx.noon = 5; audio.play('toll', 1); this.fx.ring(s.pos, GOLD, 1050, 1.4, true); this.fx.wave(s.pos, 900, 1.2, 1); for (const o of this.foes()) if (o.pos.distanceTo(s.pos) < 1100 && !['throne', 'anchor'].includes(o.type)) { o.fx.hold = o.fx.stun = 5; const c = o.pos.clone(); this.fx.beam(c.clone().add(V(60, 900, 40)), c, GOLD, 26 + o.r * 0.6, 0.7); this.fx.part(c, V(), GOLD, o.r * 5, 0.6, { k: STAR }); } }
    else if (id === 'sundogs') { s.fx.dogs = 14; s.dogT = 0; this.fx.ring(s.pos, s.tint, s.r * 5, 0.8); }
    else if (id === 'totality') { s.fx.total = 8; audio.play('charge', 0.5); this.fx.ring(s.pos, s.tint, 1000, 1.6, true); this.fx.wave(s.pos, 800, 1.4, 1); for (const o of this.foes()) if (o.pos.distanceTo(s.pos) < 1500 && o.type !== 'throne') { o.fx.blind = 8; o.target = null; } }
    else if (id === 'align') { const o = s.target, a = () => s.world(V(s.ext.x, 0, 0)), dir = o.pos.clone().sub(s.pos).normalize(), from = s.pos.clone(), b = () => from.clone().addScaledVector(dir, 1900); audio.play('mega'); this.fx.shake = 0.8; for (const [w, t, c] of [[60, 0.7, s.tint], [26, 0.7, NOVA], [110, 0.35, s.tint]]) this.fx.beam(a, b, c, w, t); for (let k = 0; k < 3; k++) { const c = from.clone().addScaledVector(dir, 220 + k * 420); this.later(k * 0.07, () => { this.fx.ring(c, s.tint, 150 - k * 20, 0.8); this.fx.wave(c, 160, 0.7, 0.8); }); }
      for (const e of this.foes()) { const k = t1.subVectors(e.pos, from).dot(dir); if (k > 0 && k < 1900 && t1.addScaledVector(dir, -k).length() < 55 + e.r) this.later(0.05 + k / 6000, () => { if (e.dead) return; this.fx.explode(e.pos, 20, s.tint); this.hit(e, 760 * s.mod.dmg * s.lvl('guns'), from, 'lance', s); }); } }
    else if (id === 'curtain') { s.fx.curtain = 10; s.curT = 0; this.fx.aurora(() => s.pos, 430, 10, s.tint); audio.play('arrive'); }
    else if (id === 'swallow') { const o = s.target, small = (o.r < 60 && o.hull < 1100 && o.def.speed) || (o.hull < o.hullMax * 0.3 && o.r < 130 && o.type !== 'throne'); if (o.pos.distanceTo(s.pos) > 800) { s.cd[id] = 1.5; this.hooks.warn?.('Too far away to bite'); return false; } audio.play('charge', 0.7); for (let k = 0; k < 16; k++) this.later(k * 0.05, () => { if (o.dead || s.dead) return; const m = s.world(V(s.ext.x * 1.15, 0, 0)); if (small) { o.pos.lerp(m, 0.16); o.fx.stun = 0.5; } const q = o.pos.clone().add(V(rnd(o.r), rnd(o.r), rnd(o.r))); this.fx.part(q, t1.subVectors(m, q).multiplyScalar(1.8).clone(), s.tint, 5, 0.5, { k: SPARK }); this.fx.part(q, t1.subVectors(m, q).multiplyScalar(1.6).clone(), s.tint, 16, 0.5, { a: 0.6 }); });
      this.later(0.82, () => { if (s.dead || o.dead) return; const m = s.world(V(s.ext.x, 0, 0)); this.fx.ring(m, s.tint, 130, 0.5); this.fx.shake = Math.max(this.fx.shake, 0.5); audio.play('hull', 1); if (small) { o.pos.copy(m); s.hull = Math.min(s.hullMax, s.hull + s.hullMax * 0.22); this.hooks.warn?.(`${o.name || o.def.name} swallowed`); o.sh = [0, 0, 0, 0]; this.hit(o, 9e5, s.pos, 'blast', s); } else { s.hull = Math.min(s.hullMax, s.hull + s.hullMax * 0.1); this.fx.explode(o.pos, 22, s.tint); this.hit(o, 560 * s.mod.dmg * crew, s.pos, 'blast', s); } }); }
    else if (id === 'mend') { this.fx.ring(s.pos, GOLD, 900, 1.4, true); for (const o of this.ships) if (o.side === 'ally' && !o.dead && o.pos.distanceTo(s.pos) < 950) { o.hull = Math.min(o.hullMax, o.hull + o.hullMax * 0.32 * crew); o.sh = o.sh.map(v => Math.min(o.shMax, v + o.shMax * 0.4)); this.fx.burst(o.pos, GOLD, 14, 40, 9, 1, { drag: 1 }); } }
    else if (id === 'blink') { const o = s.target; this.fx.burst(s.pos, BLUE, 26, 90, 14, 0.7, { drag: 2 }); this.fx.ring(s.pos, BLUE, s.r * 3, 0.6); s.pos.copy(o.pos).addScaledVector(o.fwd, -(o.r + s.r + 170)); const f = o.pos.clone().sub(s.pos).normalize(); s.yaw = Math.atan2(-f.z, f.x); s.pitch = clamp(Math.asin(f.y), -0.8, 0.8); for (const t of s.trails) t.reset(); s.sync(0); s.fx.ambush = 4; this.fx.ring(s.pos, BLUE, s.r * 4, 0.7); }
    else if (id === 'muster') ['cruiser', 'frigate'].forEach((t, k) => { const d = this.add(t, 'ally', s.world(V(-260, 20, k ? 190 : -190)), s.yaw); d.def = { ...d.def, style: k ? 'chaser' : 'broadside' }; d.mod.dmg = 0.8; d.ttl = 50; d.throttle = 1; d.speed = 300; d.wing = V(-160, 0, k ? 190 : -190); this.fx.ring(d.pos, BLUE, 240, 0.9); });
    else if (id === 'supernova') { s.fx.charge = 1.2; this.later(1.2, () => { if (!s.dead) { s.fx.mega = 3; audio.play('mega'); } }); audio.play('charge', 0.6); }
    else if (id === 'collapse') { s.fx.collapse = 2.6; audio.play('charge'); this.later(2.6, () => { if (s.dead) return; this.fx.explode(s.pos, 60, GOLD, true); this.fx.ring(s.pos, GOLD, 900, 1.6, true); audio.play('bigboom'); this.fx.shake = 1; for (const o of this.foes()) { const d = o.pos.distanceTo(s.pos); if (d < 750 + o.r) this.hit(o, 620 * s.mod.dmg * crew * clamp(1.25 - d / 1000, 0.4, 1), s.pos, 'blast', s); } }); }
    if (sig) this.hooks.sig?.(def.name); return true;
  }

  // ---- AI ----------------------------------------------------------------------------------------
  pick(s) {
    let best = null, bs = this.free && !s.scripted && !s.called ? (s.target ? 2300 : 1350) + s.r : 1e9; for (const o of this.ships) if (this.hostile(s, o)) { let d = o.pos.distanceTo(s.pos); if (o.isPlayer) d = o.fx.paper > 0 ? d + 3000 : d * 0.75; if (o.decoy) d *= 0.4; if (o.def.style === 'haul') d *= 0.7; if (o.type === 'dart') d *= 1.4; if (this.sealed(o)) d += 3000; if (d < bs) { bs = d; best = o; } } return best;
  }
  // Bend a heading away from rocks, hulls and the edge of the zone.
  avoid(s, dir) {
    for (const r of this.world.rocks) { t1.subVectors(s.pos, r.p); const c = t1.length() - r.r - s.r; if (c < 130) dir.addScaledVector(t1.normalize(), (130 - Math.max(0, c)) / 90); }
    for (const o of this.ships) if (o !== s && !o.dead && o.r > 20 && !OPEN.has(o.type)) { t1.subVectors(s.pos, o.pos); const c = t1.length() - o.r - s.r; if (c < 70) dir.addScaledVector(t1.normalize(), (70 - Math.max(0, c)) / 70); }
    if (s.pos.length() > this.arena * 0.93) dir.addScaledVector(t1.copy(s.pos).normalize(), -1.5); return dir.normalize();
  }
  // Auto helm: flies the ship the way its guns like it, and hands over the moment the captain steers.
  // While the captain is away from the chair the bridge crew fires Novas and uses abilities themselves.
  crewFight(s, dt) {
    this.crewT = (this.crewT || 0) - dt; if (this.crewT > 0) return; this.crewT = 0.6; if (s.fx.crews === undefined) s.fx.crews = 0; const ready = id => !(s.cd[id] > 0), go = id => this.use(this.slots.indexOf(id)); if (s.hull < s.hullMax * 0.55 && ready('crews')) return go('crews'); if (!s.target) return; if (Math.min(...s.sh) < s.shMax * 0.15 && ready('surge')) return go('surge'); if (this.novaReady()) return this.playerNova();
    const d = s.target.pos.distanceTo(s.pos); if (d < 900 && Math.random() < 0.25) for (const id of [s.def.sig, 'overburn', 'spread', 'snare']) if (ready(id)) return go(id);
  }
  autohelm(s, dt) {
    const t = s.target, I = { yaw: 0, pitch: 0 }, dir = V(), nose = s.def.weapons.filter(w => w.kind === 'cannon').length > 1; let thr = 0.6;
    if (this.sweep && this.sweep.t < 4.5) { dir.crossVectors(this.sweep.dir, V(0, 1, 0)); if (dir.dot(s.fwd) < 0) dir.negate(); thr = 1; }
    else if (t) {
      dir.subVectors(t.pos, s.pos); const d = dir.length(), gap = t.sh[t.facing(s.pos)] < t.shMax * 0.2 && s.novaCd < 1.5;
      if (nose) { if (d < t.r + s.r + 150) { s.peel = 2.4; s.way.copy(s.pos).addScaledVector(s.fwd, 420).add(V(rnd(260), rnd(90), rnd(260))); } if (s.peel > 0) { s.peel -= dt; dir.subVectors(s.way, s.pos); } thr = s.peel > 0 ? 1 : d > 500 ? 0.9 : 0.6; }
      else { const R = 300 + t.r + s.r * 0.6; if (d > R * 1.7 || gap) thr = d > R * 1.4 ? 1 : 0.4; else { s.spin ||= s.local(t.pos).z > 0 ? 1 : -1; const tan = V(-dir.z, 0, dir.x).normalize().multiplyScalar(-s.spin); if (tan.dot(s.fwd) < -0.3) { s.spin *= -1; tan.negate(); } dir.normalize().multiplyScalar(Math.max(-0.7, Math.min(0.7, (d - R) / 240))).add(tan); dir.y *= 0.6; thr = 0.7; } }
    } else if (this.free && this.marker && this.set) { dir.subVectors(this.marker.pos, s.pos); const d = dir.length() - this.marker.r; if (d < 230) { this.set = false; const n = this.marker; this.marker = null; s.cruise = false; s.throttle = 0; this.hooks.warn?.(`Arrived: ${n.name || n.def.name}`); return I; } dir.normalize(); const on = dir.dot(s.fwd) > 0.97; if (!s.cruise && on && d > 1500 && s.lastHit > 4) s.cruise = true; if (s.cruise && d < 520) s.cruise = false; thr = d > 420 ? 1 : 0.5; }
    else if (this.free && (!this.marker || this.race)) return I;
    else if (this.marker) { dir.subVectors(this.marker.pos, s.pos); const d = dir.length() - this.marker.r; if (d < 230) { thr = 0; dir.copy(s.fwd); } else thr = d > 600 ? 1 : 0.6; dir.y *= 0.8; }
    else { dir.copy(s.fwd); dir.y *= 0.4; thr = 0.4; }
    if (dir.lengthSq() < 1e-4) dir.copy(s.fwd); this.avoid(s, dir.normalize()); I.yaw = clamp(wrap(Math.atan2(-dir.z, dir.x) - s.yaw) * 2.6, -1, 1); I.pitch = clamp((Math.asin(clamp(dir.y, -1, 1)) - s.pitch) * 2.6, -1, 1);
    if (!(s.handsThr > 0) && !s.cruise) s.throttle += clamp(thr - s.throttle, -dt * 0.7, dt * 0.7); return I;
  }
  steer(s, dir, dt) { const yaw = Math.atan2(-dir.z, dir.x), pitch = Math.asin(clamp(dir.y, -1, 1)), T = s.def.turn * s.lvl('engines') * (s.snared ? 0.4 : 1) * (s.fx.frost > 0 ? 0.6 : 1); const dy = wrap(yaw - s.yaw); s.turnRate = clamp(dy * 1.6, -T, T); s.yaw += s.turnRate * dt; s.pitch = clamp(s.pitch + clamp(pitch - s.pitch, -T * 0.7, T * 0.7) * dt, -0.8, 0.8); }
  ai(s, dt) {
    const st = s.def.style; if (s.fx.blind > 0) { s.target = null; s.think = 0.4; } s.think -= dt; if (s.think <= 0 || (s.target && !this.hostile(s, s.target))) { s.think = 2.5 + Math.random() * 3; s.target = this.pick(s); }
    if (s.ttl && (s.ttl -= dt) <= 0) { this.fx.burst(s.pos, BLUE, 8, 30, 8, 0.5); s.dead = true; this.remove(s); return; }
    if (s.target && (s.def.brood || s.def.sing)) { s.trick = (s.trick ?? 4) - dt; if (s.trick <= 0) { s.trick = s.def.brood ? (s.def.brood === 'moth' ? 9 : 13) : 5;
      if (s.def.brood) { if (this.ships.filter(o => o.nest === s && !o.dead).length < 4) for (let i = 0; i < 2; i++) { const b = this.add(s.def.brood === true ? 'splinter' : s.def.brood, 'foe', s.world(V(s.ext.x + 20, rnd(16), rnd(16))), s.yaw); b.nest = s; b.scripted = s.scripted; b.home = s.home; b.speed = 90; b.throttle = 1; } this.fx.ring(s.pos, s.tint, s.r * 2, 0.7); }
      else for (const o of this.ships) if (o !== s && o.side === 'foe' && !o.dead && o.pos.distanceTo(s.pos) < 750) { o.sh = o.sh.map(v => Math.min(o.shMax, v + o.shMax * 0.25)); this.fx.beam(() => s.pos, () => o.pos, GOLD, 4, 0.7); } } }
    if (st === 'anchor') { const b = s.boss, a = this.t * 0.16 + s.k * Math.PI / 2; s.pos.copy(b.pos).add(V(Math.cos(a) * 290, Math.sin(a * 2 + s.k) * 60, Math.sin(a) * 290)); s.yaw += dt * 0.3; if (Math.random() < dt * 9) { const o = V(rnd(20), rnd(20), rnd(20)).add(s.pos); this.fx.part(o, t1.subVectors(b.pos, o).multiplyScalar(0.7).clone(), EMBER, 14, 1.2); } }
    else if (st === 'static') s.yaw += dt * 0.05;
    else if (st === 'haul') { s.throttle = 0.6; if (s.lane && Math.abs(s.pos.x) > 2600) s.lane = -Math.sign(s.pos.x); this.steer(s, V(s.lane || 1, 0, 0).applyAxisAngle(V(0, 1, 0), Math.sin(this.t * 0.02 + (s.bend || 0)) * (s.bend ? 1.1 : 0.5)), dt); }
    else {
      const g = s.target, dir = V();
      if (!g) { if (s.wing) { dir.copy(this.player.pos).add(s.wing.clone().applyAxisAngle(V(0, 1, 0), this.player.yaw)).sub(s.pos); const d = dir.length(); s.throttle = clamp(d / 250, 0, 1); if (d < 80) dir.copy(this.player.fwd); } else if (s.home) { if (s.pos.distanceTo(s.way) < 160) s.way.copy(s.home).add(V(rnd(700), rnd(120), rnd(700))); dir.subVectors(s.way, s.pos); s.throttle = 0.35; } else { dir.copy(s.fwd); s.throttle = 0.4; } }
      else {
        dir.subVectors(g.pos, s.pos); const d = dir.length();
        if (st === 'swarm') { if (s.breaking > 0) { s.breaking -= dt; dir.subVectors(s.way, s.pos); s.throttle = 1; } else { s.throttle = 0.85; if (d < g.r + 85) { s.breaking = 2 + Math.random() * 2; s.way.copy(s.pos).add(V(rnd(500), rnd(220), rnd(500))).addScaledVector(s.fwd, 420); } } }
        else if (st === 'broadside') { s.spin ||= Math.random() < 0.5 ? 1 : -1; const R = 330 + g.r + s.r; if (d < R * 1.7) { const tan = V(-dir.z, 0, dir.x).normalize().multiplyScalar(s.spin); dir.normalize().multiplyScalar(clamp((d - R) / 220, -0.8, 0.8)).add(tan); dir.y *= 0.5; s.throttle = 0.65; } else s.throttle = 1; }
        else if (st === 'chaser') { if (d < 230 + g.r) { s.breaking = 2.5; s.way.copy(s.pos).add(V(rnd(400), rnd(150), rnd(400))).addScaledVector(s.fwd, 350); } if (s.breaking > 0) { s.breaking -= dt; dir.subVectors(s.way, s.pos); } s.throttle = 0.85; }
        else if (st === 'ram') { if (s.breaking > 0) { s.breaking -= dt; dir.subVectors(s.way, s.pos); s.throttle = 0.8; } else { s.throttle = 1; if (d < (g.r + s.r) * 0.95) { this.hit(g, 170 * s.mod.dmg / 1.75, s.pos, 'blast', s); this.fx.explode(s.pos.clone().lerp(g.pos, 0.5), 18, EMBER); audio.play('boom', 0.6); s.breaking = 4; s.way.copy(s.pos).addScaledVector(s.fwd, 700).add(V(rnd(300), rnd(120), rnd(300))); } } }
        else if (st === 'grind') { s.throttle = d > (s.r + g.r) * 0.55 ? 1 : 0.25; s.gr = (s.gr || 0) - dt; if (s.gr <= 0 && !(s.fx.stun > 0)) { s.gr = 0.35; for (const o of this.ships) if (this.hostile(s, o) && o.pos.distanceTo(s.pos) < s.r + o.r * 0.7 + 10) { this.hit(o, s.def.grind * s.mod.dmg / 1.75, s.pos, 'blast', s); audio.play('hull', 0.5); } } }
        else if (st === 'stalker') {
          if (s.fx.ghost > 0) { t1.copy(g.pos).addScaledVector(g.fwd, -(g.r + 210)); dir.subVectors(t1, s.pos); s.throttle = 1; if (dir.length() < 90 || s.fx.ghost < 0.15) { s.fx.ghost = 0; s.fx.ambush = 2.2; s.obj.visible = true; for (const t of s.trails) t.reset(); this.fx.ring(s.pos, s.tint, s.r * 3, 0.5); this.fx.burst(s.pos, s.tint, 16, 80, 1.6, 0.6, { k: SPARK, drag: 1 }); dir.subVectors(g.pos, s.pos); s.yaw = Math.atan2(-dir.z, dir.x); } else if (Math.random() < dt * 5) this.fx.part(s.pos, V(), s.tint, s.r * 0.8, 0.4, { a: 0.12 }); }
          else { s.cloak = (s.cloak ?? 2) - dt; if (d < 260 + g.r) { dir.negate(); dir.x += dir.z * 0.8; } s.throttle = 0.9; if (s.cloak <= 0 && s.lastHit > 0.3) { s.cloak = 8; s.fx.ghost = 6; s.obj.visible = false; this.fx.burst(s.pos, s.tint, 14, 40, 9, 0.6, { drag: 2, a: 0.6 }); } }
        }
        else if (st === 'sniper') { s.throttle = d > 850 ? 0.9 : d < 500 ? 0 : 0.2; }
        else if (st === 'throne') { s.throttle = d > 700 ? 1 : 0.15; this.throne(s, dt); }
      }
      if (dir.lengthSq() < 1e-4) dir.copy(s.fwd); dir.normalize();
      this.steer(s, this.avoid(s, dir), dt);
    }
    if (s.target && !(s.fx.stun > 0) && !(s.fx.ghost > 0)) s.def.weapons.forEach((w, i) => { s.wt[i] -= dt * (1 + (s.tempo || 0)) * (s.fx.numb > 0 ? 0.5 : 1); if (s.wt[i] <= 0) { if (s.bears(w, s.target)) { this.fire(s, i, s.target); s.wt[i] = w.cd * (0.9 + Math.random() * 0.4); } else s.wt[i] = 0.2; } });
  }
  // The Throne's sweep: a thin warning line, then a wall of fire down it.
  throne(s, dt) {
    const free = !this.ships.some(a => a.type === 'anchor' && !a.dead); s.phase += dt; const W = this.sweep;
    if (!W && s.phase > (free ? 11 : 16)) { s.phase = 0; this.sweep = { t: 0, dir: t1.subVectors(this.player.pos, s.pos).normalize().clone(), src: s }; this.hooks.warn?.('Flare line. Move!'); audio.play('charge'); }
    if (free && !s.rage && s.hull < s.hullMax * 0.5) { s.rage = true; this.spawn(['splinter', 5, 1200, 90]); this.spawn(['thorn', 2, 1400, -90]); this.hooks.say?.('Tithe voice', 'We gave it a crown. You would give it silence.'); }
  }
  sweepTick(dt) {
    const W = this.sweep; if (!W) return; const s = W.src; if (s.dead) { this.sweep = null; return; } W.t += dt; W.f = (W.f || 0) - dt;
    if (W.t < 1.3) W.dir.lerp(t1.subVectors(this.player.pos, s.pos).normalize(), 0.15).normalize();
    const end = () => s.pos.clone().addScaledVector(W.dir, 2600);
    if (W.t < 2.9) { if (W.f <= 0) { this.fx.beam(() => s.pos, end, EMBER, 5 + W.t * 3, 0.14); W.f = 0.1; } }
    else { if (!W.on) { W.on = true; audio.play('mega'); } if (W.f <= 0) { this.fx.beam(() => s.pos, end, EMBER, 130, 0.2); this.fx.beam(() => s.pos, end, GOLD, 60, 0.2); W.f = 0.11; for (const o of this.ships) if (o.side === 'ally' && !o.dead) { const k = t1.subVectors(o.pos, s.pos).dot(W.dir); if (k > 0 && t1.addScaledVector(W.dir, -k).length() < 52 + o.r * 0.5) this.hit(o, 52 * this.diff, s.pos, 'blast', s); } } if (W.t > 4.9) this.sweep = null; }
  }

  // ---- frame -------------------------------------------------------------------------------------
  tick(dt) {
    this.t += dt; if (this.queue) { const due = this.queue.filter(q => q.t <= this.t); this.queue = this.queue.filter(q => q.t > this.t); for (const q of due) q.f(); }
    const p = this.player;
    for (const w of this.wells) { w.t -= dt; if (Math.random() < dt * 50) { const a = Math.random() * 6.28, o = V(Math.cos(a) * w.r * 0.8, rnd(40), Math.sin(a) * w.r * 0.8); this.fx.part(o.clone().add(w.p), V(-o.x - o.z * 0.9, -o.y, -o.z + o.x * 0.9), BLUE, 22, 1.1); } this.fx.part(w.p, V(), BLUE, 90, 0.08); }
    this.wells = this.wells.filter(w => w.t > 0);
    for (const s of [...this.ships]) {
      if (s.dead) continue; for (const k in s.fx) if (s.fx[k] > 0) s.fx[k] -= dt;
      s.snared = false; for (const w of this.wells) if (s.side === 'foe' && !['throne', 'anchor', 'spire'].includes(s.type)) { t1.subVectors(w.p, s.pos); const d = t1.length(); if (d < w.r) { s.snared = true; s.pos.addScaledVector(t1.normalize(), Math.min(d, 95 * dt)); this.hit(s, w.dmg * dt, w.p, 'grav', p, true); if (s.dead) break; } } if (s.dead) continue;
      if (s.push && s.push.lengthSq() > 4) { s.pos.addScaledVector(s.push, dt); s.push.multiplyScalar(Math.exp(-dt * 2)); }
      if (s.isPlayer) this.pilot(s, dt); else this.ai(s, dt); if (s.dead) continue;
      const kick = s.fx.kick > 0 ? 2.1 : 1, cruise = s.isPlayer && s.cruise ? (this.free ? (this.system.deep ? 7.5 : 6) : 4.2) : 1, vmax = s.def.speed * s.mod.speed * s.lvl('engines') * kick * cruise * (s.snared ? 0.35 : 1) * (s.fx.frost > 0 ? 0.55 : 1) * (s.fx.hold > 0 ? 0.03 : 1) * (1 + 0.4 * (s.slip || 0)) * (s.type === 'veil' && s.fx.ghost > 0 ? 1.9 : 1); if (s.fx.hold > 0) s.speed *= Math.exp(-dt * 4); s.speed += (vmax * s.throttle - s.speed) * Math.min(1, dt * (cruise > 1 ? 1.1 : 0.9));
      if (s.def.speed) { s.vel.copy(s.fwd).multiplyScalar(s.speed); s.pos.addScaledVector(s.vel, dt); const b = clamp((s.turnRate || 0) / (s.def.turn || 1), -1.4, 1.4); s.roll += (-b * 0.42 - s.roll) * Math.min(1, dt * 1.8); }
      if (s.pos.length() > this.arena) { s.pos.setLength(this.arena); if (s.isPlayer) s.cruise = false; }
      for (const r of this.world.rocks) { t1.subVectors(s.pos, r.p); const d = t1.length(), m = r.r + Math.min(s.r, 45) * 0.7; if (d < m) { s.pos.copy(r.p).addScaledVector(t1.normalize(), m); if (s.isPlayer && s.speed > 25) { this.hit(s, s.speed * 0.35, r.p, 'rock'); s.speed *= 0.3; s.cruise = false; } } }
      if (s.fx.burn > 0) { s.burnT = (s.burnT || 0) - dt; if (s.burnT <= 0) { s.burnT = 0.5; this.hit(s, s.burnFor * 0.5, s.pos.clone().add(s.fwd), 'echo', s.burnBy, true); if (s.dead) continue; } }
      for (const [k, c] of STATUS) if (s.fx[k] > 0 && Math.random() < dt * 14) this.fx.part(s.world(V(rnd(0.7), rnd(0.7), rnd(0.7)).multiply(s.ext)), V(rnd(6), 9, rnd(6)), c, 4 + s.r * 0.1, 0.7, { a: 0.8 });
      s.lastHit += dt; const rg = s.shMax * (s.isPlayer ? 0.022 : 0.012) * s.lvl('shields') * (s.lastHit > 6 ? 3 : 1); s.sh = s.fx.rust > 0 ? s.sh.map(v => Math.max(0, v - s.shMax * 0.03 * dt)) : s.sh.map(v => Math.min(s.shMax, v + rg * dt)); if (s.tempo > 0) s.tempo = Math.max(0, s.tempo - dt * 0.22); if (s.slip > 0) s.slip = Math.max(0, s.slip - dt * 0.16);
      if (s.fx.venom > 0) { s.vnT = (s.vnT || 0) - dt; if (s.vnT <= 0) { s.vnT = 0.5; this.hit(s, s.venom * 2.6, s.pos.clone().add(s.fwd), 'echo', s.venomBy, true); if (s.dead) continue; } }
      if (s.fx.crews > 0) s.hull = Math.min(s.hullMax, s.hull + s.hullMax * 0.055 * dt); else if (s.isPlayer && s.lastHit > 6) s.hull = Math.min(s.hullMax, s.hull + s.hullMax * 0.006 * dt);
      s.sync(dt); s.shell.tick(dt, s.fx.spool > 0 ? s.fx.spool : s.fx.wall > 0 ? 0.9 : s.fx.aegis > 0 ? 0.6 : s.fx.surge > 0 ? 0.7 : 0);
      if (s.spins.length) move(s.spins, this.t + s.id * 1.7, dt, s.turnRate || 0, 0.7 + 0.5 * s.throttle);
      if (s.def.dock && !p.dead && s.side === 'ally' && p.lastHit > 4 && p.pos.distanceTo(s.pos) < s.r + 380 && p.hull < p.hullMax) { p.hull = Math.min(p.hullMax, p.hull + p.hullMax * 0.05 * dt); if (!p.docked) { p.docked = true; this.hooks.warn?.('Dock crews repairing the hull'); } if (Math.random() < dt * 8) this.fx.part(p.world(V(rnd(0.7), 0.4, rnd(0.7)).multiply(p.ext)), V(rnd(5), 6, rnd(5)), TEAL, 6, 0.8); } else if (p.hull >= p.hullMax) p.docked = false;
      if (s.type === 'yard' && Math.random() < dt * 5) { const q = s.world(V(rnd(28), 6, rnd(14))); for (let i = 0; i < 9; i++) this.fx.part(q, V(rnd(16), rnd(16), rnd(16)), GOLD, 2.2, 0.6); this.fx.part(q, V(), NOVA, 22, 0.12); }
      const pw = s.throttle * (0.4 + 0.6 * Math.min(1, s.speed / (s.def.speed || 1))) * (kick > 1 || cruise > 1 ? 1.7 : 1), vis = !(s.fx.ghost > 0); s.plumes.forEach((q, i) => { q.visible = vis; q.userData.set(pw * (0.94 + Math.random() * 0.12)); const t = s.trails[i]; if (!t) return; t.o.visible = vis; t.push(s.world(s.drives[i]), Math.min(1, pw), dt); });
      const n = 0 * (s.r < 25 ? 14 : 34) * dt * s.throttle * (kick > 1 || cruise > 1 ? 2.4 : 1), col = s.side === 'foe' ? EMBER : BLUE; if (!(s.fx.ghost > 0)) for (const dr of s.drives) if (Math.random() < n) this.fx.part(s.world(dr), s.vel.clone().multiplyScalar(0.25).add(V(rnd(2), rnd(2), rnd(2))), col, Math.min(9, s.r * 0.2), 0.8, { a: 0.28 });
      if (s.hull > s.hullMax * 0.85) s.wounds.length = 0; for (const w of s.wounds) if (Math.random() < dt * 16) { const q = s.world(w.p), u = s.vel.clone().multiplyScalar(0.5).add(V(rnd(5), 4, rnd(5))); this.fx.part(q, u, FIRE, 3 + s.r * 0.07, 0.6, { k: FLAME, grow: s.r * 0.1, spin: rnd(0.3) }); if (Math.random() < 0.45) this.fx.part(q, u.clone().multiplyScalar(0.7), SOOT, 4 + s.r * 0.07, 2, { k: SMOKE, grow: s.r * 0.32, a: 0.5, spin: rnd(0.1) }); if (Math.random() < 0.25) this.fx.part(q, u.clone().add(V(rnd(45), rnd(45), rnd(45))), GOLD, 1.3, 0.8, { k: SPARK }); }
    }
    // Hulls push apart rather than overlap.
    for (let i = 0; i < this.ships.length; i++) for (let j = i + 1; j < this.ships.length; j++) { const a = this.ships[i], b = this.ships[j]; if (a.dead || b.dead || a.boss || b.boss || OPEN.has(a.type) || OPEN.has(b.type) || a.decoy || b.decoy) continue; t1.subVectors(a.pos, b.pos); const d = t1.length(), m = (a.r + b.r) * 0.72; if (d < m) { t1.divideScalar(d || 1); const wa = b.r / (a.r + b.r), k = (m - d) * Math.min(1, dt * 5); if (a.def.speed) a.pos.addScaledVector(t1, k * wa); if (b.def.speed) b.pos.addScaledVector(t1, -k * (1 - wa)); } }
    if (this.free) { this.work(dt); this.raceTick(dt); if (!this.warping && !this.race) this.event(dt); } this.shotsTick(dt); this.sweepTick(dt); this.wreckTick(dt); this.ships = this.ships.filter(s => !s.dead || s.isPlayer); this.script(dt);
  }
  pilot(s, dt) {
    let I = this.input; if (I.yaw || I.pitch) s.hands = 2.2; else s.hands = (s.hands || 0) - dt; s.handsThr = (s.handsThr || 0) - dt; if (this.warping) I = { yaw: 0, pitch: clamp(-s.pitch * 3, -1, 1) }; else if (this.inside || (this.helm && !(s.hands > 0))) I = this.autohelm(s, dt); if (this.inside) this.crewFight(s, dt);
    const T = s.def.turn * s.mod.speed * s.lvl('engines') * (s.fx.kick > 0 ? 1.7 : 1) * (s.cruise ? 0.55 : 1) * (0.55 + 0.45 * Math.min(1, s.throttle * 2));
    s.turnRate = (s.turnRate || 0) + (I.yaw * T - (s.turnRate || 0)) * Math.min(1, dt * 3.5); s.yaw += s.turnRate * dt;
    s.pRate = (s.pRate || 0) + (I.pitch * T * 0.65 - (s.pRate || 0)) * Math.min(1, dt * 3.5); s.pitch = clamp(s.pitch + s.pRate * dt, -0.85, 0.85); if (!I.pitch) s.pitch *= 1 - Math.min(1, dt * 0.12);
    s.pastT = (s.pastT || 0) - dt; if (s.pastT <= 0) { s.pastT = 0.5; (s.past ||= []).push({ hull: s.hull, sh: [...s.sh] }); if (s.past.length > 16) s.past.shift(); }
    s.energy = Math.min(100, s.energy + dt * (5 + s.power.guns * 0.09)); s.novaCd -= dt; for (const k in s.cd) if (s.cd[k] > 0) s.cd[k] -= dt;
    if (s.cruise && s.lastHit < 0.5) { s.cruise = false; this.hooks.warn?.('Cruise dropped: under fire'); }
    if (s.target && (!this.hostile(s, s.target) || (this.free && s.target.pos.distanceTo(s.pos) > 2200))) s.target = null; if (!s.target && this.foes().length) this.cycle();
    if (s.target && (this.auto || I.fire) && !s.cruise && !(s.fx.ghost > 0 && this.auto && !I.fire)) s.def.weapons.forEach((w, i) => { if (w.kind === 'nova' || !s.target) return; s.wt[i] -= dt * (s.fx.barrage > 0 ? 3 : 1) * (1 + (s.tempo || 0)) * (s.fx.noon > 0 ? 1.7 : 1); if (s.wt[i] <= 0) { if (s.bears(w, s.target)) { this.fire(s, i, s.target); s.wt[i] = w.cd * (0.95 + Math.random() * 0.1); } else s.wt[i] = 0.05; } });
    if (s.fx.collapse > 0) for (let k = 0; k < 3; k++) { const o = V(rnd(1), rnd(0.6), rnd(1)).normalize().multiplyScalar(260); this.fx.part(o.clone().add(s.pos), o.multiplyScalar(-1.7), GOLD, 15, 0.55); }
    if (s.reborn && !(s.fx.rebirth > 0)) { s.reborn = false; s.hull = Math.min(s.hullMax, s.hull + s.hullMax * 0.25); this.hooks.warn?.('The fire goes back in. Hull +25%'); }
    if (s.fx.coil > 0) { const o = s.coilOn; if (!o || o.dead) s.fx.coil = 0; else { o.fx.hold = 0.4; if (o.type !== 'throne') o.fx.stun = 0.4; for (let k = 0; k < 3; k++) { const a = this.t * 7 + k * 2.09, y = Math.sin(this.t * 2.3 + k * 2.09), R = o.r * 1.15 + 8, p = o.pos.clone().add(V(Math.cos(a) * R * Math.sqrt(1 - y * y * 0.7), y * o.r * 0.7, Math.sin(a) * R * Math.sqrt(1 - y * y * 0.7))); this.fx.part(p, V(), s.tint, 13 + o.r * 0.1, 0.45, { a: 0.9 }); this.fx.part(p, V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(130), s.tint, 2.4, 0.3, { k: SPARK }); } s.coilT -= dt; if (s.coilT <= 0) { s.coilT = 0.35; this.hit(o, 58 * s.mod.dmg, s.pos, 'grav', s); audio.play('hull', 0.4); } } }
    if (s.fx.display > 0) { s.eyeT -= dt; if (s.eyeT <= 0) { s.eyeT = 0.28; const l = this.foes().filter(o => o.pos.distanceTo(s.pos) < 1150 && !this.sealed(o)); const own = s.type === 'pavo', c = s.off || V(); if (l.length) for (let i = -5; i <= 5; i++) { if (l.length < 4 && Math.abs(i) > l.length * 1.5 + 1) continue; const o = l[(i + 5) % l.length], a = i * 0.3, L = 44 - Math.abs(i) * 1.6, e = own ? V(-17 - L * 0.34, 3 + Math.cos(a) * L * 0.94, Math.sin(a) * L * 0.94).sub(c) : V(-s.ext.x * 0.5, Math.cos(a) * s.r * 0.6, Math.sin(a) * s.r * 0.6), q = V(rnd(1), rnd(1), rnd(1)).multiply(o.ext).multiplyScalar(0.3); this.fx.beam(() => s.world(e), () => o.dead ? o.pos : o.world(q), s.tint, 4.5, 0.3); if (!o.dead) this.hit(o, 19 * s.mod.dmg * s.lvl('guns'), s.pos, 'echo', s); } audio.play('lance', 0.5); } }
    if (s.fx.breath > 0) { const f = s.fwd, m = s.world(V(s.ext.x * 0.96, 0, 0)); for (let k = 0; k < 3; k++) this.fx.part(m, V(rnd(1), rnd(0.8), rnd(1)).multiplyScalar(0.42).add(f).normalize().multiplyScalar(300 + Math.random() * 380).add(s.vel), Math.random() < 0.5 ? s.tint : FIRE, 22, 1.25, { k: FLAME, grow: 120, drag: 0.7, spin: rnd(0.4) }); this.fx.part(m, V(), GOLD, 60, 0.08); this.fx.shake = Math.max(this.fx.shake, 0.22); s.brT -= dt; if (s.brT <= 0) { s.brT = 0.18; this.fx.boom(m.clone().addScaledVector(f, 180 + Math.random() * 420).add(V(rnd(130), rnd(70), rnd(130))), 170, s.tint, 0.9, f.clone().multiplyScalar(140)); for (const o of this.foes()) { t1.subVectors(o.pos, m); const d = t1.length(); if (d < 780 + o.r && (d < o.r + 60 || t1.dot(f) / d > 0.74)) { this.hit(o, 62 * s.mod.dmg * s.lvl('guns'), s.pos, 'grav', s); o.fx.burn = 3; o.burnBy = s; o.burnFor = 18; } } } }
    if (s.fx.dogs > 0) { s.dogT -= dt; const fire = s.dogT <= 0; if (fire) s.dogT = 0.42; for (const k of [0, Math.PI]) { const a = this.t * 1.5 + k, p = s.pos.clone().add(V(Math.cos(a) * (s.r + 55), Math.sin(a * 0.7) * 16, Math.sin(a) * (s.r + 55))); this.fx.part(p, V(), s.tint, 46, 0.05, { k: STAR, rot: a * 0.2 }); this.fx.part(p, V(), GOLD, 30, 0.05); if (Math.random() < 0.4) this.fx.part(p, V(rnd(12), rnd(12), rnd(12)), GOLD, 5, 0.6, { k: FLAME, grow: 6 }); if (fire) { const o = this.foes().filter(q => q.pos.distanceTo(p) < 950 && !(q.fx.ghost > 0)).sort((x, y) => x.pos.distanceTo(p) - y.pos.distanceTo(p))[k ? 1 : 0] || this.foes().find(q => q.pos.distanceTo(p) < 950 && !(q.fx.ghost > 0)); if (o) { this.fx.beam(p, () => o.pos, GOLD, 5, 0.25); this.hit(o, 23 * s.mod.dmg * s.lvl('guns'), p, 'echo', s); audio.play('cannon', 0.4); } } } }
    if (s.fx.curtain > 0) { s.curT -= dt; if (s.curT <= 0) { s.curT = 0.4; for (const o of this.ships) { if (o.dead || o.def.inert) continue; const d = o.pos.distanceTo(s.pos); if (o.side === 'foe' && d < 470 + o.r) { this.hit(o, 34 * s.mod.dmg, s.pos, 'grav', s, true); o.fx.frost = 1; if (!o.dead) this.fx.part(o.pos, V(0, 20, 0), s.tint, o.r * 0.8, 0.5, { k: FLAME, grow: o.r }); } else if (o.side === 'ally' && d < 470 && !o.place) o.hull = Math.min(o.hullMax, o.hull + o.hullMax * 0.012); } } }
    if (s.fx.total > 0 && Math.random() < dt * 40) { const o = V(rnd(1), rnd(0.5), rnd(1)).normalize().multiplyScalar(s.r * 1.7); this.fx.part(o.clone().add(s.pos), V(-o.z, 0, o.x).multiplyScalar(0.8), s.tint, 12, 0.7, { k: FLAME, grow: 14 }); }
    if (s.fx.charge > 0) this.fx.part(s.world(V(s.ext.x * 1.1, 0, 0)), V(), s.tint, 120 * (1.3 - s.fx.charge), 0.08);
    if (s.fx.mega > 0) { s.mt = (s.mt || 0) - dt; if (s.mt <= 0) { s.mt = 0.1; const a = () => s.world(V(s.ext.x, -s.ext.y * 0.1, 0)), b = () => s.pos.clone().addScaledVector(s.fwd, 1700); this.fx.beam(a, b, s.tint, 74, 0.2); this.fx.beam(a, b, NOVA, 30, 0.2); this.fx.shake = Math.max(this.fx.shake, 0.35); const f = s.fwd; for (const o of this.foes()) { const k = t1.subVectors(o.pos, s.pos).dot(f); if (k > 0 && k < 1700 && t1.addScaledVector(f, -k).length() < 40 + o.r) this.hit(o, 62 * s.mod.dmg * s.lvl('guns'), s.pos, 'lance', s); } } }
  }
}
