"""Draw the shared textures the game lays over hulls and rocks, and the sprites its effects use:  python3 tools/surfaces.py outdir
hull: red/green relief, blue tone. rock: the same. grain: four seamless noises. sprites: 4x4 sheet (red glow, green cover, blue light)."""
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom, map_coordinates
out = sys.argv[1]; os.makedirs(out, exist_ok=True); W = dict(mode='wrap'); f32 = np.float32
save = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}/{n}.png')   # a fourth layer becomes transparency, used as data
def noise(n, seed, lo=2, power=1.6):
    r = np.random.default_rng(seed); q = np.fft.fftfreq(n) * n; k = np.hypot(*np.meshgrid(q, q)); a = np.fft.fft2(r.standard_normal((n, n))); a *= (k >= lo) * (k + 1e-6) ** -power; a = np.fft.ifft2(a).real; return ((a - a.min()) / np.ptp(a)).astype(f32)
def relief(h, k):   # height map to slopes, wrapping at the edges
    return np.roll(h, 1, 1) - np.roll(h, -1, 1), np.roll(h, 1, 0) - np.roll(h, -1, 0)
def pack(h, tone, k):
    dx, dy = relief(h, k); return np.stack([0.5 + np.clip(dx * k, -1, 1) * 0.5, 0.5 + np.clip(dy * k, -1, 1) * 0.5, np.clip(tone, 0, 1)], -1)

# ---- hull: plates inside plates, with hatches, vents, rails, bolts and wear
def hull(n=1024, seed=4):
    r = np.random.default_rng(seed); S = 2; N = n * S; h = np.zeros((N, N), f32); tone = np.full((N, N), 0.62, f32); ident = np.zeros((N, N), f32)
    def put(x0, y0, x1, y1, fn):   # draw in a rectangle that may wrap round the edges
        ix, iy = np.arange(x0, x1) % N, np.arange(y0, y1) % N; q = np.ix_(iy, ix); fn(q, *np.meshgrid(np.arange(x1 - x0), np.arange(y1 - y0)), x1 - x0, y1 - y0)
    plates = []
    def split(x0, y0, x1, y1, d):
        w, l = x1 - x0, y1 - y0
        if d == 0 or (d < 3 and r.random() < 0.3) or min(w, l) < 46 * S: plates.append((x0, y0, x1, y1)); return
        t = r.uniform(0.3, 0.7); g = 8 * S
        if w * r.uniform(0.7, 1.4) > l: m = int((x0 + w * t) // g * g); split(x0, y0, m, y1, d - 1); split(m, y0, x1, y1, d - 1)
        else: m = int((y0 + l * t) // g * g); split(x0, y0, x1, m, d - 1); split(x0, m, x1, y1, d - 1)
    split(37 * S, 53 * S, 37 * S + N, 53 * S + N, 6)
    def groove(e, w): return np.clip(1 - np.abs(e) / w, 0, 1)
    for (x0, y0, x1, y1) in plates:
        lift, shade, kind, num = r.uniform(-0.12, 0.12), r.uniform(-0.09, 0.09), r.random(), r.random()
        def base(q, X, Y, w, l):
            e = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, l - 1 - Y)).astype(f32); h[q] += lift; tone[q] += shade; ident[q] = num; h[q] -= np.clip(1 - e / (2.2 * S), 0, 1) * 0.6; tone[q] -= np.clip(1 - e / (2.6 * S), 0, 1) * 0.42; tone[q] += np.clip(1 - np.abs(e - 4.6 * S) / (1.6 * S), 0, 1) * 0.09
            if kind < 0.34 and min(w, l) > 60 * S: b = groove(e - 13 * S, 1.3 * S); h[q] -= b * 0.32; tone[q] -= b * 0.24; inner = e > 13 * S; h[q] += inner * 0.07; tone[q] += inner * r.uniform(-0.05, 0.05)
            if kind > 0.55 and min(w, l) > 40 * S:   # bolts along the edge
                d = 7.5 * S; p = 13 * S; on = np.zeros_like(e)
                for U, V, L, M in ((X, Y, w, l), (Y, X, l, w)):
                    for side in (d, M - 1 - d): a = ((U - d + p / 2) % p) - p / 2; on = np.maximum(on, np.clip(1.6 - np.hypot(a, V - side) / (1.15 * S), 0, 1) * (U > d - 2) * (U < L - d + 2))
                h[q] += np.clip(on, 0, 1) * 0.34; tone[q] += np.clip(on, 0, 1) * 0.1
        put(x0, y0, x1, y1, base); w, l = x1 - x0, y1 - y0; u = r.random()
        if min(w, l) > 64 * S and u < 0.2:   # louvred vent
            a, b = int(w * r.uniform(0.16, 0.3)), int(l * r.uniform(0.16, 0.3)); tall = l > w
            def vent(q, X, Y, w, l):
                e = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, l - 1 - Y)); c = (X if not tall else Y) % (9 * S) / (9 * S); m = e > 4 * S; h[q] += np.where(m, -0.55 + c * 0.6, groove(e - 2 * S, 2 * S) * 0.2); tone[q] = np.where(m, 0.2 + c * 0.28, tone[q] + 0.05)
            put(x0 + a, y0 + b, x1 - a, y1 - b, vent)
        elif min(w, l) > 58 * S and u < 0.34:   # round hatch
            R = int(min(w, l) * 0.27); cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
            def hatch(q, X, Y, w, l): d = np.hypot(X - R, Y - R); g = groove(d - R * 0.92, 2 * S) + groove(d - R * 0.62, 1.3 * S) * 0.6; h[q] -= g * 0.5; tone[q] -= g * 0.32; b = np.clip(1.5 - np.hypot(d - R * 0.77, ((np.arctan2(Y - R, X - R) * 8 / np.pi) % 2 - 1) * R * 0.3) / (1.5 * S), 0, 1); h[q] += b * 0.35; cross = (np.minimum(np.abs(X - R), np.abs(Y - R)) < 2.2 * S) * (d < R * 0.4); h[q] += cross * 0.4; tone[q] += cross * 0.1
            put(cx - R, cy - R, cx + R + 1, cy + R + 1, hatch)
        elif min(w, l) > 44 * S and u < 0.52:   # raised boxes and pipes
            for _ in range(r.integers(2, 6)):
                bw, bl = int(r.uniform(0.12, 0.42) * w), int(r.uniform(0.12, 0.42) * l); bx, by = x0 + int(r.uniform(0.12, 0.5) * w), y0 + int(r.uniform(0.12, 0.5) * l); up = r.uniform(0.2, 0.5); sh = r.uniform(-0.12, 0.08)
                def box(q, X, Y, w, l): e = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, l - 1 - Y)); h[q] = np.maximum(h[q], up * np.clip(e / (2.4 * S), 0, 1)); tone[q] = np.where(e > 2 * S, 0.6 + sh, tone[q] - 0.12)
                put(bx, by, bx + bw, by + bl, box)
        elif u < 0.6 and max(w, l) > 90 * S:   # a run of pipes
            tall = l > w; k = r.integers(2, 4)
            for i in range(k):
                c = (x0 if tall else y0) + int((w if tall else l) * (0.3 + 0.18 * i)); t = 3 * S
                def pipe(q, X, Y, w, l): v = (X if tall else Y) - t; p = np.sqrt(np.clip(1 - (v / t) ** 2, 0, 1)); ring = ((Y if tall else X) % (34 * S)) < 4 * S; h[q] = np.maximum(h[q], (0.42 + ring * 0.12) * p); tone[q] = 0.36 + 0.3 * p + ring * 0.08
                put(*((c - t, y0 + 6 * S, c + t + 1, y1 - 6 * S) if tall else (x0 + 6 * S, c - t, x1 - 6 * S, c + t + 1)), pipe)
    big, mid, fine = noise(N, seed + 1, 2, 1.5), noise(N, seed + 2, 5, 1.15), noise(N, seed + 3, 40, 0.7); streak = gaussian_filter(np.random.default_rng(seed + 9).standard_normal((N, N)).astype(f32), (26 * S, 0.8 * S), **W); streak /= streak.std()
    hs = gaussian_filter(h, 0.9 * S, **W); hollow = np.clip(gaussian_filter(h, 7 * S, **W) - hs, 0, 1); edge = np.clip(hs - gaussian_filter(h, 3 * S, **W), 0, 1)   # corners collect dirt, edges lose paint
    tone += -hollow * 0.55 + edge * 0.3 + (big - 0.5) * 0.24 + (mid - 0.5) * 0.18 + (fine - 0.5) * 0.12 - np.clip(streak - 1, 0, 3) * 0.05 + np.clip(-streak - 1.6, 0, 3) * 0.05
    dn = lambda a: a.reshape(n, S, n, S).mean((1, 3)); return np.dstack([pack(dn(hs) + dn(fine) * 0.05 + dn(mid) * 0.05, dn(tone), 1.15), 0.6 + 0.4 * ident[::S, ::S]])

# ---- windows: decks of rooms, some lit. red how bright, green warm to cool, blue the wash of light around them
def lights(n=512, decks=12):
    r = np.random.default_rng(21); a = np.zeros((n, n), f32); c = np.zeros((n, n), f32); H = n // decks; X = np.arange(n)
    for d in range(decks):
        x, y = int(r.uniform(0, n)), d * H; end = x + n
        while x < end:
            kind, run = r.random(), int(r.integers(2, 9)); cool = r.random() < 0.3; gap = int(r.integers(8, 70))
            w, h, sp = (9, 11, 17) if kind < 0.4 else (5, 18, 11) if kind < 0.62 else (40, 6, 46) if kind < 0.8 else (9, 9, 19)
            if kind >= 0.62 and kind < 0.8: run = max(1, run // 3)
            for i in range(run):
                on = r.random() < 0.72; v = r.uniform(0.45, 1) if on else 0.05; x0, y0 = x + i * sp, y + (H - h) // 2; yy, xx = np.mgrid[0:h, 0:w]
                m = (np.hypot(xx - w / 2 + .5, yy - h / 2 + .5) < w / 2).astype(f32) if kind >= 0.8 else np.ones((h, w), f32); m *= 0.78 + 0.22 * (yy < h * 0.45)
                q = np.ix_((np.arange(y0, y0 + h)) % n, (np.arange(x0, x0 + w)) % n); a[q] = np.maximum(a[q], m * v); c[q] = 0.85 if cool else 0.12 + 0.2 * r.random()
            x += run * sp + gap
    wash = gaussian_filter(a, 7, **W); return np.stack([gaussian_filter(a, 0.5, **W), np.where(a > 0.02, c, 0.2), np.clip(wash * 1.6, 0, 1)], -1)

# ---- rock: ridges, pits and grit
def rock(n=512):
    a, b, c, d = noise(n, 31, 2, 1.9), noise(n, 32, 5, 1.5), noise(n, 33, 14, 1.2), noise(n, 34, 40, 0.8); rid = 1 - np.abs(b * 2 - 1); r = np.random.default_rng(5); pits = np.zeros((n, n), f32); Y, X = np.mgrid[0:n, 0:n]
    for _ in range(70): x, y, R = r.uniform(0, n), r.uniform(0, n), 6 + 52 * r.random() ** 3; dx, dy = (X - x + n / 2) % n - n / 2, (Y - y + n / 2) % n - n / 2; q = np.hypot(dx, dy) / R; pits += np.where(q < 1, (q * q - 1) * 0.5, 0) * (R / 34) + np.exp(-((q - 1.05) * 5) ** 2) * 0.16 * (R / 34)
    h = a * 1.6 + rid * 0.7 + gaussian_filter(c, 1.2, **W) * 0.34 + gaussian_filter(d, 0.8, **W) * 0.05 + pits * 1.5; hollow = gaussian_filter(h, 9, **W) - h; return pack(h, 0.55 + (c - 0.5) * 0.7 + (d - 0.5) * 0.5 - hollow * 0.55 + (a - 0.5) * 0.4, 5)
grain = lambda n=256: np.stack([noise(n, 41, 2, 1.55), noise(n, 42, 4, 1.4), 1 - np.abs(noise(n, 43, 2, 1.5) * 2 - 1), noise(n, 44, 12, 0.9)], -1)

# ---- sprites
def sprites(c=256):
    sh = np.zeros((c * 4, c * 4, 3), f32); Y, X = np.mgrid[0:c, 0:c]; x, y = (X - c / 2 + 0.5) / (c / 2), (Y - c / 2 + 0.5) / (c / 2); d, an = np.hypot(x, y), np.arctan2(y, x); rim = np.clip((1 - d) / 0.12, 0, 1)
    def cell(i, g, a=0, l=0): q = (slice(i // 4 * c, i // 4 * c + c), slice(i % 4 * c, i % 4 * c + c)); sh[q] = np.clip(np.stack([g * rim + 0 * d, a * rim + 0 * d, l + 0 * d], -1), 0, 1)
    for i in range(4):   # smoke puffs, lit from above
        n1, n2 = noise(c, 60 + i, 2, 1.7), noise(c, 70 + i, 4, 1.3); r = d + (n1 - 0.5) * 0.85 + (n2 - 0.5) * 0.3; a = gaussian_filter(np.clip((0.78 - r) * 1.9, 0, 1) ** 1.2, 1.6); th = gaussian_filter(a, 5); sun = np.exp(-np.cumsum(th, 0) * 6 / c); cell(i, 0, a * 0.95, 0.25 + 0.75 * sun * (0.75 + 0.5 * (n2 - 0.2)))
    rays = lambda k, w, s: sum(np.exp(-np.abs(np.sin((an - a) / 1)) * d * w) * np.clip(1 - d / L, 0, 1) ** 2 for a, L in zip(np.random.default_rng(s).uniform(0, np.pi, k), np.random.default_rng(s + 1).uniform(0.45, 1, k)))
    core = np.exp(-(d * 7) ** 2) + np.exp(-d * 9) * 0.6; cell(4, np.clip(core + rays(9, 60, 3) * 0.55, 0, 1)); cell(5, np.clip(core + rays(26, 90, 9) * 0.32, 0, 1))   # flash, burst
    cross = (np.exp(-np.abs(y) * 70) * np.clip(1 - np.abs(x), 0, 1) ** 1.6 + np.exp(-np.abs(x) * 70) * np.clip(1 - np.abs(y) * 1.5, 0, 1) ** 1.6) * 0.8; cell(6, np.clip(core * 0.9 + cross + np.exp(-((d - 0.42) * 26) ** 2) * 0.06, 0, 1))   # four-point star
    cell(7, np.clip(np.exp(-np.abs(y) * 46) * np.clip(1 - np.abs(x), 0, 1) ** 1.3 + np.exp(-np.hypot(x * 2.2, y * 9) ** 2 * 3) * 0.7, 0, 1))   # wide lens streak
    for i in (8, 9):   # crackling arcs
        r = np.random.default_rng(i); g = np.zeros((c, c), f32)
        for _ in range(7):
            p = np.array([0.0, 0.0]); a = r.uniform(0, 2 * np.pi); w = 1.0
            for _ in range(60): a += r.normal(0, 0.42); p = p + np.array([np.cos(a), np.sin(a)]) * 0.032; w *= 0.972; g = np.maximum(g, w * np.exp(-(((x - p[0]) ** 2 + (y - p[1]) ** 2) / (0.013 * (0.5 + w)) ** 2))) if np.hypot(*p) < 0.93 else g
        cell(i, np.clip(g + gaussian_filter(g, 5) * 1.4, 0, 1))
    n1 = noise(c, 90, 3, 1.3); fil = np.exp(-((d - 0.86 - (n1 - 0.5) * 0.05) * 34) ** 2) + 0.35 * np.exp(-np.clip(0.86 - d, 0, 1) * 9) * (d < 0.88) * n1; cell(10, np.clip(fil, 0, 1))   # shock front
    q = np.clip(1 - np.abs(y) / (0.05 + 0.5 * np.clip(1 - np.abs(x + 0.2), 0, 1) ** 2 * (x > -0.95)), 0, 1); cell(11, np.clip(q ** 1.5 * np.clip(1.1 - np.abs(x), 0, 1) * (0.7 + 0.6 * n1) + core * 0.6, 0, 1))   # muzzle flash
    for i in (12, 13): n1, n2 = noise(c, 95 + i, 3, 1.5), noise(c, 105 + i, 7, 1.1); r = d + (n1 - 0.5) * 1.1 + (n2 - 0.5) * 0.4; cell(i, gaussian_filter(np.clip((0.72 - r) * 1.7, 0, 1) ** 1.4, 4))   # licks of flame
    cell(14, np.exp(-(d * 2.6) ** 2)); cell(15, np.clip(np.exp(-((d - 0.7) * 11) ** 2), 0, 1)); return sh
save(hull(), 'hull'); print('hull', flush=True); save(lights(), 'lights'); save(rock(), 'rock'); save(grain(), 'grain'); save(sprites(), 'sprites'); print('done')
# Smaller copies for light graphics, and the compressed files the game loads.
if len(sys.argv) > 2:
    for n, q in (('hull', 90), ('rock', 90), ('lights', 88), ('grain', 92), ('sprites', 90)):
        im = Image.open(f'{out}/{n}.png'); im.save(f'{sys.argv[2]}/{n}.webp', quality=q, method=6, alpha_quality=100, exact=True); im.resize((im.width // 2, im.height // 2), Image.BOX).save(f'{sys.argv[2]}/{n}-s.webp', quality=q, method=6, alpha_quality=100, exact=True)
