// Paints skies and planets with heavy shaders. Runs only in tools/bake.mjs, never in the game.
import * as THREE from 'three';
import { SKY as SKIES } from '../js/data.js';
const N = `float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+11.;a*=.5;}return s;}`;
const SKY = N + `varying vec2 u;uniform vec3 a,b,sun,dir;uniform float seed;
float stars(vec3 p,float s,float th){vec3 q=p*s,i=floor(q),f=fract(q)-.5;float r=h(i+seed);vec3 o=vec3(h(i+1.3),h(i+2.7),h(i+5.1))-.5;return step(th,r)*smoothstep(.16,0.,length(f-o*.6))*(.4+2.2*h(i+9.));}
void main(){float lo=(u.x-.5)*6.2831853,la=(u.y-.5)*3.1415927;vec3 p=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo));vec3 w=vec3(fbm(p*2.+seed),fbm(p*2.+seed+5.),fbm(p*2.+seed+9.));
float c=fbm(p*2.2+w*1.9+seed),e=fbm(p*3.6-w*1.4+seed+3.);float band=exp(-pow(dot(p,normalize(vec3(.25,1.,.35)))*1.9,2.));
float m=smoothstep(.4,.85,c)*(.25+band),k=smoothstep(.48,.86,e)*band;float dust=smoothstep(.42,.72,fbm(p*5.+w*2.+seed+20.));
vec3 col=vec3(.004,.006,.012)+a*m*1.25+b*k*1.3+mix(a,b,.5)*pow(m*k,1.5)*2.5;col*=1.-dust*.72*band;
float s=max(0.,dot(p,dir));col+=sun*(pow(s,60.)*.32+pow(s,8.)*.1);col+=(h(p*911.)-.5)*.004;col=max(col,0.);gl_FragColor=vec4(pow(min(col,1.),vec3(1./2.2)),1.);}`;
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
 gl_FragColor=vec4(sqrt(max(col,0.)),1.);
#elif PASS==2
 gl_FragColor=vec4(vec3(hh),1.);
#else
 gl_FragColor=vec4(water,clamp(lights*.5,0.,1.),cloud,1.);
#endif
}`;

const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, alpha: false }), cam = new THREE.Camera(), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', col = c => { const k = new THREE.Color(c); return { value: k }; };
function shot(w, h, fragmentShader, uniforms, defines = {}) { r.setPixelRatio(1); r.setSize(w, h, false); q.material = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false }); r.render(sc, cam); const o = r.domElement.toDataURL('image/png'); q.material.dispose(); return o; }
window.jobs = Object.entries(SKIES).flatMap(([id, k]) => [['sky', id, 0], ...k.bodies.flatMap((b, i) => ['a', 'b', 'h'].map(p => ['world', id, i, p]))]);
window.bake = ([kind, id, i, p]) => { const k = SKIES[id], n = Object.keys(SKIES).indexOf(id) + 2; if (kind === 'sky') return shot(3072, 1536, SKY, { a: col(k.a), b: col(k.b), sun: col(k.sun), dir: { value: new THREE.Vector3(...k.dir).normalize() }, seed: { value: n * 7.31 } });
  const b = k.bodies[i], w = b.r < 300 ? 1024 : 2048; return shot(w, w / 2, N + SURFACE, { s: { value: n * 3.7 + b.r }, c1: col(b.c1), c2: col(b.c2) }, { PASS: { a: 0, b: 1, h: 2 }[p], KIND: KINDS[b.kind] }); };
window.ready = true;
