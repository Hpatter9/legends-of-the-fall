# FIRST-HOUR-4: the worst moments of the plays on one sheet. python3 tools/first-hour-4/contact.py out.jpg cols "caption=picture" ...
import sys, textwrap
from PIL import Image, ImageDraw, ImageFont
out, cols, cells = sys.argv[1], int(sys.argv[2]), [c.split('=', 1) for c in sys.argv[3:]]
W, PAD, CAP = 393, 14, 66
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
ims = []
for cap, f in cells:
    im = Image.open(f).convert('RGB')
    ims.append((cap, im.resize((W, round(im.height * W / im.width)))))
H = max(i.height for _, i in ims) + CAP + PAD
sheet = Image.new('RGB', (cols * (W + PAD) + PAD, -(-len(ims) // cols) * H + PAD), '#15120e')
d = ImageDraw.Draw(sheet)
for k, (cap, im) in enumerate(ims):
    x, y = PAD + (k % cols) * (W + PAD), PAD + (k // cols) * H
    for j, line in enumerate(textwrap.wrap(f'{k + 1}. {cap}', 42)[:3]):
        d.text((x, y + j * 20), line, fill='#e9dcc0', font=font)
    sheet.paste(im, (x, y + CAP))
sheet.save(out, quality=88)
