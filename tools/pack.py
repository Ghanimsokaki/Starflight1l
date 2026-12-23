"""Pack baked PNGs into the webp files the game loads, plus half-size copies for light graphics."""
import sys, glob, os
from PIL import Image
src = sys.argv[1]; root = os.path.join(os.path.dirname(__file__), '..', 'assets')
for f in glob.glob(src + '/*.png'):
    n = os.path.basename(f)[:-4]; kind, rest = n.split('-', 1); d = os.path.join(root, kind); os.makedirs(d, exist_ok=True); im = Image.open(f).convert('L' if n.endswith('-h') else 'RGB').convert('RGB')
    im.save(f'{d}/{rest}.webp', quality=86 if kind == 'sky' else 84, method=6)
    if not n.endswith('-h'): im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{d}/{rest}-s.webp', quality=80, method=6)
