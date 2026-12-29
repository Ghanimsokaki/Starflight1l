// Backdrop: nebula (baked once per mission to a cube map), planet, sun, asteroids and drifting dust.
import * as THREE from 'three';
import { glowTex } from './fx.js';
import { sheet, clock, shader, gfx, stoneMat } from './materials.js';
const stone = () => stoneMat(gfx.tier ? 0x8d7c70 : 0x857468, 0.42, 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.17,.11)*(.4+1.1*q.b),smoothstep(.5,.75,texture2D(tG,vObj.xy*.21+vObj.z*.13).r)*.6);');
const N = `float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+11.;a*=.5;}return s;}`;
export const KINDS = { terran: 0, gas: 1, lava: 2, ice: 3, desert: 4, moon: 5, ocean: 6, jungle: 7, toxic: 8, storm: 9, crystal: 10, city: 11, split: 12 };
const ROUGH = { gas: 0.5, storm: 0.5, toxic: 0.4, ice: 1.4, terran: 2.4, ocean: 2, jungle: 2.4, city: 1.2, desert: 2.6, moon: 3.6, lava: 2.8, crystal: 1.8, split: 2.4 };
// A planet's light: relief, sea glint, drifting clouds with shadows, sunset colours, and whatever glows on the dark side.
const LIT = `varying vec2 u;varying vec3 nw,vw,tw,pw;uniform sampler2D A,B,HM,tG;uniform vec3 L,air,sun,glow;uniform float t,tx,rough,seed;
#ifdef PIECES
uniform vec3 seeds[7];uniform float piece;
#endif
void main(){
#ifdef PIECES
 {vec3 d=normalize(pw)+(texture2D(tG,u*vec2(6.,3.)).rgb-.5)*.16;float best=9.;int id=0;for(int i=0;i<7;i++){float q=distance(d,seeds[i]);if(q<best){best=q;id=i;}}if(piece<0.?id>2:float(id)!=piece)discard;}
 if(!gl_FrontFacing){float q=texture2D(tG,u*vec2(3.,1.5)).b,k=texture2D(tG,u*vec2(16.,8.)).r;vec3 c=mix(vec3(.085,.04,.03)*(.4+1.2*k),vec3(1.,.22,.03),pow(smoothstep(.8,1.,q),2.)*.8);gl_FragColor=vec4(c+vec3(.35,.06,.01)*max(0.,.6-dot(normalize(pw),normalize(vw))*.5)*k,1.);return;}
#endif
 vec4 a=texture2D(A,u);vec4 b=texture2D(B,u);vec3 det=texture2D(tG,u*vec2(26.,13.)).rgb;vec3 col=a.rgb*a.rgb*(.8+.4*det.g);vec3 N0=normalize(nw),T=normalize(tw),Bt=cross(N0,T);
 vec3 Nn=N0;
#ifdef RELIEF
 float hx=texture2D(HM,u+vec2(tx*1.5,0.)).r-texture2D(HM,u-vec2(tx*1.5,0.)).r,hy=texture2D(HM,u+vec2(0.,tx*3.)).r-texture2D(HM,u-vec2(0.,tx*3.)).r;Nn=normalize(N0-(T*hx-Bt*hy)*rough);
#endif
 float cl=texture2D(B,u+vec2(t*.0006,0.)).b,cs=texture2D(B,u+vec2(t*.0006+.0016,.0016)).b;float flat0=dot(N0,L),d=dot(Nn,L);float day=smoothstep(-.08,.22,flat0),night=smoothstep(.06,-.14,flat0);float dif=max(0.,d)*day;
 vec3 V=normalize(vw),Hh=normalize(L+V);vec3 tint=mix(vec3(1.,.42,.18),vec3(1.),smoothstep(-.02,.3,flat0));vec3 o=col*dif*tint*sun*1.3*(1.-cs*.55);float nh=max(0.,dot(N0,Hh));o+=sun*tint*b.r*day*(pow(nh,520.)*.75+pow(nh,70.)*.2+pow(nh,14.)*.06)*(.55+.9*det.b)*(1.-cl);
 o=mix(o,vec3(.92,.94,.97)*sun*max(0.,flat0+.05)*tint*(.8+.4*cl)*1.05,cl*.94);
#ifdef PIECES
 o+=vec3(1.,.2,.03)*smoothstep(.45,.9,b.g)*1.2;
#elif KIND==2
 o+=mix(vec3(1.,.12,.01),vec3(1.,.55,.12),b.g)*b.g*(2.6+.9*sin(t*.5+det.r*9.))*(.6+.8*det.b);
#elif KIND==12
 o+=mix(vec3(1.,.14,.02),vec3(1.,.6,.18),b.g)*b.g*2.8;
#elif KIND==10
 o+=glow*b.g*(.5+1.7*night)*(.75+.35*sin(t*.7+a.g*20.));o+=sun*pow(nh,60.)*day*.5*a.b;
#elif KIND==7
 o+=mix(glow,vec3(1.,.7,.35),step(.75,det.r)*.5)*b.g*night*(1.-cl*.8)*1.5;
#elif KIND==9
 {float k=floor(t*2.6),f=fract(t*2.6);vec3 q=texture2D(tG,u*vec2(3.,1.5)+k*vec2(.37,.61)).rgb;float on=smoothstep(.62,.78,q.r)*step(.35,fract(k*.618+seed))*(exp(-f*5.)+.6*exp(-abs(f-.35)*16.));o+=mix(glow,vec3(1.),.45)*b.g*on*(.35+2.6*night)*2.2+glow*b.g*.05*night;}
#elif KIND==11
 o+=mix(vec3(1.,.62,.28),vec3(.7,.86,1.),step(.8,det.r))*b.g*night*(1.-cl*.75)*3.;
#else
 o+=vec3(1.,.66,.3)*b.g*night*(1.-cl*.8)*2.;
#endif
#ifdef AURORA
 if(abs(u.y-.5)>.37&&flat0<.16){float la=abs(u.y-.5)*2.,w=texture2D(tG,vec2(u.x*2.+t*.002,.3)).r,ray=texture2D(tG,vec2(u.x*22.+t*.012,.6+la*.5)).b;float line=la-(.77+.07*w);float cur=smoothstep(-.012,0.,line)*exp(-max(0.,line)*26.);o+=mix(vec3(.1,1.,.5),vec3(.65,.25,1.),clamp(line*14.,0.,1.))*cur*(.2+ray*ray)*smoothstep(.15,-.2,flat0)*(.4+1.1*w)*.8;}
#endif
 float f=1.-max(0.,dot(N0,V)),haze=step(.001,dot(air,vec3(1.)));vec3 dusk=mix(vec3(1.,.38,.14)*dot(air,vec3(.6)),air,smoothstep(-.02,.32,flat0));o=mix(o,dusk*(.25+.95*max(0.,flat0))*day,clamp(pow(f,2.4)*.8*haze,0.,1.));o+=col*.006;gl_FragColor=vec4(o,1.);}`;
// The sky, read straight from its painting on the inside of a sphere that never gets closer.
const sky360 = scene => {
  const g = new THREE.SphereGeometry(100, 72, 40), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, 1 - q.getX(i));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { m: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}', fragmentShader: 'varying vec2 u;uniform sampler2D m;void main(){gl_FragColor=vec4(texture2D(m,u).rgb,1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = -10; scene.add(m); return m;
};
// The sun: a boiling disc inside streaming light.
const sunMesh = (color, size) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: clock, tG: sheet.grain }, vertexShader: 'varying vec2 u;void main(){u=position.xy*' + (2 / size).toFixed(6) + ';gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform vec3 c;uniform float t;uniform sampler2D tG;void main(){float d=length(u);if(d>.8)discard;vec2 q=u/max(d,1e-3);float R=.15;float z=sqrt(max(0.,1.-d*d/(R*R)));vec2 s=u/(R*(1.+z))*.55;float g=texture2D(tG,s+t*.004).r*.6+texture2D(tG,s*2.3-t*.007).b*.5;float disc=smoothstep(R,R*.96,d);float a=texture2D(tG,q*.22+vec2(t*.0025,-d*.2)).r,b=texture2D(tG,q*.6-vec2(d*.35+t*.004,t*.003)).b;float rays=pow(max(0.,1.-(d-R)/(1.-R)),3.6)*(.12+pow(a,1.6)*.8*(.35+b));float corona=exp(-max(0.,d-R)*15.)*(.55+.9*b);float loop=smoothstep(.02,0.,abs(d-R*(1.03+.12*b)))*pow(a,2.);vec3 o=disc*mix(c*c,mix(c,vec3(1.),.6),smoothstep(.3,.75,g)*(.4+.6*z))*(.35+1.5*g*g*1.6)*(.65+.5*z)*.8+(1.-disc)*(mix(c,vec3(1.),.2)*corona*.7+c*rays*.6+c*loop*1.6);gl_FragColor=vec4(o${gfx.tier ? '' : '*.6'},1.);}` })); m.userData.sun = true; return m; };

// Where a broken world split.
const SEEDS = [[-0.6, -0.5, -0.4], [-0.2, 0.7, -0.6], [0.1, -0.7, 0.6], [0.75, 0.35, 0.5], [-0.35, 0.35, 0.85], [0.85, -0.4, 0.05], [0.3, 0.9, 0.35]].map(q => new THREE.Vector3(...q).normalize());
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
    sky.files = { sky: `sky/${sky.id}${big || '-x'}.webp`, bodies: sky.bodies.map((_, i) => ({ a: `world/${sky.id}${i}-a${s || (gfx.tier > 1 && _.r >= 440 ? '-x' : '')}.webp`, b: `world/${sky.id}${i}-b${big}.webp`, h: gfx.tier > 1 ? `world/${sky.id}${i}-h.webp` : null })) };
    const t = await Promise.all([this.tex(sky.files.sky, true), ...sky.files.bodies.flatMap(b => [this.tex(b.a), this.tex(b.b), b.h && this.tex(b.h)])]);
    for (const x of t) if (x) { this.r.initTexture(x); await new Promise(q => setTimeout(q)); }   // one upload at a time
  }
  // Drop pictures the current sky does not use.
  trim() { const f = this.sky?.files; if (!f) return; const keep = new Set([f.sky, ...f.bodies.flatMap(b => [b.a, b.b, b.h])]); for (const u in this.cache) if (!keep.has(u) && this.cache[u].tex) { this.cache[u].tex.dispose(); delete this.cache[u]; } }
  set(sky, seed = 1, rocks = 0) {
    const same = this.sky === sky; this.sky = sky; this.dir.set(...sky.dir).normalize(); this.sun.color.set(sky.sun); this.fill.color.set(sky.a).lerp(new THREE.Color(0xffffff), 0.5); this.fill.groundColor.set(sky.b); if (!gfx.tier) this.fill.intensity = 1.9;
    this.field(rocks, seed); if (same) return;
    const bg = this.cache[sky.files.sky].tex; bg.mapping = THREE.EquirectangularReflectionMapping; (this.dome ||= sky360(this.scene)).material.uniforms.m.value = bg; if (this.pm) { this.env?.dispose(); this.env = this.pm.fromEquirectangular(bg); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 2.2; }
    for (const o of [...this.far.children]) { this.far.remove(o); o.traverse(q => { if (q.isMesh) { q.geometry.dispose(); q.material.dispose(); } }); }
    sky.bodies.forEach((b, i) => this.body(b, i + 1, sky.files.bodies[i])); const at = this.dir.clone().multiplyScalar(6000); { const m = sunMesh(sky.sun, 2300); m.position.copy(at); m.lookAt(0, 0, 0); this.far.add(m); } for (const [z, k] of [[2900, 0.2]]) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color(sky.sun).multiplyScalar(k), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); q.scale.setScalar(z); q.position.copy(at); this.far.add(q); } this.trim();
  }
  // Bodies are painted ahead of time by tools/bake.mjs (colour, water/lights/clouds, height) and only lit here.
  body(p, seed, files) {
    const w = p.r < 260 ? 1024 : 2048, map = u => u && this.cache[u].tex;
    const air = new THREE.Color(p.air || 0), un = { A: { value: map(files.a) }, B: { value: map(files.b) }, HM: { value: map(files.h) }, tG: sheet.grain, L: { value: this.dir }, air: { value: air }, sun: { value: new THREE.Color(this.sky.sun) }, glow: { value: new THREE.Color(p.glow || 0x40ffc0) }, seed: { value: (seed * 0.37 + p.r * 0.013) % 1 }, t: clock, tx: { value: 1 / w }, rough: { value: ROUGH[p.kind] } };
    const g = new THREE.Group(); g.position.set(...p.pos); g.rotation.set(0.1, seed + p.r, 0.3); this.far.add(g);
    const mat = extra => shader({ uniforms: { ...un, ...extra }, side: p.broken ? THREE.DoubleSide : THREE.FrontSide, defines: { KIND: KINDS[p.kind], ...(files.h ? { RELIEF: 1 } : {}), ...(p.air && /terran|ocean|jungle|ice|storm|city/.test(p.kind) ? { AURORA: 1 } : {}), ...(p.broken ? { PIECES: 1 } : {}) }, vertexShader: 'varying vec2 u;varying vec3 nw,vw,tw,pw;void main(){u=uv;nw=normalize(mat3(modelMatrix)*normal);tw=normalize(mat3(modelMatrix)*vec3(normal.z,0.,-normal.x)+1e-5);vec4 q=modelMatrix*vec4(position,1.);pw=position;vw=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: LIT }), ball = new THREE.SphereGeometry(p.r, ...(gfx.tier ? [96, 64] : [40, 24]));
    const m = new THREE.Mesh(ball, mat(p.broken ? { seeds: { value: SEEDS }, piece: { value: -1 } } : {})); g.add(m); m.userData.rot = p.kind === 'split' ? 0 : 0.004;
    if (p.kind === 'split') { g.rotation.set(0, 0, 0); g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), this.dir); }
    if (p.broken) { // a world that came apart: plates drifting off a burning core, and the rubble between
      m.userData.rot = 0; const core = new THREE.Mesh(new THREE.SphereGeometry(p.r * 0.8, 48, 32), shader({ uniforms: { t: clock, tG: sheet.grain }, vertexShader: 'varying vec2 u;varying vec3 n,v;void main(){u=uv;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u;varying vec3 n,v;uniform float t;uniform sampler2D tG;void main(){float a=texture2D(tG,u*vec2(5.,2.5)+t*.002).r,b=texture2D(tG,u*vec2(11.,5.5)-t*.003).b;float k=a*.6+b*.5;float r=1.-abs(dot(n,v));gl_FragColor=vec4(mix(vec3(.35,.03,.0),mix(vec3(1.,.25,.03),vec3(1.,.75,.35),smoothstep(.6,.9,k)),smoothstep(.35,.65,k))*(1.5+r*.8),1.);}' })); g.add(core);
      for (let i = 3; i < 7; i++) { const o = new THREE.Mesh(ball, mat({ seeds: { value: SEEDS }, piece: { value: i } })); o.position.copy(SEEDS[i]).multiplyScalar(p.r * (0.16 + (i - 3) * 0.13)); o.rotation.set(0.06 * (i - 4), 0.09 * (5 - i), 0.05 * i); g.add(o); }
      const N0 = [60, 180, 340][gfx.tier], rub = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), stoneMat(0x8a7468, 0.5), N0), o = new THREE.Object3D(), v = new THREE.Vector3(); let s = 77; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < N0; i++) { v.set(R() - 0.5, R() - 0.5, R() - 0.5).normalize().lerp(SEEDS[3 + i % 4], 0.35 + 0.5 * R()).normalize().multiplyScalar(p.r * (1.02 + R() * 0.75)); o.position.copy(v); o.rotation.set(R() * 6, R() * 6, 0); o.scale.setScalar(p.r * (0.004 + R() ** 4 * 0.05)); o.scale.y *= 0.7; o.updateMatrix(); rub.setMatrixAt(i, o.matrix); } g.add(rub);
    }
    if (p.air && !p.broken) { const a = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.035, ...(gfx.tier ? [80, 48] : [40, 24])), shader({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: air }, L: { value: this.dir } }, vertexShader: 'varying vec3 n,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c,L;void main(){float e=max(0.,-dot(n,v)),k=dot(n,L);float d=smoothstep(-.3,.45,k);vec3 q=mix(vec3(1.,.4,.15)*dot(c,vec3(.55)),c,smoothstep(-.05,.35,k));gl_FragColor=vec4(q*pow(clamp(e/.26,0.,1.),2.4)*d*1.15,1.);}' })); g.add(a); }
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
  update(cam, focus, dt = 0) { if (this.sky) this.flare(cam, dt); this.stars.position.copy(cam.position); for (const b of this.far.children) if (b.userData.sun) b.quaternion.copy(cam.quaternion); else if (b.isGroup) b.children[0].rotation.y += dt * (b.children[0].userData.rot || 0); this.key.target.position.copy(focus); this.key.position.copy(cam.position); this.key.position.y += 60; this.far.position.copy(cam.position).multiplyScalar(0.92); this.dust.material.uniforms.o.value.copy(cam.position); this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(this.dir, 600); }
}
