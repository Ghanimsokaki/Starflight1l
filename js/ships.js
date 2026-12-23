// The yard's newer ships, scavenger craft and civilian traffic. All built from lofted hulls and parts, facing +X.
import * as THREE from 'three';
import { Kit, ringOf } from './structures.js';
const P = Math.PI, C = Math.cos, S = Math.sin;
const curveTube = (k, mat, fn, r, n, closed) => { const pts = [...Array(n)].map((_, i) => new THREE.Vector3(...fn(i / n))); k.add(mat, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n * 3, r, 12, closed)); };

export const SHIPS = {
  // Zenith: a tuning fork wrapped around one long gun.
  zenith() {
    const k = new Kit(); k.loft('hull', [[-24, 3, 2.4, 0, 3], [-18, 6.4, 4, 0, 3], [-4, 5.6, 4.4, 0.4, 2.6], [8, 3.6, 3.2, 0.2, 2.4], [15, 1.6, 1.6, 0, 2]]).loft('navy', [[-15, 2.2, 1.6, 4, 2.4], [-6, 2.6, 2, 5, 2.2], [3, 0.7, 0.6, 4.4, 2]]).loft('hull', [[-14, 1.6, 1.5, 0, 3, 7], [-2, 2.2, 1.9, 0, 3, 8.6], [16, 1.6, 1.4, 0, 3, 7.6], [34, 0.3, 0.5, 0, 2, 4.6]], 20, true).loft('navy', [[-20, 0.5, 0.5, 0, 2, 13], [-12, 3, 0.4, -0.6, 2, 12], [0, 0.3, 0.3, 0, 2, 9.4]], 14, true)
      .cyl('steel', 0.8, 1, 26, 24, 0, 0, 0, 0, P / 2).ring('ion', 1.5, 0.22, 30, 0, 0, 0, P / 2).ring('ion', 1.8, 0.22, 24, 0, 0, 0, P / 2).box('cool', 2.6, 0.5, 2.2, 0, 6.4, 0); k.both(s => k.box('ion', 14, 0.25, 0.25, 12, 0, s * 9.2).gun(-6, 4.4, s * 4, 0.6).ball('sunny', 0.35, 33, 0, s * 4.6)); return k.drive(-24, 0, 0, 2.5).drive(-16, 0, 8.4, 1.7).drive(-16, 0, -8.4, 1.7).done();
  },
  // Equinox: two slim hulls, day and night, sharing a sensor hoop.
  equinox() {
    const k = new Kit(); for (const [s, a, b] of [[1, 'hull', 'navy'], [-1, 'navy', 'hull']]) k.loft(a, [[-40, 2.6, 2.4, 0, 2.6, 15 * s], [-26, 5, 4.4, 0, 2.6, 15 * s], [4, 5.4, 4.8, 0, 2.4, 15 * s], [30, 3.4, 3, 0, 2.2, 13 * s], [44, 0.4, 0.4, 0, 2, 11 * s]]).loft(b, [[-20, 1.6, 1.2, 4.4, 2.2, 15 * s], [-4, 2.4, 1.8, 5.4, 2.2, 15 * s], [12, 0.6, 0.5, 4.6, 2, 14.6 * s]]).box('cool', 3, 0.5, 2, 0, 7, 15 * s).drive(-41, 0, 15 * s, 2.7).box('ion', 26, 0.3, 0.3, -6, 0, 20.4 * s).gun(16, 4, 14 * s, 0.6);
    k.loft('hull', [[-14, 2, 1.4, 0, 3], [-6, 6.4, 3.4, 0.6, 2.4], [6, 5, 2.8, 0.6, 2.2], [15, 0.6, 0.6, 0, 2]]).ring('brass', 25, 0.9, -8, 0, 0, 0, P / 2).ring('sunny', 25, 0.35, -9, 0, 0, 0, P / 2); ringOf(12, a => k.box('steel', 2.4, 2.2, 1.6, -8, C(a) * 25, S(a) * 25, a)); for (const x of [-22, 8]) k.both(s => k.strut('steel', [x, 0.6, 3 * s], [x, 0, 12 * s], 0.9)); return k.done();
  },
  // Solstice: a hammer-headed core with three raked engine vanes.
  solstice() {
    const k = new Kit(); k.loft('hull', [[-34, 4, 4, 0, 4], [-20, 8, 7, 0, 4], [8, 8.4, 7.4, 0, 3.4], [26, 10, 5, 0, 4], [36, 9, 3.4, 0, 4], [40, 7, 1.6, 0, 3]]).loft('steel', [[-10, 5, 2, 7, 3], [4, 5.4, 3, 8, 3], [16, 2, 0.6, 7, 3]]).box('cool', 4, 0.6, 5, 8, 10.4, 0).box('warm', 0.4, 0.9, 14, 40, 0, 0);
    for (const a of [P / 2, P * 7 / 6, P * 11 / 6]) { const y = S(a), z = C(a), at = R => [y * R, z * R]; const [y1, z1] = at(7), [y2, z2] = at(27), [y3, z3] = at(30); k.strut('hull', [-20, y1, z1], [-34, y2, z2], 2.6).strut('navy', [-6, y1, z1], [-28, y2, z2], 1.6).strut('steel', [-13, y1, z1], [-31, y2, z2], 1.1).loft('hull', [[-48, 3, 3, y3, 2.6, z3], [-38, 4.6, 4.4, y3, 2.6, z3], [-22, 3.4, 3.2, y3, 2.4, z3], [-6, 0.4, 0.4, y3 * 0.93, 2, z3 * 0.93]], 20).ring('brass', 5.2, 0.7, -36, y3, z3, 0, P / 2).box('sunny', 16, 0.3, 0.3, -30, y3 + (y > 0 ? 4 : -4), z3).drive(-49, y3, z3, 3.2); }
    k.both(s => k.gun(28, 5, s * 5, 1).gun(20, -6.6, s * 4, 0.9, -1)); return k.done();
  },
  // Analemma: the path the sun draws in a year, bent into a hull.
  analemma() {
    const k = new Kit(), eight = (a, b) => t => { const u = t * 2 * P, d = 1 + S(u) ** 2; return [C(u) * a / d + (C(u) > 0 ? 6 : -4), S(u * 2) * 1.4, S(u) * C(u) * b / d]; }; curveTube(k, 'hull', eight(50, 66), 3.4, 44, true); curveTube(k, 'sunny', t => { const q = eight(50, 66)(t); return [q[0], q[1] + 3.5, q[2]]; }, 0.3, 44, true); curveTube(k, 'navy', t => { const q = eight(50, 66)(t); return [q[0], q[1] - 2.6, q[2]]; }, 1.8, 44, true);
    k.loft('hull', [[-22, 2, 2, 0, 2.4], [-12, 6, 5, 0.6, 2.2], [6, 7, 5.6, 1, 2.2], [20, 3.6, 3, 0.4, 2], [27, 0.6, 0.6, 0, 2]]).loft('navy', [[-8, 2.6, 1.6, 6, 2.2], [2, 3.2, 2.4, 7, 2.2], [11, 0.6, 0.6, 5.4, 2]]).box('cool', 3.4, 0.6, 3, 4, 9.4, 0).lathe('brass', [[0.5, 0], [6, 1.4], [9, 4], [8.6, 4.2], [5.6, 2], [0.5, 0.8]], 38, 3, 0); k.both(s => k.drive(-44, 0, s * 13, 2.4).gun(14, 3.6, s * 3.4, 0.6)); return k.drive(-53, 0, 0, 2.9).done();
  },
  // Umbra: a manta cut from the dark.
  umbra() {
    const k = new Kit(); k.loft('night', [[-26, 6, 1.2, 0, 2], [-20, 20, 2, 0, 1.7], [-8, 25, 3.4, 0, 1.5], [8, 14, 3.6, 0.2, 1.6], [24, 4.6, 2, 0, 1.8], [33, 0.4, 0.4, -0.4, 2]], 36).loft('steel', [[-14, 2.6, 1.4, 3, 2.4], [-2, 3.4, 2, 3.8, 2.2], [12, 0.6, 0.5, 3, 2]]).box('red', 3, 0.35, 2.4, 5, 5, 0); k.both(s => k.loft('night', [[-30, 0.5, 4, 3, 2, 21 * s], [-22, 0.7, 5.6, 4, 2, 22 * s], [-10, 0.3, 0.6, 1, 2, 23 * s]], 12).box('ion', 0.3, 0.3, 12, -23.4, 0.4, s * 10).gun(10, -2.6, s * 5, 0.6, -1)); return k.drive(-26, 0.2, 6, 1.7).drive(-26, 0.2, -6, 1.7).done();
  },
  // Daybreak: a cathedral keel under a rising fan of sun-sails.
  daybreak() {
    const k = new Kit(); k.loft('hull', [[-80, 6, 6, 0, 3], [-62, 13, 11, 0, 3], [-20, 14, 12, 0, 2.8], [30, 10, 10, 0, 2.8], [62, 7, 7, 0, 2.8], [74, 3, 5, 0, 3]]).loft('hull', [[20, 2.4, 3, 0, 3, 9], [44, 3.6, 4.4, 0, 3, 13], [74, 3, 3.6, 0, 3, 13], [98, 0.5, 0.8, 0, 2, 8.4]], 20, true).loft('navy', [[-58, 7, 4, 12, 3], [-30, 8, 6, 14, 2.6], [2, 6, 5, 13, 2.6], [20, 1, 1, 10, 2]]).loft('steel', [[-52, 6, 3, -12, 3], [0, 7, 4, -12.6, 3], [36, 2, 1, -10, 3]]).box('cool', 6, 0.9, 7, -4, 20.2, 0).ring('ion', 8, 0.8, 78, 0, 0, 0, P / 2).ring('ion', 6, 0.7, 88, 0, 0, 0, P / 2);
    for (let i = -3; i <= 3; i++) { const a = i * 0.36, sh = new THREE.Shape(); sh.moveTo(-3, 0); sh.quadraticCurveTo(-15, 26, -8, 58 - Math.abs(i) * 5); sh.quadraticCurveTo(7, 30, 4, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false, curveSegments: 12 }); g.rotateZ(0.42); g.translate(-46, 14, 0); g.rotateX(a); k.add('cell', g); const rib = [-46 - 30, 14 + 50 - Math.abs(i) * 4]; k.strut('brass', [-46, 14 * C(a), 14 * S(a)], [rib[0], rib[1] * C(a), rib[1] * S(a)], 0.7).ball('sunny', 1.1, rib[0], rib[1] * C(a), rib[1] * S(a)); }
    k.both(s => { for (let i = 0; i < 4; i++) k.gun(-40 + i * 20, 7, s * 11.6, 1.25); for (let i = 0; i < 3; i++) k.box('warm', 12, 0.5, 0.4, -46 + i * 24, 0, s * 14.2).box('dark', 14, 5, 2, -46 + i * 24, -4, s * 13); k.drive(-80, -3, s * 7, 3.6); }); return k.drive(-82, 4, 0, 4.4).done();
  },
  // Scavengers: whatever still flies, welded to whatever still shoots.
  magpie() { const k = new Kit(); k.loft('scrap', [[-13, 2.6, 2, 0, 4], [-4, 3.8, 2.8, 0, 4], [8, 2.6, 2, 0, 3], [14, 0.8, 0.8, 0, 2]]).box('rust', 10, 1.2, 9, -3, 0.4, 7).strut('steel', [0, 0, 6], [15, 0, 9], 0.7).box('scrap', 7, 4, 3, -7, 0, -5.6).cyl('steel', 0.5, 0.5, 14, 9, -1.4, -5, 0, 0, P / 2).box('acid', 1.4, 0.8, 2, 6, 2.2, 0).ball('acid', 0.5, 15, 0, 9); return k.drive(-13, 0, 0, 1.9).drive(-10, 0, -5.6, 1.2).done(); },
  rook() {
    const k = new Kit(); k.box('scrap', 44, 15, 17, -4, 0, 0).box('rust', 18, 21, 11, -20, 2, 9).loft('scrap', [[16, 8, 7, 0, 5], [26, 6, 6, 0, 4], [36, 2.4, 4, 0, 4]]).box('steel', 26, 4, 25, -6, -8, 0).truss('steel', [10, 8, -4], [-26, 24, -8], 2, 8, 0.4).box('scrap', 9, 6, 8, -26, 26, -8).box('acid', 0.6, 1.8, 6, -21, 27, -8).box('acid', 0.5, 2, 9, 18.4, 4, 0).cyl('steel', 1.4, 1.8, 26, 22, -7, -10, 0, 0, P / 2).cyl('steel', 1, 1.2, 20, 18, 9, 9, 0, 0, P / 2).box('rust', 9, 12, 5, 4, 0, -11).clutter(12, 10, 0, 12, 9); return k.drive(-31, -3, 5, 3).drive(-31, 4, 9, 2.4).drive(-27, -3, -6, 2.6).done();
  },
  // Civilian traffic.
  courier() { const k = new Kit(); k.loft('ivory', [[-14, 1.6, 1.6, 0, 2.4], [-6, 3, 2.6, 0, 2.2], [6, 2.4, 2.2, 0.2, 2], [16, 0.3, 0.3, 0, 2]]).loft('blue', [[-12, 5, 0.4, 0, 2], [-4, 8, 0.4, 0, 1.6], [4, 1, 0.3, 0, 2]]).box('cool', 2.4, 0.5, 1.8, 5, 2.4, 0); return k.drive(-15, 0, 0, 1.5).done(); },
  liner() { const k = new Kit(); k.loft('ivory', [[-70, 4, 4, 0, 2.4], [-56, 9, 8, 0, 2.4], [-10, 10, 9, 0, 2.2], [40, 8, 7, 0, 2.2], [66, 2, 2, -1, 2]], 32).loft('blue', [[-48, 6, 2, 8.6, 2.4], [0, 7, 3, 9.6, 2.4], [34, 3, 1, 7.4, 2.4]]); for (const y of [-3, 0, 3]) k.both(s => k.box('warm', 84, 0.5, 0.3, -12, y, s * (9.9 - Math.abs(y) * 0.12))); for (const x of [-34, 4]) k.ring('ivory', 19, 1.6, x, 0, 0, 0, P / 2).ring('warm', 20.6, 0.3, x, 0, 0, 0, P / 2); ringOf(4, a => { for (const x of [-34, 4]) k.strut('grey', [x, C(a) * 8, S(a) * 8], [x, C(a) * 18, S(a) * 18], 0.8); }); return k.drive(-71, 0, 0, 3.4).drive(-64, 0, 8, 2).drive(-64, 0, -8, 2).done(); },
  miner() { const k = new Kit(); k.box('rust', 26, 11, 14, -8, 0, 0).loft('ivory', [[5, 6, 5, 1, 4], [13, 5, 4, 1, 3], [18, 2, 2, 1, 2]]).box('warm', 0.5, 1.6, 7, 17, 2.4, 0).cyl('grey', 7, 7, 18, -10, 10, 0, 0, 0, P / 2); k.both(s => k.strut('grey', [4, -2, s * 7], [22, -7, s * 13], 1.1).strut('grey', [22, -7, s * 13], [33, -3, s * 6], 0.9).ball('gold', 1.2, 33, -3, s * 6)); return k.drive(-22, 0, 4, 2).drive(-22, 0, -4, 2).done(); },
};
