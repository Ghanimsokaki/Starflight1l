// Re-paint skies and planets after changing SKY in js/data.js:  node tools/bake.mjs http://localhost:8000 outdir [part/of]
// Needs playwright. Then: python3 tools/pack.py outdir
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright'), [, , url, out, part = '0/1'] = process.argv, [k, n] = part.split('/').map(Number); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto(url + '/tools/bake.html'); await p.waitForFunction('window.ready');
const jobs = (await p.evaluate('window.jobs')).filter((_, i) => i % n === k);
for (const j of jobs) { const f = `${out}/${j[0] === 'sky' ? `sky-${j[1]}` : `world-${j[1]}${j[2]}-${j[3]}`}.png`; if (fs.existsSync(f)) continue; const d = await p.evaluate(j => window.bake(j), j); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); }
console.log(part, 'done'); await b.close();
