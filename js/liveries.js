// One look and one gun power for every fleet ship. A base, B second colour, C trim, glow for engines, beams and lights.
// pattern is a line of GLSL that sets m (0 base .. 1 second colour) and t (trim) from the hull position p.
import * as THREE from 'three';
export const LIVERY = {
  antisolar: { A: 0x5a3da6, B: 0xcfc2f2, C: 0xf3c94f, glow: 0xb277ff, metal: 0.5, rough: 0.34, power: ['Siphon', 'A fifth of the damage you deal comes back as shields', 'siphon'],
    pattern: 'float a=atan(p.z,p.x-18.),r=length(p.xz-vec2(18.,0.));m=edge(sin(a*18.)-.25+r*.018)*step(p.x,40.)*edge(r-5.);t=edge(.5-abs(r-13.2))+edge(.35-abs(r-6.));' },       // sunburst
  scout: { A: 0x10958e, B: 0xe6fff6, C: 0xff6f45, glow: 0x35ffdc, metal: 0.35, rough: 0.3, power: ['Static', 'Hits can knock out enemy guns for a moment', 'static'],
    pattern: 'float v=p.x*.16+abs(p.z)*.17;m=edge(fract(v)-.6);t=edge(.055-abs(fract(v)-.5));' },                                                                               // chevrons
  frigate: { A: 0xf2a51e, B: 0xc93a14, C: 0xfff0bd, glow: 0xffae2e, metal: 0.45, rough: 0.36, power: ['Burn', 'Sets targets on fire for four seconds', 'burn'],
    pattern: 'float f=p.x*.055+n3(vec3(p.x*.09,p.y*.2,p.z*.34))*1.25-.62;m=edge(-f+.35);t=edge(.075-abs(-f+.35));' },                                                              // flames
  cruiser: { A: 0xc4e0f2, B: 0x2a68b0, C: 0xffffff, glow: 0x7ad2ff, metal: 0.75, rough: 0.2, power: ['Frost', 'Slows ships and their turning by almost half', 'frost'],
    pattern: 'float r=length(p.xz-vec2(18.,0.))*.27;float i=n3(p*.9);m=edge(fract(r)-.55);t=edge(.05-abs(fract(r)-.55))*step(.3,i);m*=.75+.25*i;' },                                // frosted rings
  carrier: { A: 0x17803f, B: 0x86dba0, C: 0xf6e8a8, glow: 0x57ff86, metal: 0.3, rough: 0.5, power: ['Beacon', 'Marks targets: everyone hits them 15% harder', 'beacon'],
    pattern: 'vec2 q=p.xz*.3,s=vec2(1.,1.7320508);vec2 a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5;vec2 h=dot(a,a)<dot(b,b)?a:b;vec2 e=abs(h);float d=max(e.x,dot(e,s*.5));float id=h3(floor(vec3((q-h)*4.+.5,1.)));m=step(.62,id)*.9;t=edge(d-.455)*.8;' }, // scales
  battleship: { A: 0xb51a2d, B: 0x2b2529, C: 0xffc890, glow: 0xff4256, metal: 0.55, rough: 0.4, power: ['Blast', 'Every hit splashes nearby enemies', 'blast'],
    pattern: 'float v=(p.x*.8+abs(p.z)*.35+p.y)*.05;m=edge(sin(v*6.28)-.1);t=edge(.09-abs(sin(v*6.28)-.1));' },                                                                  // broad slashes
  zenith: { A: 0xf4f2ea, B: 0xf6c500, C: 0x17171b, glow: 0xfff25a, metal: 0.25, rough: 0.24, power: ['Pierce', 'A third of the damage ignores shields', 'pierce'],
    pattern: 'm=edge(1.5-abs(abs(p.z)-1.1-max(0.,p.x)*.02))+edge(p.x*.5-9.+abs(p.z)*.3);t=edge(.26-abs(abs(p.z)-2.9))+step(.5,fract((p.x+p.z)*.35))*edge(-p.x-17.);m=min(m,1.);' },       // racing stripe, hazard tail
  equinox: { A: 0xd12d88, B: 0x26275f, C: 0xffc4e6, glow: 0xff58cc, metal: 0.45, rough: 0.3, power: ['Arc', 'Lightning jumps to a second enemy', 'arc'],
    pattern: 'float w=sin(p.x*.16)*2.4+sin(p.x*.41)*.9;m=edge(-p.z*.55+w);t=edge(.32-abs(-p.z*.55+w))+edge(.12-abs(sin(p.x*.22+p.z*.3)))*.0;' },                                           // day and night
  solstice: { A: 0xc8743c, B: 0x38a08c, C: 0xffdca6, glow: 0xff8a3c, metal: 0.9, rough: 0.32, power: ['Fury', 'Each hit on the same target is stronger, up to 60%', 'ramp'],
    pattern: 'float f=n3(p*.17)*.6+n3(p*.5)*.28+n3(p*1.6)*.12;m=smoothstep(.5,.62,f+.0*p.x);t=smoothstep(.03,0.,abs(f-.5))*.55;' },                                              // copper and verdigris
  analemma: { A: 0xf7eaf0, B: 0x9be3d2, C: 0xf3a5c4, glow: 0x9dffd2, metal: 0.55, rough: 0.16, sheen: 1, power: ['Renewal', 'A tenth of the damage you deal repairs the hull', 'mend'],
    pattern: 'float w=.5+.5*sin(p.x*.05+p.z*.07+n3(p*.08)*4.);m=w;t=smoothstep(.55,1.,.5+.5*sin(p.z*.09-p.x*.04+n3(p*.1)*5.+2.))*.9;' },                                                // mother of pearl
  umbra: { A: 0x15142a, B: 0x34309a, C: 0xb9c4ff, glow: 0x5f5cff, metal: 0.8, rough: 0.26, sheen: 0.6, power: ['Reaper', 'Double damage to ships below 40% hull', 'reap'],
    pattern: 'vec2 q=p.xz*.55;vec2 i=floor(q);float r=h3(vec3(i,3.));m=smoothstep(.35,.8,n3(p*.12))*.8;t=step(.9,r)*edge(.13-length(fract(q)-.5+(r-.95)*3.));' },                              // night sky
  daybreak: { A: 0xf5e8d6, B: 0xdb7f6c, C: 0xffd070, glow: 0xff9c84, metal: 0.6, rough: 0.28, power: ['Shatter', '60% more damage to shields', 'shatter'],
    pattern: 'float l=sin(p.x*.42)*sin((p.z+p.y)*.42);m=smoothstep(-20.,46.,p.x+n3(p*.1)*22.);t=edge(.085-abs(l))*.85;' },                                                             // sunrise with gold filigree
  almanac: { A: 0x1f4f58, B: 0xf1e2bd, C: 0xc99a3f, glow: 0xffcf6e, metal: 0.3, rough: 0.45, power: ['Echo', 'Every hit lands again a second later, at a third of the strength', 'echo2'],
    pattern: 'float y=p.y*.34;m=edge(.5-abs(fract(y)-.5)*2.+.12)*step(p.y,9.);float s=sin(p.x*.13)*1.2;m=edge(p.y-1.-s*.6);t=edge(.35-abs(p.y-1.-s*.6))+edge(.1-abs(fract(p.x*.09)-.5))*step(p.y,-2.);' },           // planked strakes
  vesperine: { A: 0x2b2f7a, B: 0xff7f5c, C: 0xffe3c2, glow: 0xff9a7a, metal: 0.4, rough: 0.28, power: ['Quickening', 'Hits shave time off your Nova and abilities', 'quick'],
    pattern: 'float f=abs(p.z)*.05-p.x*.02;m=smoothstep(.45,1.15,f+n3(p*.12)*.3);float q=fract(abs(p.z)*.22+p.x*.05);t=edge(.06-abs(q-.5))*smoothstep(.3,.9,f);' },                                              // dusk feathers
  cartographer: { A: 0xe9dcc0, B: 0x4a7f8c, C: 0x8a3b2a, glow: 0x7ff0e0, metal: 0.25, rough: 0.55, power: ['Weak spot', 'One hit in six strikes for triple damage', 'crit'],
    pattern: 'float e=n3(p*.1)*.6+n3(p*.27)*.4;float c=fract(e*9.);m=smoothstep(.5,.53,e);t=edge(.07-abs(c-.5))*.7+edge(.02-abs(fract(p.x*.1)-.5))+edge(.02-abs(fract(p.z*.1)-.5));' },                        // old map: contours and grid
  nightingale: { A: 0xfdf6f1, B: 0xf08fa0, C: 0xd8a84a, glow: 0xffb3c6, metal: 0.15, rough: 0.4, sheen: 0.4, power: ['Ward', 'Damage you deal feeds shields to nearby friends', 'ward'],
    pattern: 'float a=atan(p.z,p.y),r=p.x*.045;m=smoothstep(.2,1.5,r+.35*sin(a*5.));t=edge(.05-abs(fract(p.x*.05+.12*sin(a*10.))-.5));' },                                                                      // petals
  halcyon: { A: 0x1379c4, B: 0xf27a1a, C: 0x9ff0ff, glow: 0x3fd0ff, metal: 0.55, rough: 0.24, power: ['Lodestone', 'Hits drag the target towards you', 'pull'],
    pattern: 'float u=p.y+2.4-abs(p.z)*.16;m=edge(-u);vec2 q=vec2(p.x*.32,abs(p.z)*.32);vec2 i=floor(q),f=fract(q)-.5;t=edge(.16-length(f*vec2(1.,1.5)))*step(.35,h3(vec3(i,2.)))*(1.-m);' },              // kingfisher
  bastion: { A: 0x7d8a52, B: 0x2f3328, C: 0xe2c044, glow: 0xd8ff5a, metal: 0.4, rough: 0.6, power: ['Suppress', 'Targets hit back a quarter weaker', 'weaken'],
    pattern: 'vec2 q=vec2(p.x,p.z+p.y)*.11,i=floor(q);m=step(.55,h3(vec3(i,6.)));float h=fract((p.x+p.z)*.12);t=edge(h-.5)*step(.9,h3(vec3(floor(p.x*.04),floor(p.z*.06),4.)));' },                         // mason blocks
  gnomon: { A: 0x474b55, B: 0xd9b45a, C: 0xfff0b8, glow: 0xffdf7a, metal: 0.7, rough: 0.34, power: ['Toll', 'Every eighth hit rings out for five times the damage', 'toll'],
    pattern: 'float a=atan(p.z,p.x+34.),r=length(p.xz+vec2(34.,0.));float h=abs(fract(a*3.82+.5)-.5)*r*.26;m=edge(.16-h);t=edge(.4-abs(r-52.))+edge(.09-abs(fract(p.y*.12)-.5))*step(7.,p.y);' },                   // hour lines
  parhelion: { A: 0xf4f6ff, B: 0x74c8ff, C: 0xff9ad2, glow: 0xdfefff, metal: 0.95, rough: 0.1, sheen: 1, power: ['Dazzle', 'Blinded targets miss one shot in three', 'dazzle'],
    pattern: 'float r=length(p.yz);float q=r*.12-p.x*.02;m=smoothstep(.35,.5,abs(fract(q)-.5));t=smoothstep(.42,.5,abs(fract(q+.22)-.5))*.8;' },                                                              // halo rings
  penumbra: { A: 0x35123f, B: 0xe8502a, C: 0xffd0a0, glow: 0xff6e48, metal: 0.55, rough: 0.28, sheen: 0.4, power: ['Corrode', 'Eats away shields and stops them coming back', 'rust'],
    pattern: 'float r=length(p.xz-vec2(9.,0.));m=smoothstep(29.,24.,r+n3(p*.16)*5.);m*=edge(length(p.xz-vec2(12.,0.))-15.);t=edge(.35-abs(r-24.5-n3(p*.2)*2.));' },                                  // eclipse edge
  syzygy: { A: 0xc9db3a, B: 0x1f4a52, C: 0xf6ffd8, glow: 0xc6ff4e, metal: 0.45, rough: 0.3, power: ['Tempo', 'Keep hitting and your guns fire up to twice as fast', 'tempo'],
    pattern: 'float q=abs(fract(p.y*.09+.06*sin(p.x*.12))-.5);m=edge(q-.32);t=edge(.03-abs(q-.27))+edge(.05-abs(fract(atan(p.z,p.y)*1.9)-.5))*step(.5,m)*.8;' },                                              // orbits
  borealis: { A: 0x0d3340, B: 0x3df0b0, C: 0xb67aff, glow: 0x5cffc0, metal: 0.5, rough: 0.24, sheen: 0.5, power: ['Volatile', 'Whatever you destroy goes off like a bomb', 'volatile'],
    pattern: 'float w=n3(vec3(p.z*.09,p.x*.02,1.))*3.+n3(vec3(p.z*.3,0.,5.))*.8;float y=fract(p.x*.035+w*.5);m=smoothstep(.1,.5,y)*smoothstep(1.,.55,y);t=smoothstep(.55,.95,y)*smoothstep(1.,.95,y);m*=.6+.4*n3(vec3(p.z*1.6,p.x*.1,2.));' },   // curtains
  cetus: { A: 0x274f78, B: 0xdfeaea, C: 0xf0a45e, glow: 0x74c4ff, metal: 0.3, rough: 0.42, power: ['Glean', 'Hits top up your energy, and kills pay a third more', 'glean'],
    pattern: 'float b=p.y+7.+sin(p.x*.05)*3.+n3(p*.08)*5.;m=edge(-b);float g=fract(p.z*.3);m*=1.-edge(.1-abs(g-.5))*step(0.,p.x)*.7;vec2 q=p.xz*.22,i=floor(q),f=fract(q)-.5;float r=h3(vec3(i,9.));t=step(.78,r)*edge(.1+.25*(r-.78)-length(f+(r-.9)))*step(0.,b);' },   // countershading, scars and barnacles
  volans: { A: 0x2b78d4, B: 0xf2f9ff, C: 0xffd94e, glow: 0x6ae4ff, metal: 0.55, rough: 0.2, sheen: 0.7, power: ['Slipstream', 'Every hit makes you quicker and harder to hit', 'slip'],
    pattern: 'vec2 q=vec2(p.x,p.y*1.2+abs(p.z)*.5)*.62;vec2 i=floor(q+vec2(.5*mod(floor(q.y),2.),0.)),f=fract(q+vec2(.5*mod(floor(q.y),2.),0.))-vec2(.5,.95);float d=length(f);m=smoothstep(1.2,-2.6,p.y+abs(p.z)*.04)*.95;t=edge(.05-abs(d-.62))*(1.-m)*.8;' },                 // fish scales
  serpens: { A: 0xc92a22, B: 0x141216, C: 0xf4e4a4, glow: 0xff4668, metal: 0.3, rough: 0.26, sheen: 0.35, power: ['Venom', 'Poison that builds with every hit, up to ten doses', 'venom'],
    pattern: 'float x=fract(p.x*.074+.12);m=edge(.17-abs(x-.5));t=edge(.075-abs(abs(x-.5)-.235));vec2 q=p.xz*.9;float s=length(fract(q)-.5);m=max(m,smoothstep(.42,.5,s)*.22*(1.-t));' },                               // coral snake bands
  scorpius: { A: 0x14212c, B: 0x1f566a, C: 0x7ae8ff, glow: 0x34e4ff, metal: 0.75, rough: 0.2, sheen: 0.9, power: ['Numb', 'Targets fire half as often', 'numb'],
    pattern: 'float v=fract(p.x*.11+n3(p*.12)*.5);m=smoothstep(.2,.9,v)*.85;t=edge(.035-abs(v-.93))+step(.93,n3(p*1.4))*.5;' },                                                                                     // shell plates
  pavo: { A: 0x0b4d9e, B: 0x0f9a7e, C: 0xe0b040, glow: 0x2cecc8, metal: 0.65, rough: 0.2, sheen: 1, power: ['Vanity', 'Enemies aiming at you take a third more damage', 'vain'],
    pattern: 'float r=length(p.yz)*.2;float a=atan(p.z,p.y);m=smoothstep(.25,.75,.5+.5*sin(r*6.+n3(p*.2)*3.));t=edge(.06-abs(fract(a*5.1)-.5))*smoothstep(3.,14.,length(p.yz))*.6;' },                                 // iridescent barbs
  libra: { A: 0xf0e8d6, B: 0x8c2440, C: 0xc9a24a, glow: 0xffeab4, metal: 0.3, rough: 0.22, power: ['Reckoning', 'The more hull you have lost, the harder you hit, up to double', 'debt'],
    pattern: 'float f=n3(p*.16)*.6+n3(p*.42+3.)*.4;float v=abs(f+.18*n3(p*1.3)-.58);t=smoothstep(.022,.0,v)*.75;m=edge(1.1-abs(p.y+.6))*step(abs(p.x),40.);m=max(m,smoothstep(.06,.0,abs(v-.09))*.12);' },            // veined marble
  phoenix: { A: 0xf2501c, B: 0xffbe36, C: 0xfff2c8, glow: 0xff9420, metal: 0.45, rough: 0.28, sheen: 0.3, power: ['Kindle', 'Sets targets alight, and the fire jumps between them', 'kindle'],
    pattern: 'float x=-p.x*.05+n3(p*.2)*.7;float b=fract(p.z*.26+p.x*.05);m=smoothstep(.1,1.3,x)*.95;t=smoothstep(.75,1.7,x)*.8+edge(.05-abs(b-.5))*.55;' },                                                              // feathers cooling to gold
  hydra: { A: 0x24543c, B: 0x9cc65c, C: 0xecffb8, glow: 0x92ff70, metal: 0.25, rough: 0.42, sheen: 0.25, power: ['Many-headed', 'One hit in three strikes again from another head', 'heads'],
    pattern: 'vec2 s=vec2(1.,1.732);vec2 q=(p.xz+p.y*.4)*.34;vec2 a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5;vec2 h=dot(a,a)<dot(b,b)?a:b;float d=max(abs(h.x),dot(abs(h),s*.5));float id=h3(floor(vec3((q-h)*3.+.5,2.)));m=smoothstep(.45,.75,n3(p*.09)+id*.25)*.9;t=edge(d-.45)*.35+step(.9,id)*edge(.24-d);' },   // swamp hide
  draco: { A: 0x1d1622, B: 0x9a1226, C: 0xffb640, glow: 0xff5220, metal: 0.6, rough: 0.28, sheen: 0.4, power: ['Dread', 'Badly hurt enemies lose their nerve and stop shooting', 'dread'],
    pattern: 'vec2 q=vec2(p.x+p.y*.3,atan(p.z,p.y)*9.)*.3;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-vec2(.5,.5);float d=length(f*vec2(1.,.8)+vec2(.18,0.));m=smoothstep(.2,.55,d)*(.35+.65*smoothstep(.35,.7,n3(p*.06)));t=edge(.05-abs(d-.52))*.7;' },   // dragon scale
};
const NAMES = { antisolar: 'Sunburst', scout: 'Chevrons', frigate: 'Flames', cruiser: 'Frost rings', carrier: 'Scales', battleship: 'Slashes', zenith: 'Racing stripe', equinox: 'Night and day', solstice: 'Patina', analemma: 'Mother of pearl', umbra: 'Night sky', daybreak: 'Filigree', almanac: 'Planks', vesperine: 'Dusk feathers', cartographer: 'Old map', nightingale: 'Petals', halcyon: 'Kingfisher', bastion: 'Stonework', gnomon: 'Hour lines', parhelion: 'Halo', penumbra: 'Eclipse edge', syzygy: 'Orbits', borealis: 'Curtains', cetus: 'Whale', volans: 'Fish scales', serpens: 'Coral snake', scorpius: 'Shell plates', pavo: 'Peacock', libra: 'Marble', phoenix: 'Firebird', hydra: 'Swamp hide', draco: 'Dragon scale' };
// Every texture the paint shop offers: [label, pattern code].
export const PATTERNS = { original: ['Original', null], plain: ['Plain', ''], ...Object.fromEntries(Object.keys(NAMES).map(k => [k, [NAMES[k], LIVERY[k].pattern]])),
  camo: ['Camouflage', 'float f=n3(p*.13)*.65+n3(p*.31+9.)*.35;m=smoothstep(.49,.5,f);t=smoothstep(.6,.61,n3(p*.16+31.)*.7+n3(p*.4)*.3);'],
  tiger: ['Tiger', 'float w=n3(p*.14)*3.+abs(p.z)*.1;float f=sin(p.x*.5+w*2.)-.35-.3*n3(p*.5);m=edge(f*.6);'],
  checks: ['Checkers', 'vec2 q=floor(p.xz*.22);m=mod(q.x+q.y+floor(p.y*.22),2.);t=edge(.035-min(abs(fract(p.x*.22+.5)-.5),abs(fract(p.z*.22+.5)-.5)));'],
  circuit: ['Circuit', 'vec2 q=p.xz*.34,i=floor(q),f=fract(q)-.5;float r=h3(vec3(i,5.)),a=r<.33?abs(f.x):r<.66?abs(f.y):min(abs(f.x),abs(f.y));m=edge(.07-a);t=step(.72,h3(vec3(i,8.)))*edge(.2-length(f));'],
  waves: ['Waves', 'float v=p.z*.16+sin(p.x*.14)*1.3+p.y*.1;m=edge(fract(v)-.5);t=edge(.06-abs(fract(v)-.5));'],
  stars: ['Starfield', 'vec2 q=p.xz*.4,i=floor(q),f=fract(q)-.5;float r=h3(vec3(i,3.)),a=atan(f.y,f.x),d=length(f);m=smoothstep(.4,.75,n3(p*.1));t=step(.7,r)*edge(.12+.13*cos(a*5.)-d);'],
  picture: ['My picture', null] };
export const FINISHES = { own: ['Standard'], matte: ['Matte', 0.05, 0.8, 0], satin: ['Satin', 0.4, 0.42, 0], metal: ['Chrome', 0.95, 0.16, 0], pearl: ['Pearl', 0.5, 0.18, 1] };
const hex = n => '#' + n.toString(16).padStart(6, '0'), isHex = v => /^#[0-9a-f]{6}$/i.test(v);
// The captain's own choices, by ship. Anything missing or damaged falls back to the ship's standard paint.
export const styles = {};
export const stockStyle = id => { const L = LIVERY[id] || LIVERY.scout; return { pat: L.pat || id, A: hex(L.A), B: hex(L.B), C: hex(L.C), glow: hex(L.glow), fin: 'own', k: 1 }; };
export function cleanStyle(v, id) { const o = stockStyle(id), s = v && typeof v === 'object' ? v : {}; for (const k of ['A', 'B', 'C', 'glow']) if (isHex(s[k])) o[k] = s[k]; if (Object.hasOwn(PATTERNS, s.pat)) o.pat = s.pat; if (Object.hasOwn(FINISHES, s.fin)) o.fin = s.fin; if (s.k >= 0.4 && s.k <= 3) o.k = +s.k; return o; }
export const styleOf = id => styles[id] ||= stockStyle(id);
export const glowOf = id => LIVERY[id] ? parseInt(styleOf(id).glow.slice(1), 16) : 0;
// norm lifts each source surface to the same mid-tone, so its own plating, dirt and shading survive under the new paint.
export function paintCode(pat, norm, swap) {
  const lm = `float lm=clamp(dot(diffuseColor.rgb,vec3(.3,.59,.11))*${norm.toFixed(3)},0.,1.7);`;
  if (pat === 'original') return '';
  if (pat === 'picture') return `{${lm}vec3 an=abs(vObjN);vec2 iu=an.y>.45?vec2(vObj.x,vObj.z)*vec2(1.,-1.):vec2(vObj.x,vObj.y)*vec2(vObjN.z<0.?-1.:1.,1.);iu=iu*pK/pL+.5;diffuseColor.rgb=texture2D(pI,iu).rgb*lm;}`;
  return `
  {vec3 p=vObj*pK;float m=0.,t=0.;${PATTERNS[pat][1]}
  ${lm}diffuseColor.rgb=mix(mix(${swap ? 'pB,pA' : 'pA,pB'},clamp(m,0.,1.)),pC,clamp(t,0.,1.))*lm;}`;
}
export const sheenCode = n => n ? `{float sf=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);totalEmissiveRadiance+=(.5+.5*cos(6.283*(sf*1.3+vObj.x*.012+vec3(0.,.33,.67))))*sf*${(0.35 * n).toFixed(2)};}` : '';

// Each Tithe ship burns its own colour: [deep, bright, stone].
export const EMBERS = {
  splinter: [0xff5a08, 0xffd060, 0x4a4143], thorn: [0xf01818, 0xff8a50, 0x4a3438], brand: [0xf0a000, 0xfff2a0, 0x4c4638], scythe: [0xd0107a, 0xff9ac8, 0x3e3346], maul: [0xff3a00, 0xffffe0, 0x55483e], cantor: [0x7a28ff, 0xd8b0ff, 0x39364c], censer: [0x10b050, 0xc8ff90, 0x38443c], spire: [0xff2a10, 0xffb040, 0x443a3a], anchor: [0xff8a10, 0xffe9a0, 0x4a4143], throne: [0xff4a08, 0xffc850, 0x3c3236], flail: [0xff6a00, 0xfff0b0, 0x4e3a30], veil: [0x18a0d0, 0xa8f0ff, 0x2a323c], moth: [0xa070ff, 0xf0dcff, 0x4c4656], basilica: [0xffa818, 0xfff2c0, 0x4f463c],
};
