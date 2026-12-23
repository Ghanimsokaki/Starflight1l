// Backdrop: nebula (baked once per mission to a cube map), planet, sun, asteroids and drifting dust.
import * as THREE from 'three';
const N = `float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+11.;a*=.5;}return s;}`;
const SKY = N + `varying vec3 d;uniform vec3 a,b,sun,dir;uniform float seed;
float stars(vec3 p,float s,float th){vec3 q=p*s,i=floor(q),f=fract(q)-.5;float r=h(i+seed);vec3 o=vec3(h(i+1.3),h(i+2.7),h(i+5.1))-.5;return step(th,r)*smoothstep(.16,0.,length(f-o*.6))*(.4+2.2*h(i+9.));}
void main(){vec3 p=normalize(d);vec3 w=vec3(fbm(p*2.+seed),fbm(p*2.+seed+5.),fbm(p*2.+seed+9.));
float c=fbm(p*2.2+w*1.9+seed),e=fbm(p*3.6-w*1.4+seed+3.);float band=exp(-pow(dot(p,normalize(vec3(.25,1.,.35)))*1.9,2.));
float m=smoothstep(.4,.85,c)*(.25+band),k=smoothstep(.48,.86,e)*band;float dust=smoothstep(.42,.72,fbm(p*5.+w*2.+seed+20.));
vec3 col=vec3(.004,.006,.012)+a*m*1.25+b*k*1.3+mix(a,b,.5)*pow(m*k,1.5)*2.5;col*=1.-dust*.72*band;
float st=stars(p,70.,.93)+stars(p,140.,.95)*.7+stars(p,30.,.985)*2.;col+=st*mix(vec3(.75,.85,1.),vec3(1.,.85,.65),h(floor(p*50.)))*(1.-dust*.5);
float s=max(0.,dot(p,dir));col+=sun*(smoothstep(.9992,.9996,s)*22.+pow(s,900.)*2.2+pow(s,60.)*.32+pow(s,8.)*.1);gl_FragColor=vec4(col,1.);}`;

export class World {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer;
    this.rt = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.bake = new THREE.Scene();
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3() }, seed: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY });
    this.bake.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), this.mat));
    this.cube = new THREE.CubeCamera(0.1, 100, this.rt); this.pm = new THREE.PMREMGenerator(renderer);
    this.sun = new THREE.DirectionalLight(0xffffff, 3.2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const c = this.sun.shadow.camera; c.left = c.bottom = -170; c.right = c.top = 170; c.near = 10; c.far = 1200; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.6;
    this.fill = new THREE.HemisphereLight(0x88aaff, 0x553322, 1.1); this.key = new THREE.DirectionalLight(0xdfe8ff, 0.9); scene.add(this.sun, this.sun.target, this.fill, this.key, this.key.target);
    this.far = new THREE.Group(); scene.add(this.far); this.rocks = []; this.rockMesh = null;
    const D = 700, g = new THREE.BufferGeometry(), a = new Float32Array(D * 3); for (let i = 0; i < D * 3; i++) a[i] = (Math.random() - 0.5) * 600; g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { o: { value: new THREE.Vector3() }, k: { value: 1 } },
      vertexShader: 'uniform vec3 o;uniform float k;varying float a;void main(){vec3 p=mod(position-o,600.)-300.;vec4 q=viewMatrix*vec4(p+o,1.);a=smoothstep(300.,120.,length(p))*smoothstep(8.,40.,length(p));gl_PointSize=clamp(k*90./-q.z,1.,3.5);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.75,.85,1.,a*.55*smoothstep(.5,.1,d));}' })); this.dust.frustumCulled = false; scene.add(this.dust);
  }
  set(sky, seed = 1, rocks = 0) {
    const u = this.mat.uniforms; u.a.value.set(sky.a); u.b.value.set(sky.b); u.sun.value.set(sky.sun); u.dir.value.set(...sky.dir).normalize(); u.seed.value = seed * 7.31;
    const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.cube.update(this.r, this.bake); this.r.toneMapping = tm;
    this.scene.background = this.rt.texture; this.env?.dispose(); this.env = this.pm.fromCubemap(this.rt.texture); this.scene.environment = this.env.texture; this.scene.environmentIntensity = 2.2;
    this.dir = u.dir.value.clone(); this.sun.color.set(sky.sun); this.fill.color.set(sky.a).lerp(new THREE.Color(0xffffff), 0.5); this.fill.groundColor.set(sky.b);
    for (const o of [...this.far.children]) { this.far.remove(o); o.geometry.dispose(); o.material.dispose(); }
    this.planet(sky.planet, seed); this.field(rocks, seed);
  }
  planet(p, seed) {
    const un = { c1: { value: new THREE.Color(p.c1) }, c2: { value: new THREE.Color(p.c2) }, L: { value: this.dir }, s: { value: seed } };
    const vs = 'varying vec3 o,nw,vw;void main(){o=normalize(position);nw=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);vw=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}';
    const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 64, 40), new THREE.ShaderMaterial({ uniforms: un, vertexShader: vs, fragmentShader: N + `varying vec3 o,nw,vw;uniform vec3 c1,c2,L;uniform float s;void main(){float w=fbm(o*3.+s);float f=fbm(vec3(o.x*2.,o.y*7.,o.z*2.)+w*2.2+s);float g=fbm(o*9.+w*3.);
      vec3 c=mix(c1,c2,smoothstep(.35,.68,f));c=mix(c,vec3(.8),smoothstep(.6,.8,g)*.22);float d=dot(nw,L);float day=smoothstep(-.12,.45,d);float rim=pow(1.-max(0.,dot(nw,vw)),3.);
      gl_FragColor=vec4(c*day*.42+c*.006+mix(c2,vec3(.7,.85,1.),.6)*rim*smoothstep(-.25,.4,d)*.55,1.);}` }));
    m.position.set(...p.pos); m.rotation.z = 0.35; this.far.add(m);
    if (p.ring) { const r = new THREE.Mesh(new THREE.RingGeometry(p.r * 1.35, p.r * 2.1, 128, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { c: un.c2, R: { value: p.r } }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: N + 'varying vec2 q;uniform vec3 c;uniform float R;void main(){float r=length(q)/R;float a=n(vec3(r*26.,0.,3.))*.7+n(vec3(r*90.,2.,1.))*.4;a*=smoothstep(1.35,1.45,r)*smoothstep(2.1,1.95,r);gl_FragColor=vec4(mix(c,vec3(.8),.3)*.24,a*.7);}' })); r.position.copy(m.position); r.rotation.set(-1.25, 0.3, 0); this.far.add(r); }
  }
  field(count, seed) {
    if (this.rockMesh) { this.scene.remove(this.rockMesh); this.rockMesh.dispose(); this.rockMesh = null; } this.rocks = []; if (!count) return;
    const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 0.82 + 0.16 * Math.sin(v.x * 4 + v.y * 3) + 0.12 * Math.sin(v.y * 7 - v.z * 5) + 0.07 * Math.sin(v.z * 13 + v.x * 11); p.setXYZ(i, v.x * k * 1.2, v.y * k * 0.85, v.z * k); } g.computeVertexNormals();
    const m = this.rockMesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x6b5a52, roughness: 0.95, metalness: 0.1, flatShading: true }), count); m.frustumCulled = false; m.receiveShadow = m.castShadow = true;
    let s = seed * 999 + 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, o = new THREE.Object3D();
    for (let i = 0; i < count; i++) { let r, a, d; do { a = R() * 6.283; d = 260 + R() * 2700; r = 8 + Math.pow(R(), 3) * 85; } while (d < 330 + r); o.position.set(Math.cos(a) * d + 900, (R() - 0.5) * 700, Math.sin(a) * d); if (o.position.length() < 200 + r) o.position.y += 400; o.rotation.set(R() * 6, R() * 6, R() * 6); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); this.rocks.push({ p: o.position.clone(), r: r * 0.95 }); }
    this.scene.add(m);
  }
  update(cam, focus) { this.key.target.position.copy(focus); this.key.position.copy(cam.position); this.key.position.y += 60; this.far.position.copy(cam.position).multiplyScalar(0.92); this.dust.material.uniforms.o.value.copy(cam.position); this.sun.target.position.copy(focus); this.sun.position.copy(focus).addScaledVector(this.dir, 600); }
}
