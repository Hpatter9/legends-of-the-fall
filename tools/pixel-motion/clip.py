"""PIXEL-MOTION: old and new attacks side by side at the game's own attack speed (the drawing of `motionRules.ts`, without the lean),
one column for an upright phone, four fighters a page.
  python3 tools/pixel-motion/clip.py out.mp4 group1"""
import importlib, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
import run
from pack import cells, colours, ROOT
SHEETS = open(ROOT + '/src/render/swingArt.ts').read()
UNITS = open(ROOT + '/src/sim/units.ts').read()
REG = open(ROOT + '/src/render/attackInbetweenArt.ts').read()
W, H, FPS, SECS, ROWS, K = 180, 168, 60, 4, 4, 2   # (four fighters a page, one under another, each page SECS long; 720 wide)
NAMES = {'hero_soldier': 'Knight', 'hero_samurai_archer': 'Archer', 'summon_wolf': 'Grey wolf (summoned)', 'summon_wolf_white': 'White wolf (summoned)', 'summon_direwolf': 'Dire wolf (summoned)', 'summon_wraith': 'Wraith (summoned)',
    'hero_res_wanderer': 'Wanderer (Alchemist)', 'hero_res_werewolf_brute': 'Werewolf, the brute'}
def called(sheet):
    base = sheet.removesuffix('_back'); return NAMES.get(base, base.replace('hero_res_', '').replace('mythic_', '').replace('_', ' ').capitalize()) + (', from behind' if base != sheet else '')
def side(im): o = Image.new('RGBA', (W, H)); o.paste(im, ((W - im.width)//2, H - 6 - im.height)); return o
def load(sheet):
    d = run.L[sheet]; w, h = d['w'], d['h']; own = lambda row, i: side(run.cel(sheet, row, i, w, h + 4).crop((0, 0, w, h)))
    m = re.search(rf"^  {sheet}: \{{ url: \w+, strike: ([\d.]+), key: (-?\d+), before: (\d+), after: (\d+), x: (-?\d+), y: (-?\d+), w: (\d+), h: (\d+)", SHEETS, re.M)
    s, key, b, a, x, y, cw, ch = map(float, m.groups()); key, b, a, x, y, cw, ch = map(int, (key, b, a, x, y, cw, ch)); st = Image.open(f'{ROOT}/src/art/swings/{sheet}.png').convert('RGBA'); new = []
    for i in range(b + a + (key < 0)):
        o = Image.new('RGBA', (W, H)); o.paste(st.crop((i*cw, 0, i*cw + cw, ch)), ((W - w)//2 + x, H - 6 - h + y)); new.append(o)
    n = d['counts']['attack']; tw = {}; r = re.search(rf'^  {sheet}: \{{ attack: (\w+)', REG, re.M)
    if r:
        t = Image.open(f'{ROOT}/src/art/attack-inbetweens/{r[1]}.png').convert('RGBA'); tw = {0: side(t.crop((0, 0, w, h))), n - 2: side(t.crop((w, 0, 2*w, h)))}
    front = d.get('front', sheet.removesuffix('_back')); atkof = {'summon_wolf': 'wolf_grey', 'summon_wolf_white': 'wolf_grey', 'summon_direwolf': 'wolf_black', 'summon_wraith': 'hk_ghost', 'hero_res_werewolf_brute': 'hero_res_werewolf'}; u = re.search(rf"sheet: '{atkof.get(front, front)}'.*?atkMs: (\d+)[^\n]*", UNITS); atk = int(u[1])
    ms = min(500 if 'shot:' in u[0] else 400, round(atk * .4)) + 250
    return dict(name=called(sheet), idle=own('idle', 0), keys=[own('attack', i) for i in range(n)], tw=tw, new=new, hit=new[-1] if key < 0 else own('attack', key), s=s, b=b, a=a, n=n, atk=atk, ms=ms)
def old(u, p):
    f = int(p * u['n']); return u['tw'].get(f, u['keys'][f]) if f in (0, u['n'] - 2) and p * u['n'] - f >= .6 else u['keys'][f]
def start(u): return min(u['s'] / u['n'], max(.3, (u['ms'] - 250) / u['ms'] - .02))
def new(u, p):
    f = start(u); to = min(1, max(f + .15, (u['ms'] - 250) / u['ms'] + .03))
    def pick(k, share, n): shown = max(1, min(n, int(share * u['ms'] / 33))); return int((min(shown - 1, int(k * shown)) + .5) * n / shown)
    if p < f: return u['new'][pick(p / f, f, u['b'])]
    return u['hit'] if p < to or not u['a'] else u['new'][u['b'] + pick((p - to) / (1 - to), 1 - to, u['a'])]
if __name__ == '__main__':
    out = sys.argv[1]; us = [load(s) for g in sys.argv[2:] for s in importlib.import_module(g).GROUP]
    size = (W * 2 * K, H * K * ROWS + 40); font = lambda n: ImageFont.load_default(n)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % size, '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for at in range(0, len(us), ROWS):
        page = us[at:at + ROWS]; base = Image.new('RGBA', size, (104, 118, 100, 255)); d = ImageDraw.Draw(base)
        d.rectangle((0, 0, size[0], 39), fill=(40, 46, 40))
        for x, word in ((W*K//2, 'Now'), (W*K*3//2, 'New')): d.text((x, 20), word, fill='white', font=font(26), anchor='mm')
        for i, u in enumerate(page): d.line((0, 40 + (i+1)*H*K, size[0], 40 + (i+1)*H*K), fill=(70, 80, 68), width=2); d.text((12, 48 + i*H*K), u['name'], fill='white', font=font(22))
        d.line((W*K, 40, W*K, size[1]), fill=(70, 80, 68), width=2); kept = {}
        for k in range(FPS * SECS):
            im = base.copy()
            for i, u in enumerate(page):
                t = (k * 1000 / FPS) % u['atk']; p = t / u['ms']
                for j, f in enumerate((old, new)):
                    c = f(u, p) if p < 1 else u['idle']
                    if id(c) not in kept: kept[id(c)] = c.resize((W*K, H*K), Image.Resampling.NEAREST)
                    im.alpha_composite(kept[id(c)], (j * W * K, 40 + i * H * K))
            ff.stdin.write(im.convert('RGB').tobytes())
    ff.stdin.close(); sys.exit(ff.wait())
