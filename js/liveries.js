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
};
const v3 = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
// norm lifts each source surface to the same mid-tone, so its own plating, dirt and shading survive under the new paint.
export const paintCode = (L, norm, swap) => `
  {vec3 p=vObj;float m=0.,t=0.;${L.pattern}
  float lm=clamp(dot(diffuseColor.rgb,vec3(.3,.59,.11))*${norm.toFixed(3)},0.,1.7);vec3 lc=mix(mix(${v3(swap ? L.B : L.A)},${v3(swap ? L.A : L.B)},clamp(m,0.,1.)),${v3(L.C)},clamp(t,0.,1.));diffuseColor.rgb=lc*lm;}`;
export const sheenCode = L => L.sheen ? `{float sf=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);totalEmissiveRadiance+=(.5+.5*cos(6.283*(sf*1.3+vObj.x*.012+vec3(0.,.33,.67))))*sf*${(0.35 * L.sheen).toFixed(2)};}` : '';

// Each Tithe ship burns its own colour: [deep, bright, stone].
export const EMBERS = {
  splinter: [0xff5a08, 0xffd060, 0x4a4143], thorn: [0xf01818, 0xff8a50, 0x4a3438], brand: [0xf0a000, 0xfff2a0, 0x4c4638], scythe: [0xd0107a, 0xff9ac8, 0x3e3346], maul: [0xff3a00, 0xffffe0, 0x55483e], cantor: [0x7a28ff, 0xd8b0ff, 0x39364c], censer: [0x10b050, 0xc8ff90, 0x38443c], spire: [0xff2a10, 0xffb040, 0x443a3a], anchor: [0xff8a10, 0xffe9a0, 0x4a4143], throne: [0xff4a08, 0xffc850, 0x3c3236],
};
