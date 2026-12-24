// Turns a paint job into materials for a ship, whether it came from a model file or was built from parts.
import * as THREE from 'three';
import { plated, weather, dress, gfx } from './materials.js';
import { LIVERY, FINISHES, paintCode, sheenCode, styleOf } from './liveries.js';
import { M } from './structures.js';
const uni = {}, src = {}, cache = {}, white = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); white.needsUpdate = true;
export const pictures = {};   // ship id -> texture the captain supplied
const uniforms = id => uni[id] ||= { pA: { value: new THREE.Color() }, pB: { value: new THREE.Color() }, pC: { value: new THREE.Color() }, pK: { value: 1 }, pL: { value: 90 }, pI: { value: white }, glow: new THREE.Color(), hot: [] };
// Colours, size, glow and picture: safe to call on every slider move.
export function tint(id) {
  const s = styleOf(id), u = uniforms(id); u.pA.value.set(s.A); u.pB.value.set(s.B); u.pC.value.set(s.C); u.pK.value = s.k; u.pI.value = pictures[id] || white; u.glow.set(s.glow);
  for (const [m, dim] of u.hot) { m.emissive.copy(u.glow); if (dim) m.color.copy(u.glow).multiplyScalar(0.4); }
}
const remember = (id, g) => { const l = src[id] = []; g.traverse(o => { if (o.isMesh) l.push([o, o.material]); }); return l; };
// Re-make a ship's materials. Needed when the pattern or finish changes, not for colours.
export function skin(id, fresh) {
  const parts = fresh ? remember(id, fresh) : src[id]; if (!parts) return; const s = styleOf(id), L = LIVERY[id], u = uniforms(id), low = !gfx.tier, raw = s.pat === 'original', [, fm, fr, fs] = FINISHES[s.fin]; const metal = fm ?? (raw ? 0.55 : L.metal), rough = fr ?? (raw ? 0.46 : L.rough), sheen = sheenCode(fs ?? (raw ? 0 : L.sheen)), over = (n, sw) => paintCode(s.pat, n, sw), kit = parts[0]?.[0].userData.mat, sig = s.pat + s.fin, reuse = kit && cache[id]?.sig === sig, seen = reuse ? cache[id].seen : new Map(); if (!reuse) u.hot = []; if (kit) cache[id] = { sig, seen }; const U = { pA: u.pA, pB: u.pB, pC: u.pC, pK: u.pK, pL: u.pL, pI: u.pI }, Lit = low ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const plate = (o, code, color = 0xc4c8ce) => plated({ color, roughness: rough, metalness: metal, ...(o.vc ? { vertexColors: true } : {}) }, { ...o.p, paintOver: code, sheen, uni: U });
  const make = (o, m) => {
    const kit = o.userData.mat; if (kit) {
      if (/^(ion|sunny|red)$/.test(kit)) { const h = new Lit({ color: 0, emissiveIntensity: 2.4 }); u.hot.push([h, 0]); return h; }
      const p = { hull: { cell: 2.6, tone: 0.18, win: 0.45, depth: 0.05, wear: 0.6 }, night: { cell: 3.4, tone: 0.3, depth: 0.04, wear: 0.4 }, navy: { cell: 2.8, tone: 0.18, depth: 0.05, wear: 0.6 } }[kit]; if (!p) return m; if (raw) return m; return plate({ p }, over(kit === 'navy' ? 1.6 : 1.75, kit === 'navy' && id !== 'equinox'));
    }
    const hot = m.emissive.r + m.emissive.g + m.emissive.b > 0; if (m.name === 'AS_Hull') { o.userData.hull = 'Hull'; return plate({ p: { cell: 2.4, tone: 0.16, win: 0.5, depth: 0.05 }, vc: true }, over(1.75), 0xc9ccd2); }
    const c = m.clone(); c.envMapIntensity = 1; let code = ''; if (c.name === 'AS_Radiator') { c.color.set(0x2a2e36); c.metalness = 0.6; c.roughness = 0.4; c.emissiveIntensity = Math.min(c.emissiveIntensity, 0.6); weather(c, 1.2); } else if (hot) c.emissiveIntensity = Math.min(c.emissiveIntensity, /Emitter|Radiator/.test(c.name) ? 0.9 : /Window/.test(c.name) ? 1.7 : 2.6);
    if (c.name === 'Hull') { code = over(2.5); c.roughness = rough; c.metalness = metal; c.color.setRGB(2.1, 1.9, 1.55); weather(c, 3.4, code, sheen, U); } else if (c.name === 'BluePaint') { code = over(9, true); c.roughness = rough; c.metalness = metal; c.color.set(0x2456ac); weather(c, 2.6, code, sheen, U); } else if (/Dark/.test(c.name)) { c.color.set(0x2b3038); c.metalness = 0.75; c.roughness = 0.5; weather(c, 1.8); }
    let out = c; if (low) { out = new THREE.MeshLambertMaterial({ name: c.name, map: c.map, color: c.color, emissive: c.emissive, emissiveIntensity: hot ? Math.min(1.2, c.emissiveIntensity) : 0, vertexColors: c.vertexColors, side: c.side }); if (code || sheen && /Hull|Blue/.test(c.name)) dress(out, code, sheen, U); }
    if (/Emitter|^Radiator|Drive|Rim|Intake|HotEdge/i.test(c.name)) u.hot.push([out, /Emitter|^Radiator|^Drive/.test(c.name)]); return out;
  };
  for (const [o, m] of parts) { const key = o.userData.mat || m; if (!seen.has(key)) seen.set(key, make(o, m)); o.castShadow = o.receiveShadow = !(m.emissive && m.emissive.getHex()); o.material = seen.get(key); }
  tint(id); return parts;
}
export const setLength = (id, l) => { uniforms(id).pL.value = Math.max(10, l); };
export { M };
