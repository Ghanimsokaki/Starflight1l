// Stations, yards, gates and traffic. Built from simple parts, merged by material; groups with userData.spin turn slowly.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plated, patch, shader, gfx, clock, NOISE, deadMat, stoneMat, sheet } from './materials.js';
import { foeModel } from './foes.js';
import { sunMesh } from './fx.js';
const P = Math.PI, C = Math.cos, S = Math.sin;
const glow = (c, i) => new (gfx.tier ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ color: 0, emissive: c, emissiveIntensity: i });
const RECIPES = {
  hull: () => plated({ color: 0xc4c8ce, roughness: 0.4, metalness: 0.55 }, { cell: 2.6, tone: 0.18, win: 0.45, paint: [0.06, 0.16, 0.42], depth: 0.05, wear: 0.7 }),
  navy: () => plated({ color: 0x2a4c8e, roughness: 0.36, metalness: 0.6 }, { cell: 2.8, tone: 0.18, depth: 0.05, wear: 0.7 }),
  steel: () => plated({ color: 0x565c66, roughness: 0.42, metalness: 0.8 }, { cell: 2, tone: 0.28, depth: 0.05 }),
  night: () => plated({ color: 0x1a1d26, roughness: 0.3, metalness: 0.85 }, { cell: 3.4, tone: 0.4, depth: 0.04, wear: 0.5 }),
  scrap: () => plated({ color: 0x8a7a5c, roughness: 0.7, metalness: 0.45 }, { cell: 2.2, tone: 0.7, paint: [0.05, 0.3, 0.24], depth: 0.08, wear: 1.3 }),
  brass: () => plated({ color: 0x9c7a3c, roughness: 0.35, metalness: 0.9 }, { cell: 2.4, tone: 0.2, depth: 0.04 }),
  acid: () => glow(0x7dff6a, 2.2), ion: () => glow(0x6fb6ff, 2.6), sunny: () => glow(0xffcf7a, 2.4),
  ivory: () => plated({ color: 0xbfbdb6, roughness: 0.5, metalness: 0.35 }, { cell: 9, tone: 0.12, win: 0.5, paint: [0.05, 0.13, 0.36], depth: 0.05, wear: 0.45 }),
  grey: () => plated({ color: 0x7d838c, roughness: 0.5, metalness: 0.7 }, { cell: 5, tone: 0.22, depth: 0.12 }),
  dark: () => plated({ color: 0x272b33, roughness: 0.55, metalness: 0.75 }, { cell: 4, tone: 0.3, depth: 0.1 }),
  blue: () => plated({ color: 0x24478c, roughness: 0.42, metalness: 0.5 }, { cell: 6, tone: 0.16, depth: 0.1 }),
  rust: () => plated({ color: 0x6e5a4c, roughness: 0.65, metalness: 0.5 }, { cell: 14, tone: 0.14, depth: 0.06, wear: 0.7 }),
  cell: () => !gfx.tier ? new THREE.MeshLambertMaterial({ color: 0x17306e, side: THREE.DoubleSide }) : patch(new THREE.MeshStandardMaterial({ color: 0x0c1c4a, roughness: 0.18, metalness: 0.8, side: THREE.DoubleSide }), `
    vec2 su=abs(vObjN.y)>.5?vObj.xz:vObj.xy;float sf=max(length(dFdx(su)),length(dFdy(su)));float s=max(seam(su/3.,vec2(3.),.08,sf),seam(su/12.,vec2(12.),.3,sf));diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.7*h3(vec3(floor(su/3.),1.))),vec3(.6,.62,.66),s);roughnessShift=s*.4;`),
  grove: () => new (gfx.tier ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ color: 0x3f7a35, flatShading: true }),
  pane: () => new (gfx.tier ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ color: 0xbfe4ff, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, ...(gfx.tier ? { roughness: 0.05, metalness: 0.3 } : {}) }),
  stone: () => stoneMat(gfx.tier ? 0x85766b : 0x7b6c62, 0.011),
  beam: () => shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: 'varying float d;varying vec3 n,v;void main(){d=abs(position.x)/526.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float d;varying vec3 n,v;void main(){float a=pow(max(0.,1.-d),1.6)*pow(abs(dot(n,v)),1.5)*.5;gl_FragColor=vec4(vec3(1.,.86,.6),a);}' }),
  warm: () => glow(0xffd29a, 2.2), cool: () => glow(0x9fd4ff, 2.4), red: () => glow(0xff3020, 3), gold: () => glow(0xffa040, 3),
  land: () => !gfx.tier ? new THREE.MeshLambertMaterial({ color: 0x3f6a35, emissive: 0x14260f }) : patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), `
    float a=n3(vObj*.045)*.6+n3(vObj*.13)*.3+n3(vObj*.5)*.1;vec3 q=mix(vec3(.05,.2,.32),vec3(.16,.32,.1),smoothstep(.46,.49,a));q=mix(q,vec3(.33,.36,.17),smoothstep(.55,.64,a));q=mix(q,vec3(.55,.52,.46),smoothstep(.68,.74,a));diffuseColor.rgb=q;if(a<.47)roughnessShift=-.75;else{vec3 sl;vec4 r=tile(tR,vObj,vObjN,.012,sl);SL=sl;diffuseColor.rgb*=.5+.9*r.b;}`,
    'totalEmissiveRadiance+=diffuseColor.rgb*.28+vec3(1.,.75,.4)*step(.93,h3(floor(vObj*.7)))*step(.5,n3(vObj*.05+4.))*.9;'),
  film: () => shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: clock, tG: sheet.grain }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec3 p;uniform float t;uniform sampler2D tG;void main(){float r=length(p.yz)/92.,a=atan(p.z,p.y)*.159;float k=log(max(r,.02));vec2 u=vec2(a*2.+k*.55-t*.05,k*.5+t*.22);float n=texture2D(tG,u).r,f=texture2D(tG,vec2(a*4.+k*.9-t*.09,k*.9+t*.4)).b;float edge=smoothstep(1.,.86,r);float w=(pow(f,11.)*.8+pow(n,3.)*.55)*edge*smoothstep(.02,.4,r);float eye=exp(-r*r*60.)*.6;gl_FragColor=vec4(mix(vec3(.08,.26,1.),vec3(.6,.92,1.),f)*(w*1.1+eye)+vec3(.3,.6,1.)*smoothstep(.78,1.,r)*edge*.3,min(1.,w*.8+eye+smoothstep(.8,1.,r)*edge*.35));}' }),
};
// Made on first use, so nothing is compiled for a structure the player never meets.
const made = {}; export const M = new Proxy(made, { get: (t, k) => t[k] ||= RECIPES[k]() });
export class Kit {
  constructor() { this.parts = {}; this.subs = []; }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); (this.parts[mat] ||= []).push(g); return this; }
  box(mat, l, h, w, ...r) { return this.add(mat, new THREE.BoxGeometry(l, h, w), ...r); }
  cyl(mat, r0, r1, h, ...r) { return this.add(mat, new THREE.CylinderGeometry(r0, r1, h, Math.max(8, Math.min(32, Math.round(r0 * 0.7 + 10)))), ...r); }
  ring(mat, R, t, ...r) { return this.add(mat, new THREE.TorusGeometry(R, t, gfx.tier ? 8 : 5, Math.round((R * 0.5 + 24) * (gfx.tier ? 1 : 0.5))), ...r); }
  ball(mat, r, ...a) { return this.add(mat, new THREE.SphereGeometry(r, 28, 18), ...a); }
  lathe(mat, pts, ...r) { return this.add(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 40), ...r); }
  // A hull skinned over cross-sections: [x, half-width, half-height, centre y, squareness, centre z]
  loft(mat, secs, seg = 28, mirror = false) {
    const P2 = (q, i) => { const a = i / seg * 2 * P, e = 2 / (q[4] || 2), c = C(a), s = S(a); return [q[0], (q[3] || 0) + Math.sign(s) * Math.pow(Math.abs(s), e) * q[2], (q[5] || 0) + Math.sign(c) * Math.pow(Math.abs(c), e) * q[1]]; }, sub = 4, all = [];
    for (let i = 0; i < secs.length - 1; i++) for (let k = 0; k < (gfx.tier ? sub : 2); k++) { const n = gfx.tier ? sub : 2, t = k / n, u = t * t * (3 - 2 * t) * 0.5 + t * 0.5, a = secs[i], b = secs[i + 1]; all.push([0, 1, 2, 3, 4, 5].map(j => { const A = a[j] ?? (j === 4 ? 2 : 0), B = b[j] ?? (j === 4 ? 2 : 0); return A + (B - A) * (j ? u : t); })); } all.push(secs.at(-1));
    const pos = [], idx = []; all.forEach(q => { for (let i = 0; i <= seg; i++) pos.push(...P2(q, i)); }); const w = seg + 1; for (let r = 0; r < all.length - 1; r++) for (let i = 0; i < seg; i++) { const a = r * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, b, c, b, d, c); }
    for (const [r, f] of [[0, 1], [all.length - 1, 0]]) { const q = all[r], c = pos.length / 3; pos.push(q[0], q[3] || 0, q[5] || 0); for (let i = 0; i < seg; i++) f ? idx.push(c, r * w + i + 1, r * w + i) : idx.push(c, r * w + i, r * w + i + 1); }
    // The skin must face outwards whichever way the sections run, so measure the volume and turn it if it comes out negative.
    const make = z => { const v = pos.map((q, i) => i % 3 === 2 ? q * z : q); let vol = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; vol += v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(vol < 0 ? idx.flatMap((q, i) => i % 3 ? [] : [idx[i], idx[i + 2], idx[i + 1]]) : idx); g.computeVertexNormals(); return g; };
    this.add(mat, make(1)); if (mirror) this.add(mat, make(-1)); return this;
  }
  both(fn) { fn(1); fn(-1); return this; }
  drive(x, y, z, r) { (this.drives ||= []).push([x, y, z, r]); this.cyl('steel', r * 1.25, r * 0.95, r * 1.6, x + r * 0.5, y, z, 0, 0, P / 2).cyl('ion', r * 0.86, r * 0.86, 0.3, x - r * 0.36, y, z, 0, 0, P / 2); return this; }
  gun(x, y, z, k = 1, up = 1) { this.cyl('steel', 1.1 * k, 1.3 * k, 0.6 * k, x, y, z).box('hull', 1.9 * k, 0.8 * k, 1.3 * k, x + 0.2 * k, y + 0.5 * k * up, z); for (const s of [0.32, -0.32]) this.cyl('steel', 0.14 * k, 0.16 * k, 2.6 * k, x + 2 * k, y + 0.6 * k * up, z + s * k, 0, 0, P / 2); return this; }
  strut(mat, a, b, r) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), gfx.tier ? 6 : 3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(0.5); return this.add(mat, g, m.x, m.y, m.z); }
  truss(mat, a, b, w, n, r = 0.8) { // square lattice beam
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), T = d.clone().normalize(), u = new THREE.Vector3().crossVectors(T, Math.abs(T.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w), v = new THREE.Vector3().crossVectors(T, u); const at = (i, k) => A.clone().addScaledVector(d, i / n).addScaledVector(u, k & 1 ? 1 : -1).addScaledVector(v, k & 2 ? 1 : -1).toArray(), o = [0, 1, 3, 2];
    for (let k = 0; k < 4; k++) { this.strut(mat, at(0, k), at(n, k), r); for (let i = 0; i < n; i++) this.strut(mat, at(i, o[k]), at(i + 1, o[(k + 1) % 4]), r * 0.6); } return this; }
  clutter(n, R, y, h, seed = 1) { if (!gfx.tier) n = Math.round(n / 3); let s = seed * 7919; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = r() * 2 * P, w = 2 + r() * 6; this.box(r() < 0.6 ? 'grey' : 'dark', 2 + r() * 3, 2 + r() * h, w, C(a) * R, y + (r() - 0.5) * h, -S(a) * R, 0, a); } return this; }
  sub(speed, axis = 'y') { const k = new Kit(); k.speed = speed; k.axis = axis; this.subs.push(k); return k; }
  // A jointed part: built around its own hinge at (x, y, z), swaying as js/motion.js describes. Joints can hold joints.
  joint(x, y, z, sway, rx = 0, ry = 0, rz = 0) { const k = new Kit(); Object.assign(k, { hinge: [x, y, z], turned: [rx, ry, rz], sway }); this.subs.push(k); return k; }
  done() { const g = new THREE.Group(); for (const m in this.parts) { const o = new THREE.Mesh(mergeGeometries(this.parts[m]), M[m]); o.castShadow = o.receiveShadow = !/warm|cool|red|gold|film|land|acid|ion|sunny|beam|pane/.test(m); o.userData.mat = m; if (m === 'hull' || m === 'night') o.userData.hull = 'Hull'; g.add(o); } if (this.drives) g.userData.drives = this.drives; for (const k of this.subs) { const o = k.done(); if (k.hinge) { o.position.set(...k.hinge); o.rotation.set(...k.turned); if (k.sway) o.userData.sway = k.sway; g.userData.alive = true; } else o.userData.spin = [k.axis, k.speed]; g.add(o); } return g; }
}
export const ringOf = (n, fn, off = 0) => { for (let i = 0; i < n; i++) fn(i / n * 2 * P + off, i); };

export const STRUCT = {
  // The Great Lantern: a lighthouse for ships, with two turning beams.
  lantern() {
    const k = new Kit(); k.lathe('ivory', [[0, -190], [34, -186], [44, -160], [30, -140], [20, -90], [15, 0], [13, 70], [24, 84], [26, 92], [12, 96]]).lathe('blue', [[21.8, -100], [17.8, -40], [17.4, -40]]).lathe('blue', [[16.2, 0], [14.9, 44], [14.4, 44]]).ball('warm', 13, 0, 112, 0).lathe('brass', [[18, 128], [15, 136], [6, 146], [1, 164], [0, 165]]); ringOf(8, a => k.strut('brass', [C(a) * 17, 94, S(a) * 17], [C(a) * 17, 130, S(a) * 17], 0.8)); k.ring('warm', 27, 0.7, 0, 88, 0, P / 2).ring('dark', 45, 2, 0, -160, 0, P / 2).clutter(40, 24, -120, 16, 3).clutter(30, 40, -166, 10, 5).ball('red', 1.6, 0, 168, 0);
    ringOf(5, a => { k.truss('grey', [C(a) * 34, -164, S(a) * 34], [C(a) * 96, -178, S(a) * 96], 2.4, 7, 0.6).box('ivory', 20, 10, 14, C(a) * 104, -180, S(a) * 104, 0, -a).box('cool', 21, 1, 9, C(a) * 104, -180, S(a) * 104, 0, -a); }); const b = k.sub(0.3); for (const s of [1, -1]) b.add('beam', new THREE.CylinderGeometry(46, 6, 520, 28, 1, true), s * 266, 112, 0, 0, 0, -s * P / 2); return k.done();
  },
  // Orchard domes: glass over real trees.
  dome() {
    const k = new Kit(); k.cyl('ivory', 20, 26, 40, 0, -34, 0).cyl('dark', 30, 30, 6, 0, -16, 0).truss('grey', [0, -54, 0], [0, -120, 0], 5, 8, 0.8).box('cell', 110, 1, 30, 0, -112, 0).box('cell', 30, 1, 110, 0, -110, 0).ball('red', 1.6, 0, -124, 0); [[0, 0, 46], [104, 14, 32], [-52, 6, 34, 90], [-52, 6, 34, -90]].forEach(([x, y, R, z = 0], i) => { k.cyl('ivory', R + 2, R * 0.72, R * 0.42, x, y - R * 0.21, z).ring('warm', R + 2.4, 0.6, x, y, z, P / 2).cyl('land', R, R, 1.4, x, y + 0.6, z); for (let j = 0; j < 7 + i; j++) { const a = j * 2.4, d = R * (0.25 + (j % 4) * 0.17), h = 5 + (j % 3) * 3; k.cyl('rust', 0.7, 1.1, h, x + C(a) * d, y + 1 + h / 2, z + S(a) * d).add('grove', new THREE.IcosahedronGeometry(4 + (j % 3) * 1.6, 1), x + C(a) * d, y + h + 3, z + S(a) * d); } k.add('pane', new THREE.SphereGeometry(R, 24, 12, 0, 2 * P, 0, P / 2), x, y, z); for (let j = 0; j < 4; j++) k.add('grey', new THREE.TorusGeometry(R, 0.5, 5, 40, P), x, y, z, 0, j * P / 4); if (i) k.truss('grey', [x * 0.35, -4, z * 0.35], [x * 0.74, y - 4, z * 0.74], 3.4, 6, 0.8); }); return k.clutter(24, 25, -36, 16, 4).done();
  },
  // The Great Armillary: an observatory of nested, turning hoops.
  armillary() {
    const k = new Kit(); k.ball('ivory', 24, 0, 0, 0).ring('blue', 24.6, 2.4, 0, 0, 0, P / 2).ring('warm', 26, 0.5, 0, 4, 0, P / 2).lathe('brass', [[0.5, 24], [9, 27], [15, 34], [18, 44], [17.4, 44.4], [13, 35], [8, 29], [0.5, 26]]).strut('grey', [0, 25, 0], [0, 52, 0], 0.6).ball('red', 1.4, 0, 53, 0).truss('grey', [0, -24, 0], [0, -150, 0], 6, 14, 1).box('ivory', 40, 16, 26, 0, -156, 0).box('cool', 41, 3, 18, 0, -154, 0).clutter(20, 16, -156, 12, 8); [[70, 0.07, 'x'], [98, -0.05, 'z'], [128, 0.035, 'x']].forEach(([R, sp, ax], i) => { const s = k.sub(sp, ax); s.ring(['brass', 'ivory', 'blue'][i], R, 3.4 - i * 0.5, 0, 0, 0, i * 0.6, i * 0.9).ring('warm', R + 3.4, 0.4, 0, 0, 0, i * 0.6, i * 0.9); const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(i * 0.6, i * 0.9, 0)); for (let j = 0; j < 4 + i; j++) { const a = j / (4 + i) * 2 * P, v = new THREE.Vector3(C(a) * R, S(a) * R, 0).applyMatrix4(m); s.ball(['gold', 'cool', 'warm'][j % 3], 3 + (j % 2) * 2, v.x, v.y, v.z); } }); return k.done();
  },
  // Foundry: a hollowed rock with fires inside.
  foundry() {
    const k = new Kit(), g = new THREE.IcosahedronGeometry(84, gfx.tier ? 14 : 6), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).divideScalar(84); const f = 0.86 + 0.1 * S(v.x * 5 + v.y * 4) + 0.08 * S(v.y * 9 - v.z * 6) + 0.05 * S(v.z * 17 + v.x * 13), bite = Math.max(0, v.dot(new THREE.Vector3(0.72, 0.28, 0.63).normalize()) - 0.62); p.setXYZ(i, v.x * 84 * f * 1.25 * (1 - bite * 1.5), v.y * 84 * f * 0.86 * (1 - bite * 1.5), v.z * 84 * f * (1 - bite * 1.5)); } g.computeVertexNormals(); k.add('stone', g);
    const D = [0.72, 0.28, 0.63]; for (let i = 0; i < 4; i++) k.ball('gold', 7 - i, D[0] * (38 + i * 7) + (i - 1.5) * 9, D[1] * 46 + (i % 2) * 9 - 4, D[2] * (38 + i * 7) - (i - 1.5) * 9); k.truss('grey', [50, 40, 6], [16, 40, 74], 4, 9, 1).truss('grey', [66, -18, 14], [34, -18, 78], 4, 9, 1).strut('dark', [33, 40, 40], [36, 14, 44], 0.6).box('rust', 14, 7, 14, 36, 11, 44).box('ivory', 46, 20, 30, -10, 76, 0).box('dark', 52, 5, 36, -10, 64, 0).box('warm', 47, 1.4, 20, -10, 79, 0); for (let i = 0; i < 3; i++) k.cyl('rust', 5, 7, 50 + i * 12, -52 + i * 17, 76 + i * 6, -30).ball('gold', 3.6, -52 + i * 17, 103 + i * 12, -30); k.both(s => k.truss('grey', [-70, -10, s * 34], [-150, -22, s * 48], 4, 9, 0.9).box('blue', 26, 12, 14, -158, -24, s * 48).box('cool', 1.4, 7, 9, -172, -24, s * 48)); return k.clutter(18, 26, 78, 10, 6).done();
  },
  // Sun loom: threads of light spun between two masts.
  loom() {
    const k = new Kit(); k.both(s => { k.truss('grey', [0, -150, s * 120], [0, 150, s * 120], 5, 26, 1).ball('ivory', 13, 0, 0, s * 120).ring('blue', 14, 1.6, 0, 0, s * 120, P / 2).ring('warm', 15.4, 0.4, 0, 0, s * 120, P / 2); for (const y of [150, -150]) k.ball('gold', 5, 0, y, s * 120).ring('brass', 9, 0.8, 0, y, s * 120, P / 2); }); for (let i = 0; i < 13; i++) { const y = -138 + i * 23; k.strut(i % 3 ? 'gold' : 'warm', [0, y, -115], [0, -y * 0.8, 115], 0.45); } for (const [y, z] of [[70, 0], [-70, 0]]) k.box('cell', 1, 84, 150, 14, y, z).truss('grey', [0, y, 0], [12, y, 0], 3, 2, 0.6); return k.truss('grey', [0, 0, -106], [0, 0, 106], 4, 18, 0.9).box('ivory', 34, 18, 26, -10, 0, 0).box('cool', 35, 2, 18, -10, 3, 0).clutter(16, 15, 0, 14, 7).done();
  },
  // Star fort: a five-pointed wall of guns that guards a frontier.
  fort() {
    const k = new Kit(), sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * P, R = i % 2 ? 62 : 118; i ? sh.lineTo(C(a) * R, S(a) * R) : sh.moveTo(C(a) * R, S(a) * R); } const g = new THREE.ExtrudeGeometry(sh, { depth: 24, bevelEnabled: true, bevelSize: 5, bevelThickness: 5, bevelSegments: 2 }); g.rotateX(P / 2); g.translate(0, 12, 0); k.add('ivory', g); k.cyl('blue', 40, 46, 20, 0, 24, 0).cyl('ivory', 22, 28, 30, 0, 46, 0).cyl('dark', 25, 25, 5, 0, 63, 0).ring('warm', 26, 0.7, 0, 63, 0, P / 2).truss('grey', [0, 66, 0], [0, 110, 0], 3, 8, 0.7).ball('red', 2, 0, 112, 0).cyl('dark', 36, 20, 40, 0, -36, 0).ball('cool', 14, 0, -56, 0); ringOf(5, a => { const x = C(a), z = S(a); k.cyl('dark', 11, 13, 10, x * 96, 22, z * 96).ball('blue', 8, x * 96, 28, z * 96); for (const s of [2.4, -2.4]) k.strut('grey', [x * 96 - z * s, 29, z * 96 + x * s], [x * 126 - z * s, 34, z * 126 + x * s], 1.4); k.ball('gold', 1.6, x * 121, 0, z * 121); }); return k.clutter(40, 52, 20, 12, 3).done();
  },
  // A racing hoop.
  hoop() { const k = new Kit(); ringOf(12, (a, i) => k.box(i % 2 ? 'blue' : 'ivory', 7, 9, 27, 0, C(a) * 52, S(a) * 52, a)); k.ring('warm', 47, 0.9, 0, 0, 0, 0, P / 2); return k.done(); },
  // Trade post: a stack of mismatched decks around a brass mast.
  post() {
    const k = new Kit(); k.cyl('steel', 5, 5, 170, 0, 0, 0).cyl('brass', 2, 5, 50, 0, 108, 0).ball('gold', 3, 0, 135, 0); [[44, 14, 40, 6], [62, 10, 8, 8], [36, 16, -26, 5], [52, 8, -56, 7]].forEach(([R, h, y, n], i) => { k.cyl(i % 2 ? 'rust' : 'ivory', R, R * 0.92, h, 0, y, 0).ring('warm', R + 0.4, 0.6, 0, y + h * 0.2, 0, P / 2).clutter(16, R * 0.6, y + h * 0.7, 8, i + 3); ringOf(n, a => { const c = C(a), s = -S(a); k.truss('grey', [c * R, y, s * R], [c * (R + 30), y, s * (R + 30)], 1.6, 4, 0.4).box(i % 2 ? 'blue' : 'rust', 16, 9, 11, c * (R + 36), y, s * (R + 36), 0, a); }, i * 0.4); }); k.lathe('grey', [[1, 76], [16, 82], [24, 92], [23, 93], [14, 84], [1, 78]], 0, 0, 0, 0.3); return k.done();
  },
  // A knot of light that should not be here: folded veils round something too bright to look at.
  anomaly() {
    const g = new THREE.Group(), m = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: clock, tG: sheet.grain }, vertexShader: 'varying vec3 p,n,v;uniform float t;void main(){vec3 d=normalize(position);float w=sin(d.x*4.+t*.9)*sin(d.y*5.-t*.7)+sin(d.z*6.+t*1.1)*.6;p=d;vec4 m=modelViewMatrix*vec4(position*(1.+.17*w),1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'varying vec3 p,n,v;uniform float t;uniform sampler2D tG;void main(){vec2 u=vec2(atan(p.z,p.x)*.159,p.y*.5);float a=texture2D(tG,u*vec2(2.,1.1)+t*.021).r,b=texture2D(tG,u*vec2(4.,2.3)-vec2(t*.03,t*.012)+a*.3).b;float fold=pow(b,13.)*1.1,r=pow(1.-abs(dot(n,v)),2.6);vec3 c=mix(vec3(.12,.85,.8),vec3(.95,.4,1.),smoothstep(.3,.75,a));gl_FragColor=vec4(c*(fold*1.1+r*.5)+vec3(1.)*fold*fold*.2,min(1.,fold*.6+r*.34));}' });
    for (const [r, s, ax] of [[50, 0.16, 'y'], [35, -0.34, 'x'], [21, 0.6, 'z']]) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, gfx.tier ? 14 : 6), m); o.userData.spin = [ax, s]; g.add(o); } const core = sunMesh(0x4fb8e8, 74); core.name = 'core'; g.add(core); return g;
  },
  cache() { const k = new Kit(); k.box('rust', 16, 9, 9).box('steel', 17, 1.4, 9.8, 0, 3, 0).box('steel', 17, 1.4, 9.8, 0, -3, 0).both(s => k.box('steel', 1.4, 10, 10, s * 5, 0, 0)).ball('acid', 1, 0, 6, 0).box('acid', 2, 0.6, 9.4, 0, 0, 0); const o = k.done(), g = new THREE.Group(); o.userData.spin = ['y', 0.4]; o.rotation.z = 0.5; g.add(o); return g; },
  // A whole system seen from open space.
  star() {
    const g = new THREE.Group(), sun = sunMesh(0xffffff, 640); sun.name = 'sun'; g.add(sun); const orbits = new THREE.Group(); orbits.userData.spin = ['y', 0.03];
    [[120, 9, 0x4f86c8], [170, 14, 0xc49a68], [225, 7, 0x9fb7bd]].forEach(([R, r, c], i) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), stoneMat(c, 0.05 + 0.4 / r)); o.scale.y = 0.96; o.position.set(C(i * 2.2) * R, 0, S(i * 2.2) * R); orbits.add(o); const l = new THREE.Mesh(new THREE.TorusGeometry(R, 0.35, 4, 90), new THREE.MeshBasicMaterial({ color: 0xf4ecdb, transparent: true, opacity: 0.2 })); l.rotation.x = P / 2; g.add(l); }); g.add(orbits); return g;
  },
  // Meridian Station: a spindle under a crown of solar petals.
  station() {
    const k = new Kit(); k.lathe('ivory', [[0, -170], [7, -168], [10, -120], [26, -96], [30, -60], [22, -48], [22, -20], [46, -8], [54, 6], [50, 22], [28, 34], [24, 70], [34, 84], [32, 100], [14, 112], [6, 150], [0, 152]]);
    k.ring('warm', 54.5, 0.8, 0, 6, 0, P / 2).ring('cool', 30.6, 0.6, 0, -60, 0, P / 2).ring('blue', 47, 3, 0, -10, 0, P / 2).ring('dark', 25, 4, 0, 52, 0, P / 2).clutter(46, 27, -78, 14, 3).clutter(40, 25, 60, 16, 5).clutter(30, 50, 16, 5, 8);
    ringOf(8, a => { const c = C(a), s = -S(a); k.truss('grey', [c * 24, 60, s * 24], [c * 64, 92, s * 64], 2.4, 6, 0.6); const sh = new THREE.Shape(); sh.moveTo(0, -5); sh.quadraticCurveTo(60, -30, 128, -4); sh.lineTo(128, 4); sh.quadraticCurveTo(60, 30, 0, 5); const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 14 }); g.rotateX(P / 2); k.add('cell', g, c * 60, 91, s * 60, 0, a, 0); k.strut('grey', [c * 60, 90, s * 60], [c * 186, 90, s * 186], 1.4); k.ball('red', 1.6, c * 189, 90, s * 189); });
    ringOf(6, a => { const c = C(a), s = -S(a); k.truss('grey', [c * 40, 2, s * 40], [c * 116, -4, s * 116], 3.2, 8, 0.8); k.box('ivory', 26, 11, 15, c * 122, -5, s * 122, 0, a); k.box('dark', 5, 14, 19, c * 134, -5, s * 134, 0, a); k.box('cool', 1, 8, 11, c * 137, -5, s * 137, 0, a); for (const y of [-14, 5]) k.ball('gold', 1, c * 134, y, s * 134); });
    const r = k.sub(0.11); r.ring('ivory', 74, 7, 0, -84, 0, P / 2).ring('dark', 74, 3, 0, -76, 0, P / 2).ring('warm', 81, 0.7, 0, -84, 0, P / 2); ringOf(5, a => { r.strut('grey', [C(a) * 24, -84, S(a) * 24], [C(a) * 70, -84, S(a) * 70], 2.6); }); r.clutter(36, 74, -91, 5, 4); k.ball('red', 2, 0, 154, 0).ball('red', 1.6, 0, -172, 0); return k.done();
  },
  // Slipyard: open ribs around a half-finished hull.
  yard(lib) {
    const k = new Kit(); for (let i = 0; i < 6; i++) { const x = -150 + i * 60; ringOf(6, (a, j) => { const b = a + P / 3, R = 74; if (j === 4) return; k.truss('grey', [x, S(a) * R, C(a) * R], [x, S(b) * R, C(b) * R], 3.4, 7, 0.8); k.box('rust', 11, 11, 11, x, S(a) * R, C(a) * R, a); }); k.box('gold', 2, 1.4, 12, x, 60, 0); }
    ringOf(6, a => { k.truss('grey', [-158, S(a) * 74, C(a) * 74], [158, S(a) * 74, C(a) * 74], 2.6, 26, 0.7); });
    k.box('ivory', 90, 26, 34, -40, 92, 0).box('dark', 98, 6, 40, -40, 77, 0).box('ivory', 34, 16, 20, 14, 98, 0).truss('grey', [40, 92, 0], [130, 92, 0], 5, 10, 0.9).box('rust', 16, 12, 16, 96, 80, 0).strut('dark', [96, 76, 0], [96, 34, 0], 0.7).box('rust', 26, 4, 14, 96, 32, 0);
    for (const z of [58, -58]) for (let i = 0; i < 5; i++) { k.box('blue', 22, 9, 9, -110 + i * 54, -44, z).box('warm', 14, 0.8, 1, -110 + i * 54, -39, z * 0.92); } for (const x of [-150, 150]) for (const z of [64, -64]) k.ball('red', 1.8, x, 44, z);
    k.clutter(20, 20, 108, 7, 9); const g = k.done(); if (lib) { const o = lib.root.clone(); o.traverse(m => { if (m.isSprite) m.visible = false; if (m.isMesh && m.material.emissiveIntensity > 0 && m.material.emissive.getHex()) m.material = deadMat; }); o.scale.setScalar(1.45); o.position.y = -4; g.add(o); } return g;
  },
  refinery() {
    const k = new Kit(); k.truss('grey', [-130, 0, 0], [130, 0, 0], 9, 20, 1.3); for (const [x, y, z, r] of [[-84, 36, 30, 30], [-84, -34, -32, 30], [-18, 40, -34, 26], [-20, -38, 34, 26], [40, 32, 32, 21], [42, -30, -34, 21]]) { k.ball('ivory', r, x, y, z).ring('dark', r + 0.6, 1.6, x, y, z, P / 2).ring('rust', r + 0.6, 1.2, x, y, z).ring('warm', r + 1, 0.4, x, y + r * 0.42, z, P / 2).strut('rust', [x, 0, 0], [x, y, z], 3.4).strut('grey', [x + 8, 0, 0], [x + 8, y, z], 1.4); }
    for (let i = 0; i < 4; i++) { const x = 78 + i * 15; k.cyl('rust', 5, 7, 70 + (i % 2) * 24, x, 34, (i % 2 ? 10 : -10)).ring('dark', 7, 1, x, 40, (i % 2 ? 10 : -10), P / 2).ball('gold', 3.4, x, 71 + (i % 2) * 12, (i % 2 ? 10 : -10)); }
    k.box('ivory', 42, 22, 36, 104, -20, 0).box('dark', 48, 5, 42, 104, -33, 0).clutter(34, 15, 0, 16, 6); for (let i = 0; i < 9; i++) k.strut('rust', [-100 + i * 21, 12, 6], [-82 + i * 21, 12, 6], 1.8); k.strut('grey', [0, 0, 0], [0, -110, 0], 2.4).lathe('grey', [[2, -112], [18, -118], [34, -130], [33, -131], [18, -120], [2, -114]]).ball('red', 1.6, 0, -136, 0); return k.done();
  },
  // Harbour Ring: a turning world with farmland on the inside.
  ring() {
    const k = new Kit(); k.cyl('ivory', 22, 22, 78, 0, 0, 0).cyl('dark', 27, 27, 14, 0, 0, 0).ball('warm', 13, 0, 46, 0).ball('ivory', 21, 0, -40, 0).truss('grey', [0, -56, 0], [0, -120, 0], 5, 8, 0.8).box('cell', 130, 1, 30, 0, -116, 0).box('cell', 30, 1, 130, 0, -114, 0).clutter(26, 23, 10, 26, 2);
    const r = k.sub(0.05), R = 262; r.lathe('ivory', [[R, -36], [R + 14, -34], [R + 20, -18], [R + 20, 18], [R + 14, 34], [R, 36], [R - 8, 37], [R - 8, 32], [R, 31]]).lathe('ivory', [[R, -31], [R - 8, -32], [R - 8, -37], [R, -36]]).lathe('land', [[R + 1, 31], [R + 3, 18], [R + 3, -18], [R + 1, -31]]);
    for (const y of [-26, 26]) r.ring('blue', R + 18.5, 2.6, 0, y, 0, P / 2); r.ring('cool', R + 20.6, 0.7, 0, 0, 0, P / 2).clutter(110, R + 20, 0, 26, 3); ringOf(6, a => { const c = C(a), s = -S(a); r.strut('ivory', [c * 20, 0, s * 20], [c * R, 0, s * R], 5).truss('grey', [c * 40, 0, s * 40], [c * (R - 6), 0, s * (R - 6)], 7.5, 22, 0.6).box('dark', 16, 18, 22, c * 120, 0, s * 120, 0, a).ball('red', 1.8, c * (R + 24), 0, s * (R + 24)); }); return k.done();
  },
  // The Aperture: three leaning pylons holding a sheet of folded space.
  gate() {
    const k = new Kit(), arc = (R, a0, a1, n) => [...Array(n + 1)].map((_, i) => { const a = a0 + (a1 - a0) * i / n; return [0, C(a) * R, S(a) * R]; });
    for (let j = 0; j < 3; j++) { const a0 = j * 2 * P / 3 + 0.16, a1 = a0 + 1.16, pts = arc(108, a0, a1, 12); for (let i = 0; i < 12; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / 12, w = 1 - Math.abs(i - 5.5) / 8; k.box(i % 6 !== 2 ? 'ivory' : 'blue', 14 + 46 * w * w, 8 + 15 * w, 11.6, 0, C(a) * (110 + 4 * w), S(a) * (110 + 4 * w), a).box('dark', 10 + 34 * w * w, 4, 11, 0, C(a) * 100, S(a) * 100, a).box('cool', 5, 0.8, 9, 0, C(a) * 97.6, S(a) * 97.6, a); }
      const m = a0 + 0.58; k.truss('grey', [0, C(m) * 118, S(m) * 118], [-70, C(m) * 166, S(m) * 166], 5, 8, 0.9).box('ivory', 30, 16, 20, -74, C(m) * 168, S(m) * 168, m).ball('red', 2, -74, C(m) * 180, S(m) * 180); for (const p of [pts[0], pts[12]]) k.ball('cool', 4.4, p[0], p[1], p[2]); }
    k.add('film', new THREE.RingGeometry(0.5, 92, 64, 6), 0, 0, 0, 0, P / 2); return k.done();
  },
  array() {
    const k = new Kit(); k.lathe('grey', [[3, 0], [40, 7], [76, 26], [104, 56], [105, 58], [102, 58], [75, 30], [40, 11], [3, 4]]).ring('blue', 104, 2, 0, 57, 0, P / 2).ring('warm', 106, 0.5, 0, 57, 0, P / 2); ringOf(3, a => k.strut('dark', [C(a) * 78, 30, S(a) * 78], [0, 118, 0], 1.6)); k.cyl('ivory', 9, 5, 16, 0, 116, 0).ball('red', 2, 0, 127, 0);
    ringOf(24, a => k.strut('dark', [C(a) * 8, 0, S(a) * 8], [C(a) * 100, 52, S(a) * 100], 1)); k.cyl('ivory', 24, 30, 40, 0, -22, 0).clutter(28, 28, -22, 22, 7).cyl('dark', 34, 34, 7, 0, -44, 0).truss('grey', [0, -48, 0], [0, -130, 0], 6, 9, 1); for (const s of [1, -1]) k.box('cell', 96, 1, 34, s * 62, -112, 0, 0.5).strut('grey', [0, -112, 0], [s * 110, -112, 0], 1.6); k.ball('red', 2, 0, -134, 0); return k.done();
  },
  relay() {
    const k = new Kit(); k.lathe('ivory', [[0, -96], [8, -94], [16, -70], [12, -50], [12, 40], [20, 56], [30, 66], [28, 76], [15, 80]]).ball('warm', 20, 0, 94, 0).ring('dark', 21, 1.5, 0, 94, 0, P / 2); ringOf(6, a => k.strut('dark', [C(a) * 26, 74, S(a) * 26], [C(a) * 12, 122, S(a) * 12], 1.2)); k.clutter(40, 14, -10, 60, 2).clutter(20, 24, 68, 6, 6).ball('red', 1.4, 0, 126, 0).cyl('grey', 1, 2, 12, 0, 118, 0);
    for (const [R, y, sp] of [[78, 0, 0.12], [48, -46, -0.2]]) { const r = k.sub(sp); r.ring('ivory', R, 6, 0, y, 0, P / 2).ring('blue', R, 3, 0, y + 5, 0, P / 2).ring('warm', R + 6.2, 0.5, 0, y, 0, P / 2).clutter(R * 0.4, R, y - 6, 5, R); ringOf(6, a => r.truss('grey', [C(a) * 12, y, S(a) * 12], [C(a) * (R - 4), y, S(a) * (R - 4)], 2, 7, 0.5)); } return k.done();
  },
  hauler() {
    const k = new Kit(); k.truss('grey', [-44, 0, 0], [40, 0, 0], 3.6, 12, 0.6).lathe('ivory', [[0, 40], [5, 45], [9, 53], [10, 62], [7, 69], [0, 72]], 0, 1, 0, 0, 0, -P / 2).box('dark', 7, 4, 12, 50, 9, 0).box('warm', 0.8, 1.4, 9, 54, 9.4, 0).box('blue', 20, 15, 22, -50, 0, 0).box('ivory', 14, 19, 14, -47, 0, 0).clutter(14, 9, 0, 6, 3);
    for (let i = 0; i < 4; i++) { const x = 30 - i * 20; k.ring('grey', 14, 1.1, x - 9, 0, 0, 0, P / 2); for (const [y, z] of [[7, 7], [7, -7], [-7, 7], [-7, -7]]) k.add(i % 2 ? 'rust' : 'ivory', new THREE.CapsuleGeometry(5.6, 7, 5, 14), x, y, z, 0, 0, P / 2).ring('dark', 5.8, 0.5, x, y, z, 0, P / 2); }
    for (const z of [7, -7]) k.cyl('dark', 5, 3.6, 7, -62, 0, z, 0, 0, P / 2).ball('cool', 3.4, -64, 0, z); k.ball('red', 1, 0, 1, -15).ball('gold', 1, 56, 12, 0); return k.done();
  },
  // A dead reaper, cold and broken in two.
  wreck() {
    const g = new THREE.Group(); for (const [x, y, z, a, b, cut] of [[60, 10, 0, 0.3, 0.5, 1], [-70, -16, 30, -0.5, -0.7, -1]]) { const o = foeModel('scythe'); o.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position, keep = [], nn = []; for (let i = 0; i < p.count; i += 3) { const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 + 7 * S(p.getZ(i) * 0.4); if (cx * cut > -2) for (let j = 0; j < 3; j++) { keep.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j)); const n = m.geometry.attributes.normal; nn.push(n.getX(i + j), n.getY(i + j), n.getZ(i + j)); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); m.geometry = q; m.material = m.material.emissive.getHex() || m.material.color.getHex() === 0x100402 ? deadMat : coldRock(); }); o.position.set(x, y, z); o.rotation.set(a, b, a * 0.6); g.add(o); } return g;
  },
};
STRUCT.race = STRUCT.hoop;
let cold; const coldRock = () => cold ||= stoneMat(0x5b5655, 0.02, '', { roughness: 0.8, metalness: 0.3 });
