"""Turn portraits from tools/portraits.mjs into the small pictures the interface uses:  python3 tools/pack-ui.py outdir"""
import sys, glob, os
from PIL import Image
src, dst = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'assets', 'ui'); fleet = set(open(os.path.join(os.path.dirname(__file__), '..', 'js', 'data.js')).read().split('export const FOES')[0].split('export const FLEET')[1].replace(':', ' ').split())
for f in glob.glob(src + '/icon-*.png'): Image.open(f).save(f'{dst}/{os.path.basename(f)[:-4]}.webp', quality=82, method=6)
for f in glob.glob(src + '/thumb-*.png'):
    if os.path.basename(f)[6:-4] in fleet: Image.open(f).save(f'{dst}/{os.path.basename(f)[:-4]}.webp', quality=84, method=6)
