// Fire, smoke, sparks, beams, shields, shockwaves and debris. Everything is pooled and drawn in a handful of calls.
import * as THREE from 'three';
import { clock, gfx, shader, sheet, plated } from './materials.js';
const NB = 40;
const v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), m4 = new THREE.Matrix4();
const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, HOT = new THREE.Color(1, 0.82, 0.55), WHITE = new THREE.Color(1, 1, 1), SOOT = new THREE.Color(0.1, 0.09, 0.09);
// What a particle looks like. From FLASH on, the number is its picture in assets/fx/sprites (tools/surfaces.py).
export const GLOW = 0, SMOKE = 1, SPARK = 2, FLAME = 3, FLASH = 4, BURST = 5, STAR = 6, LENS = 7, ARC = 8, FRONT = 10, MUZZLE = 11;
const quads = (count, attrs) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = count; for (const [k, a, s] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage)); return g; };
const PRE = { transparent: true, depthWrite: false, premultipliedAlpha: true };   // light adds, smoke covers, in one draw

export class FX {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.head = 0; this.wait = []; this.waves = [];
    const MAX = this.max_ = [1000, 2800, 5000][gfx.tier]; this.few = [0.35, 0.7, 1][gfx.tier]; const F = k => new Float32Array(MAX * k);
    this.pos = F(3); this.vel = F(3); this.col = F(4); this.dat = F(4); this.life = F(1); this.max = F(1).fill(1); this.s0 = F(1); this.grow = F(1); this.a0 = F(1); this.drag = F(1); this.spin = F(1);
    this.out = [F(3), F(3), F(4), F(4)]; const g = this.geo = quads(0, [['iP', this.out[0], 3], ['iV', this.out[1], 3], ['iC', this.out[2], 4], ['iD', this.out[3], 4]]);   // only live particles are copied out and drawn
    const p = new THREE.Mesh(g, shader({ ...PRE, uniforms: { tP: sheet.sprites, t: clock },
      vertexShader: `attribute vec3 iP,iV;attribute vec4 iC,iD;varying vec2 u;varying vec4 c;flat varying vec3 d;void main(){u=position.xy;c=iC;d=iD.yzw;vec4 m=viewMatrix*vec4(iP,1.);float s=iD.x*.5;
        if(iD.y==2.){vec3 q=(viewMatrix*vec4(iV,0.)).xyz;float L=length(q.xy);vec2 a=L>.001?q.xy/L:vec2(1.,0.);m.xy+=a*u.x*(s+min(L*.034,s*26.))+vec2(-a.y,a.x)*u.y*s;}
        else{float e=iD.y==1.?iD.z*6.283:iD.z*6.283,k=cos(e),l=sin(e);m.xy+=mat2(k,l,-l,k)*u*s;}
        c.a*=smoothstep(2.,24.,-m.z);gl_Position=s>0.?projectionMatrix*m:vec4(2.,2.,2.,1.);}`,
      fragmentShader: `varying vec2 u;varying vec4 c;flat varying vec3 d;uniform sampler2D tP;uniform float t;vec3 pic(float i,vec2 q){return texture2D(tP,vec2((mod(i,4.)+q.x*.488+.5)*.25,1.-(floor(i*.25)+.5-q.y*.488)*.25)).rgb;}
        void main(){float r=length(u);vec4 o;
        if(d.x==0.){float a=pow(max(0.,1.-r),1.8);o=vec4(c.rgb*(1.+a*1.6)*a*c.a,0.);}
        else if(d.x==1.){vec3 q=pic(floor(d.y*3.99),u);float a=q.g*c.a;o=vec4(c.rgb*(.18+1.1*q.b)*a,a);}
        else if(d.x==2.){float y=1.-abs(u.y),k=.5+.5*u.x;float a=y*y*pow(k,1.6)*smoothstep(1.,.82,u.x);o=vec4(mix(c.rgb,vec3(1.,.95,.85),a*.7)*a*2.6*c.a,0.);}
        else if(d.x==3.){float f=pic(12.+step(.5,d.y),u).r*.42+.75*pow(max(0.,1.-r),1.35),h=smoothstep(d.z*.8,d.z*.8+.6,f);vec3 q=mix(c.rgb*.95,mix(c.rgb,vec3(1.,.72,.36),.6)*1.7,h*h*(1.-d.z));float a=h*c.a;o=vec4(q*a*.8,a*.3*d.z);}
        else o=vec4(mix(c.rgb,vec3(1.),pic(d.x,u).r*.6)*pic(d.x,u).r*2.2*c.a*(d.x==8.||d.x==9.?step(.25,fract(d.y*9.+t*23.)):1.),0.);
        ${gfx.tier ? '' : 'o.rgb*=mix(.55,1.,o.a);'}gl_FragColor=o;}` })); p.frustumCulled = false; p.renderOrder = 6; scene.add(p);

    // Explosions: sheets of 64 frames from a fluid simulation (tools/fire.py), coloured here.
    const K = this.kb = [7, 16, 28][gfx.tier]; this.bP = new Float32Array(K * 3); this.bC = new Float32Array(K * 3); this.bD = new Float32Array(K * 4); this.booms = [...Array(K)].map(() => ({ life: 0, max: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), size: 1, rot: 0, pic: 0, d: 0 }));
    this.bgeo = quads(K, [['iP', this.bP, 3], ['iC', this.bC, 3], ['iD', this.bD, 4]]);
    const b = new THREE.Mesh(this.bgeo, shader({ ...PRE, uniforms: { A: sheet.boom, B: sheet.boom2 },
      vertexShader: 'attribute vec3 iP,iC;attribute vec4 iD;varying vec2 u;varying vec3 c;varying vec2 k;varying float n;void main(){u=vec2(position.x*(iD.w>=2.?-1.:1.),position.y)*.5+.5;c=iC;k=vec2(iD.y,mod(iD.w,2.));vec4 m=viewMatrix*vec4(iP,1.);float a=cos(iD.z),b=sin(iD.z);m.xy+=mat2(a,b,-b,a)*position.xy*iD.x*.5;n=smoothstep(8.,60.,-m.z);gl_Position=iD.x>0.?projectionMatrix*m:vec4(2.,2.,2.,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 c;varying vec2 k;varying float n;uniform sampler2D A,B;vec3 at(float f){vec2 q=(vec2(mod(f,8.),7.-floor(f/8.))+clamp(u,.004,.996))/8.;return k.y<.5?texture2D(A,q).rgb:texture2D(B,q).rgb;}
        void main(){float f=k.x*62.9;vec3 q=mix(at(floor(f)),at(min(63.,floor(f)+1.)),fract(f));float h=q.r;float fire=1.-smoothstep(.35,.8,k.x);vec3 o=c*1.25*smoothstep(.02,.4,h)+mix(c,vec3(1.,.62,.25),.55)*1.9*smoothstep(.22,.62,h)+vec3(1.,.86,.62)*${gfx.tier ? '3.4' : '1.1'}*smoothstep(.55,.95,h);o*=fire*${gfx.tier ? '1.' : '.7'};
        float a=q.g*(1.-.55*smoothstep(.3,.9,h)*fire);vec3 s=(vec3(.17,.155,.15)+c*.05)*q.b*q.b;gl_FragColor=vec4(o*n+s*a*n,a*n);}` })); b.frustumCulled = false; b.renderOrder = 5; scene.add(b);

    this.beams = [...Array(NB)].map(() => {
      const mat = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 0 }, t: { value: 0 }, l: { value: 1 }, s: { value: 1 }, tG: sheet.grain },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 u;uniform vec3 c;uniform float a,t,l,s;uniform sampler2D tG;void main(){float y=(u.y-.5)*2.,x=u.x*l/s,e=abs(y);float g=texture2D(tG,vec2(x*.02-t*1.9,.13+s*.01)).r,h=texture2D(tG,vec2(x*.05-t*4.3,u.y*.5)).b;
          float core=smoothstep(.13+.13*g,.03,e),halo=pow(max(0.,1.-e),2.8)*(.4+.95*h);float q=(g-.5)*1.5*sin(x*.35-t*30.);float wire=smoothstep(.09,0.,abs(y-q))+smoothstep(.07,0.,abs(y+q*.8));float end=smoothstep(0.,1.2,x)*smoothstep(0.,1.6,l/s-x);
          vec3 o=c*halo*2.3+mix(c,vec3(1.),.35)*wire*h*1.5+mix(c,vec3(1.),.75)*core*2.4;gl_FragColor=vec4(o,min(1.,halo+core+wire*.6)*a*mix(.35,1.,end));}` });
      const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; scene.add(o); return { o, life: 0 };
    });
    this.rings = [...Array(12)].map(() => {
      const mat = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 0 }, k: { value: 0 }, z: { value: 0 }, tG: sheet.grain },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 u;uniform vec3 c;uniform float a,k,z;uniform sampler2D tG;void main(){vec2 q=(u-.5)*2.;float d=length(q);vec2 s=q/max(d,.001);float g=texture2D(tG,s*.34+z+d*.12).b,h=texture2D(tG,s*.9+z-k*.25).r;float R=.95-.05*g;float front=smoothstep(R-.02-.1*(1.-k),R,d)*smoothstep(R+.035,R,d);
          float wake=smoothstep(.35,R,d)*step(d,R)*pow(h,2.)*g*(1.-k);gl_FragColor=vec4(mix(c,vec3(1.),.3*front)*1.5,(front*(.5+.8*g)+wake*1.1)*a);}` });
      const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); o.visible = false; scene.add(o); return { o, life: 0, max: 1, size: 1 };
    });
    // Torn plating thrown out by dying ships.
    const shard = new THREE.BoxGeometry(2, 0.22, 1.4, 3, 1, 3); { const a = shard.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), q = Math.sin(x * 7.1 + z * 3.7) * 0.32; a.setXYZ(i, x + q * z, a.getY(i) + Math.sin(x * 2.3 + z) * 0.3, z + q); } shard.computeVertexNormals(); }
    this.chunks = new THREE.InstancedMesh(shard, plated({ color: 0x77736f, roughness: 0.6, metalness: 0.6 }, { cell: 0.32, tone: 0.5, wear: 1.3 }), 160);
    this.chunks.frustumCulled = false; this.cd = [...Array(160)].map(() => ({ life: 0, max: 1, p: new THREE.Vector3(0, 1e6, 0), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0 })); this.ch = 0; scene.add(this.chunks);
    this.lights = [...Array(gfx.tier)].map(() => { const l = new THREE.PointLight(0xffaa66, 0, 900, 1.6); scene.add(l); return { l, life: 0, i: 0 }; }); this.lh = 0;
    this.shake = 0; this.trails = new Set();
  }
  at(delay, f) { this.wait.push({ t: this.t + delay, f }); }
  trail(width, color) { const t = new Trail(width, color); this.trails.add(t); this.scene.add(t.o); return t; }
  untrail(t) { this.trails.delete(t); this.scene.remove(t.o); t.o.geometry.dispose(); t.o.material.dispose(); }
  part(p, vel, color, size, life, { grow = 0, a = 1, drag = 0, k = GLOW, rot = Math.random(), spin = 0 } = {}) {
    const i = this.head = (this.head + 1) % this.max_, q = i * 3, j = i * 4;
    this.pos[q] = p.x; this.pos[q + 1] = p.y; this.pos[q + 2] = p.z; this.vel[q] = vel.x; this.vel[q + 1] = vel.y; this.vel[q + 2] = vel.z;
    this.col[j] = color.r; this.col[j + 1] = color.g; this.col[j + 2] = color.b; this.dat[j + 1] = k; this.dat[j + 2] = rot; this.life[i] = this.max[i] = life; this.s0[i] = size; this.grow[i] = grow; this.a0[i] = a; this.drag[i] = drag; this.spin[i] = spin;
  }
  burst(p, color, count, speed, size, life, o) { count = Math.ceil(count * this.few); for (let i = 0; i < count; i++) { w.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(speed * (0.2 + Math.random())); this.part(p, w, color, size * (0.5 + Math.random()), life * (0.5 + Math.random() * 0.7), o); } }
  // Sparks thrown out around a direction.
  spray(p, dir, color, count, speed, size, life, wide = 0.6) { count = Math.ceil(count * (0.3 + 0.7 * this.few)); for (let i = 0; i < count; i++) { w.set(rnd(), rnd(), rnd()).multiplyScalar(wide).add(dir).normalize().multiplyScalar(speed * (0.25 + Math.random())); this.part(p, w, Math.random() < 0.5 ? color : HOT, size * (0.6 + Math.random() * 0.8), life * (0.4 + Math.random() * 0.8), { k: SPARK, drag: 1.3 }); } }
  // One rolling fireball. life is how long the whole sheet takes to play.
  boom(p, size, color, life, vel) { let b = this.booms.find(q => q.life <= 0); if (!b) b = this.booms.reduce((a, q) => q.life / q.max < a.life / a.max ? q : a); Object.assign(b, { life, max: life, size, rot: Math.random() * 6.28, pic: Math.floor(Math.random() * 4) }); b.p.copy(p); b.c.copy(color); vel ? b.v.copy(vel) : b.v.set(0, 0, 0); }
  // Something strikes a hull or a shield. dir points away from the surface.
  impact(p, dir, color, k, shield) {
    this.part(p, ZERO, color, 14 + k * 26, 0.14, { k: BURST, a: 0.8 }); this.part(p, ZERO, color, 20 + k * 30, 0.2, { a: 0.5 });
    if (shield) { if (Math.random() < 0.5) this.part(p, ZERO, color, 24 + k * 24, 0.22, { k: ARC + (Math.random() < 0.5 ? 1 : 0), grow: 10 }); this.spray(p, dir, color, 4 + k * 6, 60, 1.6, 0.4, 1); return; }
    this.spray(p, dir, HOT, 9 + k * 16, 90 + k * 60, 1.7 + k, 0.7, 0.75); this.part(p, w.copy(dir).multiplyScalar(14), color, 9 + k * 12, 0.55, { k: FLAME, grow: 12 + k * 14, spin: rnd(0.2) }); if (Math.random() < 0.5) this.part(p, w.copy(dir).multiplyScalar(9), SOOT, 9 + k * 10, 1.6, { k: SMOKE, grow: 20, a: 0.55 });
  }
  // from/to may be functions so the beam stays attached to moving ships.
  beam(from, to, color, width, life) { const b = this.beams.find(q => q.life <= 0); if (!b) return; Object.assign(b, { from, to, width: width * 1.5, life, max: life }); b.o.material.uniforms.c.value.copy(color); }
  ring(p, color, size, life, flat, inward) { const r = this.rings.find(q => q.life <= 0); if (!r) return; Object.assign(r, { life, max: life, size, flat, inward }); r.o.position.copy(p); r.o.material.uniforms.c.value.copy(color); r.o.material.uniforms.z.value = Math.random(); if (flat) r.o.rotation.set(-Math.PI / 2 + rnd(0.25), rnd(0.25), 0); }
  // A standing ring of northern lights around something that moves.
  aurora(at, R, life, color) {
    const m = this.lights2 ||= (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true), o = new THREE.Mesh(g, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color() }, a: { value: 0 }, t: clock, tG: sheet.grain }, vertexShader: 'varying vec2 u;uniform float t;void main(){u=uv;vec3 p=position;float w=1.+.05*sin(uv.x*25.13+t*1.3)+.03*sin(uv.x*62.8-t*2.1);p.xz*=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float a,t;uniform sampler2D tG;void main(){float r=texture2D(tG,vec2(u.x*9.+t*.03,.2)).b,s=texture2D(tG,vec2(u.x*3.-t*.02,.7)).r;float h=.35+.65*s;float y=u.y/h;float k=smoothstep(0.,.06,u.y)*smoothstep(1.,.1,y)*(.25+1.1*r*r);gl_FragColor=vec4(mix(c,vec3(.62,.3,1.),smoothstep(.25,.9,y))*1.7+c*exp(-u.y*16.)*1.2,k*a);}' })); o.visible = false; o.frustumCulled = false; this.scene.add(o); return { o }; })();
    m.at = at; m.life = m.max = life; m.o.scale.set(R, R * 0.62, R); m.o.material.uniforms.c.value.copy(color);
  }
  // A pressure front that bends the light behind it. Drawn by the final grade in main.js; light graphics skip it.
  // A negative k pulls inwards.
  wave(p, size, life, k = 1) { if (gfx.tier) { this.waves.push({ p: p.clone(), size, life, max: life, k }); if (this.waves.length > 4) this.waves.shift(); } }
  flash(p, color, intensity, life = 0.6) { if (!this.lights.length) return; const L = this.lights[this.lh = (this.lh + 1) % this.lights.length]; L.l.position.copy(p); L.l.color.copy(color); L.i = intensity; L.life = L.max = life; }
  explode(p, r, color, big, vel = ZERO) {
    p = p.clone(); const k = big ? 2 : r > 24 ? 1 : 0, L = [0.85, 1.7, 2.9][k];
    this.part(p, ZERO, color, r * (k ? 9 : 7), k ? 0.2 : 0.16, { k: FLASH, a: 0.8 }); this.part(p, ZERO, HOT, r * 4.2, 0.2 + k * 0.05, { a: 0.55 }); if (k) this.part(p, ZERO, color, r * 17, 0.34, { k: LENS, rot: 0, a: 0.45 });
    this.boom(p, r * (k ? 4.4 : 4), color, L, vel); if (k) for (let i = 0; i < k * 2 + 1; i++) { const o = n.set(rnd(r * 1.1), rnd(r * 0.55), rnd(r * 1.1)).add(p).clone(); this.at(0.05 + i * 0.1 + Math.random() * 0.08, () => { this.boom(o, r * (1.8 + Math.random() * 1.4), color, L * 0.8, vel); this.part(o, ZERO, HOT, r * 2.4, 0.16, { a: 0.5 }); }); }
    this.burst(p, HOT, k ? 34 * k : 10, r * 5 + 60, 1.4 + r * 0.035, 1.3 + k * 0.4, { k: SPARK, drag: 0.8 }); this.burst(p, color, k ? 22 * k : 5, r * 3 + 30, 1.2 + r * 0.03, 1.8 + k * 0.6, { k: SPARK, drag: 0.6 }); if (k) { this.burst(p, SOOT, 9 * k, r * 0.9, r * 1.1, 3.4, { k: SMOKE, grow: r * 1.7, drag: 0.9, a: 0.5 }); this.burst(p, color, 10 * k, r * 1.3, r * 0.6, 1.1, { k: FLAME, grow: r * 0.8, drag: 1.4 }); this.burst(p, color, 16 * k, r * 1.1, r * 0.05 + 1, 4, { drag: 0.5, a: 0.9 }); }
    if (r > 12) { this.ring(p, color, r * (big ? 9 : 5.5), big ? 2 : 1, true); this.wave(p, r * (big ? 10 : 6), big ? 1.5 : 0.8, k ? 1 : 0.5); } this.flash(p, color, r * r * 34, 0.9);
    for (let i = 0; i < (k ? Math.min(26, 7 + r / 4) : 2); i++) { const c = this.cd[this.ch = (this.ch + 1) % 160]; c.life = c.max = 4 + Math.random() * 3; c.p.copy(p); c.v.set(rnd(), rnd(), rnd()).normalize().multiplyScalar(r * (0.5 + Math.random() * 1.7)).add(vel); c.s = Math.max(0.5, r * (0.03 + Math.random() ** 2 * 0.13)); c.r.set(rnd(3), rnd(3), 0); c.c = color; c.hot = i < 9 && k ? 1.4 : 0; }
  }
  update(dt, cam) {
    this.t += dt; if (this.wait.length) { const due = this.wait.filter(q => q.t <= this.t); if (due.length) { this.wait = this.wait.filter(q => q.t > this.t); for (const q of due) q.f(); } }
    const { pos, vel, col, dat, life, max } = this, [oP, oV, oC, oD] = this.out; let live = 0;
    for (let i = 0; i < this.max_; i++) {
      if (life[i] <= 0) continue; const j = i * 4;
      life[i] -= dt; const k = i * 3, q = Math.max(0, life[i] / max[i]), d = Math.exp(-this.drag[i] * dt), kind = dat[j + 1];
      vel[k] *= d; vel[k + 1] *= d; vel[k + 2] *= d; pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      dat[j] = this.s0[i] + this.grow[i] * (1 - q); dat[j + 2] += this.spin[i] * dt; dat[j + 3] = 1 - q; col[j + 3] = this.a0[i] * (kind === SMOKE ? Math.min(1, (1 - q) * 6) * q * q * (3 - 2 * q) : kind === FLAME ? Math.min(1, q * 3) : q);
      const a = live * 3, b = live * 4; live++; oP[a] = pos[k]; oP[a + 1] = pos[k + 1]; oP[a + 2] = pos[k + 2]; if (kind === SPARK) { oV[a] = vel[k]; oV[a + 1] = vel[k + 1]; oV[a + 2] = vel[k + 2]; } for (let m = 0; m < 4; m++) { oC[b + m] = col[j + m]; oD[b + m] = dat[j + m]; }
    }
    this.geo.instanceCount = live; if (live) for (const k of ['iP', 'iV', 'iC', 'iD']) { const a = this.geo.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, live * a.itemSize); a.needsUpdate = true; }
    // Fireballs are drawn far to near so the smoke of one covers the next.
    for (const b of this.booms) { b.life -= dt; b.p.addScaledVector(b.v, dt); b.d = b.life > 0 ? b.p.distanceToSquared(cam.position) : -1; } this.booms.sort((a, b) => b.d - a.d);
    this.bgeo.instanceCount = this.booms.filter(b => b.life > 0).length; if (this.bgeo.instanceCount) this.booms.forEach((b, i) => { const on = b.life > 0, k = 1 - Math.max(0, b.life) / b.max; b.p.toArray(this.bP, i * 3); b.c.toArray(this.bC, i * 3); this.bD.set([on ? b.size * (0.72 + 0.42 * (1 - Math.pow(1 - k, 3))) : 0, k, b.rot + k * 0.25, b.pic], i * 4); }); for (const k of ['iP', 'iC', 'iD']) this.bgeo.attributes[k].needsUpdate = true;
    for (const b of this.beams) {
      b.life -= dt; const on = b.o.visible = b.life > 0; if (!on) continue;
      const A = typeof b.from === 'function' ? b.from() : b.from, B = typeof b.to === 'function' ? b.to() : b.to;
      v.subVectors(B, A); const L = v.length() || 1; v.divideScalar(L); w.subVectors(cam.position, A).cross(v).normalize(); n.crossVectors(v, w);
      const q = b.life / b.max, wd = b.width * (0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, q * 1.3)));
      m4.makeBasis(v.clone().multiplyScalar(L), w.multiplyScalar(wd), n).setPosition((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); b.o.matrix.copy(m4); b.o.matrixWorldNeedsUpdate = true;
      const u = b.o.material.uniforms; u.a.value = Math.min(1, q * 3); u.t.value = this.t; u.l.value = L; u.s.value = b.width;
    }
    for (const r of this.rings) { r.life -= dt; if (!(r.o.visible = r.life > 0)) continue; const q = r.inward ? r.life / r.max : 1 - r.life / r.max, u = r.o.material.uniforms; r.o.scale.setScalar(r.size * (1 - Math.pow(1 - q, 3)) + 0.01); u.a.value = (1 - q) * 0.95; u.k.value = q; if (!r.flat) r.o.quaternion.copy(cam.quaternion); }
    for (const q of this.waves) q.life -= dt; if (this.waves.length) this.waves = this.waves.filter(q => q.life > 0);
    const o = this._o ||= new THREE.Object3D();
    this.cd.forEach((c, i) => {
      c.life -= dt; if (c.life > 0) { c.p.addScaledVector(c.v, dt); c.r.x += dt * 2; c.r.y += dt; if (c.hot > 0) { c.hot -= dt; c.puff = (c.puff || 0) - dt; if (c.puff <= 0) { c.puff = 0.05 / this.few; this.part(c.p, w.copy(c.v).multiplyScalar(0.25), c.c, c.s * 2.4, 0.5, { k: FLAME, grow: c.s * 2 }); if (Math.random() < 0.5) this.part(c.p, w, SOOT, c.s * 2.4, 1.3, { k: SMOKE, grow: c.s * 5, a: 0.4 }); } } }
      o.position.copy(c.p); o.rotation.copy(c.r); o.scale.setScalar(c.life > 0 ? c.s * Math.min(1, c.life, (c.max - c.life) * 5) : 0); o.updateMatrix(); this.chunks.setMatrixAt(i, o.matrix);
    }); this.chunks.instanceMatrix.needsUpdate = true;
    for (const L of this.lights) { L.life -= dt; L.l.intensity = L.life > 0 ? L.i * L.life / L.max : 0; }
    const N = this.lights2; if (N) { N.life -= dt; if (N.o.visible = N.life > 0) { N.o.position.copy(N.at()); N.o.position.y += N.o.scale.y * 0.32; N.o.material.uniforms.a.value = Math.min(1, N.life, (N.max - N.life) * 2) * 0.8; } }
    this.shake = Math.max(0, this.shake - dt * 1.8);
  }
  clear() { if (this.lights2) this.lights2.life = 0; this.life.fill(0); this.wait = []; this.waves = []; for (const l of [this.beams, this.rings, this.cd, this.lights, this.booms]) for (const q of l) q.life = 0; this.shake = 0; }
}
const ZERO = new THREE.Vector3();

// A camera-facing ribbon that follows an engine: a hot thread inside a ragged, fading wake.
const TN = 26;
class Trail {
  constructor(width, color) {
    this.p = new Float32Array(TN * 6); this.d = new Float32Array(TN * 6); this.a = new Float32Array(TN * 2); const side = new Float32Array(TN * 2), at = new Float32Array(TN * 2), idx = []; for (let i = 0; i < TN; i++) { side[i * 2] = 1; side[i * 2 + 1] = -1; at[i * 2] = at[i * 2 + 1] = i / (TN - 1); if (i < TN - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', this.p, 3], ['dir', this.d, 3], ['al', this.a, 1], ['side', side, 1], ['at', at, 1]]) g.setAttribute(k, new THREE.BufferAttribute(v, n).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.o = new THREE.Mesh(g, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { w: { value: width }, c: { value: color }, t: clock, tG: sheet.grain }, vertexShader: 'attribute vec3 dir;attribute float al,side,at;uniform float w;varying float a,s,x;void main(){vec3 v=cameraPosition-position;vec3 o=normalize(cross(dir,v)+1e-5);a=al;s=side;x=at;gl_Position=projectionMatrix*viewMatrix*vec4(position+o*side*w*(.55+1.1*at),1.);}', fragmentShader: 'varying float a,s,x;uniform vec3 c;uniform float t;uniform sampler2D tG;void main(){float g=texture2D(tG,vec2(x*1.4-t*.9,s*.16+.3)).b,y=1.-abs(s);float rag=smoothstep(x*.8,x*.8+.5,y*(.55+.9*g));float thread=smoothstep(.72,1.,y)*(1.-x)*(1.-x);gl_FragColor=vec4(mix(c,vec3(1.),thread*.6)*(.8+thread*2.2),(rag*y*.5*a+thread*.9)*a);}' })); this.o.frustumCulled = false; this.pts = null; this.t = 0;
  }
  push(p, power, dt) {
    if (!this.pts) this.pts = [...Array(TN)].map(() => ({ x: p.x, y: p.y, z: p.z, a: 0 })); this.t += dt; if (this.t > 0.055) { this.t = 0; const q = this.pts.pop(); q.x = p.x; q.y = p.y; q.z = p.z; q.a = power; this.pts.splice(1, 0, q); } const h = this.pts[0]; h.x = p.x; h.y = p.y; h.z = p.z; h.a = power;
    for (let i = 0; i < TN; i++) { const q = this.pts[i], b = this.pts[Math.min(TN - 1, i + 1)], f = this.pts[Math.max(0, i - 1)], al = q.a * (1 - i / (TN - 1)); for (let s = 0; s < 2; s++) { const k = (i * 2 + s) * 3; this.p[k] = q.x; this.p[k + 1] = q.y; this.p[k + 2] = q.z; this.d[k] = f.x - b.x; this.d[k + 1] = f.y - b.y; this.d[k + 2] = f.z - b.z; this.a[i * 2 + s] = al; } }
    const at = this.o.geometry.attributes; at.position.needsUpdate = at.dir.needsUpdate = at.al.needsUpdate = true;
  }
  reset() { this.pts = null; this.a.fill(0); this.o.geometry.attributes.al.needsUpdate = true; }
}
// Engine exhaust: a noisy flame with shock diamonds down its middle, plus a glare sprite. Scaled by throttle from the ship.
const CONE = new THREE.CylinderGeometry(0.1, 1, 1, 24, 10, true); CONE.translate(0, 0.5, 0); CONE.rotateZ(Math.PI / 2);
const plumeMat = {}; const pm = c => plumeMat[c] ||= shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(c) }, t: clock, tG: sheet.grain }, vertexShader: 'varying vec3 p,n,v;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*vec3(0.,position.yz));v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 p,n,v;uniform vec3 c;uniform float t;uniform sampler2D tG;void main(){float x=-p.x,an=atan(p.z,p.y)*.159;float f=texture2D(tG,vec2(an*2.,x*.55-t*2.6)).b,g=texture2D(tG,vec2(an*3.+.4,x*1.3-t*4.4)).r;float e=abs(dot(normalize(n),normalize(v)));float dia=pow(.5+.5*cos(x*23.),5.)*exp(-x*3.2)*smoothstep(.55,1.,e);float a=pow(1.-x,1.9)*pow(e,1.5)*(.35+.75*f+.45*g);gl_FragColor=vec4(mix(c,vec3(1.),clamp(.6*pow(1.-x,5.)+dia*.7,0.,1.))*(1.4+dia*2.4),min(1.,a*.8+dia*.55));}' });
export const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#ffffffc0'); g.addColorStop(0.45, '#ffffff30'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const spr = {}; export const glare = (c, size, key = '') => { const s = new THREE.Sprite(spr[c + key] ||= new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(c).multiplyScalar(1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s; };
export const navMats = spr;
export function plume(r, color) { const g = new THREE.Group(), a = new THREE.Mesh(CONE, pm(color)), s = glare(color, r * 4.5, 'e'); g.add(a, s); g.userData.set = p => { a.scale.set(r * (1.2 + p * 7.5), r * (0.75 + p * 0.2), r * (0.75 + p * 0.2)); s.scale.setScalar(r * (2.2 + p * 2.6)); }; return g; }

// Shields: a geodesic shell. Each corner of the mesh is the middle of a hexagon, so the edges fall where two corners are equally near.
const shGeo = (() => {
  const g = new THREE.IcosahedronGeometry(1, [6, 9, 11][gfx.tier]), p = g.attributes.position, N = p.count, bc = new Float32Array(N * 3), c = [0, 1, 2].map(() => new Float32Array(N * 3)); for (let i = 0; i < N; i++) { bc[i * 3 + i % 3] = 1; const f = i - i % 3; for (let k = 0; k < 3; k++) { c[k][i * 3] = p.getX(f + k); c[k][i * 3 + 1] = p.getY(f + k); c[k][i * 3 + 2] = p.getZ(f + k); } }
  g.setAttribute('bc', new THREE.BufferAttribute(bc, 3)); c.forEach((a, k) => g.setAttribute('c' + k, new THREE.BufferAttribute(a, 3))); return g;
});
let shell;
export function shieldMesh(ext, color) {
  const hits = [...Array(4)].map(() => new THREE.Vector4(1, 0, 0, 9));
  const mat = shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { hits: { value: hits }, c: { value: new THREE.Color(color) }, all: { value: 0 }, t: clock },
    vertexShader: 'attribute vec3 bc,c0,c1,c2;varying vec3 b,nn,vv,A,B,C;void main(){b=bc;A=c0;B=c1;C=c2;vec4 q=modelViewMatrix*vec4(position,1.);nn=normalize(normalMatrix*normalize(position));vv=normalize(-q.xyz);gl_Position=projectionMatrix*q;}',
    fragmentShader: `varying vec3 b,nn,vv,A,B,C;uniform vec4 hits[4];uniform vec3 c;uniform float all,t;void main(){vec3 m=b.x>b.y&&b.x>b.z?A:b.y>b.z?B:C;float hi=max(b.x,max(b.y,b.z)),lo=min(b.x,min(b.y,b.z)),e=hi-(1.-hi-lo);float line=1.-smoothstep(.02,.02+max(fwidth(e)*1.4,.07),e);
      float r=fract(sin(dot(floor(m*97.),vec3(12.99,78.23,37.72)))*43758.5),s=0.,near=0.;for(int i=0;i<4;i++){float a=hits[i].w,g=acos(clamp(dot(normalize(m),hits[i].xyz),-1.,1.)),z=max(0.,1.-a*1.5);s+=exp(-pow((g-a*1.9)*6.5,2.))*z;near+=exp(-g*g*16.)*z*z;}
      float rim=pow(1.-abs(dot(nn,vv)),2.4),tw=step(.93,fract(r+t*.21));float fill=near*.75+s*(.12+.34*r);float o=fill+line*(s*1.15+near*1.3)+all*(rim*.9+line*(.22+rim*.5)+tw*.28+.03);gl_FragColor=vec4(mix(c,vec3(1.),clamp(near*.7+line*s*.35,0.,1.))*(1.1+near*2.),min(1.,o*.75));}` });
  const m = new THREE.Mesh(shell ||= shGeo(), mat); m.scale.copy(ext).multiplyScalar(1.35); m.scale.y = Math.max(m.scale.y, m.scale.z * 0.55); m.visible = false; m.renderOrder = 4; m.userData = { i: 0, live: 0 };
  m.hit = dir => { const u = m.userData; hits[u.i = (u.i + 1) % 4].set(dir.x, dir.y, dir.z, 0); u.live = 0.75; };
  m.tick = (dt, all) => { const u = m.userData; u.live -= dt; m.visible = u.live > 0 || all > 0; for (const h of hits) h.w += dt; mat.uniforms.all.value = all; };
  return m;
}
// The sun: a boiling disc inside streaming light.
export const sunMesh = (color, size) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: clock, tG: sheet.grain }, vertexShader: 'varying vec2 u;void main(){u=position.xy*' + (2 / size).toFixed(6) + ';vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 u;uniform vec3 c;uniform float t;uniform sampler2D tG;void main(){float d=length(u);if(d>.8)discard;vec2 q=u/max(d,1e-3);float R=.15;float z=sqrt(max(0.,1.-d*d/(R*R)));vec2 s=u/(R*(1.+z))*.55;float g=texture2D(tG,s+t*.004).r*.6+texture2D(tG,s*2.3-t*.007).b*.5;float disc=smoothstep(R,R*.96,d);float a=texture2D(tG,q*.22+vec2(t*.0025,-d*.2)).r,b=texture2D(tG,q*.6-vec2(d*.35+t*.004,t*.003)).b;float rays=pow(max(0.,1.-(d-R)/(1.-R)),3.6)*(.12+pow(a,1.6)*.8*(.35+b));float corona=exp(-max(0.,d-R)*15.)*(.55+.9*b);float loop=smoothstep(.02,0.,abs(d-R*(1.03+.12*b)))*pow(a,2.);vec3 o=disc*mix(c*c,mix(c,vec3(1.),.6),smoothstep(.3,.75,g)*(.4+.6*z))*(.35+1.5*g*g*1.6)*(.65+.5*z)*.8+(1.-disc)*(mix(c,vec3(1.),.2)*corona*.7+c*rays*.6+c*loop*1.6);gl_FragColor=vec4(o${gfx.tier ? '' : '*.6'},1.);}` })); m.frustumCulled = false; return m; };
