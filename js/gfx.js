// Chooses a graphics level that suits the device, and remembers if the last start never finished.
import { gfx } from './materials.js';
export const LEVELS = ['low', 'medium', 'high'];
export function probe() {
  let name = ''; try { const c = document.createElement('canvas').getContext('webgl'), e = c.getExtension('WEBGL_debug_renderer_info'); name = String(c.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : c.RENDERER)); c.getExtension('WEBGL_lose_context')?.loseContext(); } catch { return 0; }
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8, phone = matchMedia('(pointer:coarse)').matches;
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(name) || cores <= 2 || mem <= 3) return 0;
  if (/mali-(4|t|g[35]\d\b)|adreno.*\b[3-5]\d\d\b|powervr|videocore|gma|hd graphics( [2-5]\d{3})?\b(?! 6)|radeon.*(r[2-5]|hd)\b|geforce (g?t )?[2-7]\d\dm?\b/i.test(name)) return 0;
  if (!phone && /rtx|gtx 1[06]|radeon.*(rx|pro)|apple m\d|arc.*a\d{3}/i.test(name) && cores >= 6) return 2;
  return mem <= 4 && cores <= 4 ? 0 : 1;
}
// want: 'low' | 'medium' | 'high' | 'auto'. Two flags outlive a crash: one for an unfinished start, one for a learned limit.
export function choose(want) {
  let cap = 2, hung = false; try { hung = localStorage.getItem('heliopause-starting') === '1'; cap = +(localStorage.getItem('heliopause-cap') ?? 2); localStorage.setItem('heliopause-starting', '1'); } catch { /* no storage */ }
  const auto = !LEVELS.includes(want); gfx.tier = hung ? 0 : auto ? Math.min(cap, probe()) : LEVELS.indexOf(want); if (hung && auto) learn(0); return { hung, auto };
}
export const started = () => { try { localStorage.removeItem('heliopause-starting'); } catch { /* no storage */ } };
export const learn = n => { try { localStorage.setItem('heliopause-cap', String(n)); } catch { /* no storage */ } };
