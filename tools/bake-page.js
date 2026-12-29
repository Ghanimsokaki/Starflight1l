// Paints skies and planets with heavy shaders. Runs only in tools/bake.mjs, never in the game.
import * as THREE from 'three';
import { SKY as SKIES } from '../js/data.js';
const N = `float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 RT=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=RT*p*2.03+11.;a*=.5;}return s;}
float low(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n(p);p=RT*p*2.03+11.;a*=.5;}return s;}
float ridge(vec3 p){float a=.5,r=0.,g=1.;for(int i=0;i<8;i++){float q=1.-abs(n(p)*2.-1.);q*=q;r+=a*q*g;g=clamp(q*1.6,0.,1.);p=RT*p*2.07+7.;a*=.5;}return r;}
vec3 curl(vec3 p){const float e=.05;vec3 a=vec3(n(p+3.1),n(p+17.7),n(p+31.3)),x=vec3(n(p+vec3(e,0,0)+3.1),n(p+vec3(e,0,0)+17.7),n(p+vec3(e,0,0)+31.3))-a,y=vec3(n(p+vec3(0,e,0)+3.1),n(p+vec3(0,e,0)+17.7),n(p+vec3(0,e,0)+31.3))-a,z=vec3(n(p+vec3(0,0,e)+3.1),n(p+vec3(0,0,e)+17.7),n(p+vec3(0,0,e)+31.3))-a;return vec3(y.z-z.y,z.x-x.z,x.y-y.x)/e;}`;
// Nebula: glowing gas folded by turbulence, bright filaments, dark dust in front, and a grain of faint stars.
const SKY = N + `varying vec2 u;uniform vec3 a,b,sun,dir;uniform float seed;
float stars(vec3 p,float s,float th){vec3 q=p*s,i=floor(q),f=fract(q)-.5;float r=h(i+seed);vec3 o=vec3(h(i+1.3),h(i+2.7),h(i+5.1))-.5;return step(th,r)*smoothstep(.2,0.,length(f-o*.55))*pow(h(i+9.),4.);}
void main(){float lo=(u.x-.5)*6.2831853,la=(u.y-.5)*3.1415927;vec3 p=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)),q=p;for(int i=0;i<4;i++)q+=curl(q*(1.6+float(i)*1.5)+seed)*.055/(1.+float(i)*.7);
vec3 w=vec3(fbm(q*2.+seed),fbm(q*2.+seed+5.),fbm(q*2.+seed+9.));float c=fbm(q*2.2+w*1.7+seed),e=fbm(q*3.4-w*1.4+seed+3.);float band=exp(-pow(dot(p,normalize(vec3(.25,1.,.35)))*1.9,2.));
float m=smoothstep(.38,.84,c)*(.25+band),k=smoothstep(.46,.84,e)*band;float fil=pow(ridge(q*2.6+w*1.2+seed+40.),2.2),wisp=pow(ridge(q*6.+w*2.+seed+60.),3.);float dust=smoothstep(.4,.7,fbm(q*4.6+w*2.4+seed+20.)),lane=smoothstep(.45,.8,ridge(q*3.+w*1.5+seed+80.));
vec3 col=vec3(.004,.006,.012)+a*m*(.85+.9*fil)+b*k*(.85+1.2*wisp)+mix(a,b,.5)*pow(m*k,1.4)*2.6*(.6+fil);col+=mix(a,vec3(.7,.85,1.),.35)*fil*m*m*.55+mix(b,vec3(1.,.8,.7),.4)*wisp*k*k*.8;col*=1.-dust*.74*band;col*=1.-lane*.45*band*smoothstep(.2,.6,m+k);
float s=max(0.,dot(p,dir));col+=sun*(pow(s,60.)*.32+pow(s,8.)*.1);float grain=stars(p,190.,.93)+stars(p,320.,.95)*.7;col+=mix(vec3(.7,.8,1.),vec3(1.,.85,.7),h(floor(p*190.)))*grain*(.1+.55*band)*(1.-dust*.7);col+=(h(p*911.)-.5)*.004;col=max(col,0.);gl_FragColor=vec4(pow(min(col,1.),vec3(1./2.2)),1.);}`;
export const KINDS = { terran: 0, gas: 1, lava: 2, ice: 3, desert: 4, moon: 5, ocean: 6, jungle: 7, toxic: 8, storm: 9, crystal: 10, city: 11, split: 12 };
const SURFACE = `varying vec2 u;uniform float s;uniform vec3 c1,c2;
float crater(vec3 p,float k){vec3 q=p*k,i=floor(q);float o=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=i+vec3(x,y,z);vec3 j=vec3(h(c+s),h(c+s+3.1),h(c+s+7.7));float R=.16+.34*h(c+1.9)*h(c+4.3);float d=length(q-c-j)/R;o+=d<1.7?(smoothstep(0.,.92,d)-1.)*.8*step(d,1.)+exp(-pow((d-1.)*5.,2.))*.55+(d<1.?exp(-d*d*40.)*.3:0.):0.;}return o;}
// Turn the sphere around a few points, more near each one: cyclones and storms.
vec3 spin(vec3 p,float seed,float amt,float size){for(int i=0;i<6;i++){float f=float(i);vec3 c=normalize(vec3(h(vec3(f,seed,1.))-.5,(h(vec3(f,seed,2.))-.5)*1.1,h(vec3(f,seed,3.))-.5));float d=length(p-c),z=size*(.5+h(vec3(f,seed,4.)));float a=amt*exp(-d*d/(z*z))*(c.y>0.?1.:-1.);p=mix(dot(c,p)*c,p,cos(a))+cross(c,p)*sin(a);p=normalize(p);}return p;}
float clouds(vec3 p,float thick){vec3 q=spin(p,s+5.,5.6,.12);vec3 v=q*vec3(1.,1.6,1.);for(int i=0;i<4;i++)v+=curl(v*(1.7+float(i)*2.6)+s)*.052/(1.+float(i)*.9);float a=fbm(v*2.5+s+50.),b=ridge(v*5.+s+12.),c=fbm(v*13.+s),d=fbm(v*38.+s+3.);float belt=.055*cos(p.y*9.)+.035*cos(p.y*3.);float k=a*.7+b*.17+c*.2+belt;float body=smoothstep(.545-thick,.76-thick*.6,k);float wisp=smoothstep(.5-thick,.6-thick,k)*pow(ridge(v*vec3(9.,16.,9.)+s+4.),2.5)*.7;return clamp((body*(.62+.75*c)+wisp)*(.5+1.*d),0.,1.);}
void main(){float lon=u.x*6.2831853,lat=(u.y-.5)*3.1415927;vec3 p=vec3(-cos(lon)*cos(lat),sin(lat),sin(lon)*cos(lat));vec3 w=vec3(fbm(p*2.+s),fbm(p*2.+s+4.),fbm(p*2.+s+8.));vec3 col=c1;float hh=.5,water=0.,lights=0.,cloud=0.,pole=abs(p.y);
#if KIND==0||KIND==6||KIND==7||KIND==11
 // Worlds with seas. How much land, and what grows on it, depends on the kind.
 float a=fbm(p*1.6+w*1.1+s)+(ridge(p*3.6+w*1.2+s)-.35)*.2+(fbm(p*14.+w*3.)-.5)*.05;
#if KIND==6
 a=a*.8+.17*smoothstep(.55,.95,ridge(p*5.+w*2.+s+9.))+.02;float sea0=.605;
#elif KIND==11
 float sea0=.475;
#else
 float sea0=.548;
#endif
 float land=smoothstep(sea0-.0015,sea0+.0035,a),up=max(0.,a-sea0);float mt=ridge(p*8.+w*2.+s),hot=1.-pole;float wet=fbm(p*2.6+w*.8+s+30.)+.12*cos(p.y*14.);float veg=fbm(p*26.+w*5.);
 vec3 forest=vec3(.028,.062,.022),grass=vec3(.11,.13,.05),sand=vec3(.46,.33,.19),stone=vec3(.2,.17,.145);
#if KIND==7
 forest=c1*.32;grass=c1;sand=c2;
#endif
 vec3 g=mix(sand,grass,smoothstep(.4,.52,wet));g=mix(g,forest,smoothstep(.5,.62,wet)*(.6+.4*veg));g=mix(g,mix(grass,vec3(.2,.19,.13),.5),smoothstep(.5,.75,pole));g*=.7+.6*veg;g=mix(g,stone*(.6+.8*mt),smoothstep(.02,.15,up)*smoothstep(.35,.7,mt)*.85);
 float river=smoothstep(.045,.0,abs(n(p*9.+w*6.+s)-.5))*smoothstep(.0,.02,up)*smoothstep(.12,.04,up)*smoothstep(.42,.5,wet);g=mix(g,vec3(.03,.08,.11),river*.75);g=mix(g,sand*1.05,smoothstep(.008,.001,up)*.6);
 float snow=smoothstep(.86,.95,pole+(mt-.5)*.16+(a-.5)*.4+(veg-.5)*.1);g=mix(g,vec3(.82,.87,.92)*(.8+.3*mt),max(snow,smoothstep(.1,.17,up)*smoothstep(.45,.7,mt)*.9));
 float shelf=smoothstep(sea0-.085,sea0,a);vec3 sea=mix(vec3(.004,.018,.06),vec3(.008,.05,.11),smoothstep(.3,.5,a));sea=mix(sea,vec3(.02,.16,.2),shelf*shelf*.75);sea=mix(sea,vec3(.09,.32,.31),smoothstep(sea0-.016,sea0-.001,a)*hot*.7);
#if KIND==7
 sea=mix(sea,sea.brg*1.1,.35);
#endif
 float ice=smoothstep(.93,.955,pole+(fbm(p*7.+w*2.)-.5)*.16);sea=mix(sea,vec3(.76,.85,.91),ice);col=mix(sea,g,land);hh=mix(.35,.37+up*1.6+mt*.32*smoothstep(0.,.06,up),land);water=(1.-land)*(1.-ice);
 float town=smoothstep(.5,.72,n(p*8.+s))*(1.-snow)*land*smoothstep(.12,.03,up);lights=town*(pow(n(p*64.),2.5)*step(.52,n(p*150.))*2.2+smoothstep(.05,0.,abs(n(p*30.+w)-.5))*.5);cloud=clouds(p,.02);
#if KIND==6
 cloud=clouds(p,.075);lights*=.6;
#elif KIND==7
 lights=max(lights*.3,land*smoothstep(.5,.62,wet)*pow(ridge(p*18.+w*4.),2.)*1.5);cloud=clouds(p,.03);
#elif KIND==11
 {vec3 q=p*34.+w*1.3;vec3 f=abs(fract(q)-.5);float road=smoothstep(.06,.0,min(f.x,min(f.y,f.z)));vec3 q2=p*110.;vec3 f2=abs(fract(q2)-.5);float st=smoothstep(.12,.02,min(f2.x,min(f2.y,f2.z)));float built=land*smoothstep(.3,.46,fbm(p*4.+s+70.));float block=h(floor(q2));col=mix(col,mix(vec3(.09,.095,.105),vec3(.24,.23,.215),block)*(.65+.6*h(floor(q))),built*.93);col=mix(col,vec3(.05,.055,.065),max(road,st*.5)*built);lights=built*(road*1.5+st*.55+step(.7,block)*.8)*(.35+1.1*fbm(p*7.+3.));hh=mix(hh,.4+.12*block,built);cloud=clouds(p,-.01);}
#endif
#elif KIND==1||KIND==9
 // Gas: bands pulled into curls, with storms riding along them.
 vec3 q=spin(p,s+2.,5.5,.17);float warp=0.;for(int i=0;i<5;i++){float f=float(i);vec3 v=curl(q*vec3(1.6,5.,1.6)*(1.+f*1.1)+s+f)*.05/(1.+f*.85);q+=v*vec3(1.6,.42,1.6);warp+=v.y;}
 float t=q.y*(6.5+3.*h(vec3(s,2.,1.)));float b=low(vec3(t*1.2,s,2.))*.7+low(vec3(t*3.1,s+3.,5.))*.42;float fine=fbm(vec3(q.x*7.,q.y*42.,q.z*7.)+s),e=ridge(vec3(q.x*4.,q.y*17.,q.z*4.)+s);
 col=mix(c1,c2,smoothstep(.36,.72,b));col=mix(col,mix(c2,vec3(.96,.93,.88),.55),smoothstep(.62,.82,b+fine*.12)*.7);col=mix(col,c1*vec3(.62,.5,.45),smoothstep(.42,.26,b+(fine-.5)*.2)*.75);col*=.66+.42*fine+.4*e;col=mix(col,col*1.35,smoothstep(.55,.8,e)*.4);col*=1.-.3*smoothstep(.55,1.,pole);
 vec3 st=normalize(vec3(.6,-.35,.7)),dq=p-st;float d=length(vec3(dq.x,dq.y*2.1,dq.z)+w*.05-.025);col=mix(col,c1*.6+vec3(.2,.05,0.)*step(.1,c1.r),smoothstep(.22,.13,d)*.85);col=mix(col,mix(c2,vec3(1.),.4),exp(-pow((d-.21)*26.,2.))*.5);hh=.5+.2*fine+.12*e;
#if KIND==9
 col*=.55;lights=smoothstep(.6,.86,fbm(q*3.2+s+7.))*(.35+.9*pow(ridge(q*9.+s),2.));cloud=0.;
#endif
#elif KIND==2
 float r=ridge(p*3.2+w*1.6+s),r2=ridge(p*9.+w*3.+s+4.);float zone=smoothstep(.4,.62,fbm(p*2.+s+9.));float cr=smoothstep(.5,.72,r+(fbm(p*11.)-.5)*.25)*zone,vein=smoothstep(.62,.8,r2)*(.25+.75*zone);float f=fbm(p*14.+w*2.),pl=crater(p,7.);col=mix(c1*.42,c1*1.5,f)*(.45+.75*ridge(p*15.));col=mix(col,vec3(.22,.17,.12),smoothstep(.6,.75,fbm(p*3.+s+44.))*.5);hh=.7-cr*.38+f*.22+pl*.12;lights=cr*(.75+.8*f)+vein*.55+smoothstep(.4,0.,abs(pl+.62))*zone*.4;
#elif KIND==3
 float f=fbm(p*8.+w*2.),r=ridge(p*2.6+w*2.2+s),r2=ridge(p*7.+w*3.+s+3.);col=mix(c1,c2,smoothstep(.32,.62,f));col=mix(col,vec3(.1,.27,.4),smoothstep(.5,.78,r)*.8);col=mix(col,vec3(.16,.36,.5),smoothstep(.05,0.,abs(n(p*4.+w*3.+s)-.5))*.55);col=mix(col,vec3(.4,.25,.19),smoothstep(.68,.88,r2)*.45);col=mix(col,vec3(.93,.96,.98),smoothstep(.55,.72,fbm(p*3.+s+15.))*.6);col*=.82+.3*fbm(p*30.);hh=.5+f*.24-smoothstep(.55,.82,r)*.24-smoothstep(.7,.9,r2)*.12+crater(p,6.)*.05;water=.3*smoothstep(.4,.6,f);cloud=clouds(p,-.03)*.5;
#elif KIND==4
 float a=fbm(p*2.+w*1.3+s),r=ridge(p*4.6+w*1.8+s);float dn=.5+.5*sin(p.y*150.+fbm(p*5.+w*2.)*46.),flat0=smoothstep(.52,.42,a);float can=smoothstep(.055,.0,abs(fbm(p*2.6+w*2.+s+60.)-.5))*smoothstep(.45,.55,a);float strat=.5+.5*sin(fbm(p*5.+w)*70.);col=mix(c1,c2,smoothstep(.34,.64,a));col*=.62+.6*r;col*=mix(1.,.86+.25*dn,flat0*.8);col=mix(col,mix(c1*.4,c2*.8,strat),can*.75);col=mix(col,c1*.42,smoothstep(.6,.72,fbm(p*4.+s+60.))*.8);col=mix(col,vec3(.85,.82,.78),smoothstep(.95,.985,pole+(a-.5)*.2+(r-.4)*.12));hh=.42+r*.4+dn*.03*flat0-can*.2+crater(p,5.)*.08;cloud=clouds(p,-.02)*.55;
#elif KIND==5
 float c=crater(p,3.4)*.5+crater(p,8.)*.34+crater(p,19.)*.22+crater(p,43.)*.13;float a=fbm(p*2.2+w+s),mare=smoothstep(.5,.6,fbm(p*1.6+w*.8+s+21.));col=mix(c1,c2,smoothstep(.42,.6,a))*(.72+.5*fbm(p*22.));col=mix(col,c1*.55,mare*.7);float ray=0.;for(int i=0;i<4;i++){float f=float(i);vec3 k=normalize(vec3(h(vec3(f,s,6.))-.5,h(vec3(f,s,7.))-.5,h(vec3(f,s,8.))-.5));float d=length(p-k);vec3 v=normalize(p-k);ray+=smoothstep(.55,0.,d)*pow(n(v*9.+f),3.)*1.6+exp(-d*d*500.);}col*=1.+c*1.1;col+=c2*ray*.35;hh=.5+c*.32*(1.-mare*.4)+(a-.5)*.2;
#elif KIND==8
 // A sky of acid: nothing below the cloud can be seen.
 vec3 q=spin(p,s+1.,4.,.3);for(int i=0;i<5;i++)q+=curl(q*vec3(1.2,2.4,1.2)*(1.+float(i)*1.3)+s)*.06/(1.+float(i)*.8);float a=fbm(q*vec3(1.6,3.4,1.6)+s),b=ridge(q*vec3(3.,7.,3.)+s),v=.5+.5*sin(q.y*8.+4.*abs(q.x)+a*7.);col=mix(c1,c2,smoothstep(.3,.7,a*.7+v*.3));col*=.7+.45*b+.2*a;col=mix(col,vec3(.97,.95,.8),smoothstep(.62,.85,b)*.3);hh=.5+.25*b;cloud=.12*smoothstep(.55,.8,a);
#elif KIND==10
 // Crystal: facets of every size, veins of light between them.
 vec3 q=p*8.+w*1.4;float d1=9.,d2=9.;vec3 id=vec3(0.);vec3 i0=floor(q);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 c=i0+vec3(x,y,z),j=c+vec3(h(c+s),h(c+s+3.),h(c+s+6.));vec3 v=abs(q-j);float d=max(v.x+v.y*.6,max(v.y+v.z*.6,v.z+v.x*.6));if(d<d1){d2=d1;d1=d;id=j;}else if(d<d2)d2=d;}float ed=d2-d1,r=h(floor(id*7.));float r2=ridge(p*13.+s);col=mix(c1,c2,r)*(.5+.8*fract(r*9.))*(.75+.5*r2);col=mix(col,vec3(.9,.95,1.),pow(fract(r*5.),9.)*.7);hh=.45+.35*r*smoothstep(0.,.16,ed)+.08*r2;lights=smoothstep(.09,.0,ed)*(.4+.9*smoothstep(.42,.62,fbm(p*2.4+s)));water=.55*step(.35,r);cloud=clouds(p,-.06)*.35;
#elif KIND==12
 // One face always to its sun: molten on that side, frozen on the other, a green ring between.
 float x=p.x+(fbm(p*3.+w+s)-.5)*.42;float r=ridge(p*3.6+w*1.5+s),f=fbm(p*12.+w*2.);vec3 burn=mix(vec3(.05,.035,.03),vec3(.2,.11,.07),f)*(.5+.8*r),frost=mix(c1,c2,f)*(.75+.4*r),life=mix(vec3(.05,.11,.04),vec3(.3,.25,.13),smoothstep(.4,.6,fbm(p*6.+s)));float A=smoothstep(.12,.34,x),B0=smoothstep(-.02,-.2,x);col=mix(mix(life,burn,A),frost,B0);float cr=smoothstep(.48,.72,r+(f-.5)*.3)*smoothstep(.22,.8,x);lights=cr*(.9+f)+smoothstep(.75,.98,x)*.55*(.5+f);water=smoothstep(.1,.0,abs(x+.04))*step(.5,fbm(p*5.+s+3.))*.9;col=mix(col,vec3(.01,.06,.1),water);hh=.5+r*.3-cr*.2;cloud=clouds(p,.02)*smoothstep(.45,.1,abs(x))*.95;
#endif
#if PASS==0
 gl_FragColor=vec4(sqrt(clamp(col,0.,1.)),1.);
#elif PASS==2
 gl_FragColor=vec4(vec3(hh),1.);
#else
 gl_FragColor=vec4(water,clamp(lights*.5,0.,1.),cloud,1.);
#endif
}`;

const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true, alpha: false }), cam = new THREE.Camera(), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', col = c => { const k = new THREE.Color(c); return { value: k }; };
function shot(w, h, fragmentShader, uniforms, defines = {}) { r.setPixelRatio(1); r.setSize(w, h, false); q.material = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, defines, depthTest: false }); r.render(sc, cam); const o = r.domElement.toDataURL('image/png'); q.material.dispose(); return o; }
window.kinds = KINDS; window.jobs = Object.entries(SKIES).flatMap(([id, k]) => [['sky', id, 0], ...k.bodies.flatMap((b, i) => ['a', 'b', 'h'].map(p => ['world', id, i, p]))]);
window.bake = ([kind, id, i, p]) => { const k = SKIES[id], n = Object.keys(SKIES).indexOf(id) + 2; if (kind === 'sky') return shot(4096, 2048, SKY, { a: col(k.a), b: col(k.b), sun: col(k.sun), dir: { value: new THREE.Vector3(...k.dir).normalize() }, seed: { value: n * 7.31 } });
  const b = k.bodies[i], w = b.r < 260 ? 1024 : p === 'a' && b.r >= 440 ? 4096 : 2048; return shot(w, w / 2, N + SURFACE, { s: { value: (n * 3.7 + b.r) % 97 }, c1: col(b.c1), c2: col(b.c2) }, { PASS: { a: 0, b: 1, h: 2 }[p], KIND: KINDS[b.kind] }); };
window.ready = true;
// For trying out a look: tryout('ocean', 0x.., 0x.., seed, width, 'a')
window.tryout = (kind, c1, c2, seed, w, p) => kind === 'sky' ? shot(w, w / 2, SKY, { a: col(c1), b: col(c2), sun: col(0xffe9cc), dir: { value: new THREE.Vector3(0.7, 0.35, 0.35).normalize() }, seed: { value: seed } }) : shot(w, w / 2, N + SURFACE, { s: { value: seed }, c1: col(c1), c2: col(c2) }, { PASS: { a: 0, b: 1, h: 2 }[p], KIND: KINDS[kind] });
