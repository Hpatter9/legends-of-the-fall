"""The storyboard on one sheet: six stills, each at its full size, its beat and its words under it.
    python3 sheet.py      (after `sh run.sh 1,2,3,4,5,6 720 110`)"""
import os
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'docs', 'samples', 'vaelkhar-cathedral'); os.makedirs(OUT, exist_ok=True)
SAY = [('1. The host creeps in', 'A dark nave, torches, the camera low behind them.'), ('2. The stone is scales', 'A torch lifted to a pillar: a foreleg, and its claw.'), ('3. It breathes in', 'The ribs draw in, the torches lean, two eyes open.'), ('4. He stands up', 'The arches are wings. The roof goes, the windows burst.'), ('5. He hauls them down', 'Chains hook the host; the floor folds in after them.'), ('6. The claw comes down', 'On the hole, at us: here the film tears open.')]
W, H, G, T = 720, 1280, 24, 116; F = '/usr/share/fonts/truetype/dejavu/DejaVuSerif%s.ttf'; big, small = ImageFont.truetype(F % '-Bold', 34), ImageFont.truetype(F % '', 23)
s = Image.new('RGB', (3 * W + 4 * G, 2 * (H + T) + 3 * G), (10, 7, 14)); d = ImageDraw.Draw(s)
for i, (a, b) in enumerate(SAY):
    p = Image.open(os.path.join(HERE, 'work', f'board-{i + 1}.png')).convert('RGB'); assert p.size == (W, H), p.size
    x, y = G + i % 3 * (W + G), G + i // 3 * (H + T + G); s.paste(p, (x, y)); p.save(os.path.join(OUT, f'still-{i + 1}.jpg'), quality=93)
    d.text((x + 4, y + H + 14), a, font=big, fill=(236, 196, 110)); d.text((x + 4, y + H + 62), b, font=small, fill=(206, 194, 220))
s.save(os.path.join(OUT, 'storyboard.jpg'), quality=92); print(s.size)
