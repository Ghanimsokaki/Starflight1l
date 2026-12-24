// Procedural surface shading shared by every hull: plating, seams with real relief, wear and lit windows.
import * as THREE from 'three';
export const clock = { value: 0 };
// Graphics level: 0 low, 1 medium, 2 high. Set once in gfx.js before any material is made.
export const gfx = { tier: 2 };
// Custom shaders end with these so they look the same with or without the post-processing chain.
export const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export const shader = p => new THREE.ShaderMaterial({ ...p, fragmentShader: p.fragmentShader.replace(/}\s*$/, OUT) });
// Light graphics: plain shading, plus a paint pattern when there is one.
export const dress = (mat, code, sheen = '', uni = {}) => { mat.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;vObjN=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;' + PAINT_UNI + NOISE + '\nfloat edge(float v){float w=fwidth(v)*.8+1e-4;return smoothstep(-w,w,v);}').replace('#include <color_fragment>', '#include <color_fragment>\n' + code).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + sheen); }; mat.customProgramCacheKey = () => code + sheen; return mat; };
const lambert = ({ roughness, metalness, envMapIntensity, ...p }) => new THREE.MeshLambertMaterial(p);
export const NOISE = `
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const LIB = NOISE + `
vec3 relief(vec3 sp,vec3 n,float h,float fd){vec3 sx=dFdx(sp),sy=dFdy(sp),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1)*fd;vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-g);}
float edge(float v){float w=fwidth(v)*.8+1e-4;return smoothstep(-w,w,v);}
float seam(vec2 g,vec2 c,float w,float fw){vec2 d=(.5-abs(fract(g)-.5))*c;return (1.-smoothstep(w,w+fw*1.5,min(d.x,d.y)))*clamp(1.4-fw*5./min(c.x,c.y),0.,1.);}`;
// surf runs before lighting (may change diffuseColor, roughnessFactor, H); glow runs after (may add to totalEmissiveRadiance).
// Colours, scale and picture of a paint job. Uniforms, so they change instantly.
const PAINT_UNI = 'uniform vec3 pA,pB,pC;uniform float pK,pL;uniform sampler2D pI;\n';
export function patch(mat, surf, glow = '', uni = {}) {
  if (gfx.tier === 1) surf = surf.replace(/H=[^;]*;/g, '');
  mat.onBeforeCompile = s => {
    s.uniforms.uT = clock; Object.assign(s.uniforms, uni);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;vObjN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;varying vec3 vObjN;uniform float uT;' + PAINT_UNI + LIB)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfloat H=0.;' + surf)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (gfx.tier < 2 ? '' : '\nnormal=relief(-vViewPosition,normal,H,faceDirection);'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow);
  };
  mat.customProgramCacheKey = () => surf + glow; return mat;
}
const f = x => x.toFixed(3);
// cell: plate size. tone: how much plates differ. win: share of lit windows. paint: colour of the odd painted plate.
export function plated(params, { cell = 3, tone = 0.35, win = 0, paint = null, wear = 1, depth = 0.05, paintOver = '', sheen = '', uni = {} } = {}) {
  if (!gfx.tier) return paintOver ? dress(lambert(params), paintOver, sheen, uni) : lambert(params);
  return patch(new THREE.MeshStandardMaterial(params), `
  vec3 aw=abs(vObjN);vec2 pu=aw.y>.6?vObj.xz:(aw.x>aw.z?vObj.zy:vObj.xy);float fw=max(length(dFdx(pu)),length(dFdy(pu)));
  vec2 c0=vec2(${f(cell * 3.2)},${f(cell * 2.5)}),lo=floor(pu/c0)*c0,sz=c0;float seed=h3(vec3(floor(pu/c0),${f(cell)}));
  for(int i=0;i<5;i++){float q=h3(vec3(floor(pu/c0)+float(i)*3.1,seed*17.+floor(lo.x*2.)*.37+floor(lo.y*2.)*.71));if(i>2&&q>.55)break;float m=.3+.4*fract(q*7.31);
    if(sz.x*(.65+.7*q)>sz.y){m*=sz.x;if(pu.x-lo.x<m)sz.x=m;else{lo.x+=m;sz.x-=m;}}else{m*=sz.y;if(pu.y-lo.y<m)sz.y=m;else{lo.y+=m;sz.y-=m;}}}
  vec2 e2=min(pu-lo,lo+sz-pu);float ed=min(e2.x,e2.y);float r1=h3(vec3(floor(lo*3.),seed*5.)),r2=fract(r1*13.7);float near=clamp(1.3-fw*3./${f(cell)},0.,1.),vis=clamp(1.5-fw*7./min(sz.x,sz.y),0.,1.);
  float s1=(1.-smoothstep(${f(cell * 0.01)},${f(cell * 0.01)}+fw*1.4,ed))*vis;
  float inset=(1.-smoothstep(0.,fw*1.5,abs(ed-${f(cell * 0.09)})-${f(cell * 0.004)}))*step(.62,r2)*near*.6;
  float slat=step(.9,r1)*step(${f(cell * 0.16)},ed)*smoothstep(.2,.35,abs(fract(pu.y*${f(5 / cell)})-.5))*near;float s2=max(inset,slat*.7);
  float dirt=n3(vObj*.11)*.6+n3(vObj*vec3(.35,.9,.35))*.4;float scuff=n3(vObj*4.)*n3(vObj*11.);
  H=-(s1*${f(depth)}+s2*${f(depth * 0.5)})+(r1-.5)*${f(depth * 0.25)}*near;
  ${paint ? `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${paint.map(f)}),step(.955,r1)*.85);` : ''}
  diffuseColor.rgb*=1.+(r1-.5)*${f(tone)};diffuseColor.rgb*=mix(1.,.62+.6*dirt,${f(0.75 * wear)});diffuseColor.rgb*=1.-.5*s1-.4*s2;
  roughnessFactor=clamp(roughnessFactor*(.72+.5*r1)+(dirt-.45)*.35+scuff*.25*near,.16,1.);${paintOver}`, sheen + (win ? `
  {vec2 k=pu*vec2(.95,1.25);vec2 b=fract(k)-.5;float band=step(.6,h3(vec3(floor(k.y),floor(pu.x*.04),7.)));float on=step(${f(1 - win)},h3(vec3(floor(k),4.)))*band;float wf=clamp(1.5-fw*2.2,0.,1.);
  float px=smoothstep(.34,.26,abs(b.x))*smoothstep(.24,.16,abs(b.y));totalEmissiveRadiance+=mix(vec3(1.,.74,.42),vec3(.7,.86,1.),step(.7,h3(vec3(floor(k),9.))))*on*step(aw.y,.75)*mix(.08,px,wf)*2.4;}` : ''), uni);
}
// Adds fine relief and wear on top of a material that came with its own texture.
export function weather(m, cell = 3.4, paintOver = '', sheen = '', uni = {}) {
  if (!gfx.tier) return m;
  const n = plated({}, { cell, tone: 0.1, depth: 0.035, paintOver, sheen, uni }); m.onBeforeCompile = n.onBeforeCompile; m.customProgramCacheKey = n.customProgramCacheKey; m.needsUpdate = true; return m;
}
// Dark stone with glowing fissures, lit from within by the star at its heart.
const glowOnly = (c, glow) => { const m = new THREE.MeshLambertMaterial({ color: c }); m.onBeforeCompile = s => { s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;uniform float uT;' + NOISE).replace('#include <emissivemap_fragment>', glow); }; m.customProgramCacheKey = () => glow; return m; };
const vec = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; };
export const rockMat = (k, [lo, hi, stone] = [0xff5a08, 0xffc850, 0x4a4143]) => !gfx.tier ? glowOnly(stone, `float cr=smoothstep(.035,.0,abs(n3(vObj*${f(k * 1.6)})-.5));totalEmissiveRadiance+=${vec(lo)}*cr*1.6;`) : patch(new THREE.MeshStandardMaterial({ color: stone, roughness: 0.66, metalness: 0.3 }), `
  vec3 q=vObj*${f(k)};float a=n3(q),b=n3(q*2.3+7.),c=n3(q*7.),e=n3(q*19.);float rr=abs(a*.7+b*.3-.5);
  float crack=smoothstep(.03,.0,rr)*smoothstep(.35,.7,n3(q*.45+3.));H=(b*.5+c*.28+e*.1-smoothstep(.06,0.,rr)*.35)/${f(k)}*.16;
  diffuseColor.rgb*=(.4+.9*c)*(.7+.5*e);roughnessFactor=clamp(.42+.5*c-.15*a,.2,1.);`, `
  totalEmissiveRadiance+=mix(${vec(lo)},${vec(hi)},crack*crack)*crack*(2.6+1.2*sin(uT*2.+q.x*2.));
  {float d=length(q);totalEmissiveRadiance+=${vec(lo)}*max(0.,dot(normalize(vObjN),-normalize(vObj)))*.55/(1.+d*d*.12)*(.6+.6*c);}`);
export const plateMat = (k, lo = 0xff5a08, tint = new THREE.Color(lo).lerp(new THREE.Color(0x3a2a26), 0.62)) => !gfx.tier ? lambert({ color: tint }) : patch(new THREE.MeshStandardMaterial({ color: tint, roughness: 0.36, metalness: 0.85 }), `
  vec3 q=vObj*${f(k)};float a=n3(q*4.),b=n3(q*vec3(3.,22.,22.));H=(b*.5+a*.5)/${f(k)}*.03;diffuseColor.rgb*=(.35+.9*a)*(.75+.5*b);roughnessFactor=.24+.5*b;`);
const embers = {}; export const emberMat = ([lo, hi] = [0xff5a08, 0xffc850]) => embers[lo] ||= !gfx.tier ? glowOnly(0x100402, `totalEmissiveRadiance+=mix(${vec(lo)}*.9,${vec(hi)},n3(vObj*.3+uT*.6))*1.5;`) : patch(new THREE.MeshStandardMaterial({ color: 0x100402, roughness: 1 }), '', `
  float ff=n3(vObj*.22+vec3(uT*.5,0.,uT*.3))*.5+n3(vObj*.6-vec3(0.,uT*.8,0.))*.32+n3(vObj*1.7+uT)*.18;
  totalEmissiveRadiance+=mix(${vec(lo)}*.75,${vec(hi)},smoothstep(.32,.68,ff))*(1.1+2.4*ff);`);
export const deadMat = new THREE.MeshStandardMaterial({ color: 0x17110f, roughness: 0.9 });
