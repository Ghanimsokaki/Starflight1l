"""Simulate an explosion as a real 3D fluid and pack it as a 64-frame sheet:  python3 tools/fire.py out.png [seed] [grid]
Channels: red heat, green cover (how much it hides), blue how brightly the smoke is lit. The game adds the colour."""
import sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy import fft as F
from scipy.ndimage import map_coordinates, gaussian_filter, zoom
out, seed, N = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 1, int(sys.argv[3]) if len(sys.argv) > 3 else 160
rs = np.random.default_rng(seed); f32 = np.float32; pool = ThreadPoolExecutor(4); ax = np.arange(N, dtype=f32)
X = np.stack(np.meshgrid(ax, ax, ax, indexing='ij')); C = X - (N - 1) / 2; R = np.sqrt((C ** 2).sum(0)) + 1e-3
k = F.fftfreq(N).astype(f32); kz = F.rfftfreq(N).astype(f32); K = np.stack(np.meshgrid(k, k, kz, indexing='ij')); K2 = (K ** 2).sum(0); K2[0, 0, 0] = 1
rf = lambda a: F.rfftn(a, workers=2); irf = lambda a: F.irfftn(a, s=(N, N, N), workers=2).astype(f32)
def noise(scale, power=1.7):
    a = rf(rs.standard_normal((N, N, N)).astype(f32)); q = np.sqrt(K2) * N; a *= (q + scale) ** -power * (q > 1); a = irf(a); return a / a.std()
def swirl(scale, power=1.5):
    p = [noise(scale, power) for _ in range(3)]; g = lambda a, i: np.gradient(a, axis=i); v = np.stack([g(p[2], 1) - g(p[1], 2), g(p[0], 2) - g(p[2], 0), g(p[1], 0) - g(p[0], 1)]); return (v / np.sqrt((v ** 2).sum(0).mean())).astype(f32)
def project(u, div):
    """Remove everything from the flow that would squash the gas, except the expansion we ask for."""
    U = np.stack(list(pool.map(rf, u))); d = (K * U).sum(0) - rf(div) / (2j * np.pi); U -= K * d / K2; return np.stack(list(pool.map(irf, U)))
def advect(fields, u, dt):
    back = X - dt * u; samp = lambda a, c: map_coordinates(a, c, order=1, mode='nearest', prefilter=False)
    def one(a):   # MacCormack: step, step back, correct. Keeps the curls sharp.
        b = samp(a, back); c = samp(b, X + dt * u); d = b + 0.5 * (a - c); lo, hi = b - 0.12 * np.abs(b) - 0.01, b + 0.12 * np.abs(b) + 0.01; return np.clip(d, lo, hi).astype(f32)
    return list(pool.map(one, fields))
# A handful of charges going off at slightly different moments and places.
r0 = N * 0.055; dirs = [np.array([np.cos(a := i * 2.39996 + seed) * (q := np.sqrt(1 - (z := 1 - (i + 0.5) / 5) ** 2)), np.sin(a) * q, z]) for i in range(10)]
lumps = [(np.zeros(3), N * 0.085, 0)] + [((d + rs.normal(0, 0.22, 3)) * N * rs.uniform(0.07, 0.105), N * rs.uniform(0.045, 0.085), 0 if i < 5 else rs.uniform(0.01, 0.08)) for i, d in enumerate(dirs)]
T = np.zeros((N, N, N), f32); S = T.copy(); rough = noise(6); u = swirl(5) * 1.2
frames = 64; res = []
for fr in range(frames):
    t = fr / frames; dt = 0.55 + 1.5 * np.exp(-t * 6)   # quick at first, slow at the end
    for c, r, t0 in lumps:
        if t0 <= t < t0 + 0.05 or (fr == 0 and t0 < 0.03):
            m = np.clip(1.35 - np.sqrt(((C - c[:, None, None, None]) ** 2).sum(0)) / r + rough * 0.28, 0, 1); T = np.maximum(T, m); S = np.maximum(S, m * 0.95)
            u += C / R * m * (1.15 + 0.35 * rough) * (N * 0.068) * (1 - t)
    div = T * (0.26 * np.exp(-t * 9)); div -= div.mean()
    w = np.stack([np.gradient(u[2], axis=1) - np.gradient(u[1], axis=2), np.gradient(u[0], axis=2) - np.gradient(u[2], axis=0), np.gradient(u[1], axis=0) - np.gradient(u[0], axis=1)]); wl = np.sqrt((w ** 2).sum(0))
    g = np.stack([np.gradient(wl, axis=i) for i in range(3)]); g /= np.sqrt((g ** 2).sum(0)) + 1e-4; u += 0.9 * np.cross(g, w, axis=0); u += swirl(10, 1.1) * 0.5 * np.clip(S, 0, 1) * (1 - t)
    u = project(u.astype(f32), div); u *= 0.945; sp = np.sqrt((u ** 2).sum(0)); u *= np.minimum(1, N * 0.05 / (sp + 1e-3))
    a = advect([u[0], u[1], u[2], T, S], u, dt); u = np.stack(a[:3]); T, S = np.clip(a[3], 0, 1.5), np.clip(a[4], 0, 1.5)
    thin = np.clip(1 - S, 0, 1); T -= dt * (0.004 + 0.012 * T ** 3 + 0.075 * thin * T + 0.022 * t); T = np.clip(T, 0, None); edge = np.clip((N * 0.485 - R) / (N * 0.05), 0, 1); S = np.clip(S - 0.012 * t * dt * (1 + 0.7 * rough), 0, None) * edge; T *= edge
    # Draw it: looking down one axis, lit from another.
    fade = np.clip((1 - t) / 0.45, 0, 1) ** 1.1; hot = np.clip(T * 1.4, 0, 1); ext = np.clip(S * 1.25 - 0.12, 0, None) * (24 / N) * fade * (1.1 - 0.6 * t) * (1 - 0.72 * hot); lit = np.exp(-np.cumsum(ext[:, ::-1], 1)[:, ::-1] * 1.25) * 0.8 + 0.2 * np.exp(-np.cumsum(ext, 0) * 0.8); see = np.exp(-(np.cumsum(ext, 2) - ext)); cover = 1 - np.exp(-ext.sum(2))
    heat = (np.clip(T, 0, 1.4) ** 2 * np.clip(S * 2, 0, 1) * see).sum(2) * (13 / N); shade = (ext * lit * see).sum(2) / np.maximum(cover, 1e-3); res.append(np.stack([heat, cover, shade], -1))
    if fr % 16 == 0: print(fr, 'heat %.2f cover %.2f speed %.1f' % (heat.max(), cover.max(), sp.max()), flush=True)
from PIL import Image
c = 192; sheet = np.zeros((c * 8, c * 8, 3), f32)
for i, im in enumerate(res):
    q = np.stack([zoom(im[..., j], c / N, order=1) for j in range(3)], -1)[:c, :c]; q[..., 0] = 1 - np.exp(-q[..., 0] * 1.1); y, x = i // 8, i % 8; sheet[y * c:(y + 1) * c, x * c:(x + 1) * c] = np.transpose(q, (1, 0, 2))[::-1]
Image.fromarray((np.clip(sheet, 0, 1) * 255).astype(np.uint8)).save(out); print('saved', out)
# A colour preview, close to how the game tints it.
h, a, l = np.clip(sheet, 0, 1).transpose(2, 0, 1); fire = np.stack([np.clip(h * 2.6, 0, 1), np.clip(h * h * 2.6, 0, 1), np.clip(h ** 4 * 2, 0, 1)], -1); smoke = (np.array([0.42, 0.38, 0.36]) * l[..., None]); col = smoke * a[..., None] + fire * 1.0 + np.array([0.02, 0.03, 0.07]) * (1 - a[..., None])
Image.fromarray((np.clip(col, 0, 1) ** 0.8 * 255).astype(np.uint8)).save(out[:-4] + '-look.png')
