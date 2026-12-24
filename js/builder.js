// The shipyard: a ship described by a small list of choices, and the code that turns it into a hull.
import * as THREE from 'three';
import { Kit, ringOf } from './structures.js';
import { LIVERY, cleanStyle } from './liveries.js';
import { SIGNATURES, lance, cannon, nova } from './data.js';
const P = Math.PI, C = Math.cos, S = Math.sin, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
// Sections: [x, half-width, half-height, y, squareness]. off: distance of twin hulls from the centre line.
const HULLS = {
  dart: ['Dart', [[-40, 3.4, 3], [-28, 7.6, 5.4], [-4, 8.4, 6], [18, 4.8, 4], [42, 0.4, 0.5]]],
  whale: ['Whale', [[-40, 3, 3.4], [-26, 10, 9], [4, 12, 11], [27, 9, 8, -0.6], [38, 3.4, 3.4, -1], [42, 0.6, 0.6, -1]]],
  manta: ['Manta', [[-34, 9, 1.6, 0, 1.8], [-22, 26, 3.2, 0, 1.7], [-4, 29, 5, 0, 1.6], [18, 14, 4.6, 0, 1.7], [36, 3, 2], [44, 0.4, 0.4]]],
  needle: ['Needle', [[-42, 2.4, 2.4], [-30, 4.8, 4.6], [8, 4.2, 4], [38, 1.6, 1.6], [58, 0.3, 0.3]]],
  hammer: ['Hammerhead', [[-38, 5, 5, 0, 3], [-24, 9, 8, 0, 3], [12, 7, 6, 0, 3], [24, 8, 5, 0, 3], [30, 18, 4, 0, 4], [38, 17, 3, 0, 4], [42, 14, 1.2, 0, 3]]],
  fortress: ['Fortress', [[-42, 9, 8, 0, 6], [-35, 14, 12, 0, 6], [8, 14, 12, 0, 6], [24, 10, 9, 0, 5], [40, 7, 5, 0, 5]]],
  twin: ['Twin hull', [[-40, 2.4, 2.2], [-26, 5, 4.6], [4, 5.4, 4.8], [30, 3.2, 3], [46, 0.4, 0.4]], 14],
  leaf: ['Leaf', [[-38, 1.4, 1.4], [-20, 9, 2.6, 0, 1.7], [2, 13, 3.6, 0, 1.6], [22, 8, 3, 0, 1.7], [46, 0.3, 0.3]]],
};
const WINGS = { none: ['None'], swept: ['Swept'], forward: ['Forward'], delta: ['Delta'], trident: ['Trident'], sails: ['Sun sails'], hoop: ['Great hoop'], fins: ['Fins'] };
const NOSES = { none: ['None'], fork: ['Fork'], spear: ['Spear'], dish: ['Dish'], ram: ['Ram'], eye: ['Eye'] };
const BRIDGES = { canopy: ['Canopy'], dome: ['Dome'], tower: ['Tower'], sail: ['Fin'], none: ['Hidden'] };
const ENGINES = { stern: ['Stern'], tips: ['Outriggers'], ring: ['Ring'], keel: ['Under keel'] };
const GUNS = { broadside: ['Broadside lances', n => [lance(39 * n), lance(39 * n), lance(39 * n, 180), lance(39 * n, 180), nova(230 * n)]], forward: ['Forward cannons', n => [cannon(27 * n), cannon(27 * n), cannon(27 * n), lance(34 * n, 180), nova(230 * n, 5.5)]], mixed: ['A bit of both', n => [cannon(25 * n), cannon(25 * n), lance(38 * n), lance(38 * n, 180), nova(230 * n)]], torpedo: ['Torpedo boat', n => [lance(33 * n), lance(33 * n, 180), nova(300 * n, 3.2)]] };
export const POWERS = Object.fromEntries(Object.values(LIVERY).map(l => [l.power[2], l.power]));
export const PARTS = { hull: HULLS, wings: WINGS, nose: NOSES, bridge: BRIDGES, engines: ENGINES };
export const CHOICES = { guns: GUNS, power: POWERS, sig: SIGNATURES };
export const SLIDERS = { len: ['Length', 0.7, 1.7], wide: ['Width', 0.6, 1.8], tall: ['Height', 0.6, 1.8], wing: ['Wing size', 0.5, 1.8], tilt: ['Wing angle', -45, 70], back: ['Wing position', -1, 1], count: ['Engines', 1, 6], thrust: ['Engine size', 0.6, 1.8], turrets: ['Turrets', 0, 8], spines: ['Spines', 0, 8] };
export const STATS = { hp: 'Hull', sh: 'Shields', dmg: 'Guns', spd: 'Speed', trn: 'Turning' }; export const BUDGET = 15;
export const blank = () => ({ name: 'My ship', hull: 'dart', wings: 'swept', nose: 'fork', bridge: 'canopy', engines: 'stern', len: 1, wide: 1, tall: 1, wing: 1, tilt: 8, back: -0.3, count: 3, thrust: 1, turrets: 2, spines: 0, lights: true, guns: 'mixed', power: 'burn', sig: 'barrage', hp: 3, sh: 3, dmg: 3, spd: 3, trn: 3 });
const cleanName = n => String(n || '').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/'/g, '\u2019').trim().slice(0, 22) || 'My ship';
// Accept anything, return a valid design. Used for saves and for codes from other people.
export function clean(v) {
  const o = blank(), s = v && typeof v === 'object' ? v : {}; o.name = cleanName(s.name); for (const k in PARTS) if (Object.hasOwn(PARTS[k], s[k])) o[k] = s[k]; for (const k in CHOICES) o[k] = Object.hasOwn(CHOICES[k], s[k]) ? s[k] : { guns: 'mixed', power: 'burn', sig: 'barrage' }[k];
  for (const k in SLIDERS) { const n = Number(s[k]); if (s[k] !== undefined && Number.isFinite(n)) o[k] = clamp(['count', 'turrets', 'spines'].includes(k) ? Math.round(n) : Math.round(n * 100) / 100, SLIDERS[k][1], SLIDERS[k][2]); } o.lights = s.lights !== false;
  let left = BUDGET - 5; for (const k in STATS) { const n = clamp(Math.round(Number(s[k])) || 3, 1, 5) - 1; o[k] = 1 + Math.min(n, left); left -= o[k] - 1; } return o;
}
export function random() { const r = o => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; }, o = {}; for (const k in PARTS) o[k] = r(PARTS[k]); for (const k in CHOICES) o[k] = r(CHOICES[k]); for (const k in SLIDERS) { const [, a, b] = SLIDERS[k]; o[k] = a + (b - a) * (0.15 + 0.7 * Math.random()); } const A = ['Bright', 'Quiet', 'Second', 'Lucky', 'Wild', 'Paper', 'Golden', 'North'], B = ['Heron', 'Lantern', 'Comet', 'Orchard', 'Thunder', 'Kite', 'Harbour', 'Otter']; o.name = `${A[Math.floor(Math.random() * 8)]} ${B[Math.floor(Math.random() * 8)]}`; for (const k in STATS) o[k] = 1; for (let i = 0; i < BUDGET - 5;) { const k = r(STATS); if (o[k] < 5) { o[k]++; i++; } } return clean(o); }
// Game numbers for a design. Every design spends the same points.
export const defOf = d => ({ name: d.name, cls: `Your own design, ${HULLS[d.hull][0].toLowerCase()} hull`, mine: true, hull: 560 + d.hp * 230, shield: 270 + d.sh * 85, speed: 52 + d.spd * 15, turn: 0.24 + d.trn * 0.15, weapons: GUNS[d.guns][1](0.76 + d.dmg * 0.09), sig: d.sig, blurb: 'Designed by you in the shipyard.' });
export const powerLine = d => POWERS[d.power];

export function build(d) {
  const k = new Kit(), [, base, off = 0] = HULLS[d.hull], secs = base.map(q => [q[0] * d.len, q[1] * d.wide, q[2] * d.tall, (q[3] || 0) * d.tall, q[4] || 2.3, off * d.wide]), sides = off ? [1, -1] : [1];
  const at = x => { let i = 0; while (i < secs.length - 2 && secs[i + 1][0] < x) i++; const a = secs[i], b = secs[i + 1], t = clamp((x - a[0]) / (b[0] - a[0]), 0, 1); return { w: a[1] + (b[1] - a[1]) * t, h: a[2] + (b[2] - a[2]) * t, y: a[3] + (b[3] - a[3]) * t }; };
  const X0 = secs[0][0], X1 = secs.at(-1)[0], L = X1 - X0, z0 = off * d.wide;
  k.loft('hull', secs, 32, !!off);
  // a second-colour spine along the back, and one under the belly
  for (const s of sides) { const xs = [0.12, 0.3, 0.52, 0.72].map(t => X0 + L * t); k.loft('navy', xs.map((x, i) => { const q = at(x), n = [0.25, 1, 1, 0.12][i]; return [x, Math.max(0.3, q.w * 0.42 * n), Math.max(0.25, q.h * 0.3 * n + 0.3), q.y + q.h * 0.86, 2.4, z0 * s]; })).loft('steel', xs.slice(0, 3).map((x, i) => { const q = at(x), n = [0.4, 1, 0.3][i]; return [x, Math.max(0.3, q.w * 0.36 * n), Math.max(0.25, q.h * 0.26 * n + 0.2), q.y - q.h * 0.86, 3, z0 * s]; })); }
  if (off) { k.loft('hull', [[X0 + L * 0.28, 1.6, 1.2, 0, 3], [X0 + L * 0.38, 5 * d.wide, 3 * d.tall, 0.4, 2.4], [X0 + L * 0.54, 4 * d.wide, 2.6 * d.tall, 0.4, 2.2], [X0 + L * 0.66, 0.5, 0.5, 0, 2]]); for (const t of [0.3, 0.55]) k.both(s => k.strut('steel', [X0 + L * t, 0.4, s * 2], [X0 + L * t, 0, s * (z0 - at(X0 + L * t).w * 0.6)], 1)); }
  // wings
  const wx = X0 + L * (0.42 + d.back * 0.26), q = at(wx), root = z0 + q.w * 0.7, W = d.wing, a0 = d.tilt * P / 180, tips = [];
  const blade = (pts, ang, thick = 1.1, mat = 'hull', r0 = root, x = wx) => { const sh = new THREE.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0] * W, p[1] * W) : sh.moveTo(p[0] * W, p[1] * W)); const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: true, bevelSize: 0.45, bevelThickness: 0.35, bevelSegments: 1, curveSegments: 6 }); g.translate(x, r0, -thick / 2); g.rotateX(P / 2 - ang); k.add(mat, g); };
  const pair = (pts, tip, edge) => k.both(s => { const ang = s > 0 ? a0 : P - a0; blade(pts, ang); if (edge) blade(edge, ang, 1.5, 'navy'); const R = root + tip[1] * W; tips.push([wx + tip[0] * W, S(ang) * R + q.y * 0.5, C(ang) * R]); });
  if (d.wings === 'swept') pair([[9, 0], [-17, 25], [-25, 25], [-13, 0]], [-20, 25], [[-9, 0], [-23, 25.4], [-26, 25.4], [-14, 0]]);
  else if (d.wings === 'forward') pair([[8, 0], [21, 24], [14, 24], [-12, 0]], [16, 24], [[-8, 0], [15.6, 24.4], [12.6, 24.4], [-13, 0]]);
  else if (d.wings === 'delta') pair([[22, 0], [-17, 21], [-22, 21], [-19, 0]], [-19, 21], [[-14, 0], [-19.6, 21.4], [-23, 21.4], [-20, 0]]);
  else if (d.wings === 'fins') pair([[7, 0], [-4, 10], [-11, 11], [-9, 0]], [-8, 10]);
  else if (d.wings === 'trident') for (const g of [P / 2, P * 7 / 6, P * 11 / 6]) { const r0 = (Math.abs(S(g)) > 0.9 ? q.h : root) * 0.75; blade([[7, 0], [-13, 24], [-20, 24], [-11, 0]], g, 1.3, 'hull', r0); const R = r0 + 24 * W; tips.push([wx - 17 * W, S(g) * R, C(g) * R]); }
  else if (d.wings === 'sails') { for (let i = -2; i <= 2; i++) { const g = P / 2 + i * (0.28 + d.tilt * 0.004); const sh = new THREE.Shape(); sh.moveTo(-3 * W, 0); sh.quadraticCurveTo(-15 * W, 18 * W, -10 * W, 40 * W); sh.quadraticCurveTo(5 * W, 20 * W, 4 * W, 0); const e = new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false, curveSegments: 10 }); e.translate(wx, q.h * 0.8, 0); e.rotateX(P / 2 - g); k.add('cell', e); const R = q.h * 0.8 + 40 * W; k.strut('brass', [wx, S(g) * q.h * 0.8, C(g) * q.h * 0.8], [wx - 10 * W, S(g) * R, C(g) * R], 0.5).ball('sunny', 0.9, wx - 10 * W, S(g) * R, C(g) * R); } }
  else if (d.wings === 'hoop') { const R = Math.max(root, q.h) + 12 * W; k.ring('hull', R, 1.7, wx, 0, 0, 0, P / 2).ring('sunny', R + 1.8, 0.25, wx, 0, 0, 0, P / 2); ringOf(4, g => k.strut('steel', [wx, C(g + P / 4) * q.h * 0.6, S(g + P / 4) * root * 0.7], [wx, C(g + P / 4) * R, S(g + P / 4) * R], 0.9)); k.both(s => tips.push([wx, 0, s * R])); }
  // engines
  const n = d.count, er = 2.5 * d.thrust, tail = at(X0 + 2); const pod = (x, y, z, r) => { k.loft('hull', [[x - 1, r * 1.05, r * 1.05, y, 2.4, z], [x + r * 2.6, r * 1.4, r * 1.35, y, 2.4, z], [x + r * 6, r * 1.05, r, y, 2.3, z], [x + r * 9, 0.3, 0.3, y, 2, z]], 18).box('sunny', r * 4, 0.25, 0.25, x + r * 3.6, y + r * 1.38, z).drive(x - 1.6, y, z, r); };
  if (d.engines === 'stern') { const spread = Math.max(tail.w, er * 1.3) * 1.15, row = off ? Math.ceil(n / 2) : n; for (const s of sides) for (let i = 0; i < row; i++) { const u = row === 1 ? 0 : i / (row - 1) * 2 - 1; k.drive(X0 - 0.4, tail.y + (row > 3 ? (i % 2 ? 1 : -1) * er * 0.9 : 0), s * z0 + u * spread * (row > 3 ? 1.15 : 1), row > 1 ? er * 0.86 : er * 1.3); } }
  else if (d.engines === 'tips') { const t = tips.length ? tips : [[X0 + L * 0.2, 0, root + 13], [X0 + L * 0.2, 0, -root - 13]]; if (!tips.length) for (const p of t) k.strut('hull', [p[0] + 4, 0, p[2] * 0.4], [p[0], p[1], p[2]], 1.6); t.forEach(p => pod(p[0] - 4, p[1], p[2], er * 0.95)); if (n > 2) k.drive(X0 - 0.4, tail.y, 0, er * 1.1); if (off && n > 2) k.both(s => k.drive(X0 - 0.4, 0, s * z0, er * 0.8)); }
  else if (d.engines === 'ring') { const R = Math.max(tail.w + z0, tail.h, 4) + er * 2.6, x = X0 + 5; k.ring('steel', R, 1, x + 3, 0, 0, 0, P / 2); ringOf(Math.max(2, n), g => { const y = S(g) * R, z = C(g) * R; k.strut('steel', [x + 7, y * 0.3, z * 0.3], [x + 3, y, z], 0.9); pod(x - 3, y, z, er * 0.8); }, P / 2); }
  else { const y = -(at(X0 + L * 0.25).h + er * 2.1); for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * er * 3.1; k.strut('steel', [X0 + L * 0.24, -1, clamp(z, -root, root) * 0.7], [X0 + L * 0.18, y, z], 1); pod(X0 + 1, y, z, er * 0.9); } }
  // nose
  const nose = X1, f = at(X1 - L * 0.14); for (const s of sides) { const z = s * z0;
    if (d.nose === 'fork') for (const e of [1, -1]) k.loft('navy', [[nose - L * 0.2, 1.4, 1.2, 0, 3, z + e * f.w], [nose - L * 0.06, 1.7, 1.4, 0, 3, z + e * (f.w + 1.2)], [nose + 13, 0.25, 0.35, 0, 2, z + e * (f.w * 0.6 + 1)]], 16).ball('sunny', 0.5, nose + 13, 0, z + e * (f.w * 0.6 + 1));
    else if (d.nose === 'spear') { k.cyl('steel', 0.7, 1.1, 30, nose + 9, 0, z, 0, 0, -P / 2); for (const x of [2, 9, 16]) k.ring('ion', 2.4 - x * 0.06, 0.24, nose + x, 0, z, 0, P / 2); }
    else if (d.nose === 'dish') k.lathe('brass', [[0.4, 0], [4, 1], [7, 3.4], [8.6, 7], [8.3, 7.1], [6.4, 3.8], [3.6, 1.6], [0.4, 0.7]].map(p => [p[0], p[1]]), nose - 3, 0, z, 0, 0, -P / 2).strut('steel', [nose - 2, 0, z], [nose + 9, 0, z], 0.3).ball('sunny', 0.8, nose + 9, 0, z);
    else if (d.nose === 'ram') k.loft('steel', [[nose - L * 0.2, f.w * 1.1, f.h * 1.05, f.y, 4, z], [nose - 3, f.w * 1.05, f.h * 0.9, f.y, 4, z], [nose + 7, f.w * 0.4, f.h * 0.5, f.y, 3, z], [nose + 11, 0.4, 0.4, f.y, 2, z]], 20);
    else if (d.nose === 'eye') k.ball('ion', Math.min(4.4, f.h * 0.85 + 0.8), nose - L * 0.05, f.y, z).ring('brass', Math.min(5, f.h + 1.2), 0.6, nose - L * 0.06, f.y, z, 0, P / 2); }
  // bridge
  const bx = X0 + L * 0.62, b = at(bx), by = off ? 2.6 * d.tall : b.y + b.h * 0.92; if (d.bridge === 'canopy') k.loft('steel', [[bx - 7, 0.6, 0.5, by, 2], [bx - 1, 2.2, 1.7, by + 0.4, 2], [bx + 8, 0.4, 0.4, by - 0.2, 2]], 18).box('cool', 3, 0.4, 2.2, bx + 1, by + 1.9, 0); else if (d.bridge === 'dome') k.ball('hull', 3.2, bx, by - 0.2, 0).ring('cool', 3.3, 0.25, bx, by + 0.7, 0, P / 2).cyl('steel', 0.2, 0.3, 4, bx, by + 4.6, 0); else if (d.bridge === 'tower') k.box('hull', 9, 4, 6, bx - 3, by + 1.4, 0).box('navy', 6, 3, 4.4, bx - 3.4, by + 4.6, 0).box('cool', 0.4, 1, 4, bx - 0.3, by + 4.8, 0).box('steel', 1, 5, 0.6, bx - 5, by + 8, 0); else if (d.bridge === 'sail') { const sh = new THREE.Shape(); sh.moveTo(7, -1); sh.lineTo(-5, 13); sh.lineTo(-10, 13); sh.lineTo(-8, -1); const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 1 }); g.translate(bx - 4, by, -0.5); k.add('navy', g); k.box('cool', 2.4, 0.5, 1.8, bx - 5, by + 9, 0); }
  // fittings
  for (let i = 0; i < d.turrets; i++) { const s = i % 2 ? -1 : 1, x = X0 + L * (0.3 + 0.1 * Math.floor(i / 2)), g = at(x), z = s * (z0 + g.w * 0.5); k.gun(x, g.y + g.h * 0.8, z, 0.85); }
  for (let i = 0; i < d.spines; i++) { const x = X0 + L * (0.1 + 0.62 * i / Math.max(1, d.spines - 1)), g = at(x); for (const s of sides) k.strut('brass', [x, g.y + g.h * 0.8, s * z0], [x - 7, g.y + g.h + 7 - Math.abs(i / Math.max(1, d.spines - 1) - 0.4) * 5, s * z0], 0.45); }
  if (d.lights) for (const s of sides) for (const e of off ? [s] : [1, -1]) for (const t of [0.26, 0.44, 0.6]) { const x = X0 + L * t, g = at(x); k.box('ion', L * 0.11, 0.3, 0.3, x, g.y, s * z0 + e * (g.w + 0.05)); }
  return k.done();
}
