// The warp corridor and its timeline: charge, leap, corridor, arrival.
import * as THREE from 'three';
import { clock, shader, sheet } from './materials.js';
import { SPARK, FLASH, LENS, STAR } from './fx.js';
import { audio } from './audio.js';
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export class Warp {
  constructor(scene) {
    this.on = null; this.blur = 0; this.flash = 0;
    const g = new THREE.CylinderGeometry(3, 330, 7000, 96, 24, true); g.rotateZ(-Math.PI / 2); g.translate(2300, 0, 0);
    // The corridor is made of the sky it leads to: ca and cb are that nebula's two colours.
    this.m = new THREE.Mesh(g, shader({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { t: clock, a: { value: 0 }, ca: { value: new THREE.Color(0.1, 0.3, 0.9) }, cb: { value: new THREE.Color(0.6, 0.2, 0.7) }, tG: sheet.grain }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 p;uniform float t,a;uniform vec3 ca,cb;uniform sampler2D tG;void main(){float an=atan(p.z,p.y)*.15915494+.5,x=(p.x+1200.)*.00016;float tw=an+x*.5+.03*sin(t*.8+x*7.);
      vec3 n=texture2D(tG,vec2(tw*2.,x*.9+t*.55)).rgb,m=texture2D(tG,vec2(tw*3.-t*.02,x*2.1+t*1.05)).rgb,h=texture2D(tG,vec2(tw*7.+t*.03,x*3.6+t*1.9)).rgb;float cloud=n.r*.62+m.r*.42,fold=pow(m.b,9.)*(.3+h.r),vein=pow(h.b,26.)*smoothstep(.42,.7,n.g);
      vec3 c=mix(ca*.015,ca*.62,pow(smoothstep(.34,.82,cloud),1.7));c=mix(c,cb*.62,pow(smoothstep(.45,.78,n.g+.1*m.r),1.6)*.9);c*=.35+.9*smoothstep(.25,.75,h.r);c+=mix(ca,cb,smoothstep(.4,.6,h.g))*fold*.95+mix(ca,vec3(1.),.55)*vein*1.7;
      float s1=texture2D(tG,vec2(an*31.,x*.3+t*1.25)).a,s2=texture2D(tG,vec2(an*17.+.4,x*.18+t*.8)).a;c+=mix(ca,vec3(.9,.96,1.),.75)*(pow(s1,15.)*3.+pow(s2,17.)*3.4);
      float r=fract(x*1.6-.0+t*.72);c+=mix(cb,vec3(1.),.35)*exp(-pow((r-.5)*30.,2.))*.22*(.2+n.r);
      float far=smoothstep(1200.,5700.,p.x);c=mix(c,mix(cb,vec3(1.),.72)*2.2,pow(far,5.));gl_FragColor=vec4(c,a);}` }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = -2; scene.add(this.m);
  }
  // The colours of a sky, brightened enough to fly through.
  tint(sky) { const u = this.m.material.uniforms, h = {}; for (const [k, v] of [['ca', sky.a], ['cb', sky.b]]) { const c = u[k].value.set(v); c.getHSL(h); c.setHSL(h.h, Math.min(0.95, h.s + 0.15), 0.42); } }
  // steps: opts.load() runs hidden inside the corridor, opts.done() on arrival. short skips the charge.
  go(opts) { if (opts.sky) this.tint(opts.sky); this.on = { t: 0, phase: opts.short ? 'tube' : 'charge', ...opts }; if (opts.short) this.flash = 1; else audio.play('spool'); }
  get hidden() { return this.on?.phase === 'tube'; }
  update(dt, ship, fx, cam) {
    const W = this.on; this.flash = Math.max(0, this.flash - dt * 1.7); if (!W) { this.blur = Math.max(0, this.blur - dt * 1.6); this.m.visible = false; return; } W.t += dt; const nose = ship.fwd;
    if (W.phase === 'charge') {
      const k = Math.min(1, W.t / (W.quick ? 0.9 : 2.6)); this.blur = k * k * 0.22; ship.fx.spool = 0.15 + k * 0.85; fx.shake = Math.max(fx.shake, k * k * 0.3); const r = ship.r;
      for (let i = 0; i < 2 + k * 5; i++) { const o = new THREE.Vector3().randomDirection().multiplyScalar(r * (2.4 + Math.random() * 3.4)), v = o.clone().multiplyScalar(-2.1).add(new THREE.Vector3().crossVectors(nose, o).multiplyScalar(1.7)); fx.part(o.add(ship.pos), v, Math.random() < 0.7 ? BLUE : PALE, 1.4 + k * 2, 0.5, { k: SPARK }); }
      const bow = ship.pos.clone().addScaledVector(nose, ship.ext.x * 1.25); fx.part(bow, NONE, BLUE, r * (0.4 + k * 1.7), 0.06, { k: STAR, rot: W.t * 0.4 }); fx.part(bow, NONE, PALE, r * k * 0.9, 0.06); if ((W.beat = (W.beat || 0) - dt) < 0) { W.beat = 0.5 - k * 0.32; fx.ring(ship.pos, BLUE, r * 3.4, 0.45, false, true); }
      if (k >= 1) { W.phase = 'leap'; W.t = 0; W.from = ship.pos.clone(); audio.play('leap'); fx.ring(ship.pos, BLUE, ship.r * 9, 1.1, false); fx.wave(ship.pos, ship.r * 16, 0.9, -1.6); fx.part(ship.pos, NONE, BLUE, ship.r * 6, 0.3, { k: FLASH, a: 0.8 }); fx.part(ship.pos, NONE, BLUE, ship.r * 20, 0.4, { k: LENS, rot: 0, a: 0.6 }); fx.burst(ship.pos, BLUE, 60, ship.r * 12, 3, 0.9, { k: SPARK, drag: 1.2 }); }
    } else if (W.phase === 'leap') {
      const k = W.t / 0.55, s = Math.pow(Math.min(1, k), 3); ship.pos.copy(W.from).addScaledVector(nose, s * 2600); ship.obj.scale.set(1 + s * 9, 1 - s * 0.45, 1 - s * 0.45); ship.sync(0); this.blur = 0.25 + s * 0.75;
      for (let i = 0; i < 8; i++) fx.part(ship.pos.clone().addScaledVector(nose, -Math.random() * 420 * s).add(new THREE.Vector3().randomDirection().multiplyScalar(ship.r * 0.5)), nose.clone().multiplyScalar(260), i % 2 ? BLUE : PALE, 3.4, 0.55, { k: SPARK });
      if (k >= 1) { W.phase = 'tube'; W.t = 0; this.flash = 1; ship.obj.scale.set(1, 1, 1); ship.pos.set(0, 0, 0); ship.yaw = ship.pitch = ship.roll = 0; ship.sync(0); audio.play('tube'); W.reset?.(); }
    } else if (W.phase === 'tube') {
      const end = W.short ? 1.5 : W.quick ? 1.4 : 3.6; if (!W.asked && W.t > 0.3) { W.asked = true; Promise.resolve(W.load?.()).catch(e => { console.error(e); W.failed = true; }).then(() => { W.loaded = true; }); }
      this.m.visible = true; this.m.material.uniforms.a.value = 1; this.m.position.copy(ship.pos); this.m.quaternion.copy(ship.obj.quaternion); this.blur = 0.09; ship.roll = Math.sin(W.t * 2.2) * 0.05; ship.sync(0);
      if (W.t > end && W.loaded) { W.phase = 'exit'; W.t = 0; this.flash = 1; audio.play('arrive'); fx.ring(ship.pos, PALE, ship.r * 10, 1.2, false); fx.wave(ship.pos, ship.r * 18, 1, 1.5); fx.part(ship.pos, NONE, BLUE, ship.r * 9, 0.35, { k: FLASH }); for (let i = 0; i < 46; i++) { const o = new THREE.Vector3().randomDirection(); fx.part(o.clone().multiplyScalar(ship.r * 0.7).add(ship.pos), o.multiplyScalar(ship.r * 3).addScaledVector(nose, ship.r * (6 + Math.random() * 14)), i % 3 ? BLUE : PALE, 2.4, 1, { k: SPARK, drag: 1.1 }); } ship.speed = 520; W.done?.(W.failed); }
    } else { const k = W.t / 0.7; this.m.material.uniforms.a.value = 1 - smooth(k); this.m.position.copy(ship.pos); this.blur = 0.3 * (1 - k); if (k >= 1) this.on = null; }
  }
}
const BLUE = new THREE.Color(0.3, 0.65, 1), PALE = new THREE.Color(0.75, 0.9, 1), NONE = new THREE.Vector3();
