// Stations, yards, gates and traffic. Built from simple parts, merged by material; groups with userData.spin turn slowly.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { plated, patch, shader, gfx, clock, NOISE, deadMat } from './materials.js';
import { foeModel } from './foes.js';
const P = Math.PI, C = Math.cos, S = Math.sin;
const glow = (c, i) => new (gfx.tier ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ color: 0, emissive: c, emissiveIntensity: i });
const RECIPES = {
  ivory: () => plated({ color: 0xbfbdb6, roughness: 0.5, metalness: 0.35 }, { cell: 9, tone: 0.12, win: 0.5, paint: [0.05, 0.13, 0.36], depth: 0.05, wear: 0.45 }),
  grey: () => plated({ color: 0x7d838c, roughness: 0.5, metalness: 0.7 }, { cell: 5, tone: 0.22, depth: 0.12 }),
  dark: () => plated({ color: 0x272b33, roughness: 0.55, metalness: 0.75 }, { cell: 4, tone: 0.3, depth: 0.1 }),
  blue: () => plated({ color: 0x24478c, roughness: 0.42, metalness: 0.5 }, { cell: 6, tone: 0.16, depth: 0.1 }),
  rust: () => plated({ color: 0x6e5a4c, roughness: 0.65, metalness: 0.5 }, { cell: 14, tone: 0.14, depth: 0.06, wear: 0.7 }),
  cell: () => !gfx.tier ? new THREE.MeshLambertMaterial({ color: 0x17306e, side: THREE.DoubleSide }) : patch(new THREE.MeshStandardMaterial({ color: 0x0c1c4a, roughness: 0.18, metalness: 0.8, side: THREE.DoubleSide }), `
    vec2 su=abs(vObjN.y)>.5?vObj.xz:vObj.xy;float sf=max(length(dFdx(su)),length(dFdy(su)));float s=max(seam(su/3.,vec2(3.),.08,sf),seam(su/12.,vec2(12.),.3,sf));diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.7*h3(vec3(floor(su/3.),1.))),vec3(.6,.62,.66),s);roughnessFactor+=s*.4;`),
  warm: () => glow(0xffd29a, 2.2), cool: () => glow(0x9fd4ff, 2.4), red: () => glow(0xff3020, 3), gold: () => glow(0xffa040, 3),
  land: () => !gfx.tier ? new THREE.MeshLambertMaterial({ color: 0x3f6a35, emissive: 0x14260f }) : patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), `
    float a=n3(vObj*.045)*.6+n3(vObj*.13)*.3+n3(vObj*.5)*.1;vec3 q=mix(vec3(.05,.2,.32),vec3(.16,.32,.1),smoothstep(.46,.49,a));q=mix(q,vec3(.33,.36,.17),smoothstep(.55,.64,a));q=mix(q,vec3(.55,.52,.46),smoothstep(.68,.74,a));diffuseColor.rgb=q;roughnessFactor=a<.47?.15:.9;H=max(a,.47)*3.;`,
    'totalEmissiveRadiance+=diffuseColor.rgb*.28+vec3(1.,.75,.4)*step(.93,h3(floor(vObj*.7)))*step(.5,n3(vObj*.05+4.))*.9;'),
  film: () => shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: clock }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + 'varying vec3 p;uniform float t;void main(){float r=length(p.yz)/92.;float n=n3(vec3(p.yz*.022,t*.3))*.7+n3(vec3(p.yz*.06,t*.6))*.3;float w=pow(n,2.)*smoothstep(1.,.55,r);gl_FragColor=vec4(mix(vec3(.1,.3,1.),vec3(.7,.95,1.),n)*(.3+w*1.5),w*.9);}'.replace('void main', 'vec2 C2(float a){return vec2(cos(a),sin(a));}void main') }),
};
// Made on first use, so nothing is compiled for a structure the player never meets.
const made = {}, M = new Proxy(made, { get: (t, k) => t[k] ||= RECIPES[k]() });
class Kit {
  constructor() { this.parts = {}; this.subs = []; }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv'); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)); (this.parts[mat] ||= []).push(g); return this; }
  box(mat, l, h, w, ...r) { return this.add(mat, new THREE.BoxGeometry(l, h, w), ...r); }
  cyl(mat, r0, r1, h, ...r) { return this.add(mat, new THREE.CylinderGeometry(r0, r1, h, Math.max(8, Math.min(32, Math.round(r0 * 0.7 + 10)))), ...r); }
  ring(mat, R, t, ...r) { return this.add(mat, new THREE.TorusGeometry(R, t, gfx.tier ? 8 : 5, Math.round((R * 0.5 + 24) * (gfx.tier ? 1 : 0.5))), ...r); }
  ball(mat, r, ...a) { return this.add(mat, new THREE.SphereGeometry(r, 28, 18), ...a); }
  lathe(mat, pts, ...r) { return this.add(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 40), ...r); }
  strut(mat, a, b, r) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), gfx.tier ? 6 : 3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(0.5); return this.add(mat, g, m.x, m.y, m.z); }
  truss(mat, a, b, w, n, r = 0.8) { // square lattice beam
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), T = d.clone().normalize(), u = new THREE.Vector3().crossVectors(T, Math.abs(T.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w), v = new THREE.Vector3().crossVectors(T, u); const at = (i, k) => A.clone().addScaledVector(d, i / n).addScaledVector(u, k & 1 ? 1 : -1).addScaledVector(v, k & 2 ? 1 : -1).toArray(), o = [0, 1, 3, 2];
    for (let k = 0; k < 4; k++) { this.strut(mat, at(0, k), at(n, k), r); for (let i = 0; i < n; i++) this.strut(mat, at(i, o[k]), at(i + 1, o[(k + 1) % 4]), r * 0.6); } return this; }
  clutter(n, R, y, h, seed = 1) { if (!gfx.tier) n = Math.round(n / 3); let s = seed * 7919; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = r() * 2 * P, w = 2 + r() * 6; this.box(r() < 0.6 ? 'grey' : 'dark', 2 + r() * 3, 2 + r() * h, w, C(a) * R, y + (r() - 0.5) * h, -S(a) * R, 0, a); } return this; }
  sub(speed, axis = 'y') { const k = new Kit(); k.speed = speed; k.axis = axis; this.subs.push(k); return k; }
  done() { const g = new THREE.Group(); for (const m in this.parts) { const o = new THREE.Mesh(mergeGeometries(this.parts[m]), M[m]); o.castShadow = o.receiveShadow = !/warm|cool|red|gold|film|land/.test(m); g.add(o); } for (const k of this.subs) { const o = k.done(); o.userData.spin = [k.axis, k.speed]; g.add(o); } return g; }
}
const ringOf = (n, fn, off = 0) => { for (let i = 0; i < n; i++) fn(i / n * 2 * P + off, i); };

export const STRUCT = {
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
let cold; const coldRock = () => cold ||= !gfx.tier ? new THREE.MeshLambertMaterial({ color: 0x3a3634 }) : patch(new THREE.MeshStandardMaterial({ color: 0x4b4645, roughness: 0.8, metalness: 0.3 }), 'vec3 q=vObj*.12;float c=n3(q*3.),e=n3(q*11.);H=(c+e*.4)*.7;diffuseColor.rgb*=.35+.9*c;');
