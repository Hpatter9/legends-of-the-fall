# SHADOW-SCENES: each land's painting as a thumbnail of a few hundred bytes, kept in the code, so a film's window is coloured without waiting for the
# painting to be read: python3 tools/shadow-scenes/tints.py (after a land's painting changes); writes src/render/shadowTints.ts
import base64, io, re
from PIL import Image
src = open('src/render/paintedArt.ts').read()
at = dict(re.findall(r"import (\w+) from '\.\./(art/[^']+)'", src))
lands = {k: at[v] for k, v in re.findall(r"^  (\w+): (land_\w+|overlookUrl),", src, re.M)}
lands |= {f'place:{k}': at[v] for k, v in re.findall(r"^  (\w+): \{ url: (\w+)", src, re.M) if v in at}
out = ["// Written by tools/shadow-scenes/tints.py from the lands' paintings (do not edit by hand): each a thumbnail, for the panes' colours (SHADOW-SCENES).", 'export const LAND_TINTS: Readonly<Record<string, string>> = {']
for k, p in sorted(lands.items()):
    b = io.BytesIO()
    Image.open('src/' + p).convert('RGB').resize((32, 48), Image.LANCZOS).save(b, 'WEBP', quality=72, method=6)
    out.append(f"  '{k}': 'data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}',")
open('src/render/shadowTints.ts', 'w').write('\n'.join(out + ['};', '']))
print(len(lands), 'lands,', sum(map(len, out)), 'bytes')
