// Particles, beams, shield flashes, shockwaves and debris. Everything is pooled.
import * as THREE from 'three';
import { NOISE, clock, gfx, shader } from './materials.js';
const NB = 40, X = new THREE.Vector3(1, 0, 0);
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), m4 = new THREE.Matrix4();
const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;

export class FX {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.head = 0;
    const MAX = this.max_ = [1100, 2600, 5000][gfx.tier]; this.few = [0.35, 0.7, 1][gfx.tier]; const g = this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(MAX * 3); this.col = new Float32Array(MAX * 4); this.siz = new Float32Array(MAX);
    this.vel = new Float32Array(MAX * 3); this.life = new Float32Array(MAX); this.max = new Float32Array(MAX).fill(1); this.s0 = new Float32Array(MAX); this.grow = new Float32Array(MAX); this.a0 = new Float32Array(MAX); this.drag = new Float32Array(MAX);
    for (const [k, a, s] of [['position', this.pos, 3], ['aCol', this.col, 4], ['aSize', this.siz, 1]]) { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); }
    this.pmat = shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 800 } },
      vertexShader: 'attribute vec4 aCol;attribute float aSize;varying vec4 c;uniform float uH;void main(){c=aCol;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(aSize*uH/max(1.,-p.z),420.);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.8);gl_FragColor=vec4(c.rgb*(1.+a*1.5),a*c.a);}' });
    const p = new THREE.Points(g, this.pmat); p.frustumCulled = false; scene.add(p);

    this.beams = [...Array(NB)].map(() => {
      const mat = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 0 }, t: { value: 0 }, l: { value: 1 } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float a,t,l;void main(){float y=abs(u.y-.5)*2.;float core=smoothstep(.16,.0,y),halo=pow(1.-y,2.4);float f=.8+.2*sin(u.x*l*.12-t*60.);float e=smoothstep(0.,.02,u.x);gl_FragColor=vec4(c*halo*2.6*f+mix(c,vec3(1.),.6)*core*1.2,(halo+core)*a*e);}' });
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; scene.add(o); return { o, life: 0 };
    });
    this.rings = [...Array(10)].map(() => {
      const mat = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 0 } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float a;void main(){float d=length(u-.5)*2.;float r=pow(smoothstep(.8,.985,d),3.)*smoothstep(1.,.985,d);gl_FragColor=vec4(c*1.3,(r*.8+.04*step(d,1.)*(1.-d))*a);}' });
      const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); o.visible = false; scene.add(o); return { o, life: 0, max: 1, size: 1 };
    });
    this.chunkGeo = new THREE.TetrahedronGeometry(1, 0);
    this.chunks = new THREE.InstancedMesh(this.chunkGeo, gfx.tier ? new THREE.MeshStandardMaterial({ color: 0x4b4648, roughness: 0.7, metalness: 0.5, flatShading: true }) : new THREE.MeshLambertMaterial({ color: 0x4b4648, flatShading: true }), 160);
    this.chunks.frustumCulled = false; this.cd = [...Array(160)].map(() => ({ life: 0, p: new THREE.Vector3(0, 1e6, 0), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0 })); this.ch = 0; scene.add(this.chunks);
    this.lights = [...Array(gfx.tier)].map(() => { const l = new THREE.PointLight(0xffaa66, 0, 900, 1.6); scene.add(l); return { l, life: 0, i: 0 }; }); this.lh = 0;
    this.shake = 0; this.trails = new Set();
    this.balls = [...Array([3, 6, 8][gfx.tier])].map(() => { const mat = shader({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, c: { value: new THREE.Color() }, t: clock, s: { value: Math.random() * 90 } }, vertexShader: NOISE + 'uniform float k,s;varying vec3 p,nn,vv;void main(){p=position;vec3 q=position*(1.+(n3(position*2.2+s+k*1.5)-.5)*.75);vec4 m=modelViewMatrix*vec4(q,1.);nn=normalize(normalMatrix*normal);vv=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
      fragmentShader: NOISE + 'uniform float k,s;uniform vec3 c;varying vec3 p,nn,vv;void main(){float f=n3(p*3.+s+k*2.)*.55+n3(p*7.-k*3.+s)*.3+n3(p*16.+s)*.15;float hot=clamp(1.25-k*1.7+(f-.5)*1.3,0.,1.);vec3 q=mix(vec3(.05,.035,.03),c*1.6,smoothstep(.12,.5,hot));q=mix(q,vec3(1.,.86,.62)*3.2,smoothstep(.55,1.,hot));float a=smoothstep(k*1.05-.12,k*1.05+.12,f+.12)*smoothstep(0.,.5,dot(nn,vv));gl_FragColor=vec4(q,a*smoothstep(1.,.75,k));}' });
      const o = new THREE.Mesh(BALL, mat); o.visible = false; scene.add(o); return { o, life: 0 }; });
  }
  fireball(p, r, color, life = 1.3) { const b = this.balls.find(q => q.life <= 0); if (!b) return; Object.assign(b, { life, max: life, r }); b.o.position.copy(p); b.o.rotation.set(rnd(3), rnd(3), 0); b.o.material.uniforms.c.value.copy(color); }
  trail(width, color) { const t = new Trail(width, color); this.trails.add(t); this.scene.add(t.o); return t; }
  untrail(t) { this.trails.delete(t); this.scene.remove(t.o); t.o.geometry.dispose(); t.o.material.dispose(); }
  part(p, vel, color, size, life, { grow = 0, a = 1, drag = 0 } = {}) {
    const i = this.head = (this.head + 1) % this.max_, k = i * 3;
    this.pos[k] = p.x; this.pos[k + 1] = p.y; this.pos[k + 2] = p.z; this.vel[k] = vel.x; this.vel[k + 1] = vel.y; this.vel[k + 2] = vel.z;
    this.col[i * 4] = color.r; this.col[i * 4 + 1] = color.g; this.col[i * 4 + 2] = color.b; this.life[i] = this.max[i] = life; this.s0[i] = size; this.grow[i] = grow; this.a0[i] = a; this.drag[i] = drag;
  }
  burst(p, color, count, speed, size, life, o) { count = Math.ceil(count * this.few); for (let i = 0; i < count; i++) { w.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(speed * (0.2 + Math.random())); this.part(p, w, color, size * (0.5 + Math.random()), life * (0.5 + Math.random() * 0.7), o); } }
  // from/to may be functions so the beam stays attached to moving ships.
  beam(from, to, color, width, life) { const b = this.beams.find(q => q.life <= 0); if (!b) return; Object.assign(b, { from, to, width, life, max: life }); b.o.material.uniforms.c.value.copy(color); }
  ring(p, color, size, life, flat) { const r = this.rings.find(q => q.life <= 0); if (!r) return; Object.assign(r, { life, max: life, size, flat }); r.o.position.copy(p); r.o.material.uniforms.c.value.copy(color); if (flat) r.o.rotation.set(-Math.PI / 2 + rnd(0.25), rnd(0.25), 0); }
  flash(p, color, intensity, life = 0.6) { if (!this.lights.length) return; const L = this.lights[this.lh = (this.lh + 1) % this.lights.length]; L.l.position.copy(p); L.l.color.copy(color); L.i = intensity; L.life = L.max = life; }
  explode(p, r, color, big) {
    this.fireball(p, r * 1.15, color, big ? 2.6 : 1.4); if (r > 25) for (let i = 0; i < (big ? 3 : 1); i++) this.fireball(new THREE.Vector3(rnd(r * 0.7), rnd(r * 0.4), rnd(r * 0.7)).add(p), r * (0.45 + Math.random() * 0.4), color, big ? 3 : 1.8);
    const hot = new THREE.Color(1, 0.85, 0.6), smoke = color.clone().multiplyScalar(0.35), k = big ? 2 : 1;
    this.burst(p, hot, 14 * k, r * 0.6, r * 0.9, 0.5, { grow: r, drag: 2 }); this.burst(p, color, 34 * k, r * 1.5, r * 0.5, 1.2, { grow: r * 0.4, drag: 1.4 }); this.burst(p, smoke, 18 * k, r * 0.7, r * 1.3, 2.6, { grow: r * 0.8, drag: 1, a: 0.4 }); this.burst(p, hot, 30 * k, r * 4, r * 0.09, 1.6, { drag: 0.5 });
    this.ring(p, color, r * (big ? 9 : 5), big ? 2.2 : 1.1, true); this.flash(p, color, r * r * 30, 0.9);
    for (let i = 0; i < Math.min(24, 5 + r / 4); i++) { const c = this.cd[this.ch = (this.ch + 1) % 160]; c.life = 4 + Math.random() * 3; c.p.copy(p); c.v.set(rnd(), rnd(), rnd()).multiplyScalar(r * 1.2); c.s = r * (0.05 + Math.random() * 0.13); c.r.set(rnd(3), rnd(3), 0); }
  }
  update(dt, cam) {
    this.t += dt; const { pos, vel, col, siz, life, max } = this;
    for (let i = 0; i < this.max_; i++) {
      if (life[i] <= 0) { siz[i] = 0; continue; }
      life[i] -= dt; const k = i * 3, q = Math.max(0, life[i] / max[i]), d = Math.exp(-this.drag[i] * dt);
      vel[k] *= d; vel[k + 1] *= d; vel[k + 2] *= d; pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      siz[i] = this.s0[i] + this.grow[i] * (1 - q); col[i * 4 + 3] = this.a0[i] * q;
    }
    for (const k in this.geo.attributes) this.geo.attributes[k].needsUpdate = true;
    for (const b of this.beams) {
      b.life -= dt; const on = b.o.visible = b.life > 0; if (!on) continue;
      const A = typeof b.from === 'function' ? b.from() : b.from, B = typeof b.to === 'function' ? b.to() : b.to;
      v.subVectors(B, A); const L = v.length() || 1; v.divideScalar(L); w.subVectors(cam.position, A).cross(v).normalize(); n.crossVectors(v, w);
      const q = b.life / b.max, wd = b.width * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, q * 1.3)));
      m4.makeBasis(v.clone().multiplyScalar(L), w.multiplyScalar(wd), n).setPosition((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); b.o.matrix.copy(m4); b.o.matrixWorldNeedsUpdate = true;
      const u = b.o.material.uniforms; u.a.value = Math.min(1, q * 3); u.t.value = this.t; u.l.value = L;
    }
    for (const r of this.rings) { r.life -= dt; if (!(r.o.visible = r.life > 0)) continue; const q = 1 - r.life / r.max; r.o.scale.setScalar(r.size * (1 - Math.pow(1 - q, 3)) + 0.01); r.o.material.uniforms.a.value = (1 - q) * 0.9; if (!r.flat) r.o.quaternion.copy(cam.quaternion); }
    const o = this._o ||= new THREE.Object3D();
    this.cd.forEach((c, i) => { c.life -= dt; if (c.life > 0) { c.p.addScaledVector(c.v, dt); c.r.x += dt * 2; c.r.y += dt; } o.position.copy(c.p); o.rotation.copy(c.r); o.scale.setScalar(c.life > 0 ? c.s * Math.min(1, c.life) : 0); o.updateMatrix(); this.chunks.setMatrixAt(i, o.matrix); }); this.chunks.instanceMatrix.needsUpdate = true;
    for (const L of this.lights) { L.life -= dt; L.l.intensity = L.life > 0 ? L.i * L.life / L.max : 0; }
    for (const b of this.balls) { b.life -= dt; if (!(b.o.visible = b.life > 0)) continue; const k = 1 - b.life / b.max; b.o.material.uniforms.k.value = k; b.o.scale.setScalar(b.r * (0.35 + 0.85 * (1 - Math.pow(1 - k, 3)))); }
    this.shake = Math.max(0, this.shake - dt * 1.8);
  }
  clear() { this.life.fill(0); for (const l of [this.beams, this.rings, this.cd, this.lights, this.balls]) for (const q of l) q.life = 0; this.shake = 0; }
}

const BALL = new THREE.IcosahedronGeometry(1, 6);
// A camera-facing ribbon that follows an engine.
const TN = 26;
class Trail {
  constructor(width, color) {
    this.p = new Float32Array(TN * 6); this.d = new Float32Array(TN * 6); this.a = new Float32Array(TN * 2); const side = new Float32Array(TN * 2), idx = []; for (let i = 0; i < TN; i++) { side[i * 2] = 1; side[i * 2 + 1] = -1; if (i < TN - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', this.p, 3], ['dir', this.d, 3], ['al', this.a, 1], ['side', side, 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, n).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.o = new THREE.Mesh(g, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { w: { value: width }, c: { value: color } }, vertexShader: 'attribute vec3 dir;attribute float al,side;uniform float w;varying float a,s,k;void main(){vec3 v=cameraPosition-position;vec3 o=normalize(cross(dir,v)+1e-5);k=al;a=al;s=side;gl_Position=projectionMatrix*viewMatrix*vec4(position+o*side*w*(.35+.65*al),1.);}', fragmentShader: 'varying float a,s;uniform vec3 c;void main(){float y=1.-abs(s);gl_FragColor=vec4(c*(.8+y*y*1.4*a),a*a*y*.55);}' })); this.o.material.vertexShader = this.o.material.vertexShader.replace('varying float a,s,k', 'varying float a,s').replace('k=al;', ''); this.o.frustumCulled = false; this.pts = null; this.t = 0;
  }
  push(p, power, dt) {
    if (!this.pts) this.pts = [...Array(TN)].map(() => ({ x: p.x, y: p.y, z: p.z, a: 0 })); this.t += dt; if (this.t > 0.055) { this.t = 0; const q = this.pts.pop(); q.x = p.x; q.y = p.y; q.z = p.z; q.a = power; this.pts.splice(1, 0, q); } const h = this.pts[0]; h.x = p.x; h.y = p.y; h.z = p.z; h.a = power;
    for (let i = 0; i < TN; i++) { const q = this.pts[i], b = this.pts[Math.min(TN - 1, i + 1)], f = this.pts[Math.max(0, i - 1)], al = q.a * (1 - i / (TN - 1)); for (let s = 0; s < 2; s++) { const k = (i * 2 + s) * 3; this.p[k] = q.x; this.p[k + 1] = q.y; this.p[k + 2] = q.z; this.d[k] = f.x - b.x; this.d[k + 1] = f.y - b.y; this.d[k + 2] = f.z - b.z; this.a[i * 2 + s] = al; } }
    const at = this.o.geometry.attributes; at.position.needsUpdate = at.dir.needsUpdate = at.al.needsUpdate = true;
  }
  reset() { this.pts = null; this.a.fill(0); this.o.geometry.attributes.al.needsUpdate = true; }
}
// Engine exhaust: a soft cone with a hot core, plus a glare sprite. Scaled by throttle from the ship.
const CONE = new THREE.CylinderGeometry(0.12, 1, 1, 24, 8, true); CONE.translate(0, 0.5, 0); CONE.rotateZ(Math.PI / 2);
const plumeMat = {}; const pm = c => plumeMat[c] ||= shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, t: clock }, vertexShader: 'varying vec3 p,n,v;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*vec3(0.,position.yz));v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: NOISE + 'varying vec3 p,n,v;uniform vec3 c;uniform float t;void main(){float x=-p.x;float f=n3(vec3(x*7.+t*22.,p.yz*5.));float a=pow(1.-x,2.2)*pow(abs(dot(normalize(n),normalize(v))),1.4)*(.65+.6*f);gl_FragColor=vec4(mix(c,vec3(1.),.55*pow(1.-x,4.))*1.5,a*.75);}' });
export const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#ffffffc0'); g.addColorStop(0.45, '#ffffff30'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const spr = {}; export const glare = (c, size, key = '') => { const s = new THREE.Sprite(spr[c + key] ||= new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };
export const navMats = spr;
export function plume(r, color) { const g = new THREE.Group(), a = new THREE.Mesh(CONE, pm(color)), s = glare(color, r * 4.5, 'e'); g.add(a, s); g.userData.set = p => { a.scale.set(r * (1.2 + p * 7.5), r * (0.75 + p * 0.2), r * (0.75 + p * 0.2)); s.scale.setScalar(r * (2.2 + p * 2.6)); }; return g; }

const shGeo = new THREE.SphereGeometry(1, 40, 24);
export function shieldMesh(ext, color) {
  const hits = [...Array(4)].map(() => new THREE.Vector4(1, 0, 0, 9));
  const mat = shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { hits: { value: hits }, c: { value: new THREE.Color(color) }, all: { value: 0 }, t: { value: 0 } },
    vertexShader: 'varying vec3 p;varying vec3 nn;varying vec3 vv;void main(){p=position;vec4 q=modelViewMatrix*vec4(position,1.);nn=normalize(normalMatrix*normal);vv=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec3 p;varying vec3 nn;varying vec3 vv;uniform vec4 hits[4];uniform vec3 c;uniform float all,t;void main(){float s=0.;vec3 d=normalize(p);
      for(int i=0;i<4;i++){float a=hits[i].w;float g=acos(clamp(dot(d,hits[i].xyz),-1.,1.));s+=(smoothstep(.75,0.,g)*.5+smoothstep(.12,0.,abs(g-a*1.6))*.9)*max(0.,1.-a*1.7);}
      vec3 q=p*9.;float net=smoothstep(.86,1.,max(max(abs(sin(q.x+q.y)),abs(sin(q.y+q.z))),abs(sin(q.z-q.x))));
      float rim=pow(1.-abs(dot(nn,vv)),2.);float o=s*(.45+net*.8)+all*(rim+.12+net*.15);gl_FragColor=vec4(c*(1.+s),o*.75);}` });
  const m = new THREE.Mesh(shGeo, mat); m.scale.copy(ext).multiplyScalar(1.35); m.scale.y = Math.max(m.scale.y, m.scale.z * 0.55); m.visible = false; m.userData = { i: 0, live: 0 };
  m.hit = dir => { const u = m.userData; hits[u.i = (u.i + 1) % 4].set(dir.x, dir.y, dir.z, 0); u.live = 0.7; };
  m.tick = (dt, all) => { const u = m.userData; u.live -= dt; m.visible = u.live > 0 || all > 0; for (const h of hits) h.w += dt; mat.uniforms.all.value = all; };
  return m;
}
