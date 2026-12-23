// The warp corridor and its timeline: charge, leap, corridor, arrival.
import * as THREE from 'three';
import { NOISE, clock, shader } from './materials.js';
import { audio } from './audio.js';
const smooth = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export class Warp {
  constructor(scene) {
    this.on = null; this.blur = 0; this.flash = 0;
    const g = new THREE.CylinderGeometry(3, 330, 7000, 64, 24, true); g.rotateZ(-Math.PI / 2); g.translate(2300, 0, 0);
    this.m = new THREE.Mesh(g, shader({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { t: clock, a: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: NOISE + `varying vec3 p;uniform float t,a;float lines(float k,float sp,float th){float an=atan(p.z,p.y)/6.2831853+.5;float i=floor(an*k),f=fract(an*k)-.5;float r=h3(vec3(i,k,1.));float z=p.x*.00035*(.6+r)+t*sp*(.7+r)+r*9.;float c=fract(z),q=h3(vec3(i,floor(z),k));return step(th,q)*smoothstep(.5,.05,abs(f))*smoothstep(0.,.75,c)*smoothstep(1.,.93,c);}
      void main(){float an=atan(p.z,p.y);vec3 q=vec3(cos(an)*2.,sin(an)*2.,p.x*.0011+t*2.6);float n=n3(q)*.6+n3(q*2.7)*.4;float far=smoothstep(1500.,5800.,p.x);vec3 c=mix(vec3(.01,.03,.14),vec3(.04,.2,.62),smoothstep(.35,.8,n));c=mix(c,vec3(.25,.12,.6),smoothstep(.6,.9,n3(q*1.3+7.))*.6);
      c+=vec3(.55,.8,1.)*(lines(70.,1.7,.72)*.8+lines(170.,2.6,.8)*.6)+vec3(1.,.85,.6)*lines(50.,2.1,.92)*.9;c=mix(c,vec3(.6,.82,1.)*2.2,far*far*far);gl_FragColor=vec4(c,a);}` }));
    this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = -2; scene.add(this.m);
  }
  // steps: opts.load() runs hidden inside the corridor, opts.done() on arrival. short skips the charge.
  go(opts) { this.on = { t: 0, phase: opts.short ? 'tube' : 'charge', ...opts }; if (opts.short) this.flash = 1; else audio.play('spool'); }
  get hidden() { return this.on?.phase === 'tube'; }
  update(dt, ship, fx, cam) {
    const W = this.on; this.flash = Math.max(0, this.flash - dt * 1.7); if (!W) { this.blur = Math.max(0, this.blur - dt * 1.6); this.m.visible = false; return; } W.t += dt; const nose = ship.fwd;
    if (W.phase === 'charge') {
      const k = Math.min(1, W.t / (W.quick ? 0.9 : 2.6)); this.blur = k * k * 0.25; for (let i = 0; i < 4; i++) { const o = new THREE.Vector3().randomDirection().multiplyScalar(ship.r * (1.4 + Math.random())); fx.part(o.clone().add(ship.pos), o.multiplyScalar(-1.6), BLUE, 8 + k * 14, 0.5, { a: 0.7 }); }
      if (k >= 1) { W.phase = 'leap'; W.t = 0; W.from = ship.pos.clone(); audio.play('leap'); fx.ring(ship.pos, BLUE, ship.r * 7, 1.2, false); }
    } else if (W.phase === 'leap') {
      const k = W.t / 0.55, s = Math.pow(Math.min(1, k), 3); ship.pos.copy(W.from).addScaledVector(nose, s * 2600); ship.obj.scale.set(1 + s * 9, 1 - s * 0.45, 1 - s * 0.45); ship.sync(0); this.blur = 0.25 + s * 0.75;
      for (let i = 0; i < 6; i++) fx.part(ship.pos.clone().addScaledVector(nose, -Math.random() * 300 * s), new THREE.Vector3(), BLUE, 26, 0.5, { a: 0.7 });
      if (k >= 1) { W.phase = 'tube'; W.t = 0; this.flash = 1; ship.obj.scale.set(1, 1, 1); ship.pos.set(0, 0, 0); ship.yaw = ship.pitch = ship.roll = 0; ship.sync(0); audio.play('tube'); W.reset?.(); }
    } else if (W.phase === 'tube') {
      const end = W.short ? 1.5 : W.quick ? 1.4 : 3.6; if (!W.asked && W.t > 0.3) { W.asked = true; Promise.resolve(W.load?.()).catch(e => { console.error(e); W.failed = true; }).then(() => { W.loaded = true; }); }
      this.m.visible = true; this.m.material.uniforms.a.value = 1; this.m.position.copy(ship.pos); this.m.quaternion.copy(ship.obj.quaternion); this.blur = 0.16; ship.roll = Math.sin(W.t * 2.2) * 0.05; ship.sync(0);
      if (W.t > end && W.loaded) { W.phase = 'exit'; W.t = 0; this.flash = 1; audio.play('arrive'); fx.ring(ship.pos, BLUE, ship.r * 8, 1.3, false); ship.speed = 520; W.done?.(W.failed); }
    } else { const k = W.t / 0.7; this.m.material.uniforms.a.value = 1 - smooth(k); this.m.position.copy(ship.pos); this.blur = 0.3 * (1 - k); if (k >= 1) this.on = null; }
  }
}
const BLUE = new THREE.Color(0.3, 0.65, 1);
