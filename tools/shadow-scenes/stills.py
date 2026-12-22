# SHADOW-SCENES: the check's stills on sheets, named: python3 tools/shadow-scenes/stills.py <audit dir> [port] [across] writes <dir>/sheet-<port>-<n>.png
import json, sys
from PIL import Image, ImageDraw
d, port, cols = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else '8871', int(sys.argv[3]) if len(sys.argv) > 3 else 12
st = json.load(open(f'{d}/stills-{port}.json')); per = cols * 3; w = 200
for n in range(0, len(st), per):
    part = st[n:n + per]; h = int(Image.open(part[0][0]).height * w / Image.open(part[0][0]).width)
    s = Image.new('RGB', (cols * (w + 4), -(-len(part) // cols) * (h + 14)), 'white'); g = ImageDraw.Draw(s)
    for k, (f, name) in enumerate(part):
        x, y = k % cols * (w + 4), k // cols * (h + 14)
        s.paste(Image.open(f).convert('RGB').resize((w, h), Image.LANCZOS), (x, y + 12)); g.text((x + 2, y), name[:34], fill='black')
    s.save(f'{d}/sheet-{port}-{n // per}.png')
print(-(-len(st) // per), 'sheets')
