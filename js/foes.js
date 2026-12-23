// The Ember Tithe: basalt claws grown around captured star-fragments. All geometry is built here, facing +X.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const clock = { value: 0 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const NOISE = `
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function patch(mat, head, body) {
  mat.onBeforeCompile = s => {
    s.uniforms.uT = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;vObjN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;uniform float uT;' + NOISE + head).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + body);
  };
  mat.customProgramCacheKey = () => head + body;
  return mat;
}
// Dark stone with glowing fissures.
const rockMat = scale => patch(new THREE.MeshStandardMaterial({ color: 0x3a3234, roughness: 0.62, metalness: 0.35 }), '', `
  vec3 q=vObj*${scale.toFixed(3)};float a=n3(q),b=n3(q*2.3+7.);float r=abs(a*.7+b*.3-.5);
  float crack=smoothstep(.028,.0,r)*smoothstep(.35,.7,n3(q*.45+3.));
  diffuseColor.rgb*=.55+.8*n3(q*3.);
  totalEmissiveRadiance+=vec3(1.,.23,.04)*crack*(2.2+1.2*sin(uT*2.+q.x*2.));`);
const plateMat = scale => patch(new THREE.MeshStandardMaterial({ color: 0x7a2f1f, roughness: 0.4, metalness: 0.75 }), '', `
  vec3 q=vObj*${scale.toFixed(3)};diffuseColor.rgb*=.45+.9*n3(q*4.);`);
const emberMat = patch(new THREE.MeshStandardMaterial({ color: 0x100402, roughness: 1 }), '', `
  float f=n3(vObj*.22+vec3(uT*.5,0.,uT*.3))*.6+n3(vObj*.6-vec3(0.,uT*.8,0.))*.4;
  totalEmissiveRadiance+=mix(vec3(.9,.12,.02),vec3(1.,.62,.2),smoothstep(.3,.7,f))*(1.4+2.2*f);`);

// A tapered, faceted limb along a curve. shape 'claw' is thick at the root; 'leaf' is thick in the middle.
function limb(pts, w, h = w, shape = 'claw', sides = 5, seg = 12) {
  const c = new THREE.CatmullRomCurve3(pts), rings = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = c.getPoint(t), T = c.getTangent(t), up = Math.abs(T.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    const N = V().crossVectors(T, up).normalize(), B = V().crossVectors(N, T);
    const k = (shape === 'claw' ? Math.pow(1 - t, 0.7) * (0.75 + 0.25 * Math.min(1, t * 6)) : Math.pow(Math.sin(Math.PI * (0.03 + t * 0.94)), 0.8)) + 0.015;
    const ridge = i % 3 === 0 ? 1.13 : 1;
    rings.push([...Array(sides)].map((_, s) => { const a = s / sides * Math.PI * 2; return p.clone().addScaledVector(N, Math.cos(a) * w * k * ridge).addScaledVector(B, Math.sin(a) * h * k * ridge); }));
  }
  const out = [], tri = (a, b, d) => out.push(...a.toArray(), ...b.toArray(), ...d.toArray());
  for (let i = 0; i < seg; i++) for (let s = 0; s < sides; s++) { const n = (s + 1) % sides, a = rings[i][s], b = rings[i][n], d = rings[i + 1][s], e = rings[i + 1][n]; tri(a, d, b); tri(b, d, e); }
  for (const [r, flip] of [[rings[0], 0], [rings[seg], 1]]) for (let s = 1; s < sides - 1; s++) flip ? tri(r[0], r[s + 1], r[s]) : tri(r[0], r[s], r[s + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  // Make the winding face outwards whatever the frame did.
  g.computeVertexNormals(); const n = g.attributes.normal, a = rings[1][0], ctr = c.getPoint(1 / seg);
  if (V().fromBufferAttribute(n, sides * 6 * 1).dot(a.clone().sub(ctr)) < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } g.computeVertexNormals(); }
  return g;
}
const orb = (r, x = 0, y = 0, z = 0, sx = 1) => { const g = new THREE.IcosahedronGeometry(r, 2); g.scale(sx, 1, 1); g.translate(x, y, z); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const turn = (g, ax, a) => { g['rotate' + ax](a); return g; };

function build(parts, scale) {
  const g = new THREE.Group();
  for (const [k, mat] of [['rock', rockMat(scale)], ['plate', plateMat(scale)], ['ember', emberMat]]) if (parts[k]?.length) { const m = new THREE.Mesh(mergeGeometries(parts[k]), mat); m.castShadow = m.receiveShadow = k !== 'ember'; g.add(m); }
  return g;
}

const MAKE = {
  // Three hooked tines closing on a spark.
  splinter() {
    const rock = [], plate = [];
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2; rock.push(turn(limb([V(-9, 0, 0), V(-3, 5.5, 0), V(5, 5, 0), V(14, 1.2, 0)], 1.7, 1.1), 'X', a)); plate.push(turn(limb([V(-6, 3, 0), V(-12, 7, 0), V(-19, 8, 0)], 1.1, 0.5), 'X', a)); }
    return build({ rock, plate, ember: [orb(3, 1)] }, 0.32);
  },
  // Uneven fork: long upper jaw, short lower jaw, raked fins.
  thorn() {
    const rock = [limb([V(-24, 0, 0), V(-8, 11, 0), V(14, 11, 0), V(40, 2, 0)], 5, 3.6), limb([V(-24, 0, 0), V(-10, -9, 0), V(6, -9, 0), V(24, -3, 0)], 4.5, 3), limb([V(-34, 1, 0), V(-20, 1, 0), V(-6, 0, 0)], 5.5, 4.5, 'leaf', 6)], plate = [];
    for (const s of [1, -1]) { rock.push(limb([V(-18, 1, 3 * s), V(-14, 3, 14 * s), V(-24, 6, 25 * s), V(-40, 7, 29 * s)], 4.4, 1.2)); plate.push(limb([V(-14, 2, 4 * s), V(-2, 3, 13 * s), V(12, 2, 16 * s)], 2.6, 0.9)); }
    plate.push(limb([V(-20, 8, 0), V(-30, 17, 0), V(-42, 20, 0)], 2.6, 0.9));
    return build({ rock, plate, ember: [orb(6, 6, 1, 0, 1.3), orb(2.6, -36, 1, 0)] }, 0.12);
  },
  // Broken upright hoop: torpedoes are forged in the middle.
  brand() {
    const arc = (r, a0, a1, x = 0) => [...Array(7)].map((_, i) => { const a = a0 + (a1 - a0) * i / 6; return V(x + 8 * Math.cos(a * 2), Math.sin(a) * r, Math.cos(a) * r); });
    const rock = [limb(arc(30, 0.35, 3.3), 5.5, 4, 'leaf', 6, 22), limb(arc(30, 3.6, 6.0), 5, 3.6, 'leaf', 6, 18), limb([V(-46, 0, 0), V(-28, 0, 0), V(-8, 0, 0)], 7, 6, 'leaf', 6)], plate = [];
    for (let i = 0; i < 4; i++) plate.push(turn(limb([V(-30, 3, 0), V(-20, 16, 0), V(2, 28, 0), V(20, 34, 0)], 2.6, 1.6), 'X', i * Math.PI / 2 + 0.5));
    for (let i = 0; i < 6; i++) rock.push(turn(limb([V(2, 30, 0), V(10, 24, 0), V(16, 14, 0)], 2.2, 1.6), 'X', i * 1.05));
    return build({ rock, plate, ember: [orb(9, 6), orb(4, -42)] }, 0.09);
  },
  // Lopsided reaper: one enormous blade, one stub, three stars down the spine.
  scythe() {
    const rock = [limb([V(-66, 0, 0), V(-30, 4, 0), V(10, 3, 0), V(62, -2, 0)], 11, 8, 'leaf', 7, 18),
      limb([V(-22, 2, -6), V(-12, 6, -38), V(16, 5, -62), V(66, 0, -66)], 13, 3.6, 'claw', 5, 18), limb([V(-26, 2, 6), V(-24, 5, 28), V(-6, 5, 42), V(18, 2, 44)], 10, 3.2)];
    const plate = [limb([V(-30, 6, -4), V(-22, 11, -36), V(4, 11, -58), V(40, 7, -66)], 5, 1.6, 'claw', 5, 14), limb([V(-34, 6, 4), V(-34, 10, 22), V(-20, 10, 34)], 4.5, 1.4)];
    for (let i = 0; i < 5; i++) plate.push(limb([V(-40 + i * 15, 6, 0), V(-48 + i * 15, 19 - i, 0), V(-62 + i * 15, 25 - i * 2, 0)], 3, 1.2));
    for (let i = 0; i < 4; i++) rock.push(limb([V(-44 + i * 18, -4, 0), V(-34 + i * 18, -16, 0), V(-18 + i * 18, -20, 0)], 3.4, 1.8));
    return build({ rock, plate, ember: [orb(8, 26, -6, 0, 1.5), orb(6.5, 0, -7, 0, 1.4), orb(5, -24, -7), orb(5.5, -64)] }, 0.06);
  },
  spire() {
    const rock = [limb([V(0, -120, 0), V(3, -40, 0), V(-2, 40, 0), V(0, 130, 0)], 15, 15, 'leaf', 6, 20)], plate = [];
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; rock.push(turn(limb([V(6, -20, 0), V(40, -34, 0), V(56, 0, 0), V(34, 46, 0)], 8, 4), 'Y', a)); plate.push(turn(limb([V(6, 40, 0), V(26, 60, 0), V(28, 98, 0)], 5, 2.4), 'Y', a + 0.6)); }
    const ember = [orb(20, 0, 14, 0), orb(7, 0, 126, 0)];
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; ember.push(orb(4.5, Math.cos(a) * 48, 20, -Math.sin(a) * 48)); }
    return build({ rock, plate, ember }, 0.045);
  },
  anchor() {
    const rock = [], plate = [];
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; rock.push(turn(limb([V(0, -30, 0), V(0, -12, 20), V(0, 14, 17), V(0, 40, 3)], 5, 3), 'Y', a)); plate.push(turn(limb([V(0, -18, 10), V(0, -24, 24), V(0, -20, 38)], 3.4, 1.6), 'Y', a + 0.5)); }
    return build({ rock, plate, ember: [orb(12)] }, 0.09);
  },
  // A star in a rib-cage, with a crown and a long broken keel.
  throne() {
    const rock = [limb([V(-230, 0, 0), V(-120, -14, 0), V(-60, -10, 0), V(-20, 0, 0)], 34, 26, 'leaf', 8, 20), limb([V(40, -58, 0), V(110, -66, 0), V(190, -34, 0), V(240, -12, 0)], 20, 14)], plate = [], ember = [orb(56)];
    for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; rock.push(turn(limb([V(-90, 14, 0), V(-46, 74, 0), V(30, 86, 0), V(110 + (i % 3) * 22, 34, 0)], 13, 8, 'claw', 6, 18), 'X', a)); }
    for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; plate.push(turn(limb([V(-50, 78, 0), V(-74, 120, 0), V(-128, 160 - Math.abs(i - 3) * 14, 0)], 10, 4), 'X', a)); }
    for (const s of [1, -1]) { rock.push(limb([V(-120, -6, 20 * s), V(-110, 0, 100 * s), V(-40, 4, 170 * s), V(70, 0, 190 * s)], 24, 8, 'claw', 6, 18)); plate.push(limb([V(-130, 6, 20 * s), V(-150, 14, 90 * s), V(-210, 20, 140 * s)], 14, 4)); }
    for (let i = 0; i < 6; i++) rock.push(limb([V(-200 + i * 22, -14, 0), V(-190 + i * 22, -50, 0), V(-160 + i * 22, -78 + i * 4, 0)], 7, 4));
    ember.push(orb(18, -222), orb(9, -40, 4, 168), orb(9, -40, 4, -168));
    return build({ rock, plate, ember }, 0.022);
  },
  hauler() {
    const g = new THREE.Group(), iv = new THREE.MeshStandardMaterial({ color: 0xd8cfba, roughness: 0.6, metalness: 0.3 }), bl = new THREE.MeshStandardMaterial({ color: 0x2a63c8, roughness: 0.5, metalness: 0.3 }), gl = new THREE.MeshStandardMaterial({ color: 0x9ff5e0, emissive: 0x2fae9a, emissiveIntensity: 0.7, roughness: 0.1 }), hot = new THREE.MeshStandardMaterial({ color: 0, emissive: 0x6fb4ff, emissiveIntensity: 3 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    add(new THREE.BoxGeometry(100, 5, 6), iv, 0, 0, 0); add(new THREE.SphereGeometry(10, 20, 12), iv, 52, 1, 0).scale.set(1.3, 0.8, 1); add(new THREE.BoxGeometry(16, 14, 22), bl, -48, 0, 0);
    for (let i = 0; i < 4; i++) { const x = 30 - i * 20; add(new THREE.TorusGeometry(13, 1.4, 6, 20), iv, x - 8, 0, 0).rotation.y = Math.PI / 2; for (const z of [8, -8]) add(new THREE.CapsuleGeometry(6, 8, 4, 12), gl, x, 0, z).rotation.z = Math.PI / 2; }
    for (const z of [7, -7]) add(new THREE.SphereGeometry(4, 12, 8), hot, -56, 0, z);
    return g;
  },
  relay() {
    const g = new THREE.Group(), iv = new THREE.MeshStandardMaterial({ color: 0xd8d2c2, roughness: 0.55, metalness: 0.4 }), bl = new THREE.MeshStandardMaterial({ color: 0x1f56b8, roughness: 0.5, metalness: 0.4 }), lit = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffc870, emissiveIntensity: 1.3 });
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    add(new THREE.CylinderGeometry(10, 16, 150, 12), iv, 0, 0, 0); add(new THREE.SphereGeometry(22, 24, 16), lit, 0, 92, 0); add(new THREE.CylinderGeometry(28, 14, 12, 12), bl, 0, 70, 0);
    for (const [r, y] of [[78, 0], [48, -46]]) { add(new THREE.TorusGeometry(r, 6, 8, 48), iv, 0, y, 0).rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(r + 6.4, 0.9, 6, 48), lit, 0, y, 0).rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, b = add(new THREE.BoxGeometry(r, 4, 5), bl, Math.cos(a) * r / 2, y, -Math.sin(a) * r / 2); b.rotation.y = a; } }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, c = 3; add(new THREE.CylinderGeometry(1, 2, 60, 6), iv, Math.cos(a) * 22, 118, Math.sin(a) * 22).rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
    return g;
  },
  dart() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x5f8fe0, roughness: 0.4, metalness: 0.5, flatShading: true }), a = new THREE.Mesh(new THREE.ConeGeometry(3, 16, 5), m); a.rotation.z = -Math.PI / 2; g.add(a);
    const w = new THREE.Mesh(new THREE.TorusGeometry(6, 0.9, 5, 16), m); w.rotation.x = Math.PI / 2; w.position.x = -3; g.add(w);
    const e = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x5fa8ff, emissiveIntensity: 4 })); e.position.x = -8; g.add(e); return g;
  },
};
const cache = {};
export const foeModel = type => (cache[type] ||= MAKE[type]()).clone();

// Ivory plating with seams and lit windows, for hulls that arrive without a texture.
export const plating = () => patch(new THREE.MeshStandardMaterial({ color: 0xb9c0cb, roughness: 0.42, metalness: 0.55 }), '', `
  vec3 w=abs(vObjN);vec2 u=w.y>.55?vObj.xz:(w.x>w.z?vObj.zy:vObj.xy);
  vec2 g=u/vec2(3.2,2.1);g.x+=.5*mod(floor(g.y),2.);vec2 c=floor(g),f=abs(fract(g)-.5);
  float seam=smoothstep(.46,.49,max(f.x,f.y));float tone=h3(vec3(c,1.7));
  diffuseColor.rgb*=mix(.72+.4*tone,.3,seam);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.12,.42),step(.93,tone));
  vec2 k=u*vec2(1.5,1.9);float win=step(.62,h3(vec3(floor(k),4.)))*step(max(abs(fract(k.x)-.5),abs(fract(k.y)-.5)),.2)*step(w.y,.5);
  totalEmissiveRadiance+=vec3(1.,.82,.55)*win*2.;`);
