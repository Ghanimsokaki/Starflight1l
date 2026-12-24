// The studio: paint any ship, or design one from parts. Everything previews live on the ship behind the panel.
import * as THREE from 'three';
import { PATTERNS, FINISHES, styles, stockStyle, cleanStyle, styleOf } from './liveries.js';
import { PARTS, CHOICES, SLIDERS, STATS, BUDGET, clean, random, blank } from './builder.js';
import { pictures, tint } from './skins.js';
const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const SETS = [['#f4f2ea', '#c93a14', '#f3c94f', '#ffae2e'], ['#15142a', '#5f5cff', '#b9c4ff', '#7a78ff'], ['#0e6b5c', '#f2e6c8', '#ff6f45', '#35ffdc'], ['#f5a9c4', '#7c2f6b', '#fff3b0', '#ff7ad0'], ['#2b2529', '#e8e4da', '#d7263d', '#ff4256'], ['#7fb4e8', '#ffffff', '#1c3f7a', '#7ad2ff'], ['#c79a3e', '#3a2412', '#fff0bd', '#ffd070'], ['#3c4a2a', '#8a8f5a', '#1c1f16', '#a8ff6a']];
const PIC = 'heliopause-pic-', load = k => { try { return localStorage.getItem(k); } catch { return null; } };
const texOf = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = src; });
// Bring back a picture skin saved on this device.
export async function restorePicture(id) { if (pictures[id] || styleOf(id).pat !== 'picture') return; const src = load(PIC + id); if (src) try { pictures[id] = await texOf(src); } catch { /* damaged picture: plain grey instead */ } }
const encode = o => 'HP1.' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function decode(text) { const s = String(text).trim(); if (!s.startsWith('HP1.') || s.length > 3000) throw new Error('not a ship code'); const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.slice(4).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); return { d: clean(o.d), s: o.s }; }

// api: { save, keep, rebuild(id), restyle(id), finish(id), remove(id) }
export class Studio {
  constructor(api) { this.a = api; this.tab = 'shape'; $('sdone').onclick = () => this.close(); }
  get open() { return !$('studio').hidden; }
  show(id, design) { this.id = id; this.d = design || null; this.tab = design ? 'shape' : 'paint'; $('studio').hidden = false; $('hangar').hidden = true; this.draw(); }
  close() { $('studio').hidden = true; $('hangar').hidden = false; this.a.finish(this.id); }
  chips(box, label, options, now, pick) { box.append(el('h3', '', label)); const row = el('div', 'chips'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', label); for (const [k, text] of options) { const b = el('button', '', text); b.setAttribute('aria-pressed', k === now); b.onclick = () => { for (const q of row.children) q.setAttribute('aria-pressed', q === b); pick(k); }; row.append(b); } box.append(row); return row; }
  range(box, id, label, min, max, step, value, fn) { const l = el('label', 'rng'), i = el('input'); i.type = 'range'; i.id = id; i.min = min; i.max = max; i.step = step; i.value = value; i.oninput = () => fn(+i.value); l.append(el('span', '', label), i); box.append(l); return i; }
  draw() {
    const tabs = this.d ? [['shape', 'Shape'], ['guns', 'Guns and stats'], ['paint', 'Paint'], ['share', 'Share']] : [['paint', 'Paint']], t = $('stabs'), box = $('sbody'); t.hidden = !this.d;
    t.replaceChildren(...tabs.map(([k, n]) => { const b = el('button', '', n); b.setAttribute('aria-pressed', k === this.tab); b.onclick = () => { this.tab = k; this.draw(); box.scrollTop = 0; }; return b; }));
    $('stitle').hidden = !!this.d; $('stitle').textContent = this.a.name(this.id); const nm = $('sname2'); nm.hidden = !this.d; if (this.d) { nm.value = this.d.name; nm.oninput = () => { this.d.name = nm.value; this.a.rename(this.id); }; nm.onblur = () => { nm.value = this.d.name = clean(this.d).name; }; } box.replaceChildren(); this[this.tab](box);
    const more = $('smore'); more.replaceChildren(); if (this.d) { const s = el('button', '', 'Surprise me'); s.onclick = () => { const n = random(); n.name = this.d.name === blank().name ? n.name : this.d.name; Object.assign(this.d, n); this.a.rebuild(this.id); this.draw(); }; const x = el('button', '', 'Delete ship'); x.onclick = () => { if (x.dataset.sure) { $('studio').hidden = true; $('hangar').hidden = false; this.a.remove(this.id); } else { x.dataset.sure = 1; x.textContent = 'Press again to delete'; setTimeout(() => { x.textContent = 'Delete ship'; delete x.dataset.sure; }, 2600); } }; more.append(s, x); }
  }
  shape(box) {
    const d = this.d, go = () => this.a.rebuild(this.id), S = (k, step = 0.05) => { const [n, a, b] = SLIDERS[k]; this.range(box, 'b-' + k, n, a, b, step, d[k], v => { d[k] = v; go(); }); }, C = (k, n) => this.chips(box, n, Object.entries(PARTS[k]).map(([q, v]) => [q, v[0]]), d[k], v => { d[k] = v; go(); });
    C('hull', 'Hull'); S('len'); S('wide'); S('tall'); C('wings', 'Wings'); S('wing'); S('tilt', 1); S('back'); C('engines', 'Engines'); S('count', 1); S('thrust'); C('nose', 'Nose'); C('bridge', 'Bridge'); box.append(el('h3', '', 'Fittings')); S('turrets', 1); S('spines', 1);
    const l = el('label', 'tick'), i = el('input'); i.type = 'checkbox'; i.id = 'b-lights'; i.checked = d.lights; i.onchange = () => { d.lights = i.checked; go(); }; l.append(i, ' Side lights'); box.append(l);
  }
  guns(box) {
    const d = this.d, note = el('p', 'note'); this.chips(box, 'Weapons', Object.entries(CHOICES.guns).map(([k, v]) => [k, v[0]]), d.guns, v => { d.guns = v; this.a.redefine(this.id); });
    this.chips(box, 'Gun power', Object.entries(CHOICES.power).map(([k, v]) => [k, v[0]]), d.power, v => { d.power = v; this.a.redefine(this.id); say(); }); box.append(note); const note2 = el('p', 'note'); this.chips(box, 'Special ability', Object.entries(CHOICES.sig).map(([k, v]) => [k, v.name]), d.sig, v => { d.sig = v; this.a.redefine(this.id); say(); }); box.append(note2);
    const say = () => { note.textContent = CHOICES.power[d.power][1] + '.'; note2.textContent = CHOICES.sig[d.sig].tip + '.'; }; say();
    const head = el('h3', '', ''); box.append(head); const left = () => BUDGET - Object.keys(STATS).reduce((n, k) => n + d[k], 0), rows = {};
    const upd = () => { head.textContent = `Strengths: ${left()} points left`; for (const k in STATS) { [...rows[k].dots.children].forEach((o, i) => o.className = i < d[k] ? 'on' : ''); rows[k].minus.disabled = d[k] <= 1; rows[k].plus.disabled = d[k] >= 5 || left() <= 0; } };
    for (const k in STATS) { const r = el('div', 'stat'), minus = el('button', '', '\u2212'), plus = el('button', '', '+'), dots = el('span'); for (let i = 0; i < 5; i++) dots.append(el('i')); minus.setAttribute('aria-label', `Less ${STATS[k]}`); plus.setAttribute('aria-label', `More ${STATS[k]}`); minus.onclick = () => { d[k]--; upd(); this.a.redefine(this.id); }; plus.onclick = () => { d[k]++; upd(); this.a.redefine(this.id); }; r.append(el('b', '', STATS[k]), minus, dots, plus); rows[k] = { minus, plus, dots }; box.append(r); } upd();
  }
  paint(box) {
    const id = this.id, s = styles[id] = { ...styleOf(id) }, store = () => { this.a.save.paint[id] = { ...s }; this.a.keep(); }, live = () => { tint(id); this.a.glow(id); store(); };
    this.chips(box, 'Texture', Object.entries(PATTERNS).map(([k, v]) => [k, v[0]]), s.pat, async v => { s.pat = v; store(); if (v === 'picture') await restorePicture(id); this.a.restyle(id); this.draw(); });
    if (s.pat === 'picture') { const f = el('input'), l = el('label', 'file', pictures[id] ? 'Change picture' : 'Choose a picture'); f.type = 'file'; f.accept = 'image/*'; f.id = 'p-file'; f.onchange = () => f.files[0] && this.take(f.files[0]); l.append(f); box.append(l, el('p', 'note', 'Your picture is wrapped over the hull. It stays on this device.')); }
    if (s.pat === 'original') box.append(el('p', 'note', this.d ? 'Bare yard plating, as it leaves the dock.' : 'The ship exactly as it was first made. Pick a texture to repaint it.'));
    const plain = s.pat === 'original' || s.pat === 'picture'; if (!plain) { box.append(el('h3', '', 'Colour sets')); const row = el('div', 'sets'); SETS.forEach((q, i) => { const b = el('button'); b.setAttribute('aria-label', `Colour set ${i + 1}`); b.style.background = `linear-gradient(90deg,${q[0]} 0 45%,${q[1]} 45% 78%,${q[2]} 78%)`; b.onclick = () => { [s.A, s.B, s.C, s.glow] = q; live(); this.draw(); }; row.append(b); }); box.append(row); }
    box.append(el('h3', '', plain ? 'Lights' : 'Your colours')); const cols = el('div', 'cols'); for (const [k, n] of plain ? [['glow', 'Engines and beams']] : [['A', 'Main'], ['B', 'Second'], ['C', 'Trim'], ['glow', 'Engines and beams']]) { const l = el('label'), i = el('input'); i.type = 'color'; i.id = 'p-' + k; i.value = s[k]; i.oninput = () => { s[k] = i.value; live(); }; l.append(i, n); cols.append(l); } box.append(cols);
    if (s.pat !== 'original' && s.pat !== 'plain') this.range(box, 'p-k', s.pat === 'picture' ? 'Repeat' : 'Pattern size', -1, 1, 0.05, s.pat === 'picture' ? Math.log(s.k) : -Math.log(s.k), v => { s.k = Math.min(3, Math.max(0.4, Math.exp(s.pat === 'picture' ? v : -v))); live(); });
    this.chips(box, 'Finish', Object.entries(FINISHES).map(([k, v]) => [k, v[0]]), s.fin, v => { s.fin = v; store(); this.a.restyle(id); });
    const b = el('button', 'plainbtn', 'Back to standard paint'); b.onclick = () => { delete this.a.save.paint[id]; styles[id] = stockStyle(id); this.a.keep(); this.a.restyle(id); this.a.glow(id); this.draw(); }; box.append(b);
  }
  // Shrink the picture, keep it on this device, and wrap it on.
  async take(file) {
    const id = this.id, url = URL.createObjectURL(file); try { const i = new Image(); await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = url; }); const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), k = Math.max(512 / i.width, 512 / i.height); x.fillStyle = '#888'; x.fillRect(0, 0, 512, 512); x.drawImage(i, (512 - i.width * k) / 2, (512 - i.height * k) / 2, i.width * k, i.height * k); const src = c.toDataURL('image/jpeg', 0.84); pictures[id]?.dispose(); pictures[id] = await texOf(src); let kept = true; try { localStorage.setItem(PIC + id, src); } catch { kept = false; } if (this.id === id && this.open) { this.draw(); if (!kept) $('sbody').querySelector('.note').textContent = 'Wrapped on, but there is no room to keep it after you close the game.'; } tint(id); }
    catch { $('sbody').querySelector('.note').textContent = 'That file could not be read as a picture. Try a JPG or PNG.'; } finally { URL.revokeObjectURL(url); }
  }
  share(box) {
    const code = encode({ d: this.d, s: styleOf(this.id).pat === 'picture' ? { ...styleOf(this.id), pat: 'plain' } : styleOf(this.id) }), out = el('textarea'), msg = el('p', 'note', 'Send this code to a friend. They can load it into their own shipyard.'); out.id = 's-code'; out.readOnly = true; out.rows = 5; out.value = code; out.setAttribute('aria-label', 'Ship code'); const copy = el('button', 'plainbtn', 'Copy code'); copy.onclick = async () => { try { await navigator.clipboard.writeText(code); copy.textContent = 'Copied'; } catch { out.select(); copy.textContent = 'Press Ctrl+C to copy'; } };
    box.append(el('h3', '', 'This ship'), out, copy, msg, el('h3', '', 'Load a code')); const inp = el('textarea'), go = el('button', 'plainbtn', 'Load over this ship'), err = el('p', 'note', ''); inp.id = 's-load'; inp.rows = 3; inp.setAttribute('aria-label', 'Paste a ship code'); go.onclick = () => { try { const q = decode(inp.value); Object.assign(this.d, q.d); styles[this.id] = cleanStyle(q.s, this.id); this.a.save.paint[this.id] = { ...styles[this.id] }; this.a.rebuild(this.id); this.a.restyle(this.id); this.tab = 'shape'; this.draw(); } catch { err.textContent = 'That is not a ship code. Codes start with HP1.'; } }; box.append(inp, go, err);
  }
}
