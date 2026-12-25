// Backdrop: nebula (baked once per mission to a cube map), planet, sun, asteroids and drifting dust.
import * as THREE from 'three';
import { glowTex } from './fx.js';
import { clock, patch, shader, gfx } from './materials.js';
const stone = () => !gfx.tier ? new THREE.MeshLambertMaterial({ color: 0x6b5c52, flatShading: true }) : patch(new THREE.MeshStandardMaterial({ color: 0x7d6c61, roughness: 0.95, metalness: 0.05 }), 'vec3 q=vObj;float a=n3(q*3.),b=n3(q*9.),c=n3(q*27.),e=n3(q*70.);H=(a*.9+b*.45+c*.2+e*.08)*3.2;diffuseColor.rgb*=(.45+.6*b)*(.75+.5*c);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.2,.13)*(.6+c),smoothstep(.55,.75,a)*.6);');
const N = `float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+11.;a*=.5;}return s;}`;
const KINDS = { terran: 0, gas: 1, lava: 2, ice: 3, desert: 4, moon: 5 };
const LIT = `varying vec2 u;varying vec3 nw,vw,tw,pw;uniform sampler2D A,B,HM;uniform vec3 L,air,sun;uniform float t,tx,rough,ring;
void main(){vec4 a=texture2D(A,u);vec4 b=texture2D(B,u);vec3 col=a.rgb*a.rgb;vec3 N0=normalize(nw),T=normalize(tw),Bt=cross(N0,T);
 vec3 Nn=N0;
#ifdef RELIEF
 float hx=texture2D(HM,u+vec2(tx*1.5,0.)).r-texture2D(HM,u-vec2(tx*1.5,0.)).r,hy=texture2D(HM,u+vec2(0.,tx*3.)).r-texture2D(HM,u-vec2(0.,tx*3.)).r;Nn=normalize(N0-(T*hx-Bt*hy)*rough);
#endif
 float cl=texture2D(B,u+vec2(t*.0006,0.)).b,cs=texture2D(B,u+vec2(t*.0006+.0016,.0016)).b;float flat0=dot(N0,L),d=dot(Nn,L);float day=smoothstep(-.08,.22,flat0);float dif=max(0.,d)*day;
 vec3 V=normalize(vw),Hh=normalize(L+V);vec3 tint=mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.02,.3,flat0));vec3 o=col*dif*tint*sun*1.25*(1.-cs*.55);o+=sun*tint*b.r*day*(pow(max(0.,dot(N0,Hh)),180.)*1.5+pow(max(0.,dot(N0,Hh)),22.)*.13)*(1.-cl);
 o=mix(o,vec3(.92,.94,.97)*sun*max(0.,flat0+.05)*tint*1.05,cl*.92);
#if KIND==2
 o+=mix(vec3(1.,.12,.01),vec3(1.,.55,.12),b.g)*b.g*3.2;
#else
 o+=vec3(1.,.66,.3)*b.g*smoothstep(.06,-.14,flat0)*(1.-cl*.8)*1.8;
#endif
 float f=1.-max(0.,dot(N0,V));o=mix(o,air*(.25+.9*max(0.,flat0))*day,clamp(pow(f,2.6)*.75*step(.001,dot(air,vec3(1.))),0.,1.));o+=col*.006;gl_FragColor=vec4(o,1.);}`;

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer;
    this.cache = {}; this.tl = new THREE.TextureLoader(); this.pm = gfx.tier ? new THREE.PMREMGenerator(renderer) : null; this.dir = new THREE.Vector3(0, 1, 0);
    this.sun = new THREE.DirectionalLight(0xffffff, 3.2); this.sun.castShadow = gfx.tier > 0; this.sun.shadow.mapSize.setScalar(gfx.tier > 1 ? 2048 : 1024);
    const c = this.sun.shadow.camera; c.left = c.bottom = -170; c.right = c.top = 170; c.near = 10; c.far = 1200; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.6;
    this.fill = new THREE.HemisphereLight(0x88aaff, 0x553322, 1.1); this.key = new THREE.DirectionalLight(0xdfe8ff, 0.9); scene.add(this.sun, this.sun.target, this.fill, this.key, this.key.target);
    this.far = new THREE.Group(); scene.add(this.far); this.rocks = []; this.rockMesh = null;
    { const K = [1400, 3000, 5200][gfx.tier], g = new THREE.BufferGeometry(), p = new Float32Array(K * 3), c = new Float32Array(K * 4), v = new THREE.Vector3(), tint = [[1, 0.78, 0.6], [1, 0.93, 0.84], [1, 1, 1], [0.76, 0.86, 1], [0.62, 0.76, 1]];
      for (let i = 0; i < K; i++) { do v.randomDirection(); while (Math.random() > 0.35 + 0.65 * Math.exp(-Math.pow(v.dot({ x: 0.235, y: 0.94, z: 0.33 }) * 2.4, 2))); v.multiplyScalar(7000).toArray(p, i * 3); const m = Math.pow(Math.random(), 9), q = tint[Math.floor(Math.random() * 5)], b = 0.25 + m * 1.5; c.set([q[0] * b, q[1] * b, q[2] * b, 1.1 + m * 1.5], i * 4); }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 4)); this.stars = new THREE.Points(g, shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, t: clock }, vertexShader: 'attribute vec4 c;varying vec3 q;uniform float k,t;void main(){q=c.rgb*(.85+.15*sin(t*3.+position.x));gl_PointSize=c.a*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 q;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(q,smoothstep(1.,.1,d));}' })); this.stars.frustumCulled = false; this.stars.renderOrder = -5; scene.add(this.stars); }
    const D = [160, 400, 700][gfx.tier], g = new THREE.BufferGeometry(), a = new Float32Array(D * 3); for (let i = 0; i < D * 3; i++) a[i] = (Math.random() - 0.5) * 600; g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.dust = new THREE.Points(g, shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { o: { value: new THREE.Vector3() }, k: { value: 1 } },
      vertexShader: 'uniform vec3 o;uniform float k;varying float a;void main(){vec3 p=mod(position-o,600.)-300.;vec4 q=viewMatrix*vec4(p+o,1.);a=smoothstep(300.,120.,length(p))*smoothstep(8.,40.,length(p));gl_PointSize=clamp(k*90./-q.z,1.,3.5);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.75,.85,1.,a*.55*smoothstep(.5,.1,d));}' })); this.dust.frustumCulled = false; scene.add(this.dust);
  }
  // Fetch a sky's pictures ahead of time. set() can then switch to it without waiting.
  tex(url, srgb) { return this.cache[url] ||= this.tl.loadAsync('assets/' + url).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = gfx.tier ? 4 : 1; return this.cache[url].tex = t; }).catch(e => { delete this.cache[url]; throw e; }); }
  async prepare(sky) {
    const s = gfx.tier < 1 ? '-s' : '', big = gfx.tier < 2 ? '-s' : '';
    sky.files = { sky: `sky/${sky.id}${big}.webp`, bodies: sky.bodies.map((_, i) => ({ a: `world/${sky.id}${i}-a${s}.webp`, b: `world/${sky.id}${i}-b${big}.webp`, h: gfx.tier > 1 ? `world/${sky.id}${i}-h.webp` : null })) };
    const t = await Promise.all([this.tex(sky.files.sky, true), ...sky.files.bodies.flatMap(b => [this.tex(b.a), this.tex(b.b), b.h && this.tex(b.h)])]);
    for (const x of t) if (x) { this.r.initTexture(x); await new Promise(q => setTimeout(q)); }   // one upload at a time
  }
  // Drop pictures the current sky does not use.
  trim() { const f = this.sky?.files; if (!f) return; const keep = new Set([f.sky, ...f.bodies.flatMap(b => [b.a, b.b, b.h])]); for (const u in this.cache) if (!keep.has(u) && this.cache[u].tex) { this.cache[u].tex.dispose(); delete this.cache[u]; } }
  set(sky, seed = 1, rocks = 0) {
    const same = this.sky === sky; this.sky = sky; this.dir.set(...sky.dir).normalize(); this.sun.color.set(sky.sun); this.fill.color.set(sky.a).lerp(new THREE.Color(0xffffff), 0.5); this.fill.groundColor.set(sky.b); if (!gfx.tier) this.fill.intensity = 1.9;
    this.field(rocks, seed); if (same) return;
    const bg = this.cache[sky.files.sky].tex; bg.mapping = THREE.EquirectangularReflectionMapping; this.scene.background = bg; if (this.pm) { this.env?.dispose(); this.env = this.pm.fromEquirectangular(bg); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 2.2; }
    for (const o of [...this.far.children]) { this.far.remove(o); o.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); }
    sky.bodies.forEach((b, i) => this.body(b, i + 1, sky.files.bodies[i])); const at = this.dir.clone().multiplyScalar(6000); for (const [z, k] of [[210, 9], [900, 1.6], [2600, 0.45]]) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(sky.sun).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); q.scale.setScalar(z); q.position.copy(at); this.far.add(q); } this.trim();
  }
  // Bodies are painted ahead of time by tools/bake.mjs (colour, water/lights/clouds, height) and only lit here.
  body(p, seed, files) {
    const w = p.r < 300 ? 1024 : 2048, map = u => u && this.cache[u].tex;
    const air = new THREE.Color(p.air || 0), un = { A: { value: map(files.a) }, B: { value: map(files.b) }, HM: { value: map(files.h) }, L: { value: this.dir }, air: { value: air }, sun: { value: new THREE.Color(this.sky.sun) }, t: clock, tx: { value: 1 / w }, rough: { value: { gas: 0, ice: 1.2, terran: 2.2, desert: 2.4, moon: 3.4, lava: 2.6 }[p.kind] }, ring: { value: p.ring ? p.r : 0 }, rn: { value: new THREE.Vector3(0, 0, 1) }, ctr: { value: new THREE.Vector3(...p.pos) } };
    const g = new THREE.Group(); g.position.set(...p.pos); g.rotation.set(0.1, seed + p.r, 0.3); this.far.add(g); 
    const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, ...(gfx.tier ? [96, 64] : [40, 24])), shader({ uniforms: un, defines: { KIND: KINDS[p.kind], ...(files.h ? { RELIEF: 1 } : {}) }, vertexShader: 'varying vec2 u;varying vec3 nw,vw,tw,pw;void main(){u=uv;nw=normalize(mat3(modelMatrix)*normal);tw=normalize(mat3(modelMatrix)*vec3(normal.z,0.,-normal.x)+1e-5);vec4 q=modelMatrix*vec4(position,1.);pw=nw*' + p.r.toFixed(1) + ';vw=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: LIT })); g.add(m); m.userData.rot = 0.004;
    if (p.air) { const a = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.035, ...(gfx.tier ? [80, 48] : [40, 24])), shader({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: air }, L: { value: this.dir } }, vertexShader: 'varying vec3 n,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c,L;void main(){float e=max(0.,-dot(n,v));float d=smoothstep(-.35,.5,dot(n,L));gl_FragColor=vec4(c*(pow(clamp(e/.26,0.,1.),2.4))*d*1.1,1.);}' })); g.add(a); }
    if (p.ring) { const r = new THREE.Mesh(new THREE.RingGeometry(p.r * 1.35, p.r * 2.2, 160, 1), shader({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { c: { value: new THREE.Color(p.c2) }, R: { value: p.r }, L: { value: this.dir } }, vertexShader: 'varying vec2 q;varying vec3 w;void main(){q=position.xy;w=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: N + 'varying vec2 q;varying vec3 w;uniform vec3 c,L;uniform float R;void main(){float r=length(q)/R;float a=n(vec3(r*24.,0.,3.))*.65+n(vec3(r*80.,2.,1.))*.3+n(vec3(r*240.,5.,1.))*.25;a*=smoothstep(1.35,1.42,r)*smoothstep(2.2,2.05,r)*(1.-.85*smoothstep(.02,.0,abs(r-1.82)));float k=dot(w,L);float sh=k<0.?smoothstep(R*.96,R*1.03,length(w-L*k)):1.;gl_FragColor=vec4(mix(c,vec3(.8,.76,.7),.45)*.5*(.06+.94*sh),a*.85);}' })); r.rotation.set(-1.25, 0.3, 0); g.rotation.set(0, 0, 0); g.add(r); m.rotation.z = 0.3; m.userData.rot = 0.004; }
  }
  field(count, seed) {
    if (!gfx.tier) count = Math.round(count * 0.6);
    if (this.rockMesh) { this.scene.remove(this.rockMesh); this.rockMesh.dispose(); this.rockMesh = null; } this.rocks = []; if (!count) return;
    const g = new THREE.IcosahedronGeometry(1, gfx.tier ? 5 : 2), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.82 + 0.16 * Math.sin(v.x * 4 + v.y * 3) + 0.12 * Math.sin(v.y * 7 - v.z * 5) + 0.07 * Math.sin(v.z * 13 + v.x * 11) - 0.16 * Math.exp(-14 * v.distanceToSquared({ x: 0.7, y: 0.5, z: 0.4 })) - 0.13 * Math.exp(-20 * v.distanceToSquared({ x: -0.5, y: 0.1, z: -0.8 })); p.setXYZ(i, v.x * k * 1.2, v.y * k * 0.85, v.z * k); } g.computeVertexNormals();
    const m = this.rockMesh = new THREE.InstancedMesh(g, this.stone ||= stone(), count); m.frustumCulled = false; m.receiveShadow = m.castShadow = true;
    let s = seed * 999 + 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D();
    for (let i = 0; i < count; i++) { let r, a, d; do { a = R() * 6.283; d = 260 + R() * 2700; r = 8 + Math.pow(R(), 3) * 85; } while (d < 330 + r); o.position.set(Math.cos(a) * d + 900, (R() - 0.5) * 700, Math.sin(a) * d); if (o.position.length() < 200 + r) o.position.y += 400; o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); this.rocks.push({ p: o.position.clone(), r: r * 0.95 }); }
    this.scene.add(m);
  }
  moveRocks() { const m = new THREE.Matrix4(), v = new THREE.Vector3(); this.rocks.forEach((r, i) => { if (!r.moved) return; this.rockMesh.getMatrixAt(i, m); m.setPosition(v.copy(r.p)); this.rockMesh.setMatrixAt(i, m); }); if (this.rockMesh) this.rockMesh.instanceMatrix.needsUpdate = true; }
  // Lens flare: soft ghosts along the line from the sun through the middle of the view, hidden when something covers the sun.
  flare(cam, dt) {
    const n = gfx.tier ? 6 : 3, F = this.fl ||= [...Array(n)].map((_, i) => { const [at, size, col] = [[1, 3.4, 0xffffff], [0.55, 0.5, 0x7fb8ff], [-0.35, 0.95, 0xffb070], [0.2, 0.28, 0xffe6a0], [-0.7, 0.6, 0x9f8fff], [-1.15, 1.5, 0x5fd0c0]][i], q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); q.renderOrder = 20; q.userData = { at, size }; this.scene.add(q); return q; });
    const d = this.dir, m = cam.matrixWorld.elements, V3 = THREE.Vector3, fwd = new V3(-m[8], -m[9], -m[10]), c = fwd.dot(d); let on = c > 0.35 && this.far.visible ? 1 : 0; const hide = (p, r) => { const q = p.clone().sub(cam.position), k = q.dot(d); return k > 0 && q.addScaledVector(d, -k).length() < r; };
    if (on) { for (const b of this.sky.bodies) if (hide(new V3(...b.pos).add(this.far.position), b.r)) on = 0; if (on && this.block) for (const s of this.block()) if (s.r > 14 && s.obj.visible && hide(s.pos, s.r * (s.def.style === 'static' ? 0.42 : 0.5))) on = 0; if (on) for (const b of this.rocks) if (b.r > 20 && hide(b.p, b.r)) on = 0; }
    this.fk = (this.fk || 0) + (on - (this.fk || 0)) * Math.min(1, dt * 9); const x = d.dot(new V3(m[0], m[1], m[2])) / Math.max(0.2, c), y = d.dot(new V3(m[4], m[5], m[6])) / Math.max(0.2, c), edge = Math.max(0, 1 - Math.hypot(x, y) * 0.75), tint = new THREE.Color(this.sky.sun);
    for (const q of F) { const { at, size } = q.userData, a = this.fk * edge * (at === 1 ? 0.5 : 0.13); q.visible = a > 0.004; if (!q.visible) continue; q.material.opacity = a; if (at === 1) q.material.color.copy(tint); q.position.copy(cam.position).addScaledVector(fwd, 10).addScaledVector(new V3(m[0], m[1], m[2]), x * at * 10).addScaledVector(new V3(m[4], m[5], m[6]), y * at * 10); q.scale.setScalar(size * (at === 1 ? 1.6 : 1) * 2); }
  }
  update(cam, focus, dt = 0) { if (this.sky) this.flare(cam, dt); this.stars.position.copy(cam.position); for (const b of this.far.children) if (b.isGroup) b.children[0].rotation.y += dt * (b.children[0].userData.rot || 0); this.key.target.position.copy(focus); this.key.position.copy(cam.position); this.key.position.y += 60; this.far.position.copy(cam.position).multiplyScalar(0.92); this.dust.material.uniforms.o.value.copy(cam.position); this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(this.dir, 600); }
}
