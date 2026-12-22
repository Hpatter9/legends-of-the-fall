# FIX-LATE-GAME: one sheet of the pictures of a walk whose names hold any of the words given.
#   python3 tools/fix-late-game/pick.py out/fix-late-game/day365-393 out.png castle-map heroes-field war-room
import sys, glob, os
from PIL import Image, ImageDraw
d, out, words = sys.argv[1], sys.argv[2], sys.argv[3:]
files = [f for f in sorted(glob.glob(os.path.join(d, '[0-9]*.png'))) if any(w in os.path.basename(f) for w in words)][:7]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].size
sheet = Image.new('RGB', (w * len(ims), h + 16), (0, 0, 0))
dr = ImageDraw.Draw(sheet)
for k, im in enumerate(ims):
    sheet.paste(im, (k * w, 16))
    dr.text((k * w + 4, 2), os.path.basename(files[k])[:-4], fill=(255, 255, 0))
sheet.save(out)
print(len(files), out)
