"""ART-WIRE-5: lays out and encodes the kings' montage film planned by montage.mjs beside it: ten tiles, five across and two down, each a
ruler standing on its turning disc as the field stands it (its feet `feetUp` of the king's height into the disc's top, the disc
anchored 0.42 down its cell), the beat's name over them. Written as H.264 MP4 by ffmpeg.

    python3 tools/combat-king/montage.py <plan.json> <out.mp4>
"""
import json, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

plan = json.load(open(sys.argv[1]))
OUT = sys.argv[2]
S = 2.3                          # screen px a field px
TW, TH = 256, 300                # a tile
HEAD = 44                        # the beat's name over the tiles
W, H = TW * 5, TH * 2 + HEAD
BG = (34, 28, 22)
NAMES = {'iron_stag': 'Iron Stag', 'ash_empress': 'Ash Empress', 'ember_sovereign': 'Ember Sovereign', 'frost_witch': 'Frost Witch',
         'gilded_necromancer': 'Gilded Necromancer', 'moon_oracle': 'Moon Oracle', 'rose_duchess': 'Rose Duchess',
         'starlit_empress': 'Starlit Empress', 'storm_corsair': 'Storm Corsair', 'sun_viper': 'Sun Viper'}
BEAT = {'idle': 'Idle', 'cast': 'Casting', 'revive': 'Raising a fallen hero', 'rise': 'The whole party rises', 'kneel': 'Kneeling in defeat'}


def font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


big, small = font(24), font(15)
sheets, discs = {}, {}


def frames_of(path):
    im = Image.open(path).convert('RGBA')
    c = im.height
    return [im.crop((i * c, 0, (i + 1) * c, c)) for i in range(im.width // c)]


def king(ruler, sheet, i, flip):
    key = (ruler, sheet)
    if key not in sheets:
        sheets[key] = frames_of(f'src/art/king-field/{ruler}-{sheet}.webp')
    fs = sheets[key]
    f = fs[min(i, len(fs) - 1)]
    h = round(plan['kingH'] * S)
    f = f.resize((h, h), Image.LANCZOS)
    return f.transpose(Image.FLIP_LEFT_RIGHT) if flip else f


def disc(ruler, i):
    if ruler not in discs:
        discs[ruler] = frames_of(f'src/art/fx/king-disc/{ruler}.webp')
    f = discs[ruler][i % len(discs[ruler])]
    w = round(f.width * plan['discW'] / 100 * S)
    return f.resize((w, w), Image.LANCZOS)


ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(plan['fps']), '-i', '-',
                       '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
for step in plan['schedule']:
    frame = Image.new('RGBA', (W, H), BG + (255,))
    d = ImageDraw.Draw(frame)
    d.text((W / 2, HEAD / 2), BEAT[step['pose']], font=big, fill=(240, 214, 150), anchor='mm')
    for n, (ruler, (sheet, i, flip, di)) in enumerate(zip(plan['rulers'], step['row'])):
        x0, y0 = (n % 5) * TW, HEAD + (n // 5) * TH
        top = y0 + TH - 78
        dk = disc(ruler, di)
        frame.alpha_composite(dk, (round(x0 + TW / 2 - dk.width / 2), round(top - 0.42 * dk.height)))
        k = king(ruler, sheet, i, flip)
        frame.alpha_composite(k, (round(x0 + TW / 2 - k.width / 2), round(top + plan['feetUp'] * plan['kingH'] * S - k.height)))
        d.text((x0 + TW / 2, y0 + TH - 22), NAMES[ruler], font=small, fill=(214, 196, 160), anchor='mm')
    ff.stdin.write(frame.convert('RGB').tobytes())
ff.stdin.close()
ff.wait()
print('montage', OUT, len(plan['schedule']), 'frames')
