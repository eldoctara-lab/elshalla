#!/usr/bin/env python3
"""يبني كل صور التطبيق من ملف واحد: artwork/icon-1024.png
الاستخدام: python3 make-artwork.py [path-to-icon.png]
بيطلّع: mipmaps + round + adaptive foreground + assets/icon.png + assets/splash.jpg
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'artwork', 'icon-1024.png')
APP_NAME = 'ناولني'
APP_NAME_EN = 'Nawelni'
BG = (4, 14, 32)

src = Image.open(SRC).convert('RGB')
if src.size != (1024, 1024):
    src = src.resize((1024, 1024), Image.LANCZOS)
os.makedirs(os.path.join(ROOT, 'artwork'), exist_ok=True)
src.save(os.path.join(ROOT, 'artwork', 'icon-1024.png'))

legacy = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
fg = {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432}

for d_, size in legacy.items():
    p = os.path.join(ROOT, 'res', 'mipmap-%s' % d_)
    os.makedirs(p, exist_ok=True)
    im = src.resize((size, size), Image.LANCZOS)
    im.save(os.path.join(p, 'ic_launcher.png'), optimize=True)
    r = im.convert('RGBA')
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size * 4 - 1, size * 4 - 1], fill=255)
    r.putalpha(mask.resize((size, size), Image.LANCZOS))
    r.save(os.path.join(p, 'ic_launcher_round.png'), optimize=True)
    # adaptive foreground: full bleed so the launcher mask crops it; the folder
    # artwork already sits inside the 66/108 safe zone of the source image.
    S = fg[d_]
    fgc = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    art = src.resize((S, S), Image.LANCZOS).convert('RGBA')
    fgc.paste(art, (0, 0), art)
    fgc.save(os.path.join(p, 'ic_launcher_foreground.png'), optimize=True)

src.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'artwork', 'icon-512.png'), optimize=True)
src.resize((192, 192), Image.LANCZOS).save(os.path.join(ROOT, 'assets', 'icon.png'), optimize=True)

W, H = 720, 1440
sp = Image.new('RGB', (W, H), BG)
d = ImageDraw.Draw(sp)
cx, cy = W // 2, int(H * 0.42)
maxr = int(H * 0.62)
for i in range(maxr, 0, -2):
    t = i / maxr
    col = (int(4 + 20 * (1 - t) ** 2), int(14 + 46 * (1 - t) ** 2), int(32 + 70 * (1 - t) ** 2))
    d.ellipse([cx - i, cy - i, cx + i, cy + i], fill=col)

tile = 300
icon = src.resize((tile, tile), Image.LANCZOS)
mask = Image.new('L', (tile * 4, tile * 4), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, tile * 4 - 1, tile * 4 - 1], radius=int(tile * 4 * 0.235), fill=255)
mask = mask.resize((tile, tile), Image.LANCZOS)

glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gx, gy = cx - tile // 2, cy - tile // 2 - 40
gd.rounded_rectangle([gx - 26, gy - 26, gx + tile + 26, gy + tile + 26], radius=int(tile * 0.30), fill=(60, 170, 255, 90))
glow = glow.filter(ImageFilter.GaussianBlur(40))
sp = Image.alpha_composite(sp.convert('RGBA'), glow)
sp.paste(icon, (gx, gy), mask)

d = ImageDraw.Draw(sp)
def load_font(names, size):
    for n in names:
        for base in ('/usr/share/fonts/truetype/noto/', '/usr/share/fonts/truetype/dejavu/'):
            p = base + n
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default()

f_ar = load_font(['NotoKufiArabic-Bold.ttf', 'NotoKufiArabic-Regular.ttf'], 92)
f_en = load_font(['DejaVuSans.ttf'], 30)

def center(text, font, y, fill):
    box = d.textbbox((0, 0), text, font=font)
    w = box[2] - box[0]
    d.text((cx - w / 2 - box[0], y), text, font=font, fill=fill)

center(APP_NAME, f_ar, cy + 190, (255, 255, 255))
center(APP_NAME_EN, f_en, cy + 330, (127, 168, 201))
sp.convert('RGB').save(os.path.join(ROOT, 'assets', 'splash.jpg'), quality=90, optimize=True, progressive=True)
print('artwork ok:', os.path.getsize(os.path.join(ROOT, 'assets', 'splash.jpg')), 'bytes splash')
