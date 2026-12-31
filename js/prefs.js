// Settings, save codes, and the first steps shown to a new captain.
import { DIFFS } from './data.js';
import { audio } from './audio.js';
const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const BASE = { music: 0.7, fx: 0.8, look: 1, invert: false, shake: true, numbers: true, slow: true };
export const set = { ...BASE };
const num = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== '' ? Math.min(b, Math.max(a, +v)) : d;
export function readSettings(v) { const s = v && typeof v === 'object' ? v : {}; for (const k of ['music', 'fx']) set[k] = num(s[k], 0, 1, BASE[k]); set.look = num(s.look, 0.3, 2.5, 1); for (const k of ['invert', 'shake', 'numbers', 'slow']) set[k] = typeof s[k] === 'boolean' ? s[k] : BASE[k]; }

// A save may come from another device or another person, so every field is checked before it is used.
export function tidy(save, known) {
  const ids = (v, ok) => [...new Set((Array.isArray(v) ? v : []).filter(q => typeof q === 'string' && ok(q)))], { fleet, systems, missions, foes, cargo } = known;
  save.salvage = Math.round(num(save.salvage, 0, 1e7, 0)); save.xp = Math.round(num(save.xp, 0, 1e7, 0)); save.best = Math.round(num(save.best, 0, 9999, 0)); save.mineN = Math.round(num(save.mineN, 0, 1e6, 0)); save.guide = Math.round(num(save.guide, 0, 99, save.seen ? 99 : 0)); save.did = Math.round(num(save.did, 0, 63, 0));
  const up = save.up && typeof save.up === 'object' ? save.up : {}; save.up = Object.fromEntries(['guns', 'shields', 'hull', 'engines', 'crew'].map(k => [k, Math.round(num(up[k], 0, 5, 0))]));
  save.owned = ids(save.owned, q => fleet.includes(q)); save.done = ids(save.done, q => missions.includes(q)); save.sys = ids(save.sys, q => systems.includes(q)); save.seenSys = ids(save.seenSys, q => systems.includes(q)); if (!save.seenSys.length) save.seenSys = ['meridian']; save.found = ids(save.found, q => /^[a-z]+:[a-z]+-?\d+$/.test(q));
  const job = j => j && typeof j === 'object' && systems.includes(j.sys) && ['hunt', 'survey', 'haul'].includes(j.t) && (j.t !== 'hunt' || foes.includes(j.foe)) && (j.t !== 'haul' || cargo.includes(j.cargo)), fix = j => ({ t: j.t, sys: j.sys, foe: foes.includes(j.foe) ? j.foe : undefined, cargo: cargo.includes(j.cargo) ? j.cargo : cargo[0], n: Math.round(num(j.n, 1, 30, 1)), have: Math.round(num(j.have, 0, 30, 0)), pay: Math.round(num(j.pay, 0, 2000, 50)), xp: Math.round(num(j.xp, 0, 500, 20)) });
  save.jobs = (Array.isArray(save.jobs) ? save.jobs : []).filter(job).slice(0, 3).map(fix); const offers = {}; for (const [k, v] of Object.entries(save.offers && typeof save.offers === 'object' ? save.offers : {})) if (/^[a-z]+-[a-z]+$/.test(k) && Array.isArray(v)) offers[k] = v.filter(job).slice(0, 3).map(fix); save.offers = offers;
  if (!systems.includes(save.lastSys)) save.lastSys = 'meridian'; const race = {}; for (const [k, v] of Object.entries(save.race && typeof save.race === 'object' ? save.race : {})) if (Number.isFinite(v) && v > 0 && k.length < 40) race[k] = v; save.race = race; if (!Array.isArray(save.dock) || !systems.includes(save.dock[0]) || !/^[a-z]+$/.test(save.dock[1])) save.dock = ['meridian', 'station'];
}
const pack = o => 'HPS1.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = t => { const s = String(t).replace(/\s+/g, ''); if (!s.startsWith('HPS1.') || s.length > 60000) throw new Error('not a save code'); const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.slice(5).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('not a save code'); return o; };

// api: { save, keep, levels, tier, changed(), regfx(level), close() }
export function openPrefs(api) {
  const { save, keep } = api, box = $('pbody'), store = () => { save.set = { ...set }; keep(); api.changed(); }; box.replaceChildren(); $('prefs').scrollTop = 0;
  const range = (id, name, k, a, b, test) => { const l = el('label', 'rng'), i = el('input'); Object.assign(i, { type: 'range', id, min: a, max: b, step: 0.05, value: set[k] }); i.oninput = () => { set[k] = +i.value; store(); }; if (test) i.onchange = test; l.append(el('span', '', name), i); box.append(l); };
  const tick = (id, name, on, fn) => { const l = el('label', 'tick'), i = el('input'); i.type = 'checkbox'; i.id = id; i.checked = on; i.onchange = () => fn(i.checked); l.append(i, name); box.append(l); };
  const chips = (label, list, now, pick) => { box.append(el('h3', '', label)); const row = el('div', 'chips'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', label); for (const [k, t] of list) { const b = el('button', '', t); b.setAttribute('aria-pressed', k === now); b.onclick = () => { for (const q of row.children) q.setAttribute('aria-pressed', q === b); audio.play('click'); pick(k); }; row.append(b); } box.append(row); };
  chips('Enemy strength', Object.entries(DIFFS).map(([k, d]) => [k, d.name]), save.diff, k => { save.diff = k; keep(); note.textContent = api.flying ? 'Takes effect the next time you set out.' : ''; }); const note = el('p', 'note'); box.append(note);
  box.append(el('h3', '', 'Sound')); range('p-music', 'Music', 'music', 0, 1); range('p-fx', 'Effects', 'fx', 0, 1, () => { audio.start(); audio.play('ability'); });
  box.append(el('h3', '', 'Looking around')); range('p-look', 'Look speed', 'look', 0.3, 2.5); tick('p-inv', 'Flip up and down', set.invert, v => { set.invert = v; store(); });
  box.append(el('h3', '', 'On screen')); tick('p-shake', 'Camera shake', set.shake, v => { set.shake = v; store(); }); tick('p-slow', 'Slow motion on big kills', set.slow, v => { set.slow = v; store(); }); tick('p-num', 'Damage numbers', set.numbers, v => { set.numbers = v; store(); }); tick('p-guide', 'First steps guide', save.guide < STEPS.length, v => { save.guide = v ? 0 : 99; save.did = 0; keep(); api.changed(); });
  chips('Graphics', [['auto', `Auto (${api.levels[api.tier]})`], ...api.levels.map(q => [q, q[0].toUpperCase() + q.slice(1)])], save.gfx, k => { if (k !== save.gfx) api.regfx(k); });
  box.append(el('p', 'note', 'Changing graphics reloads the game. Progress is kept.'));
  box.append(el('h3', '', 'Your save')); box.append(el('p', 'note', 'Progress is kept in this browser only. Copy the code to keep a backup or to carry on somewhere else.'));
  const copy = el('button', 'plainbtn', 'Copy save code'), out = el('textarea'); out.rows = 3; out.id = 'p-code'; out.setAttribute('aria-label', 'Save code: paste one here to load it'); out.placeholder = 'Paste a save code here to load it'; copy.onclick = async () => { const c = pack(save); try { await navigator.clipboard.writeText(c); copy.textContent = 'Copied'; } catch { out.value = c; out.select(); copy.textContent = 'Press Ctrl+C to copy'; } };
  const load = el('button', 'plainbtn', 'Load this code'), err = el('p', 'note'); load.onclick = () => { let o; try { o = unpack(out.value); } catch { err.textContent = 'That is not a save code. Codes start with HPS1.'; return; } if (!load.dataset.sure) { load.dataset.sure = 1; load.textContent = 'Press again to replace your progress'; setTimeout(() => { delete load.dataset.sure; load.textContent = 'Load this code'; }, 3500); return; } try { localStorage.setItem('heliopause', JSON.stringify(o)); api.leave(); } catch { err.textContent = 'This browser would not store the save.'; } };
  const wipe = el('button', 'plainbtn', 'Start again from nothing'); wipe.onclick = () => { if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = 'Press again to erase all progress'; setTimeout(() => { delete wipe.dataset.sure; wipe.textContent = 'Start again from nothing'; }, 3500); return; } try { for (const k of Object.keys(localStorage)) if (k.startsWith('heliopause')) localStorage.removeItem(k); } catch { /* nothing stored */ } api.leave(); };
  box.append(copy, out, load, err, wipe); if (!$('prefs').open) $('prefs').showModal(); $('prefs').focus();
}

// ---- first steps: one small task at a time, each ticked off by doing it
export const STEPS = [
  { id: 'steer', keys: 'Steer with *W A S D*. Let go and auto helm takes over again.', touch: 'Steer with the *left stick*. Let go and auto helm takes over again.', pad: 'Steer with the *left stick*. Let go and auto helm takes over again.' },
  { id: 'dock', keys: 'Fly to Meridian Station and press *F* to dock.', touch: 'Fly to Meridian Station and tap the *gold button* to dock.', pad: 'Fly to Meridian Station and press *LB* to dock.' },
  { id: 'job', keys: 'Take a *contract* from the board on the left, then undock.', touch: 'Take a *contract* from the board, then undock.', pad: 'Take a *contract* from the board, then undock.' },
  { id: 'fight', keys: 'Press *K* and call in a Thorn. Guns fire by themselves; *Space* fires a Nova.', touch: 'Tap *Call ships* and call in a Thorn. Guns fire by themselves; tap *Nova* for a torpedo.', pad: 'Pause, then *Call ships* and pick a Thorn. *A* fires a Nova.' },
  { id: 'walk', keys: 'Press *L* to leave your chair and look around the ship.', touch: 'Tap *Walk ship* to leave your chair and look around.', pad: 'Pause, then *Walk the ship* to look around inside.' },
  { id: 'warp', keys: 'Press *J* for the star chart and warp to another star.', touch: 'Tap *Star chart* and warp to another star.', pad: 'Press *View* for the star chart and warp to another star.' },
];
export function drawGuide(step, scheme) {
  const g = $('guide'), s = STEPS[step]; g.hidden = !s; if (!s) return; const key = step + scheme; if (g._k === key) return; g._k = key; $('gdots').replaceChildren(...STEPS.map((_, i) => el('i', i <= step ? 'on' : ''))); g.querySelector('b').replaceChildren(...(s[scheme] || s.keys).split('*').map((t, i) => i % 2 ? el('em', '', t) : t));
}
