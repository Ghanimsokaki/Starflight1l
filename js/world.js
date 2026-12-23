// Backdrop: nebula (baked once per mission to a cube map), planet, sun, asteroids and drifting dust.
import * as THREE from 'three';
import { clock, patch } from './materials.js';
const stone = patch(new THREE.MeshStandardMaterial({ color: 0x7d6c61, roughness: 0.95, metalness: 0.05 }), 'vec3 q=vObj;float a=n3(q*3.),b=n3(q*9.),c=n3(q*27.),e=n3(q*70.);H=(a*.9+b*.45+c*.2+e*.08)*3.2;diffuseColor.rgb*=(.45+.6*b)*(.75+.5*c);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.2,.13)*(.6+c),smoothstep(.55,.75,a)*.6);');
const N = `float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+11.;a*=.5;}return s;}`;
const SKY = N + `varying vec3 d;uniform vec3 a,b,sun,dir;uniform float seed;
float stars(vec3 p,float s,float th){vec3 q=p*s,i=floor(q),f=fract(q)-.5;float r=h(i+seed);vec3 o=vec3(h(i+1.3),h(i+2.7),h(i+5.1))-.5;return step(th,r)*smoothstep(.16,0.,length(f-o*.6))*(.4+2.2*h(i+9.));}
void main(){vec3 p=normalize(d);vec3 w=vec3(fbm(p*2.+seed),fbm(p*2.+seed+5.),fbm(p*2.+seed+9.));
float c=fbm(p*2.2+w*1.9+seed),e=fbm(p*3.6-w*1.4+seed+3.);float band=exp(-pow(dot(p,normalize(vec3(.25,1.,.35)))*1.9,2.));
float m=smoothstep(.4,.85,c)*(.25+band),k=smoothstep(.48,.86,e)*band;float dust=smoothstep(.42,.72,fbm(p*5.+w*2.+seed+20.));
vec3 col=vec3(.004,.006,.012)+a*m*1.25+b*k*1.3+mix(a,b,.5)*pow(m*k,1.5)*2.5;col*=1.-dust*.72*band;
float st=stars(p,170.,.95)*.35;col+=st*mix(vec3(.75,.85,1.),vec3(1.,.85,.65),h(floor(p*50.)))*(1.-dust*.5);
float s=max(0.,dot(p,dir));col+=sun*(smoothstep(.9992,.9996,s)*22.+pow(s,900.)*2.2+pow(s,60.)*.32+pow(s,8.)*.1);gl_FragColor=vec4(col,1.);}`;

const KINDS = { terran: 0, gas: 1, lava: 2, ice: 3, desert: 4, moon: 5 };
const SURFACE = `varying vec2 u;uniform float s;uniform vec3 c1,c2;
float ridge(vec3 p){float a=.5,r=0.;for(int i=0;i<6;i++){float q=1.-abs(n(p)*2.-1.);r+=a*q*q;p=p*2.07+7.;a*=.5;}return r;}
float crater(vec3 p,float k){vec3 q=p*k,i=floor(q);float o=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=i+vec3(x,y,z);vec3 j=vec3(h(c+s),h(c+s+3.1),h(c+s+7.7));float R=.18+.32*h(c+1.9);float d=length(q-c-j)/R;o+=d<1.6?(smoothstep(0.,.9,d)-1.)*.8*step(d,1.)+exp(-pow((d-1.)*5.,2.))*.55:0.;}return o;}
void main(){float lon=u.x*6.2831853,lat=(u.y-.5)*3.1415927;vec3 p=vec3(-cos(lon)*cos(lat),sin(lat),sin(lon)*cos(lat));vec3 w=vec3(fbm(p*2.+s),fbm(p*2.+s+4.),fbm(p*2.+s+8.));vec3 col=c1;float hh=.5,water=0.,lights=0.,cloud=0.;
#if KIND==0
 float a=fbm(p*1.7+w*.9+s)+(ridge(p*4.+w+s)-.4)*.16;float land=smoothstep(.545,.553,a);float mt=ridge(p*7.+w*1.5+s);float hot=1.-abs(p.y);float dry=fbm(p*3.5+s+30.);
 vec3 g=mix(vec3(.035,.075,.028),vec3(.12,.13,.06),dry);g=mix(g,vec3(.5,.36,.2),smoothstep(.5,.66,dry)*smoothstep(.5,.8,hot));g=mix(g,vec3(.22,.19,.16),smoothstep(.6,.85,mt)*.8);float snow=smoothstep(.72,.86,abs(p.y)+(mt-.5)*.22+(a-.5)*.3);g=mix(g,vec3(.85,.9,.95),max(snow,smoothstep(.85,1.,mt)*.7));
 vec3 sea=mix(vec3(.006,.03,.09),vec3(.02,.17,.24),smoothstep(.45,.55,a));sea=mix(sea,vec3(.8,.87,.93),smoothstep(.86,.92,abs(p.y)));col=mix(sea,g,land);hh=mix(.35,.36+mt*.5,land);water=(1.-land)*(1.-smoothstep(.86,.92,abs(p.y)));
 lights=land*(1.-snow)*smoothstep(.55,.75,n(p*9.+s))*pow(n(p*70.),3.)*step(.5,n(p*160.))*2.;vec3 q=p*vec3(1.,1.7,1.);float cl=fbm(q*2.6+w*2.4+s+50.);cloud=smoothstep(.6,.86,cl+.2*(fbm(p*16.+w*3.)-.25));
#elif KIND==1
 float t=p.y*7.+w.x*1.6+w.y*.8;float b=fbm(vec3(t,s,w.z*2.));float e=fbm(vec3(p.x*5.,p.y*26.,p.z*5.)+w*4.5+s);float v=fbm(p*vec3(9.,22.,9.)+w*8.);col=mix(c1,c2,smoothstep(.3,.7,b*.65+e*.35));col*=.72+.5*v;col=mix(col,vec3(.9,.86,.78),smoothstep(.55,.75,e)*.35);
 vec3 st=normalize(vec3(.6,-.35,.7));vec3 dq=p-st;float d=length(dq*vec3(1.,2.1,1.))+w.x*.08;col=mix(col,c1*.55+vec3(.2,.05,0.),smoothstep(.26,.17,d));col=mix(col,vec3(.9,.8,.7),exp(-pow((d-.25)*28.,2.))*.6);hh=.5+.12*v;
#elif KIND==2
 float r=ridge(p*3.4+w*1.4+s);float cr=smoothstep(.62,.8,r+(fbm(p*9.)-.5)*.3)*smoothstep(.42,.62,fbm(p*2.+s+9.));float f=fbm(p*12.+w*2.);col=mix(c1*.5,c1*1.5,f)*(.5+.6*ridge(p*13.));hh=.7-cr*.35+f*.2;lights=cr*(1.+f)+smoothstep(.93,.99,ridge(p*8.+w+s))*.8;
#elif KIND==3
 float r=ridge(p*3.+w*2.+s);float f=fbm(p*8.+w*2.);col=mix(c1,c2,smoothstep(.35,.65,f));col=mix(col,vec3(.13,.32,.45),smoothstep(.74,.93,r)*.75);col=mix(col,vec3(.42,.26,.2),smoothstep(.85,.97,ridge(p*6.+w*3.+s))*.4);hh=.5+f*.25-smoothstep(.74,.93,r)*.25;water=.35*smoothstep(.4,.6,f);cloud=smoothstep(.62,.9,fbm(p*vec3(2.,5.,2.)+w*2.))*.4;
#elif KIND==4
 float a=fbm(p*2.+w*1.2+s);float r=ridge(p*5.+w*1.6+s);float dn=.5+.5*sin((p.y*60.+fbm(p*6.)*30.));col=mix(c1,c2,smoothstep(.36,.66,a));col*=.7+.5*r;col=mix(col,c1*.45,smoothstep(.6,.72,fbm(p*4.+s+60.)));col=mix(col,vec3(.85,.82,.78),smoothstep(.93,.98,abs(p.y)+a*.06));hh=.4+r*.42+dn*.03*step(a,.5)+crater(p,5.)*.06;cloud=smoothstep(.62,.85,fbm(p*vec3(3.,7.,3.)+w*3.+20.))*.45;
#else
 float c=crater(p,4.)*.5+crater(p,9.)*.32+crater(p,21.)*.2+crater(p,47.)*.1;float a=fbm(p*2.2+w+s);col=mix(c1,c2,smoothstep(.42,.6,a))*(.78+.35*fbm(p*18.));col*=1.+c*.35;hh=.5+c*.3+(a-.5)*.2;
#endif
#if PASS==0
 gl_FragColor=vec4(sqrt(max(col,0.)),hh);
#else
 gl_FragColor=vec4(water,clamp(lights*.5,0.,1.),cloud,1.);
#endif
}`;
const LIT = `varying vec2 u;varying vec3 nw,vw,tw,pw;uniform sampler2D A,B;uniform vec3 L,air,sun;uniform float t,tx,rough,ring;
void main(){vec4 a=texture2D(A,u);vec4 b=texture2D(B,u);vec3 col=a.rgb*a.rgb;vec3 N0=normalize(nw),T=normalize(tw),Bt=cross(N0,T);
 float hx=texture2D(A,u+vec2(tx*1.5,0.)).a-texture2D(A,u-vec2(tx*1.5,0.)).a,hy=texture2D(A,u+vec2(0.,tx*3.)).a-texture2D(A,u-vec2(0.,tx*3.)).a;vec3 Nn=normalize(N0-(T*hx-Bt*hy)*rough);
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
  constructor(scene, renderer, coarse) {
    this.scene = scene; this.r = renderer;
    this.rt = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.bake = new THREE.Scene();
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, seed: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY });
    this.bake.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), this.mat));
    this.cube = new THREE.CubeCamera(0.1, 100, this.rt); this.pm = new THREE.PMREMGenerator(renderer);
    this.sun = new THREE.DirectionalLight(0xffffff, 3.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const c = this.sun.shadow.camera; c.left = c.bottom = -170; c.right = c.top = 170; c.near = 10; c.far = 1200; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.6;
    this.detail = coarse ? 1024 : 2048; this.fill = new THREE.HemisphereLight(0x88aaff, 0x553322, 1.1); this.key = new THREE.DirectionalLight(0xdfe8ff, 0.9); scene.add(this.sun, this.sun.target, this.fill, this.key, this.key.target);
    this.far = new THREE.Group(); scene.add(this.far); this.rocks = []; this.rockMesh = null;
    { const K = 5200, g = new THREE.BufferGeometry(), p = new Float32Array(K * 3), c = new Float32Array(K * 4), v = new THREE.Vector3(), tint = [[1, 0.78, 0.6], [1, 0.93, 0.84], [1, 1, 1], [0.76, 0.86, 1], [0.62, 0.76, 1]];
      for (let i = 0; i < K; i++) { do v.randomDirection(); while (Math.random() > 0.35 + 0.65 * Math.exp(-Math.pow(v.dot({ x: 0.235, y: 0.94, z: 0.33 }) * 2.4, 2))); v.multiplyScalar(7000).toArray(p, i * 3); const m = Math.pow(Math.random(), 9), q = tint[Math.floor(Math.random() * 5)], b = 0.25 + m * 1.5; c.set([q[0] * b, q[1] * b, q[2] * b, 1.1 + m * 1.5], i * 4); }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('c', new THREE.BufferAttribute(c, 4)); this.stars = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, t: clock }, vertexShader: 'attribute vec4 c;varying vec3 q;uniform float k,t;void main(){q=c.rgb*(.85+.15*sin(t*3.+position.x));gl_PointSize=c.a*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 q;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(q,smoothstep(1.,.1,d));}' })); this.stars.frustumCulled = false; this.stars.renderOrder = -5; scene.add(this.stars); }
    const D = 700, g = new THREE.BufferGeometry(), a = new Float32Array(D * 3); for (let i = 0; i < D * 3; i++) a[i] = (Math.random() - 0.5) * 600; g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { o: { value: new THREE.Vector3() }, k: { value: 1 } },
      vertexShader: 'uniform vec3 o;uniform float k;varying float a;void main(){vec3 p=mod(position-o,600.)-300.;vec4 q=viewMatrix*vec4(p+o,1.);a=smoothstep(300.,120.,length(p))*smoothstep(8.,40.,length(p));gl_PointSize=clamp(k*90./-q.z,1.,3.5);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.75,.85,1.,a*.55*smoothstep(.5,.1,d));}' })); this.dust.frustumCulled = false; scene.add(this.dust);
  }
  set(sky, seed = 1, rocks = 0) {
    this.sky = sky;
    const u = this.mat.uniforms; u.a.value.set(sky.a); u.b.value.set(sky.b); u.sun.value.set(sky.sun); u.dir.value.set(...sky.dir).normalize(); u.seed.value = seed * 7.31;
    const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.cube.update(this.r, this.bake); this.r.toneMapping = tm;
    this.scene.background = this.rt.texture; this.env?.dispose(); this.env = this.pm.fromCubemap(this.rt.texture); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 2.2;
    this.dir = u.dir.value.clone(); this.sun.color.set(sky.sun); this.fill.color.set(sky.a).lerp(new THREE.Color(0xffffff), 0.5); this.fill.groundColor.set(sky.b);
    for (const o of [...this.far.children]) { this.far.remove(o); o.userData.maps?.forEach(m => m.dispose()); o.traverse(q => { q.geometry?.dispose(); q.material?.dispose(); }); }
    for (const b of sky.bodies) this.body(b, seed); this.field(rocks, seed);
  }
  // Each body is painted once into two maps (colour+height, water/lights/clouds), then lit cheaply every frame.
  body(p, seed) {
    const w = this.detail >> (p.r < 300 ? 1 : 0), maps = [0, 1].map(pass => {
      const rt = new THREE.WebGLRenderTarget(w, w / 2, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false }); rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.anisotropy = 4;
      const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { PASS: pass, KIND: KINDS[p.kind] }, uniforms: { s: { value: seed * 3.7 + p.r }, c1: { value: new THREE.Color(p.c1) }, c2: { value: new THREE.Color(p.c2) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: N + SURFACE });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), sc = new THREE.Scene(); q.frustumCulled = false; sc.add(q); const old = this.r.getRenderTarget(); this.r.setRenderTarget(rt); this.r.render(sc, this.cube.children[0]); this.r.setRenderTarget(old); m.dispose(); q.geometry.dispose(); return rt; });
    const air = new THREE.Color(p.air || 0), un = { A: { value: maps[0].texture }, B: { value: maps[1].texture }, L: { value: this.dir }, air: { value: air }, sun: { value: new THREE.Color(this.sky.sun) }, t: clock, tx: { value: 1 / w }, rough: { value: { gas: 0, ice: 1.2, terran: 2.2, desert: 2.4, moon: 3.4, lava: 2.6 }[p.kind] }, ring: { value: p.ring ? p.r : 0 }, rn: { value: new THREE.Vector3(0, 0, 1) }, ctr: { value: new THREE.Vector3(...p.pos) } };
    const g = new THREE.Group(); g.position.set(...p.pos); g.rotation.set(0.1, seed + p.r, 0.3); this.far.add(g); g.userData.maps = maps;
    const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 96, 64), new THREE.ShaderMaterial({ uniforms: un, defines: { KIND: KINDS[p.kind] }, vertexShader: 'varying vec2 u;varying vec3 nw,vw,tw,pw;void main(){u=uv;nw=normalize(mat3(modelMatrix)*normal);tw=normalize(mat3(modelMatrix)*vec3(normal.z,0.,-normal.x)+1e-5);vec4 q=modelMatrix*vec4(position,1.);pw=nw*' + p.r.toFixed(1) + ';vw=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: LIT })); g.add(m); m.userData.rot = 0.004;
    if (p.air) { const a = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.035, 80, 48), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: air }, L: { value: this.dir } }, vertexShader: 'varying vec3 n,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c,L;void main(){float e=max(0.,-dot(n,v));float d=smoothstep(-.35,.5,dot(n,L));gl_FragColor=vec4(c*(pow(clamp(e/.26,0.,1.),2.4))*d*1.1,1.);}' })); g.add(a); }
    if (p.ring) { const r = new THREE.Mesh(new THREE.RingGeometry(p.r * 1.35, p.r * 2.2, 160, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { c: { value: new THREE.Color(p.c2) }, R: { value: p.r }, L: { value: this.dir } }, vertexShader: 'varying vec2 q;varying vec3 w;void main(){q=position.xy;w=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: N + 'varying vec2 q;varying vec3 w;uniform vec3 c,L;uniform float R;void main(){float r=length(q)/R;float a=n(vec3(r*24.,0.,3.))*.65+n(vec3(r*80.,2.,1.))*.3+n(vec3(r*240.,5.,1.))*.25;a*=smoothstep(1.35,1.42,r)*smoothstep(2.2,2.05,r)*(1.-.85*smoothstep(.02,.0,abs(r-1.82)));float k=dot(w,L);float sh=k<0.?smoothstep(R*.96,R*1.03,length(w-L*k)):1.;gl_FragColor=vec4(mix(c,vec3(.8,.76,.7),.45)*.5*(.06+.94*sh),a*.85);}' })); r.rotation.set(-1.25, 0.3, 0); g.rotation.set(0, 0, 0); g.add(r); m.rotation.z = 0.3; m.userData.rot = 0.004; }
  }
  field(count, seed) {
    if (this.rockMesh) { this.scene.remove(this.rockMesh); this.rockMesh.dispose(); this.rockMesh = null; } this.rocks = []; if (!count) return;
    const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.82 + 0.16 * Math.sin(v.x * 4 + v.y * 3) + 0.12 * Math.sin(v.y * 7 - v.z * 5) + 0.07 * Math.sin(v.z * 13 + v.x * 11) - 0.16 * Math.exp(-14 * v.distanceToSquared({ x: 0.7, y: 0.5, z: 0.4 })) - 0.13 * Math.exp(-20 * v.distanceToSquared({ x: -0.5, y: 0.1, z: -0.8 })); p.setXYZ(i, v.x * k * 1.2, v.y * k * 0.85, v.z * k); } g.computeVertexNormals();
    const m = this.rockMesh = new THREE.InstancedMesh(g, stone, count); m.frustumCulled = false; m.receiveShadow = m.castShadow = true;
    let s = seed * 999 + 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D();
    for (let i = 0; i < count; i++) { let r, a, d; do { a = R() * 6.283; d = 260 + R() * 2700; r = 8 + Math.pow(R(), 3) * 85; } while (d < 330 + r); o.position.set(Math.cos(a) * d + 900, (R() - 0.5) * 700, Math.sin(a) * d); if (o.position.length() < 200 + r) o.position.y += 400; o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); this.rocks.push({ p: o.position.clone(), r: r * 0.95 }); }
    this.scene.add(m);
  }
  moveRocks() { const m = new THREE.Matrix4(), v = new THREE.Vector3(); this.rocks.forEach((r, i) => { if (!r.moved) return; this.rockMesh.getMatrixAt(i, m); m.setPosition(v.copy(r.p)); this.rockMesh.setMatrixAt(i, m); }); if (this.rockMesh) this.rockMesh.instanceMatrix.needsUpdate = true; }
  update(cam, focus, dt = 0) { this.stars.position.copy(cam.position); for (const b of this.far.children) b.children[0].rotation.y += dt * (b.children[0].userData.rot || 0); this.key.target.position.copy(focus); this.key.position.copy(cam.position); this.key.position.y += 60; this.far.position.copy(cam.position).multiplyScalar(0.92); this.dust.material.uniforms.o.value.copy(cam.position); this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(this.dir, 600); }
}
