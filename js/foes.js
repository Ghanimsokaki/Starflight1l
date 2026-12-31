// The Ember Tithe: basalt claws grown around captured star-fragments. All geometry is built here, facing +X.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EMBERS } from './liveries.js';
import { gfx, rockMat, plateMat, emberMat } from './materials.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A tapered, faceted limb along a curve. shape 'claw' is thick at the root; 'leaf' is thick in the middle.
const chip = (i, s) => 0.9 + 0.2 * Math.abs(Math.sin(i * 12.9898 + s * 78.233) * 43758.5453 % 1);
function limb(pts, w, h = w, shape = 'claw', sides = 5, seg = 12) {
  if (gfx.tier) { sides += 3; seg = Math.round(seg * 1.7); }
  const c = new THREE.CatmullRomCurve3(pts), rings = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = c.getPoint(t), T = c.getTangent(t), up = Math.abs(T.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
    const N = V().crossVectors(T, up).normalize(), B = V().crossVectors(N, T);
    const k = (shape === 'claw' ? Math.pow(1 - t, 0.7) * (0.75 + 0.25 * Math.min(1, t * 6)) : Math.pow(Math.sin(Math.PI * (0.03 + t * 0.94)), 0.8)) + 0.015;
    const ridge = i % 5 === 0 ? 1.12 : 1;
    rings.push([...Array(sides)].map((_, s) => { const a = s / sides * Math.PI * 2; return p.clone().addScaledVector(N, Math.cos(a) * w * k * ridge * chip(i, s)).addScaledVector(B, Math.sin(a) * h * k * ridge * chip(i, s)); }));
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
const orb = (r, x = 0, y = 0, z = 0, sx = 1) => { const g = new THREE.IcosahedronGeometry(r, gfx.tier ? 5 : 2); g.scale(sx, 1, 1); g.translate(x, y, z); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const turn = (g, ax, a) => { g['rotate' + ax](a); return g; };

let hue; // set while a ship is being made
function build(parts, scale) {
  const g = new THREE.Group();
  for (const [k, mat] of [['rock', rockMat(scale, hue)], ['plate', plateMat(scale, hue?.[0])], ['ember', emberMat(hue)]]) if (parts[k]?.length) { const m = new THREE.Mesh(mergeGeometries(parts[k]), mat); m.castShadow = m.receiveShadow = k !== 'ember'; g.add(m); }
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
  // A bell of ribs that rings out splinters.
  censer() {
    const rock = [limb([V(-70, 0, 0), V(-46, 0, 0), V(-20, 0, 0)], 12, 12, 'leaf', 7)], plate = [], ember = [orb(15, 14), orb(6, -66)];
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rock.push(turn(limb([V(-34, 6, 0), V(-20, 30, 0), V(18, 40, 0), V(58, 50, 0)], 6.5, 3.4), 'X', a)); plate.push(turn(limb([V(50, 48, 0), V(42, 40, 12), V(46, 34, 26)], 3, 1.6, 'leaf'), 'X', a)); ember.push(turn(orb(2.6, 58, 50, 0), 'X', a)); }
    for (let i = 0; i < 4; i++) plate.push(turn(limb([V(-40, 8, 0), V(-60, 26, 0), V(-88, 32, 0)], 4, 2), 'X', i * Math.PI / 2 + 0.4)); return build({ rock, plate, ember }, 0.07);
  },
  // All fist: a wedge of stone with the fire pushed behind it.
  maul() {
    const rock = [limb([V(46, 0, 0), V(34, 0, 0), V(8, 0, 0), V(-24, 0, 0)], 22, 17, 'claw', 7, 12), limb([V(-34, 0, 0), V(-10, 0, 0), V(20, 0, 0)], 13, 11, 'leaf', 7)], plate = [], ember = [orb(8, -26), orb(4, -20, 0, 14), orb(4, -20, 0, -14)];
    for (let i = 0; i < 6; i++) plate.push(turn(limb([V(6, 14, 0), V(34, 19, 0), V(62, 8, 0)], 4.4, 2.6), 'X', i * Math.PI / 3 + 0.3)); for (const s of [1, -1]) rock.push(limb([V(-6, 2, 12 * s), V(-20, 6, 28 * s), V(-46, 4, 34 * s)], 6, 2.4)); return build({ rock, plate, ember }, 0.1);
  },
  // Twin horns and a broken halo: it sings the others whole.
  cantor() {
    const rock = [], plate = [], ember = [orb(8, 0, 4, 0), orb(3.4, 0, 58, 0), orb(3.4, 0, -46, 0)];
    for (const s of [1, -1]) { rock.push(limb([V(-10, 0, 5 * s), V(-22, 26, 17 * s), V(-4, 50, 13 * s), V(18, 66, 3 * s)], 6, 4)); rock.push(limb([V(-10, 0, 5 * s), V(-20, -20, 14 * s), V(-2, -40, 10 * s), V(14, -52, 2 * s)], 5, 3.4)); }
    rock.push(limb([V(-44, 0, 0), V(-20, 2, 0), V(14, 2, 0)], 8, 7, 'leaf', 6)); for (let i = 0; i < 7; i++) { const a = i * 0.9; plate.push(limb([V(-16, Math.sin(a) * 34, Math.cos(a) * 34), V(-18, Math.sin(a + 0.32) * 38, Math.cos(a + 0.32) * 38), V(-16, Math.sin(a + 0.64) * 34, Math.cos(a + 0.64) * 34)], 3, 1.6, 'leaf')); } return build({ rock, plate, ember }, 0.09);
  },
  // A burning head on a stone spine, dragging three spiked stars on chains.
  flail() {
    const rock = [limb([V(-40, 0, 0), V(-14, 2, 0), V(16, 1, 0), V(44, 0, 0)], 9, 8, 'leaf', 7), limb([V(30, 6, 0), V(44, 12, 0), V(62, 4, 0)], 6, 4), limb([V(30, -6, 0), V(44, -11, 0), V(58, -4, 0)], 5.5, 3.6)], plate = [], ember = [orb(7, 34), orb(4, -36)]; for (let i = 0; i < 4; i++) plate.push(limb([V(-26 + i * 14, 6, 0), V(-32 + i * 14, 17 - i, 0), V(-44 + i * 14, 21 - i * 2, 0)], 3, 1.3));
    const g = build({ rock, plate, ember }, 0.09), wheel = new THREE.Group(), R = [], E = [], L = []; for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; for (let j = 0; j < 5; j++) L.push(turn(limb([V(0, 13 + j * 8, -1.6), V(0, 17 + j * 8, j % 2 ? 2 : -2), V(0, 21 + j * 8, 1.6)], 1.9, 1.9, 'leaf', 5, 5), 'X', a)); E.push(turn(orb(7, 0, 60, 0), 'X', a)); for (let s = 0; s < 7; s++) { const p = s * 0.9, q = s % 2 ? 0.7 : -0.7, d = V(Math.sin(q), Math.cos(p) * Math.cos(q), Math.sin(p) * Math.cos(q)); R.push(turn(limb([d.clone().multiplyScalar(4).add(V(0, 60, 0)), d.clone().multiplyScalar(10).add(V(0, 60, 0)), d.clone().multiplyScalar(19).add(V(0, 60, 0))], 3.6, 3), 'X', a)); } }
    wheel.add(build({ rock: R, plate: L, ember: E }, 0.1)); wheel.position.x = -12; wheel.userData.spin = ['x', 1.7]; g.add(wheel); return g;
  },
  // Folded wings round nothing at all. You see it when it wants you to.
  veil() {
    const rock = [limb([V(-34, 0, 0), V(-12, 2, 0), V(12, 1, 0), V(38, -1, 0)], 5.4, 4.4, 'leaf', 6)], plate = [], ember = [orb(3.6, 8, 2, 0, 1.6), orb(2.4, -33)];
    for (const s of [1, -1]) { rock.push(limb([V(-16, 2, 3 * s), V(-4, 13, 17 * s), V(14, 13, 25 * s), V(44, 1, 13 * s)], 7, 1.3, 'claw', 5, 16)); rock.push(limb([V(-18, -1, 3 * s), V(-10, -9, 16 * s), V(6, -10, 23 * s), V(34, -3, 10 * s)], 6, 1.2, 'claw', 5, 14)); for (let i = 0; i < 4; i++) plate.push(limb([V(-14 + i * 7, 9 + i, (12 + i * 3) * s), V(-28 + i * 6, 14 + i, (18 + i * 3) * s), V(-46 + i * 5, 13 + i * 2, (17 + i * 4) * s)], 2.3, 0.7)); } return build({ rock, plate, ember }, 0.13);
  },
  // Two tattered wings and a hunger.
  moth() {
    const g = build({ rock: [limb([V(-8, 0, 0), V(-1, 0.4, 0), V(8, 0, 0)], 1.9, 1.7, 'leaf', 6, 8)], plate: [limb([V(7, 1, 0.8), V(11, 3, 2.4), V(14, 3, 4)], 0.4, 0.3), limb([V(7, 1, -0.8), V(11, 3, -2.4), V(14, 3, -4)], 0.4, 0.3)], ember: [orb(1.9, 6.4), orb(1.2, -8)] }, 0.35);
    for (const s of [1, -1]) { const w = build({ rock: [limb([V(3, 0, 0), V(6, 0.6, 7 * s), V(1, 0.4, 14 * s), V(-7, 0, 16 * s)], 3.6, 0.35, 'leaf', 5, 9)], plate: [limb([V(-3, 0, 0), V(-7, 0, 6 * s), V(-13, 0, 9 * s)], 2.8, 0.3, 'leaf', 5, 7)] }, 0.35); w.userData.sway = [['x', 0.62 * s, 9, 0]]; w.rotation.x = -0.25 * s; g.add(w); } return g;
  },
  // A cathedral that learned to fly: a burning nave, buttresses like ribs, three broken spires.
  basilica() {
    const rock = [limb([V(-150, -8, 0), V(-60, -12, 0), V(40, -12, 0), V(128, -4, 0)], 26, 15, 'leaf', 8, 26), limb([V(96, -4, 0), V(132, 8, 0), V(158, 2, 0)], 15, 13, 'claw', 7)], plate = [], ember = [orb(13, 92, 14, 0), orb(9, -148)];
    for (let i = 0; i < 9; i++) { const x = -104 + i * 23, h = 46 - Math.abs(i - 4) * 2.4; for (const s of [1, -1]) { rock.push(limb([V(x, -14, 15 * s), V(x - 3, 12, 34 * s), V(x - 1, h, 19 * s), V(x, h + 11, 0)], 5.4, 3.4, 'leaf', 6, 14)); plate.push(limb([V(x - 2, 8, 32 * s), V(x - 12, 4, 47 * s), V(x - 30, -8, 56 * s)], 3.4, 1.5)); } if (i < 8) ember.push(orb(6.4, x + 11, 16, 0, 1.5)); }
    for (const [x, h, w] of [[-86, 92, 9], [-28, 128, 11], [32, 104, 9]]) { rock.push(limb([V(x, 34, 0), V(x + 2, 34 + h * 0.5, 0), V(x - 3, 34 + h, 0)], w, w, 'claw', 6, 16)); for (let i = 0; i < 4; i++) plate.push(turn(limb([V(6, 0, 0), V(15, 16, 0), V(9, 36, 0)], 2.6, 1.3), 'Y', i * Math.PI / 2 + 0.4).translate(x, 44, 0)); ember.push(orb(3.4, x - 3, 38 + h, 0)); }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; plate.push(limb([V(104, 14 + Math.sin(a) * 17, Math.cos(a) * 17), V(108, 14 + Math.sin(a) * 26, Math.cos(a) * 26), V(102, 14 + Math.sin(a + 0.3) * 34, Math.cos(a + 0.3) * 34)], 2.4, 1.4, 'leaf', 5, 7)); }
    for (const s of [1, -1]) { rock.push(limb([V(-60, -14, 18 * s), V(-70, -8, 70 * s), V(-22, -4, 104 * s), V(58, -10, 116 * s)], 13, 4, 'claw', 6, 18)); ember.push(orb(5, -48, -6, 84 * s)); } for (let i = 0; i < 6; i++) rock.push(limb([V(-96 + i * 32, -22, 0), V(-92 + i * 32, -46, 0), V(-74 + i * 32, -64 + i * 3, 0)], 5, 3)); return build({ rock, plate, ember }, 0.035);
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
  dart() {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x5f8fe0, roughness: 0.4, metalness: 0.5, flatShading: true }), a = new THREE.Mesh(new THREE.ConeGeometry(3, 16, 5), m); a.rotation.z = -Math.PI / 2; g.add(a);
    const w = new THREE.Mesh(new THREE.TorusGeometry(6, 0.9, 5, 16), m); w.rotation.x = Math.PI / 2; w.position.x = -3; g.add(w);
    const e = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x5fa8ff, emissiveIntensity: 4 })); e.position.x = -8; g.add(e); return g;
  },
};
const cache = {};
export const foeModel = type => { hue = EMBERS[type]; return (cache[type] ||= MAKE[type]()).clone(); };
