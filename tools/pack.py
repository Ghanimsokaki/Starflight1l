"""Pack baked PNGs into the webp files the game loads, plus half-size copies for light graphics."""
import sys, glob, os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
src = sys.argv[1]; root = os.path.join(os.path.dirname(__file__), '..', 'assets')
def pack(f):
    n = os.path.basename(f)[:-4]; kind, rest = n.split('-', 1); d = os.path.join(root, kind); os.makedirs(d, exist_ok=True); im = Image.open(f).convert('L' if n.endswith('-h') else 'RGB').convert('RGB')
    full = 3072 if kind == 'sky' else 2048   # anything larger is kept as an extra file for high graphics only
    if im.width > full: im.save(f'{d}/{rest}-x.webp', quality=80, method=6); im = im.resize((full, full // 2), Image.LANCZOS)
    im.save(f'{d}/{rest}.webp', quality=86 if kind == 'sky' else 84, method=6)
    if not n.endswith('-h'): im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{d}/{rest}-s.webp', quality=80, method=6)
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as pool: list(pool.map(pack, glob.glob(src + '/*.png')))
