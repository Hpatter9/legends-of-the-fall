"""PIXEL-MOTION: old and new attacks side by side at the game's own attack speed (the drawing of `motionRules.ts`, without the lean).
  python3 tools/pixel-motion/clip.py out.mp4 group1"""
import importlib, math, os, re, subprocess, sys
from PIL import Image, ImageDraw
import run
from pack import cells, colours, ROOT
SHEETS = open(ROOT + '/src/render/swingArt.ts').read()
UNITS = open(ROOT + '/src/sim/units.ts').read()
REG = open(ROOT + '/src/render/attackInbetweenArt.ts').read()
W, H, FPS, SECS, COLS = 200, 160, 60, 7, 4
def side(im): o = Image.new('RGBA', (W, H)); o.paste(im, ((W - im.width)//2, H - 6 - im.height)); return o
def load(sheet, G):
    d = run.L[sheet]; w, h = d['w'], d['h']; own = lambda row, i: side(run.cel(sheet, row, i, w, h + 4).crop((0, 0, w, h)))
    m = re.search(rf"^  {sheet}: \{{ url: \w+, strike: (\d+), before: (\d+), after: (\d+), x: (-?\d+), y: (-?\d+), w: (\d+), h: (\d+)", SHEETS, re.M)
    s, b, a, x, y, cw, ch = map(int, m.groups()); st = Image.open(f'{ROOT}/src/art/swings/{sheet}.png').convert('RGBA'); new = []
    for i in range(b + a):
        o = Image.new('RGBA', (W, H)); o.paste(st.crop((i*cw, 0, i*cw + cw, ch)), ((W - w)//2 + x, H - 6 - h + y)); new.append(o)
    n = d['counts']['attack']; tw = {}; r = re.search(rf'^  {sheet}: \{{ attack: (\w+)', REG, re.M)
    if r:
        t = Image.open(f'{ROOT}/src/art/attack-inbetweens/{r[1]}.png').convert('RGBA'); tw = {0: side(t.crop((0, 0, w, h))), n - 2: side(t.crop((w, 0, 2*w, h)))}
    front = d.get('front', sheet); u = re.search(rf"sheet: '{front}'.*?atkMs: (\d+)[^\n]*", UNITS); atk = int(u[1])
    ms = min(500 if 'shot:' in u[0] else 400, round(atk * .4)) + 250
    return dict(name=sheet.replace('hero_res_', ''), idle=own('idle', 0), keys=[own('attack', i) for i in range(n)], tw=tw, new=new, s=s, b=b, a=a, n=n, atk=atk, ms=ms)
def old(u, p):
    f = int(p * u['n']); return u['tw'].get(f, u['keys'][f]) if f in (0, u['n'] - 2) and p * u['n'] - f >= .6 else u['keys'][f]
def new(u, p):
    f = u['s'] / u['n']; to = f + .15
    def pick(k, share, n): shown = max(1, min(n, int(share * u['ms'] / 33))); return int((min(shown - 1, int(k * shown)) + .5) * n / shown)
    if p < f: return u['new'][pick(p / f, f, u['b'])]
    return u['keys'][u['s']] if p < to else u['new'][u['b'] + pick((p - to) / (1 - to), 1 - to, u['a'])]
if __name__ == '__main__':
    out = sys.argv[1]; us = [load(s, g) for g in sys.argv[2:] for s in importlib.import_module(g).GROUP]
    rows = math.ceil(len(us) / COLS); size = (W * 2 * COLS, H * rows)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % size, '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    base = Image.new('RGBA', size, (104, 118, 100, 255)); d = ImageDraw.Draw(base)
    for i, u in enumerate(us):
        x, y = i % COLS * 2 * W, i // COLS * H; d.rectangle((x, y, x + 2*W - 1, y + H - 1), outline=(70, 80, 68)); d.text((x + 4, y + 3), u['name'] + ': now | new', fill='white')
    for k in range(FPS * SECS):
        im = base.copy()
        for i, u in enumerate(us):
            t = (k * 1000 / FPS) % u['atk']; p = t / u['ms']; x, y = i % COLS * 2 * W, i // COLS * H
            for j, f in enumerate((old, new)): im.alpha_composite(f(u, p) if p < 1 else u['idle'], (x + j * W, y))
        ff.stdin.write(im.convert('RGB').tobytes())
    ff.stdin.close(); sys.exit(ff.wait())
