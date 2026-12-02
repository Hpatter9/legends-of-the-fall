# KEEP-MAP design: draws the rough mock-up (docs/samples/keep-map/mockup.png, an upright phone at 393x852 drawn at 2x with notes
# beside it) and the plan guide the art prompts hand to ChatGPT (docs/samples/keep-map/guide.png, 1024x1536, the world frame).
# The geometry here is the design's (docs/design/keep-map.md): six sectors, three wall rings, ten plots. Run: python3 tools/keep-map/mockup.py
import math, os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'docs', 'samples', 'keep-map')
os.makedirs(OUT, exist_ok=True)

# The world frame: every painted layer is 1024x1536, the keep's centre at (512, 800).
CX, CY = 512, 800
RINGS = [(150, 165), (320, 345), (485, 570)]  # (rx, ry) of wall rings 0, 1, 2
BOUNDS = [0, 60, 120, 180, 240, 300]           # the six corner angles (degrees, 0 = east, counter-clockwise)
SECTORS = ['NE', 'N', 'NW', 'SW', 'S', 'SE']   # sector i spans BOUNDS[i] .. BOUNDS[i]+60
PLOT_IN, PLOT_OUT = (104, 84), (120, 96)          # plot footprints (world px), inner and outer
CENTRE = {s: BOUNDS[i] + 30 for i, s in enumerate(SECTORS)}

def V(a, ring):
    rx, ry = RINGS[ring]
    r = math.radians(a)
    return (CX + rx * math.cos(r), CY - ry * math.sin(r))

def plot_at(sector, inner):
    # inner plots between rings 0 and 1, outer between 1 and 2, on the sector's centre line (chords sit at cos 30 of the corner radius)
    k = 0.5 * (math.cos(math.radians(30)))
    a = math.radians(CENTRE[sector])
    lo, hi = (RINGS[0], RINGS[1]) if inner else (RINGS[1], RINGS[2])
    f = 0.5
    rx = (lo[0] * 0.866) * (1 - f) + (hi[0] * 0.866) * f
    ry = (lo[1] * 0.866) * (1 - f) + (hi[1] * 0.866) * f
    return (CX + rx * math.cos(a), CY - ry * math.sin(a))

def wall_poly(rings):
    pts = []
    for i, s in enumerate(SECTORS):
        k = rings[s]
        pts += [V(BOUNDS[i], k), V(BOUNDS[i] + 60, k)]
    return pts

def font(size, bold=False):
    name = 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'
    for d in ['/usr/share/fonts/truetype/dejavu', '/usr/share/fonts/dejavu']:
        p = os.path.join(d, name)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def dashed(d, pts, fill, width, dash=10, gap=8, closed=True):
    seq = pts + ([pts[0]] if closed else [])
    for (x1, y1), (x2, y2) in zip(seq, seq[1:]):
        L = math.hypot(x2 - x1, y2 - y1)
        n = max(1, int(L // (dash + gap)))
        for j in range(n + 1):
            t0 = j * (dash + gap) / L
            t1 = min(1, t0 + dash / L)
            if t0 >= 1: break
            d.line([(x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0), (x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1)], fill=fill, width=width)

# ------------------------------------------------------------------ the guide (world frame, for the art prompts and the fitting tool)
def guide():
    im = Image.new('RGB', (1024, 1536), (236, 232, 220))
    d = ImageDraw.Draw(im)
    f = font(22, True); fs = font(16)
    for i in range(6):
        a = BOUNDS[i]
        d.line([V(a, 0), (CX + 700 * math.cos(math.radians(a)), CY - 820 * math.sin(math.radians(a)))], fill=(200, 190, 170), width=1)
    for k, col in enumerate([(120, 60, 40), (150, 90, 50), (170, 120, 70)]):
        d.polygon([V(a, k) for a in BOUNDS], outline=col, width=5)
        for a in BOUNDS:
            x, y = V(a, k); d.ellipse([x - 14, y - 14, x + 14, y + 14], outline=col, width=3)
    x, y = V(270, 0); d.text((CX - 60, CY + 120), 'gate (south)', fill=(90, 60, 40), font=fs)
    for s in SECTORS:
        if s == 'S': continue
        for inner in (True, False):
            x, y = plot_at(s, inner)
            w, h = PLOT_IN if inner else PLOT_OUT
            d.rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], outline=(60, 110, 60), width=3)
            d.text((x - 30, y - 10), f"{s}{'1' if inner else '2'}", fill=(40, 90, 40), font=f)
    d.rectangle([CX - 80, CY - 70, CX + 80, CY + 60], outline=(40, 40, 120), width=4)
    d.text((CX - 26, CY - 12), 'KEEP', fill=(40, 40, 120), font=f)
    d.text((20, 20), 'KEEP-MAP world frame 1024x1536 (plan guide; north up, camera tilted ~55 deg down, light from upper left)', fill=(60, 50, 40), font=fs)
    d.text((20, 44), 'rings 0/1/2 = the three wall lines; circles = tower spots; green boxes = plot footprints', fill=(60, 50, 40), font=fs)
    im.save(os.path.join(OUT, 'guide.png'))

# ------------------------------------------------------------------ the mock-up
S2 = 2  # drawn at 2x
PW, PH = 393, 852
NOTES_W = 330

def mockup():
    W = (PW + NOTES_W) * S2
    im = Image.new('RGB', (W, PH * S2), (24, 26, 21))
    d = ImageDraw.Draw(im, 'RGBA')
    top, tabs = 92, 64
    my0, my1 = top, PH - tabs
    s = 0.40  # world px -> css px at this zoom
    ox, oy = PW / 2 - CX * s, (my0 + my1) / 2 - CY * s + 6

    def P(x, y):
        return ((ox + x * s) * S2, (oy + y * s) * S2)
    def PP(pts):
        return [P(x, y) for x, y in pts]

    # countryside
    d.rectangle([0, my0 * S2, PW * S2, my1 * S2], fill=(92, 120, 70))
    # river down the east side and the road to the gate
    river = [(980, -50), (930, 400), (990, 900), (900, 1600)]
    d.line(PP(river), fill=(70, 120, 160), width=int(26 * s * S2 * 2.2), joint='curve')
    gx, gy = V(270, 1)
    d.line(PP([V(270, min(1, 0)), (CX, 1600)]), fill=(170, 150, 110), width=int(34 * s * S2))
    for tx, ty in [(80, 200), (140, 330), (60, 1250), (930, 1350), (880, 220), (120, 1420), (300, 1460), (800, 1440)]:
        x, y = P(tx, ty); r = 9 * S2
        d.ellipse([x - r, y - r, x + r, y + r], fill=(52, 84, 46))

    # the example state: which ring each sector's wall stands at
    rings = {'N': 1, 'NE': 2, 'NW': 1, 'SW': 1, 'SE': 0}
    rings['S'] = min(rings['SE'], rings['SW'])
    poly = wall_poly(rings)
    # the town ground inside the wall
    d.polygon(PP(poly), fill=(176, 160, 128))
    # future wall lines, faint
    for k in (0, 1, 2):
        dashed(d, PP([V(a, k) for a in BOUNDS]), (240, 230, 200, 90), 2 * S2 // 2 + 1, dash=8 * S2, gap=7 * S2)
    # streets: radial from the keep to each plot, and the gate road
    keep_door = (CX, CY + 70)
    streets = []
    for sct in ['N', 'NE', 'NW', 'SW', 'SE']:
        streets.append([(CX, CY), plot_at(sct, True)])
    streets.append([plot_at('NE', True), plot_at('NE', False)])
    streets.append([(CX, CY), V(270, rings['S'])])
    ring_road = [plot_at(x, True) for x in ['NE', 'N', 'NW', 'SW']]
    streets.append(ring_road)
    for st in streets:
        d.line(PP(st), fill=(205, 190, 150), width=int(7 * S2))
    # gardens (inner ring, between plots)
    for gxw, gyw in [(390, 600), (650, 610), (330, 900)]:
        x, y = P(gxw, gyw); r = 9 * S2
        d.ellipse([x - r, y - r * 0.8, x + r, y + r * 0.8], fill=(98, 140, 72))
        d.ellipse([x - 3 * S2, y - 3 * S2, x + 3 * S2, y + 3 * S2], fill=(200, 80, 90))

    # the wall itself: thick stone line, towers at every corner of the polygon, gatehouse south
    d.line(PP(poly + [poly[0]]), fill=(120, 112, 100), width=6 * S2, joint='curve')
    d.line(PP(poly + [poly[0]]), fill=(160, 152, 136), width=3 * S2)
    seen = set()
    for x, y in poly:
        key = (round(x), round(y))
        if key in seen: continue
        seen.add(key)
        px, py = P(x, y); r = 5 * S2
        d.ellipse([px - r, py - r, px + r, py + r], fill=(140, 132, 118), outline=(80, 74, 66), width=S2)
    gxw, gyw = V(270, rings['S'])
    px, py = P(gxw, gyw)
    d.rectangle([px - 11 * S2, py - 7 * S2, px + 11 * S2, py + 7 * S2], fill=(126, 104, 80), outline=(70, 56, 42), width=S2)
    # a wall section going up (NE outer is being built): scaffold marks
    a0, a1 = V(0, 2), V(60, 2)
    for t in [0.2, 0.4, 0.6, 0.8]:
        x, y = a0[0] + (a1[0] - a0[0]) * t, a0[1] + (a1[1] - a0[1]) * t
        px, py = P(x, y)
        d.line([(px - 4 * S2, py - 6 * S2), (px + 4 * S2, py + 6 * S2)], fill=(190, 150, 80), width=S2)

    fb = font(9 * S2, True); fsm = font(7 * S2); fxs = font(6 * S2)
    # the keep
    kx, ky = P(CX, CY)
    d.rectangle([kx - 26 * S2, ky - 24 * S2, kx + 26 * S2, ky + 20 * S2], fill=(112, 104, 120), outline=(50, 46, 58), width=S2 * 2)
    d.rectangle([kx - 15 * S2, ky - 36 * S2, kx + 15 * S2, ky - 6 * S2], fill=(132, 124, 142), outline=(50, 46, 58), width=S2)
    d.polygon([(kx + 2 * S2, ky - 36 * S2), (kx + 2 * S2, ky - 50 * S2), (kx + 14 * S2, ky - 46 * S2), (kx + 2 * S2, ky - 42 * S2)], fill=(170, 40, 40))
    d.text((kx - 16 * S2, ky + 4 * S2), 'KEEP', fill=(255, 240, 210), font=fb)

    def building(sct, inner, name, lv, top, state='built'):
        x, y = plot_at(sct, inner)
        px, py = P(x, y)
        w, h = [v * s / 2 for v in (PLOT_IN if inner else PLOT_OUT)]
        if state == 'built':
            d.rectangle([px - w * S2, py - h * S2, px + w * S2, py + h * S2], fill=(150, 98, 70), outline=(70, 44, 30), width=S2)
            d.polygon([(px - w * S2, py - h * S2), (px, py - (h + 12) * S2), (px + w * S2, py - h * S2)], fill=(110, 60, 52))
            d.text((px - w * S2 + 3 * S2, py - 6 * S2), name, fill=(255, 244, 220), font=fsm)
            # level pips banner
            bx, by = px + (w - 4) * S2, py - (h + 10) * S2
            d.rounded_rectangle([bx - 2 * S2, by - 2 * S2, bx + 24 * S2, by + 10 * S2], radius=3 * S2, fill=(36, 34, 30, 230), outline=(219, 193, 139), width=S2)
            d.text((bx + 1 * S2, by - 1 * S2), f'{lv}/{top}', fill=(241, 217, 165), font=fxs)
        elif state == 'works':
            d.rectangle([px - w * S2, py - h * S2, px + w * S2, py + h * S2], fill=(120, 100, 76, 220), outline=(200, 160, 90), width=S2)
            for k in range(-int(w), int(w), 7):
                d.line([(px + k * S2, py - h * S2), (px + (k + 7) * S2, py + h * S2)], fill=(210, 170, 100), width=S2)
            d.text((px - w * S2 + 3 * S2, py - 12 * S2), name, fill=(255, 244, 220), font=fsm)
            d.text((px - w * S2 + 3 * S2, py + 1 * S2), '4:05', fill=(150, 200, 255), font=fsm)
        elif state == 'open':
            dashed(d, [(px - w * S2, py - h * S2), (px + w * S2, py - h * S2), (px + w * S2, py + h * S2), (px - w * S2, py + h * S2)], (255, 230, 150), S2 * 2, dash=5 * S2, gap=4 * S2)
            d.ellipse([px - 9 * S2, py - 9 * S2, px + 9 * S2, py + 9 * S2], fill=(60, 110, 70), outline=(255, 230, 150), width=S2)
            d.text((px - 4 * S2, py - 7 * S2), '+', fill=(255, 250, 230), font=fb)
        elif state == 'locked':
            dashed(d, [(px - w * S2, py - h * S2), (px + w * S2, py - h * S2), (px + w * S2, py + h * S2), (px - w * S2, py + h * S2)], (230, 230, 230, 110), S2, dash=4 * S2, gap=4 * S2)
            d.text((px - 4 * S2, py - 6 * S2), '·', fill=(230, 230, 230, 150), font=fb)

    building('N', True, 'Chapel', 2, 3)
    building('NE', True, 'Treasury', 3, 5)
    building('NE', False, 'Barracks', 1, 7, 'works')
    building('NW', True, 'Library', 1, 5)
    building('SW', True, 'Armoury', 4, 7)
    building('SE', True, '', 0, 0, 'open')
    building('N', False, '', 0, 0, 'open')
    building('NW', False, '', 0, 0, 'open')
    building('SW', False, '', 0, 0, 'open')
    building('SE', False, '', 0, 0, 'locked')

    # heroes on the streets and in the gardens (dots with a head)
    for hx, hy, col in [(512, 960, (220, 80, 70)), (450, 700, (80, 140, 220)), (600, 690, (230, 200, 80)), (380, 860, (170, 90, 200)),
                        (700, 560, (90, 200, 160)), (470, 930, (240, 150, 60)), (420, 610, (220, 220, 230)), (330, 1000, (120, 200, 90))]:
        px, py = P(hx, hy)
        d.ellipse([px - 3 * S2, py - 1 * S2, px + 3 * S2, py + 7 * S2], fill=col, outline=(20, 20, 20), width=1)
        d.ellipse([px - 2 * S2, py - 5 * S2, px + 2 * S2, py - 1 * S2], fill=(240, 210, 180), outline=(20, 20, 20), width=1)
    # Duchess in a garden
    px, py = P(650, 610)
    d.ellipse([px + 6 * S2, py - 2 * S2, px + 14 * S2, py + 3 * S2], fill=(245, 245, 240), outline=(30, 30, 30), width=1)

    # ---- the page chrome: top bar, Keep header, builders chip, buttons, tab bar
    d.rectangle([0, 0, PW * S2, 40 * S2], fill=(25, 28, 23))
    d.text((10 * S2, 12 * S2), '◆ 1,240 crowns', fill=(241, 217, 165), font=fb)
    d.text((PW * S2 - 118 * S2, 14 * S2), 'Version 0.6xx · abc123', fill=(150, 150, 140), font=fxs)
    d.rectangle([0, 40 * S2, PW * S2, top * S2], fill=(36, 38, 31))
    d.text((10 * S2, 46 * S2), 'The Keep', fill=(241, 234, 217), font=font(12 * S2, True))
    d.text((10 * S2, 66 * S2), 'Castle rank 11 of 46', fill=(192, 184, 164), font=fsm)
    d.rectangle([10 * S2, 80 * S2, 190 * S2, 85 * S2], fill=(60, 60, 50))
    d.rectangle([10 * S2, 80 * S2, 50 * S2, 85 * S2], fill=(219, 193, 139))
    for i, lab in enumerate(['Codex', 'Trophies']):
        x0 = (PW - 128 + i * 62) * S2
        d.rounded_rectangle([x0, 50 * S2, x0 + 56 * S2, 76 * S2], radius=4 * S2, fill=(48, 50, 41), outline=(117, 102, 74), width=S2)
        d.text((x0 + 8 * S2, 57 * S2), lab, fill=(241, 234, 217), font=fsm)
    # builders chip floating on the map
    d.rounded_rectangle([10 * S2, (top + 8) * S2, 190 * S2, (top + 32) * S2], radius=6 * S2, fill=(30, 34, 28, 230), outline=(219, 193, 139), width=S2)
    d.text((18 * S2, (top + 13) * S2), '⚒ Barracks Lv 1 · 4:05', fill=(150, 200, 255), font=fsm)
    # corner buttons: recentre and the ledger
    for i, lab in enumerate(['◎', '☰']):
        x0 = (PW - 52) * S2
        y0 = (my1 - 56 - i * 52) * S2
        d.rounded_rectangle([x0, y0, x0 + 44 * S2, y0 + 44 * S2], radius=6 * S2, fill=(36, 38, 31, 235), outline=(117, 102, 74), width=S2)
        d.text((x0 + 14 * S2, y0 + 12 * S2), lab, fill=(241, 217, 165), font=fb)
    d.rectangle([0, my1 * S2, PW * S2, PH * S2], fill=(25, 29, 23))
    d.line([(0, my1 * S2), (PW * S2, my1 * S2)], fill=(117, 102, 74), width=S2)
    for i, lab in enumerate(['Recruit', 'Heroes', 'Battle', 'Castle', 'Spells']):
        cx = (PW / 5) * (i + 0.5) * S2
        col = (241, 217, 165) if lab == 'Castle' else (170, 165, 150)
        d.text((cx - len(lab) * 3.4 * S2, (my1 + 24) * S2), lab, fill=col, font=fsm)

    # number markers on the phone, matching the notes
    marks = {1: P(CX, CY - 120), 2: P(*plot_at('SE', True)), 3: P(*plot_at('SE', False)), 4: P(*V(30, 2)), 5: P(*V(300, 1)),
             6: P(450, 700), 7: P(*plot_at('NE', False)), 8: (16 * S2, (top + 20) * S2), 9: ((PW - 30) * S2, (my1 - 82) * S2), 10: P(CX - 120, CY + 540)}
    for n, (x, y) in marks.items():
        x, y = x + 14 * S2, y - 14 * S2
        d.ellipse([x - 8 * S2, y - 8 * S2, x + 8 * S2, y + 8 * S2], fill=(200, 50, 50), outline=(255, 255, 255), width=S2)
        d.text((x - (3 if n < 10 else 6) * S2, y - 6 * S2), str(n), fill=(255, 255, 255), font=fsm)

    # ---- the notes column
    nx = (PW + 14) * S2
    d.text((nx, 18 * S2), 'KEEP-MAP mock-up (393x852, drawn at 2x)', fill=(241, 217, 165), font=font(10 * S2, True))
    notes = [
        (1, 'The keep, always in the middle. Tap: the Keep card (ruler, rank, Codex, Trophies). Grows in three looks with castle rank.'),
        (2, 'An open plot (+). Tap: a card listing every unplaced building with its cost, time and effect.'),
        (3, 'Outer plots open once the inner plot on that side stands. Locked plots are faint.'),
        (4, 'The wall: one straight run per side (six sides), a tower at every corner. Building on a side pushes that run out a ring.'),
        (5, 'The gate side (south) follows its lower neighbour; the road to the gate comes up from the bottom.'),
        (6, 'Heroes (and Duchess) roam the streets and gardens on a path graph. Tap one: its hero card.'),
        (7, 'Works in progress: scaffolding, the clock, and the wall section going up in timber.'),
        (8, 'The builders chip: what is being built and the time left. Tap: that building\'s card.'),
        (9, 'Recentre and the Buildings ledger (the list view kept from today, for quick upgrades).'),
        (10, 'Faint dashed lines: where the wall can still go (rings 1 and 2).'),
    ]
    y = 46 * S2
    fn = font(7 * S2)
    for n, text in notes:
        d.ellipse([nx, y, nx + 14 * S2, y + 14 * S2], fill=(200, 50, 50))
        d.text((nx + (4 if n < 10 else 1) * S2, y + 2 * S2), str(n), fill=(255, 255, 255), font=fn)
        words, line, ly = text.split(), '', y
        for w in words:
            t = (line + ' ' + w).strip()
            if d.textlength(t, font=fn) > (NOTES_W - 40) * S2:
                d.text((nx + 20 * S2, ly), line, fill=(230, 224, 208), font=fn); ly += 10 * S2; line = w
            else:
                line = t
        d.text((nx + 20 * S2, ly), line, fill=(230, 224, 208), font=fn)
        y = ly + 18 * S2
    y += 6 * S2
    d.text((nx, y), 'Example state:', fill=(241, 217, 165), font=font(8 * S2, True)); y += 14 * S2
    for t in ['NE side at ring 2 (Treasury, Barracks going up);', 'N, NW, SW at ring 1; SE at ring 0;', 'so the gate side sits at ring 0 (min of SE, SW).',
              'Five building sides x two plots = ten plots,', 'one for each of the ten sites. The map pans;', 'the page never scrolls.']:
        d.text((nx, y), t, fill=(200, 194, 178), font=fn); y += 11 * S2
    im.save(os.path.join(OUT, 'mockup.png'))

guide()
mockup()
print('wrote', OUT)
