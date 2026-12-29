// Procedural surface shading shared by every hull: plating, seams with real relief, wear and lit windows.
import * as THREE from 'three';
export const clock = { value: 0 };
// Graphics level: 0 low, 1 medium, 2 high. Set once in gfx.js before any material is made.
export const gfx = { tier: 2 };
// Baked surface sheets (tools/surfaces.py). hull and rock hold slopes in red and green and tone in blue; hull's fourth layer numbers the plates.
export const sheet = Object.fromEntries(['hull', 'rock', 'grain', 'sprites', 'boom', 'boom2'].map(k => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 160, 220]), 1, 1); t.needsUpdate = true; return [k, { value: t }]; }));
export async function loadSheets(renderer) {
  const L = new THREE.TextureLoader(), s = gfx.tier ? '' : '-s'; await Promise.all(Object.keys(sheet).map(async k => { const t = await L.loadAsync(`assets/fx/${k}${s}.webp`); t.wrapS = t.wrapT = /boom|sprites/.test(k) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = k === 'hull' ? [1, 4, 8][gfx.tier] : 1; if (!gfx.tier && /hull|rock/.test(k)) t.minFilter = THREE.LinearMipmapNearestFilter; sheet[k].value = t; }));
  for (const k in sheet) { renderer.initTexture(sheet[k].value); await new Promise(q => setTimeout(q)); }
}
// Custom shaders end with these so they look the same with or without the post-processing chain.
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export const shader = p => new THREE.ShaderMaterial({ ...p, fragmentShader: p.fragmentShader.replace(/}\s*$/, OUT) });
const lambert = ({ roughness, metalness, envMapIntensity, ...p }) => new THREE.MeshLambertMaterial(p);
export const NOISE = `
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// Reading a baked sheet from an object-space position: pick the axis the surface faces, or blend two on high graphics.
// slope is how the surface tilts, in object space. Derivatives are taken before the choice so seams stay clean.
const TILE = `
uniform sampler2D tS,tR,tG;
#ifdef RELIEF
varying mat3 vNM;
#endif
#ifdef FINE
#define PICK(c) textureGrad(t,p.c,dx.c,dy.c)
#else
#define PICK(c) texture2D(t,p.c)
#endif
vec4 side(sampler2D t,vec3 p,vec3 dx,vec3 dy,int k,out vec3 slope){vec4 q;if(k==1){q=PICK(xz);slope=vec3(q.r,0.,-q.g)-vec3(.502,0.,-.502);}else if(k==0){q=PICK(zy);slope=vec3(0.,-q.g,q.r)-vec3(0.,-.502,.502);}else{q=PICK(xy);slope=vec3(q.r,-q.g,0.)-vec3(.502,-.502,0.);}return q;}
vec4 tile(sampler2D t,vec3 p,vec3 n,float s,out vec3 slope){p*=s;vec3 dx=vec3(0.),dy=vec3(0.),a=abs(n);a.y*=1.15;int k=a.y>a.x&&a.y>a.z?1:(a.x>a.z?0:2);
#ifdef FINE
 dx=dFdx(p);dy=dFdy(p);
#endif
 vec4 q=side(t,p,dx,dy,k,slope);
#ifdef FINE
 vec3 w=a;w[k]=-1.;int m=w.y>w.x&&w.y>w.z?1:(w.x>w.z?0:2);float e=smoothstep(.8,1.,a[m]/a[k])*.5;if(e>.01){vec3 s2;vec4 r=side(t,p,dx,dy,m,s2);q=mix(q,r,e);slope=mix(slope,s2,e);}
#endif
 return q;}
// One lookup, tone only: all that light graphics needs.
vec4 flatTile(sampler2D t,vec3 p,vec3 n,float s){vec3 a=abs(n);return texture2D(t,(a.y>a.x&&a.y>a.z?p.xz:(a.x>a.z?p.zy:p.xy))*s);}`;
const TILE_V = '\nvNM=normalMatrix;\n#ifdef USE_INSTANCING\nvNM=normalMatrix*mat3(instanceMatrix);\n#endif\nvNM=mat3(normalize(vNM[0]),normalize(vNM[1]),normalize(vNM[2]));\n';
const LIB = NOISE + TILE + `
float edge(float v){float w=fwidth(v)*.8+1e-4;return smoothstep(-w,w,v);}
float seam(vec2 g,vec2 c,float w,float fw){vec2 d=(.5-abs(fract(g)-.5))*c;return (1.-smoothstep(w,w+fw*1.5,min(d.x,d.y)))*clamp(1.4-fw*5./min(c.x,c.y),0.,1.);}`;
// Colours, scale and picture of a paint job. Uniforms, so they change instantly.
const PAINT_UNI = 'uniform vec3 pA,pB,pC;uniform float pK,pL;uniform sampler2D pI;\n';
// surf runs before lighting (may change diffuseColor, roughnessFactor, and SL, the slope of the surface); glow runs after (may add to totalEmissiveRadiance).
export function patch(mat, surf, glow = '', uni = {}) {
  mat.onBeforeCompile = s => {
    s.uniforms.uT = clock; Object.assign(s.uniforms, uni, { tS: sheet.hull, tR: sheet.rock, tG: sheet.grain });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;' + (gfx.tier ? 'varying mat3 vNM;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;vObjN=normal;' + (gfx.tier ? TILE_V : ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', ['', '#define RELIEF\n', '#define RELIEF\n#define FINE\n'][gfx.tier] + '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;uniform float uT;' + PAINT_UNI + LIB)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 SL=vec3(0.);float roughnessShift=0.,metalK=1.;{' + surf + '}')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+roughnessShift,.12,1.);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=metalK;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (gfx.tier ? 'normal=normalize(normal+vNM*SL*faceDirection);' : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow);
  };
  mat.customProgramCacheKey = () => surf + glow; return mat;
}
const f = x => x.toFixed(3);
// The hull sheet laid over a surface. cell: plate size. tone: how strongly plates differ. paint: colour of the odd painted plate. wear: grime.
const plates = (cell, tone, paint, wear, depth) => !gfx.tier ? `vec4 q=flatTile(tS,vObj,vObjN,${f(1 / (cell * 21))});${paint ? `if(q.a>.96)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${paint.map(f)}),.85);` : ''}diffuseColor.rgb*=clamp((q.b-.6)*1.6+.94,.1,1.3);` : `vec3 sl;vec4 q=tile(tS,vObj,vObjN,${f(1 / (cell * 21))},sl);float id=clamp((q.a-.6)*2.5,0.,1.),tn=q.b;SL=sl*${f(depth * 34)};
  vec3 s2;vec4 r=tile(tS,vObj.zxy*vec3(1.,-1.,1.)+3.3,vObjN.zxy*vec3(1.,-1.,1.),${f(1 / (cell * 6.7))},s2);SL+=s2.yzx*vec3(-1.,1.,1.)*${f(depth * 15)};tn*=.42+.94*r.b;
  ${paint ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${paint.map(f)}),step(.9,id)*.85);` : ''}
  float grime=texture2D(tG,vObj.xz*.013+vObj.y*.009).r;diffuseColor.rgb*=clamp((tn-.6)*1.45+.86,.1,1.3)*(1.+(fract(id*7.3)-.5)*${f(tone * 1.5)})*mix(1.,.55+.8*grime,${f(0.8 * wear)});
  roughnessShift=(.6-tn)*.5+(fract(id*3.7)-.5)*.3+(grime-.5)*.2;`;
export function plated(params, { cell = 3, tone = 0.35, win = 0, paint = null, wear = 1, depth = 0.05, paintOver = '', sheen = '', uni = {} } = {}) {
  return patch(gfx.tier ? new THREE.MeshStandardMaterial(params) : lambert(params), plates(cell, tone, paint, wear, depth) + paintOver, sheen + (win && gfx.tier ? `
  {vec3 aw=abs(vObjN);vec2 pu=aw.y>.6?vObj.xz:(aw.x>aw.z?vObj.zy:vObj.xy);float fw=max(length(dFdx(pu)),length(dFdy(pu)));vec2 k=pu*vec2(.95,1.25);vec2 b=fract(k)-.5;float band=step(.6,h3(vec3(floor(k.y),floor(pu.x*.04),7.)));float on=step(${f(1 - win)},h3(vec3(floor(k),4.)))*band;float wf=clamp(1.5-fw*2.2,0.,1.);
  float px=smoothstep(.34,.26,abs(b.x))*smoothstep(.24,.16,abs(b.y));totalEmissiveRadiance+=mix(vec3(1.,.74,.42),vec3(.7,.86,1.),step(.7,h3(vec3(floor(k),9.))))*on*step(aw.y,.75)*mix(.08,px,wf)*2.4;}` : ''), uni);
}
// The same sheet on top of a material that came with its own texture.
export function weather(m, cell = 3.4, paintOver = '', sheen = '', uni = {}) { return patch(m, plates(cell, 0.2, null, 0.5, 0.05) + paintOver, sheen, uni); }
// Dark stone with glowing fissures, lit from within by the star at its heart.
const glowOnly = (c, glow) => { const m = new THREE.MeshLambertMaterial({ color: c }); m.onBeforeCompile = s => { s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;uniform float uT;' + NOISE).replace('#include <emissivemap_fragment>', glow); }; m.customProgramCacheKey = () => glow; return m; };
const vec = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; };
export const rockMat = (k, [lo, hi, stone] = [0xff5a08, 0xffc850, 0x4a4143]) => !gfx.tier ? patch(lambert({ color: stone }), `vec4 q=flatTile(tR,vObj,vObjN,${f(k * 0.5)});diffuseColor.rgb*=.2+1.6*q.b;`, `float cr=smoothstep(.035,.0,abs(n3(vObj*${f(k * 1.6)})-.5));totalEmissiveRadiance+=mix(${vec(lo)},${vec(hi)},cr)*cr*1.6;`) : patch(new THREE.MeshStandardMaterial({ color: stone, roughness: 0.66, metalness: 0.3 }), `
  vec3 sl;vec4 q=tile(tR,vObj,vObjN,${f(k * 0.33)},sl);vec3 s2;vec4 r=tile(tR,vObj+7.,vObjN,${f(k * 1.3)},s2);SL=sl*1.5+s2*.8;diffuseColor.rgb*=(.25+1.5*q.b)*(.6+.75*r.b);roughnessShift=(.5-q.b)*.6;`, `
  {vec3 q=vObj*${f(k)};float rr=abs(n3(q)*.7+n3(q*2.3+7.)*.3-.5);float crack=smoothstep(.035,.0,rr)*smoothstep(.35,.7,n3(q*.45+3.));totalEmissiveRadiance+=mix(${vec(lo)},${vec(hi)},crack*crack)*crack*(2.6+1.2*sin(uT*2.+q.x*2.))+${vec(lo)}*smoothstep(.13,0.,rr)*crack*.0;
  float d=length(q);totalEmissiveRadiance+=${vec(lo)}*max(0.,dot(normalize(vObjN),-normalize(vObj)))*.55/(1.+d*d*.12);}`);
export const plateMat = (k, lo = 0xff5a08, tint = new THREE.Color(lo).lerp(new THREE.Color(0x3a2a26), 0.62)) => !gfx.tier ? patch(lambert({ color: tint }), `vec4 q=flatTile(tR,vObj*vec3(.4,1.,1.),vObjN,${f(k * 0.8)});diffuseColor.rgb*=.25+1.5*q.b;`) : patch(new THREE.MeshStandardMaterial({ color: tint, roughness: 0.36, metalness: 0.85 }), `
  vec3 sl;vec4 q=tile(tR,vObj*vec3(.4,1.,1.),vObjN,${f(k * 0.8)},sl);SL=sl*vec3(.4,1.,1.)*1.1;float g=texture2D(tG,vObj.xz*${f(k * 0.5)}*vec2(.3,2.)).b;diffuseColor.rgb*=(.3+1.1*q.b)*(.55+.8*g);roughnessShift=(.5-q.b)*.4-.1;`);
const embers = {}; export const emberMat = ([lo, hi] = [0xff5a08, 0xffc850]) => embers[lo] ||= !gfx.tier ? glowOnly(0x100402, `totalEmissiveRadiance+=mix(${vec(lo)}*.9,${vec(hi)},n3(vObj*.3+uT*.6))*1.5;`) : patch(new THREE.MeshStandardMaterial({ color: 0x100402, roughness: 1 }), '', `
  float ff=n3(vObj*.22+vec3(uT*.5,0.,uT*.3))*.5+n3(vObj*.6-vec3(0.,uT*.8,0.))*.32+n3(vObj*1.7+uT)*.18;
  totalEmissiveRadiance+=mix(${vec(lo)}*.75,${vec(hi)},smoothstep(.32,.68,ff))*(1.1+2.4*ff);`);
// Plain rock in any size. k: how often the pattern repeats per unit.
export const stoneMat = (color, k, code = '', extra = {}) => !gfx.tier ? patch(new THREE.MeshLambertMaterial({ color }), `vec4 q=flatTile(tR,vObj,vObjN,${f(k * 2)});diffuseColor.rgb*=.15+1.6*q.b;${code.includes('tG') ? '' : code}`) : patch(new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0.05, ...extra }), `
  vec3 sl;vec4 q=tile(tR,vObj,vObjN,${f(k)},sl);vec3 s2;vec4 r=tile(tR,vObj*1.07+3.,vObjN,${f(k * 5.7)},s2);SL=sl*1.5+s2*1.2;diffuseColor.rgb*=(.2+1.45*q.b)*(.62+.7*r.b);${code}`);
export const deadMat = new THREE.MeshStandardMaterial({ color: 0x17110f, roughness: 0.9 });
