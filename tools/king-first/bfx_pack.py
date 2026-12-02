"""KING-FIRST art: pack the new spells' Blender effects into atlases of their own, appended after the existing ones, and add their clips to
the manifest (src/render/blenderFxData.ts), leaving every existing atlas and clip byte for byte. Re-runnable: the pages it added last time are
replaced (tools/king-first/bfx_pages.json).

    python3 tools/king-first/bfx_render.py && python3 tools/king-first/bfx_pack.py
"""
import json
import os
import re
import shutil
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BFX = os.path.join(ROOT, 'tools', 'blender-fx')
sys.path.insert(0, BFX)
sys.path.insert(0, HERE)
from effects import EFFECTS  # noqa: E402
from pack import pack  # noqa: E402
from pixelate import pixelate  # noqa: E402
from kf_ids import KF_SPELLS  # noqa: E402

RAW = os.path.join(ROOT, 'out', 'blender-fx', 'raw')
ART = os.path.join(ROOT, 'src', 'art', 'fx', 'blender')
MANIFEST = os.path.join(ROOT, 'src', 'render', 'blenderFxData.ts')
LEDGER = os.path.join(HERE, 'bfx_pages.json')


def main():
    keys = [k for k in EFFECTS if k.startswith('spell-') and k.split('-')[1] in KF_SPELLS]
    src = open(MANIFEST).read()
    px = json.loads(re.search(r'BFX_PX: [^=]+= (\[.*?\]);', src).group(1))
    soft = json.loads(re.search(r'BFX_SOFT: [^=]+= (\[.*?\]);', src).group(1))
    core = json.loads(re.search(r'BFX_CORE: [^=]+= (\[.*?\]);', src).group(1))
    lines = src.split('\n')
    # (drop what this tool added before)
    old = json.load(open(LEDGER)) if os.path.exists(LEDGER) else {'px': [], 'soft': []}
    for i in sorted(old['px'], reverse=True):
        os.remove(os.path.join(ART, f'px-{i}.webp'))
        px.pop(i)
        core = [c for c in core if c != i]
    for i in sorted(old['soft'], reverse=True):
        os.remove(os.path.join(ART, f'soft-{i}.webp'))
        soft.pop(i)
    lines = [l for l in lines if not any(l.startswith(f"  'spell-{s}-") for s in KF_SPELLS)]
    items = []
    for key in keys:
        frames, glows, _ = pixelate(RAW, EFFECTS[key])
        items.append((EFFECTS[key], frames, glows))
    tmp = tempfile.mkdtemp()
    tman = os.path.join(tmp, 'data.ts')
    total, warn, tpx, tsoft = pack(items, tmp, tman)
    tsrc = open(tman).read()
    tcore = json.loads(re.search(r'BFX_CORE: [^=]+= (\[.*?\]);', tsrc).group(1))
    p0, s0 = len(px), len(soft)
    added = {'px': [], 'soft': []}
    for i in range(len(tpx)):
        shutil.copy(os.path.join(tmp, f'px-{i}.webp'), os.path.join(ART, f'px-{p0 + i}.webp'))
        added['px'].append(p0 + i)
    for i in range(len(tsoft)):
        shutil.copy(os.path.join(tmp, f'soft-{i}.webp'), os.path.join(ART, f'soft-{s0 + i}.webp'))
        added['soft'].append(s0 + i)
    px += tpx
    soft += tsoft
    core += [p0 + i for i in tcore]
    clips = {}
    for m in re.finditer(r"^  '([^']+)': (\{.*\}),$", tsrc, re.M):
        c = json.loads(m.group(2))
        c['a'] += p0
        if 'g' in c:
            c['g']['a'] += s0
        clips[m.group(1)] = c
    out = []
    for l in lines:
        if l.startswith('export const BFX_PX:'):
            l = re.sub(r'= \[.*\];', f'= {json.dumps(px)};', l)
        elif l.startswith('export const BFX_SOFT:'):
            l = re.sub(r'= \[.*\];', f'= {json.dumps(soft)};', l)
        elif l.startswith('export const BFX_CORE:'):
            l = re.sub(r'= \[.*\];', f'= {json.dumps(core)};', l)
        out.append(l)
    # (merged into the clips in key order)
    start = out.index('export const BFX_CLIPS: Readonly<Record<string, BfxClip>> = {') + 1
    end = out.index('};', start)
    rows = {re.match(r"^  '([^']+)'", l).group(1): l for l in out[start:end]}
    for k, c in clips.items():
        rows[k] = f"  '{k}': {json.dumps(c, separators=(', ', ': '))},"
    out[start:end] = [rows[k] for k in sorted(rows)]
    open(MANIFEST, 'w').write('\n'.join(out))
    json.dump(added, open(LEDGER, 'w'))
    print(f'{len(items)} effects into {len(tpx)} pixel atlases and {len(tsoft)} glow atlases ({total} bytes)')
    for k in warn:
        print('  warning:', k, 'touches its canvas edge')
    # (ON-FIGHTER: every clip that plays on a fighter is measured for how much of its body it covers, as the main build does after packing)
    import subprocess
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools/blender-fx/body_cover.py'), '0'], check=True, stdout=subprocess.DEVNULL)


if __name__ == '__main__':
    main()
