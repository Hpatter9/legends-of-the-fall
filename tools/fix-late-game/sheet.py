# FIX-LATE-GAME: contact sheets of a walk's pictures, to look many over at once.
#   python3 tools/fix-late-game/sheet.py out/fix-late-game/maxed-393 [first] [last]   -> <dir>/sheets/sheet-NN.png (five pictures a sheet)
import sys, os, glob
from PIL import Image, ImageDraw

d = sys.argv[1]
lo = int(sys.argv[2]) if len(sys.argv) > 2 else 0
hi = int(sys.argv[3]) if len(sys.argv) > 3 else 9999
files = [f for f in sorted(glob.glob(os.path.join(d, '[0-9]*.png'))) if lo <= int(os.path.basename(f)[:4]) <= hi]
os.makedirs(os.path.join(d, 'sheets'), exist_ok=True)
PER = 5
for i in range(0, len(files), PER):
    ims = [Image.open(f).convert('RGB') for f in files[i:i + PER]]
    w, h = ims[0].size
    sheet = Image.new('RGB', (w * len(ims), h + 16), (0, 0, 0))
    dr = ImageDraw.Draw(sheet)
    for k, im in enumerate(ims):
        sheet.paste(im, (k * w, 16))
        dr.text((k * w + 4, 2), os.path.basename(files[i + k])[:-4], fill=(255, 255, 0))
    out = os.path.join(d, 'sheets', 'sheet-%04d.png' % int(os.path.basename(files[i])[:4]))
    sheet.save(out)
    print(out)
