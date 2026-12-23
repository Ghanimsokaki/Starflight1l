"""Polish a ship GLB: adds mirrored surface detail and bakes ambient occlusion into vertex colours.
Usage: python3 polish.py in.glb out.glb [seed] [--lite]   (--lite: baked shading only, for light graphics)
    Needs: numpy trimesh embreex"""
import json, struct, sys
import numpy as np, trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector

LITE = '--lite' in sys.argv; sys.argv = [a for a in sys.argv if a != '--lite']; src, dst = sys.argv[1:3]; rng = np.random.default_rng(int(sys.argv[3]) if len(sys.argv) > 3 else 7)
raw = open(src, 'rb').read(); n = struct.unpack_from('<I', raw, 12)[0]; J = json.loads(raw[20:20 + n]); BIN = raw[28 + n:]
CT = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = NC[a['type']]; t = np.dtype(CT[a['componentType']])
    return np.frombuffer(BIN, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
def mat(nd):
    m = np.eye(4); x, y, z, w = nd.get('rotation', (0, 0, 0, 1)); s = nd.get('scale', (1, 1, 1))
    m[:3, :3] = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]) * np.array(s); m[:3, 3] = nd.get('translation', (0, 0, 0)); return m
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)

# Everything becomes triangle soup in ship space, grouped by material: (tris, 3 corners, pos3+nor3+uv2)
soup = {}
def walk(i, M):
    nd = J['nodes'][i]; M = M @ mat(nd)
    if 'mesh' in nd:
        N = np.linalg.inv(M[:3, :3]).T; flip = np.linalg.det(M[:3, :3]) < 0
        for p in J['meshes'][nd['mesh']]['primitives']:
            A = p['attributes']; v = np.hstack([acc(A['POSITION']) @ M[:3, :3].T + M[:3, 3], unit(acc(A['NORMAL']) @ N.T), acc(A['TEXCOORD_0'])]); t = v[acc(p['indices']).ravel().astype(int)].reshape(-1, 3, 8)
            soup.setdefault(p['material'], []).append(t[:, ::-1] if flip else t)
    for c in nd.get('children', []): walk(c, M)
for r in J['scenes'][0]['nodes']: walk(r, np.eye(4))
soup = {k: np.concatenate(v) for k, v in soup.items()}
name = {m['name']: i for i, m in enumerate(J['materials'])}; pick = lambda *o: next(name[x] for x in o if x in name)
HULL, DARK, LIT = pick('Hull', 'AS_Hull'), pick('Dark', 'AS_Dark'), pick('Window', 'AS_RimLights'); PAINT = name.get('BluePaint', HULL)

# ---- detail pieces, built in a local frame: x along, y out of the hull, z across -------------------
def face(q): q = np.array(q, float); nr = np.cross(q[1] - q[0], q[2] - q[0]); nr = nr / (np.linalg.norm(nr) or 1); return [np.hstack([q[[0, a, a + 1]], np.tile(nr, (3, 1)), q[[0, a, a + 1]][:, [0, 2]] * .03]) for a in range(1, len(q) - 1)]
def box(l, h, w, bev=.12, y=0, x=0, z=0):
    b = min(bev, l * .3, w * .3); lo = [(-l/2, 0, -w/2), (-l/2, 0, w/2), (l/2, 0, w/2), (l/2, 0, -w/2)]; hi = [(-l/2+b, h, -w/2+b), (-l/2+b, h, w/2-b), (l/2-b, h, w/2-b), (l/2-b, h, -w/2+b)]
    o = np.array([x, y, z]); lo = [np.array(p) + o for p in lo]; hi = [np.array(p) + o for p in hi]; out = face(hi)
    for i in range(4): k = (i + 1) % 4; out += face([lo[i], lo[k], hi[k], hi[i]])
    return out
def lathe(prof, seg=12, x=0, z=0):
    out = []
    for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
        for i in range(seg):
            a, b = 2*np.pi*i/seg, 2*np.pi*(i+1)/seg; P = lambda r, y, t: (x + r*np.cos(t), y, z - r*np.sin(t))
            q = [P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r1, y1, a)]
            if r1 < 1e-6: q = q[:3]
            f = face(q)
            for t in f:  # smooth round the axis
                ny = t[0, 4]; rad = np.sqrt(max(0, 1 - ny * ny)); d = unit(np.stack([t[:, 0] - x, 0 * t[:, 0], t[:, 2] - z], 1)); d[np.hypot(t[:, 0]-x, t[:, 2]-z) < 1e-5] = t[0, [3, 4, 5]] * [1, 0, 1] / max(rad, 1e-6); t[:, 3:6] = d * rad; t[:, 4] = ny
            out += f
    return out
def bar(p, q, r, seg=6):
    p, q = np.array(p, float), np.array(q, float); d = unit(q - p); a = unit(np.cross(d, [0, 0, 1] if abs(d[2]) < .9 else [0, 1, 0])); b = np.cross(d, a); ring = [a*np.cos(t)*r + b*np.sin(t)*r for t in np.arange(seg)*2*np.pi/seg]; out = []
    for i in range(seg): k = (i+1) % seg; out += face([p+ring[i], p+ring[k], q+ring[k], q+ring[i]])
    return out + face([q + c for c in ring])
def plate(): l, w = rng.uniform(1.6, 4.2), rng.uniform(.9, 2.1); return [(HULL if rng.random() < .8 else PAINT, box(l, .14, w))] + ([(DARK, box(l*.5, .19, w*.3, .04))] if rng.random() < .35 else [])
def vent(): w = rng.uniform(1, 1.7); return [(HULL, box(2.2, .16, w + .3))] + [(DARK, box(.2, .26, w * .85, .05, x=-.8 + i * .4)) for i in range(5)]
def cluster(): return [(HULL if rng.random() < .65 else DARK, box(rng.uniform(.4, 1.5), rng.uniform(.15, .5), rng.uniform(.3, .9), x=rng.uniform(-1.2, 1.2), z=rng.uniform(-.8, .8))) for _ in range(rng.integers(3, 6))]
def dome(): r = rng.uniform(.45, .8); a = np.linspace(0, np.pi/2, 5); return [(DARK, lathe([(r*1.35, 0), (r*1.25, .16), (r, .18)], 14)), (HULL, lathe([(r*np.cos(t), .16 + r*.8*np.sin(t)) for t in a], 14))]
def mast(): h = rng.uniform(1.8, 3.4); return [(DARK, lathe([(.35, 0), (.25, .3), (.08, .4), (.05, h), (0, h)], 7) + bar((-.5, h*.7, 0), (.5, h*.7, 0), .04, 4) + bar((-.3, h*.86, 0), (.3, h*.86, 0), .04, 4)), (LIT, lathe([(.1, h), (.1, h+.16), (0, h+.2)], 6))]
def turret(): return [(HULL, lathe([(1.15, 0), (1.1, .3), (.9, .45), (0, .45)], 16) + box(1.5, .55, 1.0, .25, .42, -.1)), (DARK, lathe([(1.25, 0), (1.25, .1), (1.1, .12)], 16) + bar((.4, .72, .27), (2.2, .82, .27), .11) + bar((.4, .72, -.27), (2.2, .82, -.27), .11) + bar((1.7, .795, .27), (2.3, .825, .27), .16) + bar((1.7, .795, -.27), (2.3, .825, -.27), .16))]
def hatch(): return [(DARK, lathe([(.7, 0), (.66, .1), (.5, .12)], 12)), (HULL, lathe([(.5, .08), (.45, .14), (0, .16)], 12)), (LIT, box(.18, .1, .18, .03, x=.95))]
def conduit(): l = rng.uniform(3, 6); return [(DARK, bar((-l/2, .14, 0), (l/2, .14, 0), .13) + bar((-l/2, .14, .36), (l/2, .14, .36), .13)), (HULL, sum([box(.3, .34, .85, .06, x=x, z=.18) for x in (-l*.4, 0, l*.4)], []))]

T = np.concatenate(list(soup.values())); scene = RayMeshIntersector(trimesh.Trimesh(T[:, :, :3].reshape(-1, 3), np.arange(len(T)*3).reshape(-1, 3), process=False))
H = soup[HULL]; e1, e2 = H[:, 1, :3]-H[:, 0, :3], H[:, 2, :3]-H[:, 0, :3]; ar = np.linalg.norm(np.cross(e1, e2), axis=1)/2; size = np.ptp(T[:, :, 0])
up = np.abs(H[:, :, 4].mean(1)) > .85; c = (H[up][:, :, :3].mean(1) * ar[up][:, None]).sum(0) / max(ar[up].sum(), 1e-6)  # saucer centre
kinds = [(turret, 3, 2.6), (dome, 5, 1.5), (mast, 3, 1.2), (vent, 8, 1.8), (hatch, 7, 1.1), (conduit, 6, 3.2), (cluster, 12, 1.9), (plate, 34, 2.2)]; placed, extra = [], {}
k = np.clip(size / 85, .55, 1.25)
for fn, count, rad in ([] if LITE else kinds):
    done = 0; rad *= k
    for _ in range(count * 60):
        if done >= count: break
        i = rng.choice(len(H), p=ar/ar.sum()); u, v = rng.random(2); u, v = (1-u, 1-v) if u+v > 1 else (u, v); w = np.array([1-u-v, u, v]); p = w @ H[i, :, :3]; nr = unit(w @ H[i, :, 3:6])
        if p[2] < rad * .9 or any(np.linalg.norm(p-q) < (rad+r)*.8 for q, r in placed): continue
        if fn in (turret, mast) and abs(nr[1]) < .8: continue
        t = np.array([p[0]-c[0], 0, p[2]]) if abs(nr[1]) > .8 and abs(p[1]-c[1]) < size*.12 else np.array([1., 0, 0])
        if fn is turret: t = np.array([1., 0, 0])
        t = t - nr*(t @ nr)
        if np.linalg.norm(t) < .1: continue
        t = unit(t); b = np.cross(t, nr); foot = np.array([p + nr*3 + t*x*rad*.8 + b*z*rad*.8 for x, z in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1))])
        hit, ri, _ = scene.intersects_location(foot, np.tile(-nr, (5, 1)), multiple_hits=False)
        if len(ri) < 5: continue
        d = (foot[ri] - hit) @ nr
        if np.abs(d - 3).max() > .16*k: continue          # needs a nearly flat, unobstructed patch
        R = np.stack([t, nr, b], 1); placed.append((p, rad)); done += 1
        for m, tri in fn():
            a = np.array(tri); a[:, :, :3] = (a[:, :, :3]*k) @ R.T + p - nr*.05; a[:, :, 3:6] = a[:, :, 3:6] @ R.T; a[:, :, 6:] += rng.random(2)
            mir = a.copy(); mir[:, :, 2] *= -1; mir[:, :, 5] *= -1; extra.setdefault(m, []).extend([a, mir[:, ::-1]])
for m, v in extra.items(): soup[m] = np.concatenate([soup[m], *v])

# ---- split long edges so the baked shading has somewhere to live -------------------------------------
def split(t, L):
    for _ in range(4):
        ln = np.linalg.norm(t[:, [1, 2, 0], :3]-t[:, :, :3], axis=2) > L
        if not ln.any(): break
        out = [t[~ln.any(1)]]
        for mask in range(1, 8):
            s = t[(ln @ [1, 2, 4]) == mask]
            if not len(s): continue
            A, B, C = s[:, 0], s[:, 1], s[:, 2]; ab, bc, ca = (A+B)/2, (B+C)/2, (C+A)/2; f = {1: [(A, ab, C), (ab, B, C)], 2: [(A, B, bc), (A, bc, C)], 4: [(A, B, ca), (B, C, ca)], 3: [(A, ab, C), (ab, bc, C), (ab, B, bc)], 6: [(A, B, bc), (A, bc, ca), (bc, C, ca)], 5: [(A, ab, ca), (ab, B, ca), (B, C, ca)], 7: [(A, ab, ca), (ab, B, bc), (ca, bc, C), (ab, bc, ca)]}[mask]
            out += [np.stack(q, 1) for q in f]
        t = np.concatenate(out); t[:, :, 3:6] = unit(t[:, :, 3:6])
    return t
soup = {m: split(t, size/(7 if LITE else 16)) if m in (HULL, PAINT, DARK) else t for m, t in soup.items()}

# ---- ambient occlusion: 64 cosine-weighted rays a vertex ----------------------------------------------
T = np.concatenate(list(soup.values())); scene = RayMeshIntersector(trimesh.Trimesh(T[:, :, :3].reshape(-1, 3), np.arange(len(T)*3).reshape(-1, 3), process=False))
g = (np.arange(64)+.5)/64; ph = np.arange(64)*2.399963; rr = np.sqrt(g); local = np.stack([rr*np.cos(ph), rr*np.sin(ph), np.sqrt(1-g)], 1)
def bake(P, N):
    a = unit(np.cross(N, np.where(np.abs(N[:, :1]) > .8, [[0, 1., 0]], [[1., 0, 0]]))); b = np.cross(N, a); o = np.repeat(P + N*.06, 64, 0); D = (a[:, None]*local[None, :, :1] + b[:, None]*local[None, :, 1:2] + N[:, None]*local[None, :, 2:]).reshape(-1, 3); occ = np.zeros(len(o))
    for s in range(0, len(o), 400000):
        hit, ri, _ = scene.intersects_location(o[s:s+400000], D[s:s+400000], multiple_hits=False); d = np.linalg.norm(hit-o[s:s+400000][ri], axis=1); occ[s+ri] = np.clip(1 - d/(size*.2), 0, 1)**.6
    return 1 - occ.reshape(-1, 64).mean(1)
out, views, accs, prims = bytearray(), [], [], []
def put(a, ct, ty, target=None, norm=False, mm=False):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': a.nbytes, **({'target': target} if target else {})}); out.extend(a.tobytes()); A = {'bufferView': len(views)-1, 'componentType': ct, 'count': len(a) if a.ndim > 1 else a.size, 'type': ty}
    if norm: A['normalized'] = True
    if mm: A['min'], A['max'] = a.min(0).tolist(), a.max(0).tolist()
    accs.append(A); return len(accs)-1
tris = 0
for m, t in soup.items():
    q, inv = np.unique(np.round(t.reshape(-1, 8), 4), axis=0, return_inverse=True); ao = np.clip(bake(q[:, :3], unit(q[:, 3:6])), 0, 1)**1.35; ao = .16 + .84*ao; col = (np.stack([ao, ao, ao, np.ones_like(ao)], 1)*255).astype('u1'); nor = np.hstack([np.round(unit(q[:, 3:6])*127), np.zeros((len(q), 1))]).astype('i1'); tris += len(t)
    A = {'POSITION': put(q[:, :3].astype('<f4'), 5126, 'VEC3', 34962, mm=True)}; views[-1]; ni = put(nor, 5120, 'VEC3', 34962, True); views[-1]['byteStride'] = 4; A['NORMAL'] = ni; A['TEXCOORD_0'] = put(q[:, 6:].astype('<f4'), 5126, 'VEC2', 34962)
    lit = any(J['materials'][m].get('emissiveFactor', [0])) and 'Hull' not in J['materials'][m]['name']
    if not lit: A['COLOR_0'] = put(col, 5121, 'VEC4', 34962, True)
    prims.append({'attributes': A, 'indices': put(inv.ravel().astype('<u4'), 5125, 'SCALAR', 34963), 'material': m})
for im in J.get('images', []):
    v = J['bufferViews'][im['bufferView']]; d = np.frombuffer(BIN, 'u1', v['byteLength'], v.get('byteOffset', 0))
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d)}); out.extend(d.tobytes()); im['bufferView'] = len(views)-1
while len(out) % 4: out.append(0)
ext = sorted(set(J.get('extensionsUsed', [])) | {'KHR_mesh_quantization'})
G = {'asset': {'version': '2.0', 'generator': 'heliopause polish.py'}, 'extensionsUsed': ext, 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'name': 'Ship', 'mesh': 0}], 'meshes': [{'primitives': prims}], 'materials': J['materials'], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}], **{k: J[k] for k in ('images', 'textures', 'samplers') if k in J}}
js = json.dumps(G, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
open(dst, 'wb').write(struct.pack('<4sIIII', b'glTF', 2, 28+len(js)+len(out), len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + bytes(out))
print(dst.split('/')[-1], 'details', len(placed)*2, 'tris', tris, 'KB', (28+len(js)+len(out))//1024)
