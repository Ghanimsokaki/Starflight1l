import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FLEET, FOES, NEUTRAL, MISSIONS, UPGRADES, upCost, DIFFS, SIGNATURES } from './data.js';
import { foeModel, plating, clock } from './foes.js';
import { FX } from './fx.js'; import { World } from './world.js'; import { Game } from './sim.js'; import { HUD, POWERS } from './hud.js'; import { audio } from './audio.js';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- saved progress ---------------------------------------------------------------------------
const save = { ship: 'antisolar', diff: 'captain', mission: 'relay', done: [], salvage: 0, up: { guns: 0, shields: 0, hull: 0, engines: 0, crew: 0 }, best: 0 };
try { const s = JSON.parse(localStorage.getItem('heliopause') || '{}'); Object.assign(save, s, { up: { ...save.up, ...s.up } }); } catch { /* storage unavailable: play without saving */ }
if (!FLEET[save.ship]) save.ship = 'antisolar'; if (!DIFFS[save.diff]) save.diff = 'captain'; if (!MISSIONS.some(m => m.id === save.mission)) save.mission = 'relay';
const keep = () => { try { localStorage.setItem('heliopause', JSON.stringify(save)); } catch { /* as above */ } };

// ---- renderer ----------------------------------------------------------------------------------
let r; try { r = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('loadmsg').textContent = 'This game needs WebGL 2, which this browser has switched off.'; throw e; }
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, 1, 9000); let quality = Math.min(devicePixelRatio, matchMedia('(pointer:coarse)').matches ? 1.25 : 1.75);
const comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.55, 0.55, 0.92); comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new OutputPass());
const fx = new FX(scene), world = new World(scene, r); let W = 1, H = 1;
function size() { W = innerWidth; H = innerHeight; r.setPixelRatio(quality); r.setSize(W, H, false); comp.setPixelRatio(quality); comp.setSize(W, H); bloom.resolution.set(W / 2, H / 2); cam.aspect = W / H; cam.fov = W < H ? 68 : 52; if (W < H) cam.setViewOffset(W, H, 0, H * 0.06, W, H); else if (H < 480) cam.setViewOffset(W, H, 0, H * 0.1, W, H); else cam.clearViewOffset(); cam.updateProjectionMatrix(); fx.pmat.uniforms.uH.value = H * quality * 0.9; } addEventListener('resize', size);

// ---- models ------------------------------------------------------------------------------------
const lib = {}, icons = {}, thumbs = {};
function prep(obj, fleet) {
  const root = new THREE.Group(), box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), e = box.getSize(new THREE.Vector3()).multiplyScalar(0.5); obj.position.sub(c); root.add(obj); obj.updateMatrixWorld(true);
  const drives = []; obj.traverse(o => { if (!o.isMesh) return; const hot = /drive|ember/i.test(o.material.name + o.name); if (!fleet || !hot) return; const p = o.geometry.attributes.position, b = {}, v = new THREE.Vector3(); let mn = 1e9; for (let i = 0; i < p.count; i++) mn = Math.min(mn, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).x); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.x < mn + 5) (b[Math.abs(v.z) < 6 ? 0 : Math.sign(v.z)] ||= new THREE.Box3()).expandByPoint(v); } for (const k in b) drives.push(b[k].getCenter(new THREE.Vector3())); });
  if (!drives.length) drives.push(new THREE.Vector3(-e.x * 0.95, 0, 0)); return { root, ext: e, drives };
}
const model = id => { const m = lib[id]; return { obj: m.root.clone(), ext: m.ext.clone(), drives: m.drives }; };
async function loadAll() {
  const L = new GLTFLoader(); L.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'plain-textures' }; }); let n = 0; const ids = Object.keys(FLEET);
  await Promise.all(ids.map(async id => {
    const g = (await L.loadAsync(`assets/ships/${FLEET[id].file}.glb`)).scene, skin = plating();
    g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; m.envMapIntensity = 1; if (m.name === 'AS_Hull') o.material = skin; else if (m.name === 'AS_Radiator') { m.emissiveIntensity = Math.min(m.emissiveIntensity, 0.6); } else if (m.emissiveIntensity > 3.2) m.emissiveIntensity = 3.2; if (m.name === 'Hull') { m.roughness = 0.5; m.color.set(0xdfe6f2); } });
    lib[id] = prep(g, true); $('loadbar').style.width = ++n / ids.length * 80 + '%';
  }));
  for (const id of [...Object.keys(FOES), ...Object.keys(NEUTRAL)]) lib[id] = prep(foeModel(id), false);
}
// Render each ship once from above (status dials) and once at an angle (ship picker).
function portraits() {
  const s = new THREE.Scene(); s.environment = world.env.texture; s.environmentIntensity = 2; const d = new THREE.DirectionalLight(0xffffff, 4); d.position.set(2, 5, 3); s.add(d); const c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000); r.setPixelRatio(1); r.setClearColor(0, 0);
  for (const id in lib) { const m = model(id); s.add(m.obj); const R = Math.max(m.ext.x, m.ext.z) * 1.04;
    const shot = (w, h, dir, k) => { r.setSize(w, h, false); c.left = -R * k * w / h; c.right = R * k * w / h; c.top = R * k; c.bottom = -R * k; c.updateProjectionMatrix(); c.position.set(...dir).multiplyScalar(900); c.up.set(0, 1, 0); if (!dir[0]) c.up.set(0, 0, -1); c.lookAt(0, 0, 0); r.render(s, c); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(r.domElement, 0, 0); return cv; };
    icons[id] = shot(200, 200, [0, 1, 0], 1); if (FLEET[id]) thumbs[id] = shot(240, 116, [0.75, 0.42, 0.7], 0.55).toDataURL(); s.remove(m.obj); }
}

// ---- game wiring ---------------------------------------------------------------------------------
let hud, game, show = null, mode = 'menu', paused = false, touch = matchMedia('(pointer:coarse)').matches; const setTouch = () => { touch = true; document.body.classList.add('touch'); if (game) game.touch = true; }; if (touch) document.body.classList.add('touch');
game = new Game(scene, fx, world, model, { spawn: s => hud?.spawn(s), gone: s => hud?.gone(s), begin: () => hud.begin(), say: (a, b) => { hud.say(a, b); audio.play('comms'); }, warn: t => { hud.warn(t); if (/down|Flare/.test(t)) audio.play('alarm'); }, number: (...a) => hud.number(...a), hurt: () => hud.hurt(), sig: n => hud.warn(n), wave: w => { hud.warn(`Wave ${w}`); if (w - 1 > save.best) { save.best = w - 1; keep(); } }, finish: (w, y) => setTimeout(() => ended(w, y), w ? 1600 : 2600) }); game.touch = touch;

function hangar() {
  mode = 'menu'; game.state = 'menu'; game.clear(); audio.engine(false); audio.heat = 0; $('hud').hidden = true; $('hangar').hidden = false; world.set(MISSIONS.find(m => m.id === save.mission).sky, 3, 0); pickShip(save.ship); menu();
}
function pickShip(id) { save.ship = id; keep(); if (show) scene.remove(show); show = model(id).obj; scene.add(show); show.userData.R = lib[id].ext.length(); }
function open(m) { const i = MISSIONS.indexOf(m); return i === 0 || m.endless || save.done.includes(MISSIONS[i - 1].id) || save.done.includes(m.id); }
function menu() {
  const sh = FLEET[save.ship];
  $('missions').replaceChildren(...MISSIONS.map(m => { const b = document.createElement('button'); b.setAttribute('aria-pressed', m.id === save.mission); b.disabled = !open(m); b.innerHTML = `<b>${m.name}</b><small>${m.endless ? (save.best ? `Best: wave ${save.best}` : 'Endless') : save.done.includes(m.id) ? 'Won' : open(m) ? 'Ready' : 'Locked'}</small><p>${m.brief}</p>`; b.onclick = () => { save.mission = m.id; keep(); world.set(m.sky, 3, 0); audio.play('click'); menu(); }; return b; }));
  $('sname').textContent = sh.name; $('scls').textContent = sh.cls; $('sblurb').textContent = sh.blurb; const sg = SIGNATURES[sh.sig]; $('ssig').innerHTML = `<b>${sg.name}.</b> ${sg.tip}.`;
  const gun = q => q.weapons.reduce((a, w) => a + w.dmg / w.cd, 0); $('sstats').innerHTML = [['Hull', sh.hull / 1700], ['Shields', sh.shield / 640], ['Firepower', gun(sh) / 215], ['Speed', sh.speed / 122], ['Turning', sh.turn / 0.98]].map(([n, k]) => `<div class="st">${n}<span><i style="width:${Math.min(100, k * 100)}%"></i></span></div>`).join('');
  $('purse').textContent = `${save.salvage} salvage`; $('refit').replaceChildren(...Object.entries(UPGRADES).map(([k, u]) => { const l = save.up[k], c = upCost(l), b = document.createElement('button'); b.className = 'up'; b.disabled = l >= 5 || save.salvage < c; b.title = `+${Math.round(u.per * 100)}% ${u.unit} per level, for every ship`; b.innerHTML = `${u.name}<em>${'●'.repeat(l)}${'○'.repeat(5 - l)}</em><span>${l >= 5 ? 'Max' : c}</span>`; b.onclick = () => { save.salvage -= c; save.up[k]++; keep(); audio.play('ability'); menu(); }; return b; }));
  $('fleet').replaceChildren(...Object.keys(FLEET).map(id => { const b = document.createElement('button'); b.setAttribute('aria-pressed', id === save.ship); b.innerHTML = `<img alt="" src="${thumbs[id]}">${FLEET[id].name}`; b.onclick = () => { pickShip(id); audio.play('click'); menu(); }; return b; }));
  $('diff').replaceChildren(...Object.entries(DIFFS).map(([k, d]) => { const b = document.createElement('button'); b.textContent = d.name; b.setAttribute('aria-pressed', k === save.diff); b.onclick = () => { save.diff = k; keep(); audio.play('click'); menu(); }; return b; }));
}
function launch() { audio.start(); if (show) { scene.remove(show); show = null; } $('hangar').hidden = true; $('hud').hidden = false; mode = 'play'; paused = false; Object.assign(view, { yaw: 0, pitch: 0.26, zoom: 1, idle: 9, init: true }); const m = MISSIONS.find(q => q.id === save.mission); game.begin(open(m) ? m : MISSIONS[0], save.ship, save.diff, save.up); hud.warn(game.mission.name); if (!save.seen) { save.seen = true; keep(); help('Take command', 'Begin'); } }
function ended(win, why) {
  if (mode !== 'play' || game.state === 'play') return; const pay = Math.round(game.pay * (win ? 1.5 : 0.6)), id = game.mission.id; save.salvage += pay; if (win && !save.done.includes(id)) save.done.push(id); const i = MISSIONS.findIndex(m => m.id === id), nx = win && MISSIONS[i + 1]; keep();
  const h = game.mission.endless ? `You held ${Math.max(0, game.wave - 1)} waves` : win ? (id === 'throne' ? 'The star is free' : 'Mission won') : 'Mission lost';
  ask(h, `${why ? `<p>${why}</p>` : ''}<div class="sum"><div><b>${game.kills}</b>ships destroyed</div><div><b>${Math.round(game.dealt).toLocaleString()}</b>damage dealt</div><div><b>+${pay}</b>salvage</div></div><p>Spend salvage on refits in the hangar.</p>`, [['To the hangar', () => { if (nx) save.mission = nx.id; keep(); hangar(); }], [win ? 'Play again' : 'Try again', launch]]);
}
function ask(title, html, btns) { const d = $('dlg'); paused = true; d.querySelector('h2').textContent = title; d.querySelector('.body').innerHTML = html; d.querySelector('.row').replaceChildren(...btns.map(([t, f]) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { d.close(); paused = false; f?.(); }; return b; })); if (!d.open) d.showModal(); }
$('dlg').addEventListener('cancel', e => { e.preventDefault(); if (game.state === 'play') { $('dlg').close(); paused = false; } });
const KEYS = [['W A S D', 'Steer'], ['Q / E', 'Slow down / speed up'], ['R', 'Cruise speed, guns offline'], ['Tab', 'Next target, or click a ship'], ['Space', 'Fire a Nova torpedo ahead'], ['1 to 7', 'Abilities'], ['Z X C V B', 'Send power to weapons, shields, engines, systems, or balance it'], ['F', 'Autofire on or off (hold left Ctrl to fire by hand)'], ['G', 'Camera: follow the target or the ship'], ['Drag / wheel', 'Look around / zoom']];
const TOUCH = [['Stick', 'Steer'], ['Slider', 'Throttle'], ['Drag the sky', 'Look around'], ['Tap a ship', 'Target it'], ['Nova', 'Torpedo at whatever is ahead'], ['Power list', 'Send power where you need it']];
function help(t = 'Paused', go = 'Resume') { ask(t, `<p>Lances fire by themselves when a target is in arc. Turn side-on so every lance bears, wear down one shield facing, then put a Nova through the gap. Turn a fresh shield towards the enemy when yours runs low.</p><div class="keys">${(touch ? TOUCH : KEYS).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>`, [[go], ...(go === 'Resume' ? [['Restart', launch], ['Leave for the hangar', hangar]] : [])]); }

// ---- input ------------------------------------------------------------------------------------------
const down = new Set(), view = { yaw: 0, pitch: 0.26, zoom: 1, idle: 9, lock: true }, stick = { x: 0, y: 0 };
const playing = () => mode === 'play' && !paused && game.state === 'play';
const lockCam = () => { view.lock = !view.lock; view.yaw = 0; view.pitch = 0.26; $('bcam').textContent = view.lock ? 'Camera: target' : 'Camera: ship'; };
addEventListener('keydown', e => {
  if (e.code === 'Escape' && playing()) { e.preventDefault(); return help(); } if (!playing()) return; if (e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft' && !/Key[WASDQE]/.test(e.code))) return;
  if (/^(Tab|Space|Arrow|ControlLeft|Key[WASDQE])/.test(e.code)) e.preventDefault(); down.add(e.code); if (e.repeat) return;
  const c = e.code; if (c === 'Tab') game.cycle(e.shiftKey ? -1 : 1); else if (c === 'Space') game.playerNova(); else if (/^Digit[1-7]$/.test(c)) game.use(+c[5] - 1); else if (c === 'KeyF') { game.auto = !game.auto; hud.warn(game.auto ? 'Autofire on' : 'Autofire off'); } else if (c === 'KeyG') lockCam(); else if (c === 'KeyM') sound(); else if (c === 'KeyR') cruise(); else if (c === 'KeyP' || c === 'KeyH') help();
  const p = POWERS.find(q => 'Key' + q[2] === c); if (p) game.setPower(p[0]);
});
addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => { down.clear(); stick.x = stick.y = 0; if (playing() && !window.__test) help(); });
function cruise() { const p = game.player; p.cruise = !p.cruise; if (p.cruise) p.throttle = 1; hud.warn(p.cruise ? 'Cruise speed' : 'Combat speed'); }
function sound() { $('bmute').textContent = audio.mute() ? 'Sound off' : 'Sound on'; }
$('bpause').onclick = () => help(); $('bmute').onclick = sound; $('bcam').onclick = lockCam; $('bcruise').onclick = cruise; $('bnext').onclick = () => game.cycle(); $('launch').onclick = launch;
const cv = $('view'), pts = new Map(); let pinch = 0, moved = 0;
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(); try { cv.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pinch = 0; });
cv.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) view.zoom = Math.min(3, Math.max(0.55, view.zoom * pinch / d)); pinch = d; return; } view.yaw -= dx * 0.006; view.pitch = Math.min(1.3, Math.max(-0.9, view.pitch + dy * 0.005)); view.idle = 0; });
const up = e => { if (pts.delete(e.pointerId) && moved < 8 && playing() && e.type === 'pointerup') { let best = null, bd = 60; const v = new THREE.Vector3(); for (const s of game.foes()) { v.copy(s.pos).project(cam); if (v.z > 1) continue; const d = Math.hypot((v.x * 0.5 + 0.5) * W - e.clientX, (-v.y * 0.5 + 0.5) * H - e.clientY); if (d < bd) { bd = d; best = s; } } if (best) { game.player.target = best; audio.play('click'); } } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); view.zoom = Math.min(3, Math.max(0.55, view.zoom * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
{ const s = $('stick'), k = s.firstElementChild, mv = e => { const b = s.getBoundingClientRect(); let x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; k.style.transform = `translate(${stick.x * 42}px,${stick.y * 42}px)`; }, end = () => { stick.x = stick.y = 0; k.style.transform = ''; }; let on = false; s.addEventListener('pointerdown', e => { on = true; s.setPointerCapture(e.pointerId); mv(e); }); s.addEventListener('pointermove', e => on && mv(e)); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => { on = false; end(); }); }
{ const s = $('throttle'), mv = e => { const b = s.getBoundingClientRect(), k = 1 - (e.clientY - b.top) / b.height; game.player.throttle = k < 0.06 ? 0 : k > 0.94 ? 1 : k; game.player.cruise = false; }; let on = false; s.addEventListener('pointerdown', e => { on = true; s.setPointerCapture(e.pointerId); mv(e); }); s.addEventListener('pointermove', e => on && mv(e)); for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => on = false); }
function control(dt) {
  const k = (...c) => c.some(q => down.has(q)) ? 1 : 0, I = game.input, dz = x => Math.abs(x) < 0.12 ? 0 : x; I.yaw = k('KeyA', 'ArrowLeft') - k('KeyD', 'ArrowRight') - dz(stick.x); I.pitch = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - dz(stick.y); I.fire = !!k('ControlLeft');
  const t = k('KeyE') - k('KeyQ'); if (t) { game.player.throttle = Math.min(1, Math.max(0, game.player.throttle + t * dt * 0.8)); if (t < 0) game.player.cruise = false; }
}

// ---- camera -----------------------------------------------------------------------------------------
const cp = new THREE.Vector3(), cl = new THREE.Vector3(), want = new THREE.Vector3(), look = new THREE.Vector3(), ax = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let cy = 0;
const spinTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function camera(dt) {
  if (mode === 'menu') { const R = show?.userData.R || 60, t = performance.now() * 0.00012, tall = W <= 980; if (show) { show.rotation.y = -0.65 + t + view.yaw; show.position.set(0, 0, 0); } const d = R * (tall ? 3.4 : 2.15) * view.zoom; cam.position.set(0, d * (0.1 + view.pitch), d); look.set(0, tall ? -R * 1.05 : -R * 0.06, 0); cam.lookAt(look); return; }
  const p = game.player, t = p.target; view.idle += dt; const lock = view.lock && t && !p.cruise && !p.dead && t.pos.distanceTo(p.pos) < 2200;
  if (view.idle > 4 && !pts.size) { view.yaw *= 1 - Math.min(1, dt * 1.2); view.pitch += (0.26 - view.pitch) * Math.min(1, dt * 1.2); }
  let h = p.yaw; if (lock) h = Math.atan2(-(t.pos.z - p.pos.z), t.pos.x - p.pos.x); if (view.init) { cy = h; } cy = spinTo(cy, h, Math.min(1, dt * (lock ? 2 : 3)));
  const L = p.ext.length() * 2.35 + 58, d = L * view.zoom * (p.cruise ? 1.25 : 1), a = cy + view.yaw, el = view.pitch + (lock ? THREE.MathUtils.clamp((p.pos.y - t.pos.y) / Math.max(200, p.pos.distanceTo(t.pos)) * 0.8, -0.5, 0.5) : -p.pitch * 0.6), c = Math.cos(el);
  want.set(-Math.cos(a) * c, Math.sin(el), Math.sin(a) * c).multiplyScalar(d).add(p.pos); look.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(L * 0.9).add(p.pos); look.y += L * 0.1;
  if (lock && view.idle > 1) look.lerp(ax.subVectors(t.pos, p.pos).clampLength(0, L * 1.6).add(p.pos), 0.35);
  if (view.init) { cp.copy(want); cl.copy(look); view.init = false; } cp.lerp(want, Math.min(1, dt * 7)); cl.lerp(look, Math.min(1, dt * 8));
  // Slide the camera around anything big instead of through it.
  const clear = (q, rad) => { ax.subVectors(cp, q); const n = ax.length(); if (n < rad) cp.copy(q).addScaledVector(ax.divideScalar(n || 1), rad); };
  for (const s of game.ships) if (!s.isPlayer && !s.dead) clear(s.pos, s.type === 'relay' ? 150 : s.r + 14); for (const q of world.rocks) if (q.r > 12) clear(q.p, q.r * 1.3 + 8);
  cam.position.copy(cp); cam.up.copy(Y); cam.lookAt(cl);
  if (!calm && fx.shake > 0) { const s = fx.shake * fx.shake * 5; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.rotation.z += (Math.random() - 0.5) * fx.shake * 0.012; }
  const f = (W < H ? 68 : 52) + Math.min(16, Math.max(0, p.speed - 130) * 0.06); if (Math.abs(cam.fov - f) > 0.05) { cam.fov += (f - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
}

// ---- loop --------------------------------------------------------------------------------------------
let last = performance.now(), slow = 0, fast = 0;
function cloak() { const p = game.player, g = p.fx.ghost > 0; if (p._g === g) return; p._g = g; p.obj.children[0].traverse(o => { if (!o.isMesh) return; if (g) { o._m = o.material; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.16; o.castShadow = false; } else if (o._m) { o.material.dispose(); o.material = o._m; o.castShadow = true; } }); }
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(0.05, Math.max(0.001, raw)); clock.value += dt;
  if (mode === 'play' && !paused) { control(dt); if (!window.__test) game.tick(dt); cloak(); audio.engine(!game.player.dead, game.player.throttle * (game.player.cruise ? 1.5 : 1)); audio.heat += ((game.foes().some(f => f.pos.distanceTo(game.player.pos) < 1400) ? 1 : 0) - audio.heat) * dt * 0.5; }
  if (!paused) fx.update(dt, cam); camera(paused ? 0.0001 : dt); world.update(cam, mode === 'play' ? game.player.pos : cam.up.clone().set(0, 0, 0)); if (mode === 'play') { cam.updateMatrixWorld(); hud.frame(paused ? 0 : dt, cam, W, H); } comp.render();
  // Drop resolution, then shadows, if this device cannot keep up.
  if (raw < 0.2 && document.hasFocus() && !window.__test) { slow = raw > 1 / 38 ? slow + 1 : Math.max(0, slow - 1); if (slow > 70) { slow = 0; if (quality > 0.8) { quality = Math.max(0.75, quality - 0.25); size(); } else if (world.sun.castShadow) world.sun.castShadow = false; } }
}
(async () => {
  try { await loadAll(); $('loadmsg').textContent = 'Lighting the stars'; world.set(MISSIONS.find(m => m.id === save.mission).sky, 3, 0); portraits(); hud = new HUD(game, icons); r.setClearColor(0, 1); size(); hangar(); $('loadbar').style.width = '100%'; requestAnimationFrame(t => { last = t; frame(t); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700); window.__ready = true; }); window.__heliopause = { game, fx, view, world, launch, save, hangar }; }
  catch (e) { console.error(e); $('loadmsg').textContent = location.protocol === 'file:' ? 'Open this through a web server, not as a file. See the README.' : 'The ships did not load. Reload the page to try again.'; }
})();
