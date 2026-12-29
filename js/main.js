import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FLEET, FOES, NEUTRAL, MISSIONS, UPGRADES, upCost, DIFFS, SIGNATURES, SYSTEMS, REACH, RANKS, rankOf, factFor, discoveries } from './data.js'; import { SHIPS } from './ships.js'; import { LIVERY, styles, styleOf, cleanStyle, glowOf } from './liveries.js'; import { skin, setLength } from './skins.js'; import * as yard from './builder.js'; import { Studio, restorePicture } from './studio.js'; import { Deck } from './deck.js';
import { foeModel } from './foes.js'; import { clock, gfx, loadSheets } from './materials.js'; import { choose, started, learn, LEVELS } from './gfx.js'; import { STRUCT } from './structures.js'; import { Warp } from './warp.js';
import { FX, glare, navMats } from './fx.js'; import { World } from './world.js'; import { Game } from './sim.js'; import { HUD, POWERS } from './hud.js'; import { audio } from './audio.js'; import { set, readSettings, tidy, openPrefs, drawGuide, STEPS } from './prefs.js';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- saved progress ---------------------------------------------------------------------------
const save = { ship: 'antisolar', diff: 'captain', mission: 'voyage', done: [], salvage: 0, up: { guns: 0, shields: 0, hull: 0, engines: 0, crew: 0 }, best: 0, race: {}, sys: [], at: 'meridian', helm: true, gfx: 'auto', owned: [], xp: 0, found: [], seenSys: ['meridian'], jobs: [], offers: {}, dock: ['meridian', 'station'], paint: {}, mine: [], mineN: 0 };
try { const s = JSON.parse(localStorage.getItem('heliopause') || '{}'); Object.assign(save, s, { up: { ...save.up, ...s.up } }); } catch { /* storage unavailable: play without saving */ }
const CARGO = ['seed-glass', 'medical stores', 'a sealed letter', 'spare valves', 'two crates of tea', 'a retired lighthouse'];
tidy(save, { fleet: Object.keys(FLEET), systems: SYSTEMS.map(q => q.id), missions: MISSIONS.map(q => q.id), foes: Object.keys(FOES), cargo: CARGO }); readSettings(save.set); if (!['auto', ...LEVELS].includes(save.gfx)) save.gfx = 'auto'; if (!save.v || save.v < 3) { save.v = 3; save.mission = 'voyage'; } if (save.at !== 'reach' && !SYSTEMS.some(q => q.id === save.at)) save.at = 'meridian'; 
// Ships the captain designed join the fleet like any other.
function install(m) { m.d = yard.clean(m.d); FLEET[m.id] = yard.defOf(m.d); LIVERY[m.id] = { A: 0xf4f2ea, B: 0x2a68b0, C: 0xf3c94f, glow: 0x6fc4ff, metal: 0.45, rough: 0.34, sheen: 0, pat: 'plain', pattern: '', power: yard.powerLine(m.d) }; }
save.mine = (Array.isArray(save.mine) ? save.mine : []).filter(m => m && /^my\d+$/.test(m.id)).slice(0, 8); save.mine.forEach(install); if (!save.paint || typeof save.paint !== 'object') save.paint = {}; for (const id in save.paint) if (Object.hasOwn(FLEET, id)) styles[id] = cleanStyle(save.paint[id], id);
if (!Object.hasOwn(FLEET, save.ship) || !(!FLEET[save.ship].price || save.owned.includes(save.ship))) save.ship = 'antisolar'; if (!Object.hasOwn(DIFFS, save.diff)) save.diff = 'captain'; if (!MISSIONS.some(m => m.id === save.mission)) save.mission = 'voyage';
let leaving = false; const keep = () => { if (leaving) return; try { localStorage.setItem('heliopause', JSON.stringify(save)); } catch { /* as above */ } };

// ---- renderer ----------------------------------------------------------------------------------
const G = choose(save.gfx), low = !gfx.tier; document.body.classList.toggle('lowfx', low);
let r; try { r = new THREE.WebGLRenderer({ canvas: $('view'), antialias: gfx.tier === 0 && devicePixelRatio < 1.5, powerPreference: 'high-performance' }); } catch (e) { $('loadmsg').textContent = 'This game needs WebGL 2, which this browser has switched off.'; throw e; }
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.debug.checkShaderErrors = !!window.__test; r.shadowMap.enabled = !low; r.shadowMap.type = gfx.tier > 1 ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
$('view').addEventListener('webglcontextlost', e => { e.preventDefault(); learn(0); $('lost').hidden = false; });
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, 1.5, 15000); let quality = Math.min(devicePixelRatio, [0.85, 1.15, 1.75][gfx.tier]), post = !low;
const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: gfx.tier > 1 ? 4 : 0 })), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.55, 0.55, 0.92); const deck = new Deck(gfx.tier ? new THREE.PMREMGenerator(r) : null), outPass = new RenderPass(scene, cam), inPass = new RenderPass(new THREE.Scene(), deck.cam); inPass.enabled = false; inPass.clearDepth = true; comp.addPass(outPass); comp.addPass(inPass); comp.addPass(bloom); comp.addPass(new OutputPass());
// Final grade: gentle vignette and grain, plus the radial pull and flash used by warp.
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, k: { value: 0 }, f: { value: 0 }, t: { value: 0 }, asp: { value: 1 }, wn: { value: 0 }, wv: { value: [...Array(4)].map(() => new THREE.Vector4()) } }, vertexShader: 'varying vec2 u0;void main(){u0=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u0;uniform sampler2D tDiffuse;uniform float k,f,t,asp,wn;uniform vec4 wv[4];void main(){vec2 u=u0;float bend=0.;if(wn>0.)for(int i=0;i<4;i++){if(wv[i].w<=0.)continue;vec2 q=(u0-wv[i].xy)*vec2(asp,1.);float l=length(q),z=(l-wv[i].z)/(.012+wv[i].z*.16);float b=exp(-z*z)*wv[i].w;u-=q/max(l,1e-4)*b*vec2(1./asp,1.);bend+=b;}
  vec2 d=u-.5;vec3 c=texture2D(tDiffuse,u).rgb;if(bend>.0005){vec2 q=normalize(d+1e-4)*bend*.35;c.r=texture2D(tDiffuse,u+q).r;c.b=texture2D(tDiffuse,u-q).b;c*=1.+bend*5.;}
  if(k>.01){vec3 s=c;for(int i=1;i<10;i++){float q=float(i)/9.*k*.16;s+=vec3(texture2D(tDiffuse,.5+d*(1.-q*1.06)).r,texture2D(tDiffuse,.5+d*(1.-q)).g,texture2D(tDiffuse,.5+d*(1.-q*.94)).b);}c=mix(c,s/10.,smoothstep(.02,.3,length(d)));}
  float v=dot(d,d);c*=1.-v*.62;c=mix(c,c*c*(3.-2.*c),.22);c+=(fract(sin(dot(u*vec2(913.,717.)+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(mix(c,vec3(.86,.94,1.),f),1.);}` }); comp.addPass(grade);
const fx = new FX(scene), world = new World(scene, r), warp = new Warp(scene); let W = 1, H = 1;
function size() { W = innerWidth; H = innerHeight; r.setPixelRatio(quality); r.setSize(W, H, false); if (post) { comp.setPixelRatio(quality); comp.setSize(W, H); } cam.aspect = W / H; cam.fov = W < H ? 68 : 52; if (W < H) cam.setViewOffset(W, H, 0, H * 0.06, W, H); else if (H < 480) cam.setViewOffset(W, H, 0, H * 0.1, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); grade.uniforms.asp.value = W / H; world.stars.material.uniforms.k.value = Math.max(1, quality * 1.15); } addEventListener('resize', size);

// ---- models ------------------------------------------------------------------------------------
const lib = {}, icons = {}, thumbs = {};
// Bounds of the solid parts only: beams of light do not count.
function solidBox(obj) { const b = new THREE.Box3(), t = new THREE.Box3(); obj.updateMatrixWorld(true); obj.traverse(o => { if (o.isMesh && o.userData.mat !== 'beam') b.union(t.setFromObject(o)); }); return b; }
function prep(obj, fleet) {
  const root = new THREE.Group(), box = solidBox(obj), c = box.getCenter(new THREE.Vector3()), e = box.getSize(new THREE.Vector3()).multiplyScalar(0.5); obj.position.sub(c); root.add(obj); obj.updateMatrixWorld(true);
  const drives = []; obj.traverse(o => { if (!o.isMesh) return; const hot = /drive|ember/i.test(o.material.name + o.name); if (!fleet || !hot) return; const p = o.geometry.attributes.position, b = {}, v = new THREE.Vector3(); let mn = 1e9; for (let i = 0; i < p.count; i++) mn = Math.min(mn, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).x); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.x < mn + 5) (b[Math.abs(v.z) < 6 ? 0 : Math.sign(v.z)] ||= new THREE.Box3()).expandByPoint(v); } for (const k in b) { const c = b[k].getCenter(new THREE.Vector3()), z = b[k].getSize(new THREE.Vector3()); c.r = Math.max(1, Math.max(z.y, z.z) * 0.36); drives.push(c); } });
  for (const q of obj.userData.drives || []) { const d = new THREE.Vector3(q[0], q[1], q[2]).sub(c); d.r = q[3]; drives.push(d); }
  if (!drives.length) drives.push(new THREE.Vector3(-e.x * 0.95, 0, 0));
  if (fleet) { // running lights at the widest points, strobes top and bottom
    const v = new THREE.Vector3(), far = { P: null, S: null, T: null, K: null }; obj.traverse(o => { if (!o.isMesh || !/Hull/.test(o.material.name + (o.userData.hull || ''))) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (!far.P || v.z < far.P.z) far.P = v.clone(); if (!far.S || v.z > far.S.z) far.S = v.clone(); if (!far.T || v.y > far.T.y) far.T = v.clone(); if (!far.K || v.y < far.K.y) far.K = v.clone(); } });
    for (const [k, c, z, key] of [['P', 0xff2a1a, 2.2, 'nav'], ['S', 0x2aff6a, 2.2, 'nav'], ['T', 0xffffff, 3.4, 'strobe'], ['K', 0xff4030, 3, 'strobe']]) if (far[k]) { const s = glare(c, z, key); s.position.copy(far[k]).multiplyScalar(1.012); root.add(s); } }
  return { root, ext: e, drives };
}
const model = id => { const m = lib[id]; return { obj: m.root.clone(), ext: m.ext.clone(), drives: m.drives }; };
const rest = () => new Promise(q => setTimeout(q));   // hand the browser a turn between heavy steps
const L = new GLTFLoader(); L.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'plain-textures' }; });
async function loadShip(id) {
  const g = (await L.loadAsync(`assets/ships/${low ? 'lite/' : ''}${FLEET[id].file}.glb`)).scene; await rest(); await restorePicture(id); skin(id, g); fit(id, g);
}
const fit = (id, g) => { lib[id] = prep(g, true); setLength(id, lib[id].ext.x * 2); };
const mineOf = id => save.mine.find(m => m.id === id);
// Load or build only what is about to be used, one piece at a time. step(done, total) reports progress.
const wait = {};
async function need(ids, step) {
  ids = [...new Set(ids)]; if (ids.includes('yard')) ids = ['frigate', ...ids.filter(q => q !== 'frigate')]; ids = ids.filter(q => !lib[q]); let n = 0;
  await Promise.all(ids.filter(q => FLEET[q]?.file).map(async q => { await (wait[q] ||= loadShip(q).catch(e => { delete wait[q]; throw e; })); step?.(++n, ids.length); }));
  for (const q of ids) if (!FLEET[q]?.file && !lib[q]) { if (FLEET[q]) { await restorePicture(q); const g = mineOf(q) ? yard.build(mineOf(q).d) : SHIPS[q](); skin(q, g); fit(q, g); } else lib[q] = prep(SHIPS[q] ? SHIPS[q]() : STRUCT[q] ? STRUCT[q](lib.frigate) : foeModel(q), false); if (q === 'hauler') lib.hauler.drives = [7, -7].map(z => { const d = new THREE.Vector3(-lib.hauler.ext.x * 0.97, 0, z); d.r = 3; return d; }); step?.(++n, ids.length); await rest(); }
}
function castOf(m, shipId) { // everything a mission or system can put on screen
  const out = [shipId, ...(m.allies || []).map(a => a === shipId ? 'antisolar' : a), ...(m.structures || []).map(q => q[0]), ...(m.steps || []).filter(q => q.spawn).map(q => q.spawn[0])];
  for (const q of m.places || []) out.push(q[0]); for (const g of m.patrols || []) for (let i = 0; i < g.length; i += 2) out.push(g[i]); out.push(...(m.extra || [])); if (m.xy || m.deep) out.push('magpie', 'rook', 'courier', 'thorn', 'splinter'); if (out.includes('censer')) out.push('splinter'); if (FLEET[shipId].sig === 'muster') out.push('cruiser', 'frigate');
  if (m.haulers || m.traffic) out.push('hauler'); if (FLEET[shipId].sig === 'wing') out.push('dart'); if (m.endless) out.push('splinter', 'thorn', 'brand', 'scythe', 'throne'); if (m.xy) { out.push(shipId === 'scout' ? 'frigate' : 'scout'); if (m.danger) out.push('splinter', 'thorn'); if (m.danger > 3) out.push('scythe'); }
  if (out.includes('race')) out.push('hoop'); if (out.includes('throne')) out.push('anchor', 'splinter', 'thorn'); return out;
}
// Compile shaders in the background, for the same target they will be drawn to, before anything is shown.
async function warmUp(ids) {
  const box = new THREE.Group(); for (const q of ids) if (lib[q]) { const m = lib[q].root.clone(); m.traverse(o => { o.frustumCulled = false; }); box.add(m); } scene.add(box); const t = r.getRenderTarget(); if (post) r.setRenderTarget(comp.renderTarget1); let done; try { done = r.compileAsync(scene, cam); } finally { r.setRenderTarget(t); } scene.remove(box);
  await Promise.race([done, new Promise(q => setTimeout(q, 9000))]);
}
let hold = false;
async function busy(text, job) { // cover the view, run a loading job, then uncover it
  const el = $('busy'), bar = el.querySelector('i'); el.querySelector('p').textContent = text; bar.style.width = '6%'; el.hidden = false; hold = true; await new Promise(q => setTimeout(q, 40));
  try { await job((a, b) => { bar.style.width = 10 + 80 * a / b + '%'; }); return true; } catch (e) { console.error(e); hud.warn('Could not load. Check your connection'); return false; } finally { hold = false; el.hidden = true; }
}
// ---- game wiring ---------------------------------------------------------------------------------
let hud, game, show = null, mode = 'menu', paused = false, touch = false, scheme = '';
// The control scheme follows whatever the player last used: keyboard and mouse, touch, or a gamepad.
function controls(k) { if (k === scheme) return; const first = !scheme; scheme = k; touch = k === 'touch'; document.body.classList.toggle('touch', touch); document.body.classList.toggle('pad', k === 'pad'); if (game) game.touch = touch; if (hud) { hud.labels(k); guide(); if (!first && mode === 'play') hud.warn({ keys: 'Keyboard and mouse', touch: 'Touch controls', pad: 'Gamepad connected' }[k]); } }
controls(matchMedia('(pointer:coarse)').matches ? 'touch' : 'keys');
game = new Game(scene, fx, world, model, { spawn: s => hud?.spawn(s), gone: s => hud?.gone(s), begin: () => hud.begin(), say: (a, b) => { hud.say(a, b); audio.play('comms'); }, warn: t => { hud.warn(t); if (/down|Flare/.test(t)) audio.play('alarm'); }, number: (...a) => hud.number(...a), hurt: (f, part) => hud.hurt(f, part), slain: (s, pay) => pay && hud.pop(s.pos, `+${pay}`), sig: n => hud.warn(n), wave: w => { hud.warn(`Wave ${w}`); if (w - 1 > save.best) { save.best = w - 1; keep(); } }, finish: (w, y) => { sit(); return setTimeout(() => ended(w, y), w ? 1600 : 2600); } }); game.touch = touch; game.has = k => !!lib[k]; game.hooks.event = (pay, xp, text) => { save.salvage += pay; gain(xp); hud.warn(`${text}. +${pay} salvage`); audio.play('win'); }; game.helm = save.helm !== false; game.secured = id => save.sys.includes(id); game.hooks.secure = q => { const got = game.pay; game.pay = 0; save.salvage += got; if (!save.sys.includes(q.id)) gain(40); if (!save.sys.includes(q.id)) save.sys.push(q.id); keep(); audio.play('win'); hud.warn(`${q.name} secure. +${got} salvage`); };

function bank() { if (game.mission?.open && game.pay) { save.salvage += game.pay; game.pay = 0; keep(); } }
function hangar() {
  sit();  bank(); if (docked && !docked.keep) docked.keep = true; warp.on = null; warp.blur = warp.flash = 0; warp.m.visible = false; world.far.visible = world.stars.visible = world.dust.visible = true; $('hud').classList.remove('warping');
  mode = 'menu'; game.state = 'menu'; game.clear(); audio.engine(false); audio.heat = audio.pace = 0; audio.indoors = false; $('hud').hidden = true; $('hangar').hidden = false; backdrop(); pickShip(save.ship); menu();
}
const backSky = () => save.mission === 'voyage' ? (save.at === 'reach' ? SYSTEMS[0] : placeOf(save.at)).sky : MISSIONS.find(m => m.id === save.mission).sky;
async function backdrop() { const sky = backSky(); try { await world.prepare(sky); } catch { return; } if (mode === 'menu' && backSky() === sky) world.set(sky, 3, 0); }
async function pickShip(id) { pick = id; if (ownShip(id)) { save.ship = id; keep(); } try { await need([id]); if (gfx.tier) await warmUp([id]); } catch { return; } if (pick !== id || mode !== 'menu') return; if (show) scene.remove(show); show = model(id).obj; scene.add(show); show.userData.R = lib[id].ext.length(); }
function open(m) { const i = MISSIONS.indexOf(m); return i === 0 || m.endless || m.open || save.done.includes(MISSIONS[i - 1].id) || save.done.includes(m.id); }
let battles = false;
const row = (title, tag, text, on, fn) => { const b = document.createElement('button'); b.setAttribute('aria-pressed', !!on); b.innerHTML = '<b></b><small></small><p></p>'; b.children[0].textContent = title; b.children[1].textContent = tag; b.children[2].textContent = text; b.onclick = () => { fn(); audio.play('click'); menu(); }; return b; }, head = t => { const h = document.createElement('h3'); h.textContent = t; return h; };
// The left column: a dock's contract board, or the title screen's choices.
function board() {
  const box = $('missions'); box.extra = []; box.after_ = []; const lvl = rankOf(save.xp); $('hangar').classList.toggle('docked', !!docked); $('hangar').querySelector('h1').textContent = docked ? docked.name : 'Heliopause'; $('hangar').querySelector('header p').textContent = docked ? `${placeOf(docked.sys).name}. ${placeOf(docked.sys).info}` : 'The Ember Tithe are stealing stars. Take a ship and go where you like.'; $('rank').textContent = `${RANKS[lvl][1]}${RANKS[lvl + 1] ? `, ${RANKS[lvl + 1][0] - save.xp} to ${RANKS[lvl + 1][1]}` : ''}`;
  if (!docked) { if (save.mission === 'voyage' || battles) { /* nothing extra */ } box.after_.push(row(battles ? 'Hide single battles' : 'Single battles', battles ? '' : `${MISSIONS.length - 1}`, '', false, () => { battles = !battles; if (!battles) save.mission = 'voyage'; })); return; }
  const key = `${docked.sys}-${docked.type}`, offers = save.offers[key]?.length ? save.offers[key] : makeOffers(key), story = MISSIONS.find(m => !m.open && !m.endless && !save.done.includes(m.id));
  box.extra.push(row('Fly free', '', 'Undock and go anywhere.', save.mission === 'voyage', () => { save.mission = 'voyage'; keep(); }));
  if (story) box.extra.push(row(story.name, 'Story', story.brief, save.mission === story.id, () => { save.mission = story.id; keep(); }));
  box.extra.push(head('Contracts')); for (const j of save.jobs) box.extra.push(row(jobText(j), `${j.have}/${j.n}`, 'Press to drop this contract.', false, () => { save.jobs.splice(save.jobs.indexOf(j), 1); keep(); }));
  if (save.jobs.length < 3) for (const j of offers) box.extra.push(row(jobText(j), `+${j.pay}`, '', false, () => { offers.splice(offers.indexOf(j), 1); save.jobs.push(j); keep(); did('job'); })); for (const b of box.extra) if (/^\+/.test(b.children[1]?.textContent || '')) b.classList.add('offer');
}
// ---- studio: paint and shipyard
let snaps = {}; try { snaps = JSON.parse(localStorage.getItem('heliopause-snaps') || '{}') || {}; } catch { /* none kept */ } for (const k in snaps) if (!FLEET[k] || !/^data:image\/(webp|png);base64,[\w+/=]+$/.test(snaps[k]?.t) || !/^data:image\/(webp|png);base64,[\w+/=]+$/.test(snaps[k]?.i)) delete snaps[k];
// Take fresh pictures of a repainted or home-built ship for the picker and the dials.
async function snap(id) {
  const m = lib[id], s = new THREE.Scene(), o = m.root.clone(), key = new THREE.DirectionalLight(0xffffff, 4), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000), R = Math.max(m.ext.x, m.ext.z) * 1.04, out = {}; key.position.set(2, 5, 3); s.add(o, key, new THREE.HemisphereLight(0xffffff, 0x8899bb, low ? 1.6 : 0.8)); if (world.env) { s.environment = world.env.texture; s.environmentIntensity = 1.6; }
  for (const [k, w, h, dir, z] of [['t', 240, 116, [0.75, 0.42, 0.7], 0.62], ['i', 160, 160, [0, 1, 0], 1]]) {
    const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); Object.assign(c, { left: -R * z * w / h, right: R * z * w / h, top: R * z, bottom: -R * z }); c.updateProjectionMatrix(); c.position.set(...dir).multiplyScalar(900); c.up.set(0, dir[0] ? 1 : 0, dir[0] ? 0 : -1); c.lookAt(0, 0, 0); c.updateMatrixWorld();
    r.setRenderTarget(rt); const ready = r.compileAsync(s, c); r.setRenderTarget(null); await ready; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); const px = new Uint8Array(w * h * 4); r.readRenderTargetPixels(rt, 0, 0, w, h, px); r.setRenderTarget(null); r.setClearColor(0, 1); rt.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const a = ((h - 1 - y) * w + q) * 4, b = (y * w + q) * 4, al = px[a + 3] / 255 || 1; for (let n = 0; n < 3; n++) im.data[b + n] = 255 * Math.pow(Math.min(1, px[a + n] / 255 / al), 1 / 2.2); im.data[b + 3] = px[a + 3]; } x.putImageData(im, 0, 0); out[k] = cv.toDataURL('image/webp', 0.85);
  }
  out.v = SNAP; snaps[id] = out; icons[id] = new Image(); icons[id].src = out.i; try { localStorage.setItem('heliopause-snaps', JSON.stringify(snaps)); } catch { /* pictures are remade next time */ }
}
// Pictures taken by an older version are redone quietly while the captain is at the title screen.
const SNAP = 2;
async function retake() { for (const id of new Set([...save.mine.map(m => m.id), ...Object.keys(save.paint)])) { if (!FLEET[id] || snaps[id]?.v === SNAP) continue; if (mode !== 'menu' || studio.open || document.hidden) return; try { await need([id]); await snap(id); } catch { return; } if (mode === 'menu' && !studio.open) menu(); await new Promise(q => setTimeout(q, 700)); } }
function display(id) { if (pick !== id || mode !== 'menu') return; if (show) scene.remove(show); show = model(id).obj; scene.add(show); show.userData.R = lib[id].ext.length(); }
let redo = 0, dirty = false;
const studio = new Studio({
  save, keep, name: id => FLEET[id].name,
  glow: () => { document.documentElement.style.setProperty('--blue', styleOf(pick).glow); dirty = true; },
  rename: id => { dirty = true; const m = mineOf(id); FLEET[id].name = yard.clean(m.d).name; keep(); },
  redefine: id => { dirty = true; const m = mineOf(id); FLEET[id] = yard.defOf(yard.clean(m.d)); LIVERY[id].power = yard.powerLine(m.d); keep(); },
  rebuild(id) { dirty = true; cancelAnimationFrame(redo); redo = requestAnimationFrame(() => { const old = lib[id], g = yard.build(mineOf(id).d); skin(id, g); fit(id, g); display(id); old?.root.traverse(o => o.isMesh && o.geometry.dispose()); this.redefine(id); }); },
  async restyle(id) { dirty = true; skin(id); if (gfx.tier) await warmUp([id]); display(id); },
  async finish(id) { const m = mineOf(id); if (m) install(m); keep(); menu(); if (dirty) { dirty = false; try { await snap(id); } catch (e) { console.error(e); } if (mode === 'menu') menu(); } },
  remove(id) { save.mine = save.mine.filter(m => m.id !== id); delete FLEET[id]; delete LIVERY[id]; delete styles[id]; delete save.paint[id]; delete snaps[id]; delete lib[id]; try { localStorage.removeItem('heliopause-pic-' + id); localStorage.setItem('heliopause-snaps', JSON.stringify(snaps)); } catch { /* nothing to clear */ } save.ship = 'antisolar'; keep(); pickShip('antisolar'); menu(); },
});
async function newShip() { audio.start(); audio.play('ability'); const m = { id: 'my' + ++save.mineN, d: yard.blank() }; save.mine.push(m); install(m); keep(); await pickShip(m.id); dirty = true; menu(); studio.show(m.id, m.d); }
const ownShip = id => !FLEET[id].price || save.owned.includes(id);
function goLabel() { const id = pick, f = FLEET[id], b = $('launch'); if (!ownShip(id)) { const okRank = rankOf(save.xp) >= f.rank; b.textContent = okRank ? `Buy for ${f.price}` : `Needs ${RANKS[f.rank][1]}`; b.disabled = !okRank || save.salvage < f.price; } else { b.disabled = false; b.textContent = save.mission === 'voyage' ? (docked ? 'Undock' : 'Set out') : 'Launch'; } }
let pick = save.ship;
function press() { if (!ownShip(pick)) { save.salvage -= FLEET[pick].price; save.owned.push(pick); save.ship = pick; keep(); audio.play('win'); menu(); return; } launch(); }
function menu() {
  const sh = FLEET[pick]; goLabel();
  board(); const list = docked ? [] : [MISSIONS.find(m => m.open), ...(battles ? MISSIONS.filter(m => !m.open) : [])];
  $('missions').replaceChildren(...$('missions').extra, ...list.map(m => { const b = document.createElement('button'); b.setAttribute('aria-pressed', m.id === save.mission); b.disabled = !open(m); b.innerHTML = `<b>${m.name}</b><small>${m.open ? `${save.seenSys.length} of ${SYSTEMS.length} systems` : m.endless ? (save.best ? `Best: wave ${save.best}` : 'Endless') : save.done.includes(m.id) ? 'Won' : open(m) ? 'Ready' : 'Locked'}</small><p>${m.brief}</p>`; b.onclick = () => { save.mission = m.id; keep(); backdrop(); audio.play('click'); menu(); }; return b; }), ...$('missions').after_);
  $('sname').textContent = sh.name; $('scls').textContent = sh.cls; $('sblurb').textContent = sh.blurb; const sg = SIGNATURES[sh.sig]; const Y = LIVERY[pick], css = styleOf(pick).glow; document.documentElement.style.setProperty('--blue', css); $('ssig').innerHTML = `<b style="color:${css}">${Y.power[0]} guns.</b> ${Y.power[1]}.<br><b>${sg.name}.</b> ${sg.tip}.`;
  const gun = q => q.weapons.reduce((a, w) => a + w.dmg / w.cd, 0); $('sstats').innerHTML = [['Hull', sh.hull / 2200], ['Shields', sh.shield / 780], ['Firepower', gun(sh) / 275], ['Speed', sh.speed / 122], ['Turning', sh.turn / 0.98]].map(([n, k]) => `<div class="st">${n}<span><i style="width:${Math.min(100, k * 100)}%"></i></span></div>`).join('');
  $('purse').textContent = `${save.salvage} salvage`; $('refit').replaceChildren(...Object.entries(UPGRADES).map(([k, u]) => { const l = save.up[k], c = upCost(l), b = document.createElement('button'); b.className = 'up'; b.disabled = l >= 5 || save.salvage < c; b.title = `+${Math.round(u.per * 100)}% ${u.unit} per level, for every ship`; b.innerHTML = `${u.name}<em>${'●'.repeat(l)}${'○'.repeat(5 - l)}</em><span>${l >= 5 ? 'Max' : c}</span>`; b.onclick = () => { save.salvage -= c; save.up[k]++; keep(); audio.play('ability'); menu(); }; return b; }));
  $('bpaint').textContent = 'Paint'; $('bpaint').hidden = !ownShip(pick); $('bedit').hidden = !FLEET[pick].mine; const add = document.createElement('button'); add.className = 'add'; add.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>Build a ship'; add.onclick = newShip; add.disabled = save.mine.length >= 8;
  const slid = $('fleet').scrollTop; $('fleet').replaceChildren(add, ...[...save.mine.map(m => m.id), ...Object.keys(FLEET).filter(q => !FLEET[q].mine)].map(id => { const b = document.createElement('button'); b.setAttribute('aria-pressed', id === pick); b.className = (ownShip(id) ? '' : 'locked') + (FLEET[id].name.length > 11 ? ' long' : ''); b.innerHTML = `<img alt="" src="${snaps[id]?.t || (FLEET[id].mine ? 'data:,' : `assets/ui/thumb-${id}.webp`)}">${FLEET[id].name}${!ownShip(id) && rankOf(save.xp) >= FLEET[id].rank ? `<i>${FLEET[id].price}</i>` : ''}`; b.onclick = () => { pickShip(id); audio.play('click'); menu(); }; return b; })); $('fleet').scrollTop = slid;
  guide();
}
const placeOf = id => id === 'reach' ? REACH : SYSTEMS.find(m => m.id === id) || SYSTEMS[0]; let going = false, docked = null, undock = null, fromDock = false;
async function launch() {
  if (going) return; going = true; audio.start(); const q = MISSIONS.find(m => m.id === save.mission), go = open(q) ? q : MISSIONS[0], place = go.open ? placeOf(save.at) : go, ids = castOf(place, save.ship);
  const ok = await busy(`Preparing ${place.name}`, async step => { await world.prepare(place.sky); await need(ids, step); mode = 'load'; if (gfx.tier) world.set(place.sky, 3, 0); await warmUp(ids); }); going = false; if (ok) enter(go); else mode = 'menu';
}
function enter(go) { sit();  if (show) { scene.remove(show); show = null; } $('hangar').hidden = true; $('hud').hidden = false; mode = 'play'; paused = false; document.activeElement?.blur(); Object.assign(view, { yaw: 0, pitch: 0.26, zoom: 1, idle: 9, init: true });  game.begin(go, save.ship, save.diff, save.up); if (go.open) { game.travel(placeOf(save.at), save.at === 'reach' ? SYSTEMS.find(q => q.id === save.lastSys) || SYSTEMS[0] : undock); undock = null; hud.begin(); arrive(); } fromDock = !!docked; docked = null; const label = go.open ? game.system.name : go.name; $('hud').classList.add('warping'); $('bwarp').hidden = $('bcourse').hidden = $('bfoes').hidden = !go.open;
  warp.go({ short: true, done: () => { $('hud').classList.remove('warping'); hud.warn(label); if (!save.seen) { save.seen = true; keep(); } } }); audio.play('tube'); helmBtn(); if (save.guide === 2) did('job'); guide(); audio.place(go.open ? SYSTEMS.indexOf(game.system) + 1 : MISSIONS.indexOf(go) + 3); }
function helmBtn() { $('bhelm').setAttribute('aria-pressed', game.helm); $('bhelm').title = `Auto helm ${game.helm ? 'on' : 'off'}`; }
function helm() { game.helm = !game.helm; save.helm = game.helm; keep(); helmBtn(); hud.warn(game.helm ? 'Auto helm on. Steer any time to take over' : 'Auto helm off'); }
// ---- walking the ship
let inside = false, wearing = '';
const captain = {
  seat: () => sit(), chart: () => chart(), enemies: () => summon(), say: (a, b) => { hud.say(a, b); audio.play('comms'); }, course: () => course(),
  rest() { const p = game.player; if (game.foes().some(f => f.pos.distanceTo(p.pos) < 1600)) return captain.say('You', 'Not with that noise outside.'); p.hull = Math.min(p.hullMax, p.hull + p.hullMax * 0.2); p.sh = p.sh.map(() => p.shMax); hud.warn('Rested. Hull and shields restored'); audio.play('ability'); },
  pear() { const p = game.player; for (const k in p.cd) p.cd[k] *= 0.4; p.novaCd = 0; hud.warn('A very good pear. Abilities recharged'); audio.play('ability'); },
  patch() { const p = game.player; p.hull = Math.min(p.hullMax, p.hull + p.hullMax * 0.15); hud.warn('Hull patched. +15%'); audio.play('ability'); },
  tune() { const k = POWERS.map(q => q[0]), i = (k.indexOf(game.player.focus) + 1) % k.length; game.setPower(k[i]); hud.warn(`Core tuned: ${POWERS[i][1].toLowerCase()}`); },
  fixed() { const p = game.player; p.hull = Math.min(p.hullMax, p.hull + p.hullMax * 0.06); p.sh = p.sh.map(v => Math.min(p.shMax, v + p.shMax * 0.12)); gain(3); hud.warn('Fixed. Hull +6%'); audio.play('ability'); },
  log() { ask('Captain\u2019s log', `<div class="sum"><div><b>${save.found.length}</b>discoveries of ${discoveries}</div><div><b>${save.seenSys.length}</b>systems visited</div><div><b>${save.done.length}</b>story battles won</div><div><b>${save.salvage + (game.free ? game.pay : 0)}</b>salvage</div></div><p>Rank: ${RANKS[rankOf(save.xp)][1]}. ${save.found.length ? 'Every discovery puts something new on the shelf behind you.' : 'The shelf is empty. Go and find something.'}</p>`, [['Close']]); },
  jobs() { ask('Contracts', save.jobs.length ? `<ul class="list">${save.jobs.map(j => `<li>${jobText(j)}${j.n > 1 ? ` (${j.have} of ${j.n})` : ''}</li>`).join('')}</ul>` : '<p>Nothing on the board. Dock at a station to pick up work.</p>', [['Close']]); },
};
// The deck is painted in the ship's own colours, so it is rebuilt only when the ship or its paint changes.
async function stand() {
  if (inside || mode !== 'play' || game.state !== 'play' || game.player.dead) return; const id = game.player.type, key = id + JSON.stringify(styleOf(id)); if (wearing !== key) { const ok = await busy('Opening the hatch', async () => { await rest(); deck.build(id, lib[id].root); await rest(); const t = r.getRenderTarget(); if (post) r.setRenderTarget(comp.renderTarget1); let d; try { d = r.compileAsync(deck.scene, deck.cam); } finally { r.setRenderTarget(t); } await Promise.race([d, new Promise(q => setTimeout(q, 6000))]); wearing = key; }); if (!ok || mode !== 'play' || game.state !== 'play') return; }
  did('walk'); inside = game.inside = audio.indoors = true; game.taken = 0; game.job = null; down.clear(); deck.enter(); $('hud').classList.add('inside'); $('walk').hidden = false; hud.over = null; audio.play('door'); hud.warn('You have left the chair. The crew has the ship'); if (!save.walked) { save.walked = true; keep(); setTimeout(() => inside && captain.say('Rhee, operations', touch ? 'Stick to walk, drag to look around. Tap the gold button to use things.' : 'W A S D to walk, drag or click to look, F to use things. Shift to hurry.'), 1600); }
}
function sit() { if (!inside) return; inside = game.inside = audio.indoors = false; if (document.pointerLockElement) document.exitPointerLock(); down.clear(); deck.fixing = null; hud.over = null; $('hud').classList.remove('inside'); $('walk').hidden = true; game.player.obj.visible = !game.player.dead; view.init = true; audio.play('door'); if (game.state === 'play') hud.warn('You have the helm'); }
const deckState = () => { const p = game.player, k = 1 / (game.free ? 3400 : 1900), c = Math.cos(p.yaw), n = Math.sin(p.yaw); return { name: p.def.name, place: game.system && game.free ? game.system.name : game.mission.name, col: styleOf(p.type).glow, hull: p.hull / p.hullMax, sh: p.sh.map(v => v / p.shMax), speed: p.speed, thr: p.throttle, target: p.target ? p.target.name || p.target.def.name : '', found: save.found.length, alert: game.foes().some(f => f.pos.distanceTo(p.pos) < 1300), dots: game.ships.filter(s => s !== p && !s.dead).map(s => { const x = (s.pos.x - p.pos.x) * k, z = (s.pos.z - p.pos.z) * k; return [x * n + z * c, -(x * c - z * n), s.side === 'foe']; }) }; };
const strafe = { x: 0, y: 0, turn: 0, look: 0, run: false };
function walking(dt) {
  const k = (...c) => c.some(q => down.has(q)) ? 1 : 0, dz = x => Math.abs(x) < 0.12 ? 0 : x; strafe.x = clampOne(k('KeyD') - k('KeyA') + dz(stick.x) + pad.x); strafe.y = clampOne(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - dz(stick.y) - pad.y); strafe.turn = k('ArrowLeft', 'KeyQ') - k('ArrowRight', 'KeyE') - pad.lx; strafe.look = -pad.ly; strafe.run = !!k('ShiftLeft', 'ShiftRight') || Math.hypot(stick.x, stick.y) > 0.96;
  const p = game.player; if (game.taken > p.hullMax * 0.06) { game.taken = 0; deck.fault(); } if (fx.shake > 0.3) deck.shake = Math.max(deck.shake, fx.shake * 0.7); deck.update(dt, strafe, deckState(), captain); if (!inside) return; p.obj.visible = false;
  deck.cam.aspect = W / H; deck.cam.fov = W < H ? 82 : 68; deck.cam.updateProjectionMatrix(); cam.clearViewOffset(); cam.fov = deck.cam.fov; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.quaternion.copy(p.obj.quaternion).multiply(deck.cam.quaternion); cam.position.copy(deck.cam.position).sub(ax.set(8, 1, 0)).applyQuaternion(p.obj.quaternion).add(p.pos); cam.updateMatrixWorld();
  hud.over = deck.near; hud.overK = deck.fixing ? Math.round(deck.fixT / deck.fixing.time * 100) : 0; const w = $('wroom'), t = deck.room; if (w.textContent !== t) w.textContent = t; const st = `Hull ${Math.ceil(p.hull / p.hullMax * 100)}%${p.target ? ` \u00b7 Fighting ${p.target.name || p.target.def.name}` : ''}${deck.faults.length ? ` \u00b7 ${deck.faults.length} to fix` : ''}`; if ($('wstat').textContent !== st) $('wstat').textContent = st;
}
const clampOne = v => Math.min(1, Math.max(-1, v));

// ---- calling in ships
const called = { kinds: { thorn: 2 }, friends: false }; const FOE_LIST = ['splinter', 'thorn', 'maul', 'brand', 'cantor', 'scythe', 'censer', 'flail', 'veil', 'magpie', 'rook', 'jackdaw', 'throne'], MAX_CALL = low ? 14 : 24;
function summon() {
  if (!game.free) return hud.warn('Only in open space'); if (warp.on) return; paused = true; const list = called.friends ? Object.keys(FLEET).filter(ownShip) : FOE_LIST, box = $('slist'), total = () => Object.values(called.kinds).reduce((a, b) => a + b, 0), cap = called.friends ? 4 : MAX_CALL; for (const k in called.kinds) if (!list.includes(k)) delete called.kinds[k];
  const show2 = () => { $('sgo').textContent = total() ? `Call in ${total()}` : 'Call in'; $('sgo').disabled = !total(); $('snote').textContent = called.friends ? 'Friends fly with you until you leave the system. Up to 4 at once.' : 'They arrive close by and come straight for you. Half the usual salvage.'; }; $('sfoe').setAttribute('aria-pressed', !called.friends); $('sfri').setAttribute('aria-pressed', called.friends);
  box.replaceChildren(...list.map(k => { const d = called.friends ? FLEET[k] : FOES[k], row = document.createElement('div'), img = new Image(), name = document.createElement('span'), less = document.createElement('button'), n = document.createElement('b'), more = document.createElement('button'), one = k === 'throne'; img.alt = ''; img.src = icons[k]?.src || ''; name.textContent = d.name; const sm = document.createElement('small'); sm.textContent = d.cls; name.append(sm); less.textContent = '\u2212'; more.textContent = '+'; less.setAttribute('aria-label', `Fewer ${d.name}`); more.setAttribute('aria-label', `More ${d.name}`); const upd = () => { n.textContent = called.kinds[k] || 0; row.className = called.kinds[k] ? 'on' : ''; show2(); }; less.onclick = () => { called.kinds[k] = Math.max(0, (called.kinds[k] || 0) - 1); if (!called.kinds[k]) delete called.kinds[k]; upd(); }; more.onclick = () => { if (total() < cap && !(one && called.kinds[k])) { called.kinds[k] = (called.kinds[k] || 0) + 1; audio.play('click'); } upd(); }; row.append(img, name, less, n, more); upd(); return row; })); show2(); if (!$('summon').open) { $('summon').showModal(); $('summon').focus(); }
}
const closeSummon = () => { $('summon').close(); paused = false; };
$('sfoe').onclick = () => { called.friends = false; called.kinds = { thorn: 2 }; summon(); }; $('sfri').onclick = () => { called.friends = true; called.kinds = {}; summon(); }; $('sclose').onclick = closeSummon; $('summon').addEventListener('cancel', e => { e.preventDefault(); closeSummon(); });
$('sclear').onclick = () => { closeSummon(); const n = game.dismiss(); hud.warn(n ? `${n} sent away` : 'Nobody to send away'); };
$('sgo').onclick = async () => {
  closeSummon(); const ids = Object.entries(called.kinds).flatMap(([k, n]) => Array(n).fill(k)), side = called.friends ? 'ally' : 'foe', now = game.ships.filter(s => s.called && !s.dead && s.side === side).length, room = (called.friends ? 4 : MAX_CALL) - now; if (room <= 0) return hud.warn(called.friends ? 'Four friends is plenty' : 'That is enough company. Send some away first'); const go = ids.slice(0, room), sys = game.system, want = [...go, ...(go.includes('throne') ? ['anchor'] : []), ...(go.includes('censer') ? ['splinter'] : [])];
  if (want.some(k => !lib[k])) { hud.warn('Signal sent'); try { await need(want); await warmUp([...new Set(want)]); } catch { return hud.warn('No answer. Check your connection'); } } if (mode !== 'play' || game.state !== 'play' || game.system !== sys || warp.on) return; game.call(go, side); audio.play('arrive'); hud.warn(side === 'foe' ? 'Here they come' : 'Friends arriving');
};
// ---- star chart and warp
let pickSys = null;
function chart() {
  if (!game.mission.open || warp.on) return; if (game.foes().some(f => f.pos.distanceTo(game.player.pos) < 1300)) return hud.warn('Too close to the enemy to warp'); paused = true; pickSys ||= SYSTEMS.find(q => save.jobs.some(j => j.sys === q.id) && q !== game.system) || SYSTEMS.find(q => !save.seenSys.includes(q.id)) || SYSTEMS[0]; drawChart(); if (!$('chart').open) $('chart').showModal(); $('chart').focus();
}
function drawChart() {
  const box = $('chart').querySelector('.map'), pos = SYSTEMS.map(q => q.xy), tall = innerWidth <= 640; const links = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [3, 6], [4, 6], [5, 7], [6, 7], [0, 8], [8, 1], [1, 9], [9, 5], [2, 10], [10, 4], [6, 11], [4, 11], [12, 0], [12, 10], [13, 9], [13, 5], [14, 10], [14, 4], [15, 13], [15, 7]], at = p => tall ? [7 + (100 - p[1]) * 0.86, 4 + p[0] * 0.89] : [p[0], 4 + p[1] * 0.89];
  box.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${links.map(([a, b]) => { const p = at(pos[a]), q = at(pos[b]); return `<line vector-effect="non-scaling-stroke" style="stroke-width:1.5px;stroke-dasharray:5 6" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`; }).join('')}</svg>`;
  for (const q of SYSTEMS) { const b = document.createElement('button'), p = at(q.xy), here = q === game.system; b.style.cssText = `left:${p[0]}%;top:${p[1]}%;--c:#${q.sky.sun.toString(16).padStart(6, '0')}`; b.className = here ? 'here' : ''; b.setAttribute('aria-pressed', q === pickSys); b.innerHTML = `<i></i>${q.name}<small>${here ? 'You are here' : save.jobs.some(j => j.sys === q.id) ? '<em>Contract</em>' : !save.seenSys.includes(q.id) ? 'Unvisited' : save.sys.includes(q.id) ? 'Secure' : q.danger > 3 ? 'Dangerous' : q.danger > 1 ? 'Contested' : 'Quiet'}</small>`; b.onclick = () => { pickSys = q; audio.play('click'); drawChart(); }; box.append(b); }
  const c = $('cinfo'); c.querySelector('b').textContent = pickSys.name; c.querySelector('p').textContent = pickSys.info + ' ' + save.jobs.filter(j => j.sys === pickSys.id).map(j => `Contract: ${jobText(j)}.`).join(' '); $('cgo').disabled = pickSys === game.system;
}
const closeChart = () => { $('chart').close(); paused = false; }; $('cclose').onclick = closeChart; $('chart').addEventListener('cancel', e => { e.preventDefault(); closeChart(); });
$('cgo').onclick = () => { if (!pickSys || !$('chart').open) return; closeChart(); jump(pickSys); };
// ---- the open world: arriving, docking, contracts, discoveries
function arrive() { const q = game.system; audio.place(SYSTEMS.indexOf(q) + 1); if (!q.deep) { save.lastSys = q.id; if (!save.seenSys.includes(q.id)) { save.seenSys.push(q.id); gain(15); } } keep(); }
function gain(xp) { const a = rankOf(save.xp); save.xp += xp; if (rankOf(save.xp) > a) { setTimeout(() => { audio.play('win'); hud.warn(`Promoted: ${RANKS[rankOf(save.xp)][1]}`); }, 1800); } keep(); }
const spare = n => Math.floor(Math.random() * n), jobText = j => ({ hunt: `Destroy ${j.n} ${FOES[j.foe]?.name}s in ${placeOf(j.sys).name}`, survey: `Scan or survey ${j.n} things in ${placeOf(j.sys).name}`, haul: `Carry ${j.cargo} to ${placeOf(j.sys).name}` })[j.t];
function makeOffers(key) { // three fresh contracts, kept until one is finished
  const lvl = rankOf(save.xp), ok = SYSTEMS.filter(q => q.danger <= lvl + 2), here = docked?.sys, any = () => ok[spare(ok.length)], out = [];
  for (const t of ['hunt', 'survey', 'haul']) { let q = any(); for (let i = 0; i < 9 && (q.id === here || (t === 'survey' && q.sky.bodies.length < 2)); i++) q = any(); const kinds = [...new Set(q.patrols.flatMap(g => g.filter(x => typeof x === 'string')))], foe = kinds[spare(kinds.length)], n = t === 'hunt' ? ({ splinter: 6, magpie: 5 }[foe] || (FOES[foe].hull > 1000 ? 2 : 3)) : t === 'survey' ? 2 + spare(2) : 1; out.push({ t, sys: q.id, foe, n, have: 0, cargo: CARGO[spare(CARGO.length)], pay: Math.round((60 + q.danger * 28 + (t === 'hunt' ? n * (FOES[foe].pay || 20) * 0.6 : t === 'survey' ? n * 18 : 20)) / 5) * 5, xp: 30 + q.danger * 12 }); }
  save.offers[key] = out; keep(); return out;
}
function progress(test, n = 1) { for (const j of [...save.jobs]) if (test(j)) { j.have = Math.min(j.n, j.have + n); if (j.have >= j.n) { save.jobs.splice(save.jobs.indexOf(j), 1); save.salvage += j.pay; gain(j.xp); audio.play('win'); hud.warn(`Contract complete. +${j.pay} salvage`); } } keep(); }
const tracker = () => save.jobs.map(j => `${jobText(j)}${j.n > 1 ? ` ${j.have}/${j.n}` : ''}`).join('\n');
game.hooks.kill = s => { did('fight'); gain(Math.max(2, Math.round((s.def.pay || 5) / 6))); progress(j => j.t === 'hunt' && j.sys === game.system.id && j.foe === s.type); };
game.hooks.found = j => {
  const sys = game.system, kind = j.s ? j.s.type : sys.sky.bodies[j.body].kind, name = j.s ? j.s.name || j.s.def.name : sys.worlds?.[j.body] || 'World', at = j.s ? j.s.pos : null, key = `${sys.id}:${j.s ? `${kind}${Math.round(at.x / 50)}` : `w${j.body}`}`, fresh = !save.found.includes(key), pay = kind === 'cache' ? 45 : fresh ? 25 : 5; save.salvage += pay; if (fresh) { save.found.push(key); gain(20); }
  hud.say(name, factFor(kind, key)); hud.warn(fresh ? `Discovery ${save.found.length} of ${discoveries}. +${pay} salvage` : `+${pay} salvage`); audio.play('ability'); progress(q => q.t === 'survey' && q.sys === sys.id);
};
function act() { if (inside) return deck.interact(captain); const n = game.interact(); if (!n) return; if (n.act === 'dock') dock(n.s); else if (n.act === 'race') { $('hud').classList.remove('warping'); game.startRace(n.s); } else if (n.act === 'chart') chart(); else if (n.act === 'enter') jump(SYSTEMS.find(q => q.id === n.s.link), true); else if (n.act === 'leave') jump(REACH, true); }
function dock(s) {
  const sys = game.system.id; bank(); progress(j => j.t === 'haul' && j.sys === sys); save.dock = [sys, s.type]; docked = { sys, type: s.type, name: s.name || s.def.name, pos: s.pos.toArray(), r: s.r }; undock = docked; save.at = sys; save.mission = 'voyage'; keep(); audio.play('comms'); did('dock'); hangar();
}
game.hooks.race = (name, t, medal) => { if (!save.race || typeof save.race !== 'object') save.race = {}; const old = save.race[name], best = !old || t < old, pay = [30, 60, 100][medal]; if (best) save.race[name] = Math.round(t * 10) / 10; save.salvage += pay; gain(12 + medal * 9); audio.play('win'); hud.warn(`${['Finished', 'Silver', 'Gold'][medal]}! ${t.toFixed(1)} s. +${pay} salvage`); hud.say(name, best && old ? `A new best. You beat ${old} seconds.` : medal === 2 ? 'Nobody has flown it better.' : `Your best is ${save.race[name]} seconds. Kick thrusters help on the straights.`); };
world.block = () => game.ships.filter(s => !s.dead && !s.isPlayer);
function recover() { const [sys, type] = save.dock, q = placeOf(sys), p = [...q.structures || [], ...q.places].find(x => x[0] === type) || ['station', [0, 0, 0]]; docked = { sys: q.id, type, name: p[2] || NEUTRAL[type]?.name || 'Dock', pos: p[1], r: 220 }; undock = docked; save.at = q.id; save.mission = 'voyage'; keep(); hangar(); }
function jump(q, fly) { if (!fly) did('warp'); const from = game.system.deep ? null : game.system; bank(); pickSys = null; save.at = q.id; keep(); game.warping = true; game.player.cruise = false; $('hud').classList.add('warping'); hud.warn(fly ? q.name : `Warping to ${q.name}`); warp.go({ quick: fly, load: async () => { const ids = castOf(q, save.ship); await world.prepare(q.sky); await need(ids); await warmUp(ids); if (mode !== 'play') return; game.travel(q, q.deep ? from : null); hud.begin(); arrive(); view.init = true; }, done: failed => { game.warping = false; $('hud').classList.remove('warping'); if (failed) save.at = game.system.id; hud.warn(failed ? 'Warp failed. Check your connection' : q.name); } }); }
function ended(win, why) {
  if (mode !== 'play' || game.state === 'play') return; if (win) audio.play('comms'); const pay = Math.round(game.pay * (win ? 1.5 : 0.6)), id = game.mission.id; if (win) gain(80); if (game.free) docked = null; save.salvage += pay; if (win && !save.done.includes(id)) save.done.push(id); const i = MISSIONS.findIndex(m => m.id === id), nx = win && MISSIONS[i + 1]; game.pay = 0; keep();
  const h = game.mission.open ? 'Ship lost' : game.mission.endless ? `You held ${Math.max(0, game.wave - 1)} waves` : win ? (id === 'throne' ? 'The star is free' : 'Mission won') : 'Mission lost';
  ask(h, `${why ? `<p>${why}</p>` : ''}<div class="sum"><div><b>${game.kills}</b>ships destroyed</div><div><b>${Math.round(game.dealt).toLocaleString()}</b>damage dealt</div><div><b>+${pay}</b>salvage</div></div><p>Spend salvage on ships and refits at any dock.</p>`, game.free ? [['Tow me to the last dock', recover]] : [['Continue', () => { save.mission = 'voyage'; keep(); if (fromDock) recover(); else hangar(); }], [win ? 'Play again' : 'Try again', launch]]);
}
function ask(title, html, btns, cls = '') { const d = $('dlg'); paused = true; d.className = cls; d.querySelector('h2').textContent = title; d.querySelector('.body').innerHTML = html; d.querySelector('.row').replaceChildren(...btns.map(([t, f]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { d.close(); paused = false; f?.(); }; return b; })); if (!d.open) d.showModal(); d.scrollTop = 0; }
$('dlg').addEventListener('cancel', e => { e.preventDefault(); if (game.state === 'play') { $('dlg').close(); paused = false; } });
const PAD = [['Left stick', 'Steer'], ['Triggers', 'Throttle'], ['Right stick', 'Look around'], ['A', 'Nova torpedo'], ['X Y B, d-pad', 'Abilities'], ['RB / LB', 'Next target / use the prompt, set course or shift power'], ['Stick click', 'Auto helm / cruise'], ['View', 'Star chart']];
const KEYS = [['L', 'Leave the captain\u2019s chair and walk your ship. L again to sit'], ['K', 'Call in enemies or friends'], ['F', 'Dock, scan, enter or leave: whatever the prompt says'], ['N', 'Set course for the next place. Auto helm flies there'], ['T', 'Auto helm on or off. Steering always takes over'], ['J', 'Star chart and warp'], ['W A S D', 'Steer'], ['Q / E', 'Slow down / speed up'], ['R', 'Cruise speed, guns offline'], ['Tab', 'Next target, or click a ship'], ['Space', 'Fire a Nova torpedo ahead'], ['1 to 7', 'Abilities'], ['Z X C V B', 'Send power to weapons, shields, engines, systems, or balance it'], ['Y', 'Autofire on or off (hold left Ctrl to fire by hand)'], ['G', 'Camera: follow the target or the ship'], ['Drag / wheel', 'Look around / zoom']];
const TOUCH = [['Walk ship', 'Leave the captain\u2019s chair and explore'], ['Call ships', 'Bring in enemies or friends'], ['Gold button', 'Dock, scan, enter or leave'], ['Course', 'Fly to the next place'], ['Stick', 'Steer'], ['Slider', 'Throttle'], ['Drag the sky', 'Look around'], ['Tap a ship', 'Target it'], ['Nova', 'Torpedo at whatever is ahead'], ['Power list', 'Send power where you need it']];
function help() {
  const jobs = game.free ? save.jobs.map(j => `<li>${jobText(j)}${j.n > 1 ? ` (${j.have} of ${j.n})` : ''}</li>`).join('') : '';
  ask('Paused', jobs ? `<ul class="list">${jobs}</ul>` : '', [['Resume'], inside ? ['Back to the chair', sit] : ['Walk the ship', stand], ...(game.free ? [['Call in ships', summon], ['Star chart', chart]] : []), ['Settings', prefs], ['How to play', manual], ...(game.free ? [['Return to last dock', recover], ['Title screen', () => { docked = null; undock = null; if (game.system.deep) save.at = 'reach'; hangar(); }]] : [['Restart', launch], ['Leave the battle', () => { save.mission = 'voyage'; keep(); if (fromDock) recover(); else hangar(); }]])], 'menu');
}
function manual() { ask('How to play', `<p>Go anywhere. Dock at stations for contracts, ships and refits. Point at a world to survey it. Lances fire by themselves, and auto helm fights for you until you steer.</p><p>In a fight, turn side-on so every lance bears, wear down one shield facing, then put a Nova through the gap. Turn a fresh shield towards the enemy when yours runs low.</p><div class="keys">${({ touch: TOUCH, pad: PAD, keys: KEYS }[scheme]).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>`, [['Back', mode === 'play' ? help : null]], 'wide'); }

// ---- settings and first steps
const settled = () => { audio.levels(set.music, set.fx); hud.show = set.numbers; deck.still = !set.shake || calm; guide(); };
function prefs() {
  if (warp.on) return; paused = true; openPrefs({ save, keep, levels: LEVELS, tier: gfx.tier, flying: mode === 'play', changed: settled, leave() { leaving = true; location.reload(); }, regfx(k) { bank(); save.gfx = k; keep(); learn(2); $('prefs').close(); $('busy').hidden = false; $('busy').querySelector('p').textContent = 'Changing graphics'; setTimeout(() => location.reload(), 500); } });
}
const closePrefs = () => { $('prefs').close(); paused = false; }; $('pdone').onclick = closePrefs; $('prefs').addEventListener('cancel', e => { e.preventDefault(); closePrefs(); });
// The guide sits with the objective in flight and under the title at a dock. Steps can be done in any order.
function guide() { const g = $('guide'), dock = mode === 'menu', home = dock ? $('hangar').querySelector('header') : $('objective'); if (g.parentNode !== home) home.append(g); drawGuide(dock ? (docked && save.guide === 2 ? 2 : 99) : game.free ? save.guide : 99, scheme); }
function did(id) {
  const i = STEPS.findIndex(q => q.id === id); if (save.guide >= STEPS.length || i < save.guide || (save.did >> i) & 1) return; save.did |= 1 << i; const was = save.guide; while (save.guide < STEPS.length && (save.did >> save.guide) & 1) save.guide++; keep(); if (save.guide === was) return; guide(); audio.play('ability');
  if (save.guide >= STEPS.length) { save.salvage += 100; keep(); setTimeout(() => hud.warn('First steps done. +100 salvage'), 2600); }
}
$('gskip').onclick = () => { save.guide = 99; keep(); guide(); };

// ---- input ------------------------------------------------------------------------------------------
const down = new Set(), view = { yaw: 0, pitch: 0.26, zoom: 1, idle: 9, lock: true }, stick = { x: 0, y: 0 };
const playing = () => mode === 'play' && !paused && game.state === 'play' && !warp.on;
const lockCam = () => { view.lock = !view.lock; view.yaw = 0; view.pitch = 0.26; $('bcam').classList.toggle('off', !view.lock); $('bcam').title = view.lock ? 'Camera follows the target' : 'Camera follows the ship'; hud.warn($('bcam').title); };
addEventListener('keydown', e => {
  if (inside && mode === 'play' && !paused) { controls('keys'); if (e.metaKey || e.ctrlKey) return; const c = e.code; if (c === 'Escape' || c === 'KeyP' || c === 'KeyH') { e.preventDefault(); return c === 'KeyH' ? manual() : help(); } if (/^(Tab|Space|Arrow)/.test(c)) e.preventDefault(); down.add(c); if (e.repeat) return; if (c === 'KeyF' || c === 'Space') act(); else if (c === 'KeyL') sit(); else if (c === 'KeyJ') chart(); else if (c === 'KeyK') summon(); else if (c === 'KeyM') sound(); return; }
  if (e.code === 'Escape' && playing()) { e.preventDefault(); return help(); } controls('keys'); if (!playing()) return; if (e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft' && !/Key[WASDQE]/.test(e.code))) return;
  if (/^(Tab|Space|Arrow|ControlLeft|Key[WASDQE])/.test(e.code)) e.preventDefault(); down.add(e.code); if (e.repeat) return;
  const c = e.code; if (c === 'Tab') game.cycle(e.shiftKey ? -1 : 1); else if (c === 'Space') game.playerNova(); else if (/^Digit[1-7]$/.test(c)) game.use(+c[5] - 1); else if (c === 'KeyF') act(); else if (c === 'KeyN') course(); else if (c === 'KeyY') { game.auto = !game.auto; hud.warn(game.auto ? 'Autofire on' : 'Autofire off'); } else if (c === 'KeyG') lockCam(); else if (c === 'KeyT') helm(); else if (c === 'KeyL') stand(); else if (c === 'KeyK') summon(); else if (c === 'KeyJ') chart(); else if (c === 'KeyM') sound(); else if (c === 'KeyR') cruise(); else if (c === 'KeyP') help(); else if (c === 'KeyH') manual();
  const p = POWERS.find(q => 'Key' + q[2] === c); if (p) game.setPower(p[0]);
});
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); stick.x = stick.y = 0; if (playing() && !window.__test) help(); });
function course() { if (!game.free) return; const n = game.course(); hud.warn(n ? `Course: ${n.name || n.def.name}` : 'Course cleared'); audio.play('click'); }
function cruise() { const p = game.player; p.cruise = !p.cruise; if (p.cruise) p.throttle = 1; hud.warn(p.cruise ? 'Cruise speed' : 'Combat speed'); }
function sound() { const off = audio.mute(), b = $('bmute'); b.classList.toggle('off', off); b.title = off ? 'Sound off' : 'Sound on'; b.setAttribute('aria-label', b.title); hud.warn(b.title); }
$('bpause').onclick = help; $('bset').onclick = $('bprefs').onclick = prefs; document.addEventListener('visibilitychange', () => audio.sleep(document.hidden)); addEventListener('pointerdown', e => { if (!e.target.closest?.('#power')) $('power').classList.remove('open'); }); $('bmute').onclick = sound; $('bcam').onclick = lockCam; $('bcruise').onclick = cruise; $('bnext').onclick = () => game.cycle(); $('bhelm').onclick = helm; $('bwarp').onclick = chart; $('launch').onclick = press; $('bpaint').onclick = () => { audio.start(); studio.show(pick); }; $('bedit').onclick = () => { audio.start(); studio.show(pick, mineOf(pick).d); }; $('bcourse').onclick = course; $('bwalk').onclick = stand; $('bfoes').onclick = summon; $('wsit').onclick = sit; $('prompt').onclick = act;
const tip = () => set.look * (set.invert ? -1 : 1), cv = $('view'), pts = new Map(); let pinch = 0, moved = 0;
cv.addEventListener('pointerdown', e => { controls(e.pointerType === 'touch' ? 'touch' : 'keys'); try { cv.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom = Math.min(3, Math.max(0.55, view.zoom * pinch / d)); pinch = d; return; } if (inside) { deck.yaw -= dx * 0.0052 * set.look; deck.pitch = Math.min(1.2, Math.max(-1.2, deck.pitch - dy * 0.0045 * tip())); return; } view.yaw -= dx * 0.006 * set.look; view.pitch = Math.min(1.3, Math.max(-0.9, view.pitch + dy * 0.005 * tip())); view.idle = 0; });
const up = e => { if (pts.delete(e.pointerId) && moved < 8 && playing() && e.type === 'pointerup') { let best = null, bd = 60; const v = new THREE.Vector3(); for (const s of game.foes()) { v.copy(s.pos).project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x * 0.5 + 0.5) * W - e.clientX, (-v.y * 0.5 + 0.5) * H - e.clientY); if (d < bd) { bd = d; best = s; } } if (best) { game.player.target = best; audio.play('click'); } } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// On a computer, a click locks the mouse for looking around the ship. Esc or sitting down lets it go.
cv.addEventListener('click', e => { if (inside && e.pointerType === 'mouse' && moved < 8 && !document.pointerLockElement) { try { cv.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging still works */ } } });
addEventListener('mousemove', e => { if (!inside || document.pointerLockElement !== cv || paused) return; deck.yaw -= e.movementX * 0.0023 * set.look; deck.pitch = Math.min(1.2, Math.max(-1.2, deck.pitch - e.movementY * 0.0021 * tip())); });
cv.addEventListener('wheel', e => { e.preventDefault(); view.zoom = Math.min(3, Math.max(0.55, view.zoom * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
{ const s = $('stick'), k = s.firstElementChild, mv = e => { const b = s.getBoundingClientRect(); let x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; k.style.transform = `translate(${stick.x * 42}px,${stick.y * 42}px)`; }, end = () => { stick.x = stick.y = 0; k.style.transform = ''; }; let on = false; s.addEventListener('pointerdown', e => { on = true; s.setPointerCapture(e.pointerId); mv(e); }); s.addEventListener('pointermove', e => on && mv(e)); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { on = false; end(); }); }
{ const s = $('throttle'), mv = e => { const b = s.getBoundingClientRect(), k = 1 - (e.clientY - b.top) / b.height; game.player.throttle = k < 0.06 ? 0 : k > 0.94 ? 1 : k; game.player.cruise = false; game.player.handsThr = 9; }; let on = false; s.addEventListener('pointerdown', e => { on = true; s.setPointerCapture(e.pointerId); mv(e); }); s.addEventListener('pointermove', e => on && mv(e)); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => on = false); }
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') controls('touch'); }, true);
// Up and down (or left and right) move through a menu, A presses, and left and right nudge a slider.
function padMenu(box, H) {
  const all = [...box.querySelectorAll('button:not(:disabled),input')].filter(q => q.offsetParent), now = all.indexOf(document.activeElement), go = q => { q?.focus({ focusVisible: true }); q?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
  if (now < 0) { if (H[0] || H[12] || H[13] || H[14] || H[15]) go(box === $('hangar') ? $('launch').disabled ? all[0] : $('launch') : box.querySelector('.row button:not(:disabled), #cgo:not(:disabled)') || all[0]); return; } const q = all[now], slide = q.type === 'range' && (H[14] || H[15]);
  if (slide) { q.value = +q.value + (H[15] ? 0.1 : -0.1); q.dispatchEvent(new Event('input')); } else if (H[12] || H[14]) go(all[(now + all.length - 1) % all.length]); else if (H[13] || H[15]) go(all[(now + 1) % all.length]); else if (H[0]) q.click();
}
const was = []; const pad = { x: 0, y: 0, thr: 0, lx: 0, ly: 0 };
function gamepad(dt) {
  pad.x = pad.y = pad.thr = pad.lx = pad.ly = 0; let g; try { g = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected && q.buttons.length > 11); } catch { return; } if (!g) return; const dead = x => Math.abs(x || 0) < 0.18 ? 0 : x, hit = i => { const d = g.buttons[i]?.pressed, h = d && !was[i]; was[i] = d; return h; };
  const ax = g.axes.map(dead); if (ax.some(Boolean) || g.buttons.some(b => b.pressed)) controls('pad'); if (scheme !== 'pad') { g.buttons.forEach((b, i) => was[i] = b.pressed); return; }
  const H = g.buttons.map((_, i) => hit(i)); const box = document.querySelector('dialog[open]') || (mode === 'menu' && (studio.open ? $('studio') : $('hangar')));
  if (box) { if (H[1]) { if (box === $('chart')) closeChart(); else if (box === $('summon')) closeSummon(); else if (box === $('prefs')) closePrefs(); else if (box === $('studio')) studio.close(); else if (box === $('dlg') && game.state === 'play') { box.close(); paused = false; } } else if (H[9] && box === $('hangar')) press(); else padMenu(box, H); return; }
  pad.x = ax[0]; pad.y = ax[1]; pad.thr = (g.buttons[7]?.value || 0) - (g.buttons[6]?.value || 0); if (inside && !paused) { pad.lx = (ax[2] || 0) * set.look; pad.ly = (ax[3] || 0) * tip(); if (H[0] || H[2]) act(); if (H[1]) sit(); if (H[8]) chart(); if (H[9]) help(); return; } if (ax[2] || ax[3]) { view.yaw -= ax[2] * dt * 2.4 * set.look; view.pitch = Math.min(1.3, Math.max(-0.9, view.pitch + ax[3] * dt * 1.6 * tip())); view.idle = 0; }
  if (!playing()) return; if (H[0]) game.playerNova(); [2, 3, 1, 12, 15, 13, 14].forEach((b, i) => H[b] && game.use(i)); if (H[5]) game.cycle(); if (H[4] && game.near) act(); else if (H[4] && game.free && !game.foes().some(f => f.pos.distanceTo(game.player.pos) < 2000)) course(); else if (H[4]) { const k = POWERS.map(p => p[0]); game.setPower(k[(k.indexOf(game.player.focus) + 1) % 5]); } if (H[10]) cruise(); if (H[11]) helm(); if (H[8]) chart(); if (H[9]) help();
}
function control(dt) {
  if (inside) { game.input.yaw = game.input.pitch = 0; game.input.fire = false; return; }
  const k = (...c) => c.some(q => down.has(q)) ? 1 : 0, I = game.input, dz = x => Math.abs(x) < 0.12 ? 0 : x; I.yaw = k('KeyA', 'ArrowLeft') - k('KeyD', 'ArrowRight') - dz(stick.x) - pad.x; I.pitch = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - dz(stick.y) - pad.y; I.fire = !!k('ControlLeft'); if ((I.yaw || I.pitch) && save.guide === 0 && game.free) did('steer');
  const t = k('KeyE') - k('KeyQ') + (Math.abs(pad.thr) > 0.1 ? pad.thr : 0); if (t) { game.player.handsThr = 9; game.player.throttle = Math.min(1, Math.max(0, game.player.throttle + t * dt * 0.8)); if (t < 0) game.player.cruise = false; }
}

// ---- camera -----------------------------------------------------------------------------------------
const cp = new THREE.Vector3(), cl = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3(), ax = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let cy = 0;
const spinTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function camera(dt) {
  if (mode === 'menu') { const R = show?.userData.R || 60, t = performance.now() * 0.00012, tall = W <= 980; if (show) { show.rotation.y = -0.65 + t + view.yaw; show.position.set(0, 0, 0); } const d = R * (tall ? 3.4 : 2.3 * Math.max(1, 1.78 / (W / H))) * view.zoom; cam.position.set(0, d * (0.1 + view.pitch), d); look.set(studio.open && !tall ? d * 0.2 : 0, tall ? -R * 0.82 : -R * 0.06, 0); cam.position.x = look.x; cam.lookAt(look); return; }
  if (inside) return walking(dt);
  const p = game.player, t = p.target, jumping = warp.on && warp.on.phase !== 'exit'; if (jumping) { view.idle = 9; view.yaw *= 0.9; view.pitch += (0.2 - view.pitch) * 0.1; } if (warp.on?.phase === 'leap') { cam.lookAt(cl.lerp(ax.copy(p.pos), Math.min(1, dt * 3))); cam.fov += (78 - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); return; } if (warp.on?.phase === 'tube' && warp.on.t < 0.1) view.init = true; view.idle += dt; const lock = !jumping && view.lock && t && !p.cruise && !p.dead && t.pos.distanceTo(p.pos) < 2200;
  if (view.idle > 4 && !pts.size) { view.yaw *= 1 - Math.min(1, dt * 1.2); view.pitch += (0.26 - view.pitch) * Math.min(1, dt * 1.2); }
  let h = p.yaw; if (lock) h = Math.atan2(-(t.pos.z - p.pos.z), t.pos.x - p.pos.x); if (view.init) { cy = h; } cy = spinTo(cy, h, Math.min(1, dt * (lock ? 2 : 3)));
  const L = p.ext.length() * 2.35 + 58, d = L * view.zoom * (p.cruise ? 1.25 : 1), a = cy + view.yaw, el = view.pitch + (lock ? THREE.MathUtils.clamp((p.pos.y - t.pos.y) / Math.max(200, p.pos.distanceTo(t.pos)) * 0.8, -0.5, 0.5) : -p.pitch * 0.6), c = Math.cos(el);
  want.set(-Math.cos(a) * c, Math.sin(el), Math.sin(a) * c).multiplyScalar(d).add(p.pos); look.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(L * 0.9).add(p.pos); look.y += L * 0.1;
  if (lock && view.idle > 1) look.lerp(ax.subVectors(t.pos, p.pos).clampLength(0, L * 1.6).add(p.pos), 0.35);
  if (view.init) { cp.copy(want); cl.copy(look); view.init = false; } cp.lerp(want, Math.min(1, dt * 7)); cl.lerp(look, Math.min(1, dt * 8));
  // Slide the camera around anything big instead of through it.
  const clear = (q, rad) => { ax.subVectors(cp, q); const n = ax.length(); if (n < rad) cp.copy(q).addScaledVector(ax.divideScalar(n || 1), rad); };
  if (!warp.hidden) for (const s of game.ships) if (!s.isPlayer && !s.dead && !['gate', 'anomaly', 'hoop', 'race', 'loom', 'armillary'].includes(s.type)) clear(s.pos, s.r + (s.def.style === 'static' ? 26 : 14)); for (const q of world.rocks) if (q.r > 12) clear(q.p, q.r * 1.3 + 8);
  cam.position.copy(cp); cam.up.copy(Y); cam.lookAt(cl);
  if (!calm && set.shake && fx.shake > 0) { const s = fx.shake * fx.shake * 5; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.rotation.z += (Math.random() - 0.5) * fx.shake * 0.012; }
  const f = (W < H ? 68 : 52) + (warp.hidden ? 22 : Math.min(18, Math.max(0, p.speed - 130) * 0.06)); if (Math.abs(cam.fov - f) > 0.05) { cam.fov += (f - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
}

// Where each pressure front is on screen, how wide, and how hard it bends the light.
function bend() { grade.uniforms.wn.value = calm ? 0 : fx.waves.length; const l = grade.uniforms.wv.value, h = Math.tan(cam.fov * Math.PI / 360); for (let i = 0; i < 4; i++) { const q = fx.waves[i], o = l[i]; o.w = 0; if (!q || calm) continue; want.copy(q.p).applyMatrix4(cam.matrixWorldInverse); const z = -want.z; if (z < 20) continue; const a = 1 - q.life / q.max; ax.copy(q.p).project(cam); o.set(ax.x * 0.5 + 0.5, ax.y * 0.5 + 0.5, q.size * (1 - Math.pow(1 - a, 2.4)) / (z * h * 2), (1 - a) * (1 - a) * Math.min(0.05, q.size / (z * h * 2) * 0.13) * q.k); } }
function draw() {
  const out = !inside || deck.outside; if (inside) { inPass.scene = deck.scene; inPass.clear = !out; } outPass.enabled = out; inPass.enabled = inside;
  if (post) { comp.render(); return; } if (inside) { r.autoClear = false; r.clear(); if (out) { r.render(scene, cam); r.clearDepth(); } r.render(deck.scene, deck.cam); r.autoClear = true; } else r.render(scene, cam); const f = Math.min(1, warp.flash * warp.flash).toFixed(2); if (draw.f !== f) { draw.f = f; $('flash').style.opacity = f; } }
// Watch real frame times. Step down resolution first, then effects, until play is smooth. A device that needed it starts lighter next time.
let span = 0, count = 0;
function watch(raw) {
  if (raw > 1.5 || !document.hasFocus() || window.__test) { span = count = 0; return; } if (raw > 0.25 && (watch.lag = (watch.lag || 0) + 1) < 5) { span = count = 0; return; } if (raw < 0.12) watch.lag = 0;   // one long frame is a hiccup, not a slow device
  span += raw; count++; if (span < 1.6) return; const fps = count / span; span = count = 0; if (fps > 34) return;
  if (quality > 0.55) { quality = Math.max(0.5, quality * (fps < 18 ? 0.65 : 0.82)); size(); } else if (r.shadowMap.autoUpdate && !low) { r.shadowMap.autoUpdate = false; world.sun.shadow.intensity = 0;   // turning shadows off outright would rebuild every material and stall
    if (G.auto) learn(Math.max(0, gfx.tier - 1)); } else if (post && fps < 24 && !watch.busy) { watch.busy = true; if (G.auto) learn(0); r.compileAsync(scene, cam).then(() => { post = false; size(); }); }
}
// ---- loop --------------------------------------------------------------------------------------------
let last = performance.now(), slow = 0, fast = 0, dusk = 0;
function cloak() { const p = game.player, g = p.fx.ghost > 0; if (p._g === g) return; p._g = g; p.obj.children[0].traverse(o => { if (o.isSprite) o.visible = !g; if (!o.isMesh) return; if (g) { o._m = o.material; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.16; o.castShadow = false; } else if (o._m) { o.material.dispose(); o.material = o._m; o.castShadow = true; } }); }
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; if (hold || document.hidden) return; const dt = Math.min(0.05, Math.max(0.001, raw)); clock.value += dt; gamepad(dt); { const t = clock.value; for (const k in navMats) { const m = navMats[k]; if (k.endsWith('nav')) m.opacity = 0.35 + 0.65 * (Math.sin(t * 3.4) > 0); else if (k.endsWith('strobe')) m.opacity = t % 1.3 < 0.07 || (t % 1.3 > 0.16 && t % 1.3 < 0.22) ? 1 : 0.06; } }
  if (mode === 'play' && !paused) { control(dt); if (!window.__test && (!warp.on || warp.on.phase === 'charge' || warp.on.phase === 'exit')) { const span = Math.min(0.15, Math.max(0.001, raw)), n = Math.ceil(span / 0.05); for (let i = 0; i < n && game.state !== 'menu'; i++) game.tick(span / n); } if (warp.on || warp.blur || warp.flash) { warp.update(dt, game.player, fx, cam); for (const s of game.ships) if (!s.isPlayer) s.obj.visible = !warp.hidden; if (world.rockMesh) world.rockMesh.visible = !warp.hidden; world.far.visible = world.stars.visible = world.dust.visible = !warp.hidden; } cloak(); audio.engine(!game.player.dead, game.player.throttle * (game.player.cruise ? 1.5 : 1)); audio.pace += ((game.player.speed > 60 ? 1 : 0) - audio.pace) * dt * 0.4; audio.heat += ((game.foes().some(f => f.pos.distanceTo(game.player.pos) < 1400) ? 1 : 0) - audio.heat) * dt * 0.5; }
  if (!paused) fx.update(dt, cam); camera(paused ? 0.0001 : dt); world.update(cam, mode === 'play' ? game.player.pos : cam.up.clone().set(0, 0, 0), dt); grade.uniforms.k.value = calm ? 0 : warp.blur; grade.uniforms.f.value = Math.min(1, warp.flash * warp.flash) * (calm ? 0.4 : 1); grade.uniforms.t.value = clock.value % 10; { const k = mode === 'play' && game.player?.fx.total > 0 ? Math.min(1, game.player.fx.total * 1.5) : 0; dusk += (k - dusk) * Math.min(1, dt * 4); r.toneMappingExposure = 1.05 * (1 - 0.62 * dusk); } if (post) bend(); if (mode === 'play') { cam.updateMatrixWorld(); hud.frame(paused ? 0 : dt, cam, W, H); if (hud.k % 6 === 0) { hud.world(game.free && !inside ? tracker() : ''); $('prompt').hidden = inside ? !hud.over : !game.near && !game.job; } } draw();
  watch(raw);
}
(async () => {
  try {
    const bar = p => { $('loadbar').style.width = p + '%'; }; bar(8); hud = new HUD(game, icons); size(); await rest();
    for (const id of [...Object.keys(FLEET), ...Object.keys(FOES), ...Object.keys(NEUTRAL)]) { const im = icons[id] = new Image(); im.src = snaps[id]?.i || (FLEET[id]?.mine ? '' : `assets/ui/icon-${id}.webp`); }
    const sky = backSky(); await loadSheets(r); bar(20); await Promise.all([world.prepare(sky).then(() => bar(45)), need([save.ship])]); bar(65); $('loadmsg').textContent = 'Lighting the stars'; await rest(); world.set(sky, 3, 0); await rest(); await warmUp([save.ship]); bar(95); await rest(); hangar(); settled();
    requestAnimationFrame(t => { last = t; frame(t); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700); window.__ready = true; setTimeout(started, 2500); setTimeout(retake, 3500); }); window.__heliopause = { deck, stand, sit, summon, walking, inside: () => inside, studio, newShip, snap, snaps, yard, styles, prefs, help, manual, did, guide, audio, set, hud, act, dock, course, recover, menu, press, pickShip, REACH, THREE, render: () => draw(), need, info: () => ({ tier: gfx.tier, quality, post, calls: r.info.render.calls, tris: r.info.render.triangles, programs: r.info.programs.length }), warp, jump, SYSTEMS, lib, cam, game, fx, view, world, launch, save, hangar }; }
  catch (e) { console.error(e); $('loadmsg').textContent = location.protocol === 'file:' ? 'Open this through a web server, not as a file. See the README.' : 'The ships did not load. Reload the page to try again.'; }
})();
