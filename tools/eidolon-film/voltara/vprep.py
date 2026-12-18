"""EIDOLON-FILM, Voltara: the paintings her films are shot on, through the shared `../prep.py` (its `art` and `size`, its cache and its
delivered overrides in src/art/eidolon-film/), with Voltara's own sources added to its list. The game's faces made TrueType here too, so a
modelled thing that wants lettering (the clock's hours) can have it before the finish has run."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from PIL import Image
import prep as shared
from prep import ROOT, _trim, art, size

KEEP_EXTRA = 700


def _keep_tall():
    """The keep painting with more storm sky above it (its own top band mirrored upwards, darkened and softened, the seam blended), so a
    camera looking up past the painting's top edge sees cloud, not the card's edge. A pixel share of the painting, v, is at
    (KEEP_EXTRA + v * 1536) / (KEEP_EXTRA + 1536) of this one."""
    from PIL import ImageFilter
    import numpy as np
    im = Image.open(os.path.join(ROOT, 'src/art/cine/key-last-keep.webp')).convert('RGB')
    w, h = im.size
    band = im.crop((0, 0, w, KEEP_EXTRA)).transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(3))
    b = np.asarray(band, dtype=np.float32)
    fade = np.linspace(0.45, 0.85, KEEP_EXTRA, dtype=np.float32)[:, None, None]
    b *= fade
    out = Image.new('RGB', (w, h + KEEP_EXTRA))
    out.paste(Image.fromarray(b.clip(0, 255).astype(np.uint8)), (0, 0))
    out.paste(im, (0, KEEP_EXTRA))
    # (the seam blended over 90 pixels)
    o = np.asarray(out, dtype=np.float32)
    for i in range(90):
        k = i / 90
        y = KEEP_EXTRA - 45 + i
        o[y] = o[y] * (0.5 + 0.5 * abs(k - 0.5) * 2) + o[KEEP_EXTRA - 46 if k > 0.5 else KEEP_EXTRA + 45] * (0.5 - 0.5 * abs(k - 0.5) * 2)
    return Image.fromarray(o.clip(0, 255).astype(np.uint8))


shared.SOURCES.update({
    'last-keep-tall': _keep_tall,
    # (the keep on its hill at dusk, the sky full of weather: the tower the lightning keeps finding)
    'last-keep': lambda: Image.open(os.path.join(ROOT, 'src/art/cine/key-last-keep.webp')).convert('RGB'),
    # (the Lightning Heights: the crystal land the trial is fought on)
    'crystal': lambda: Image.open(os.path.join(ROOT, 'src/art/cine/land-crystal.webp')).convert('RGB'),
    'voltara': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/eidolons/voltara-figure.webp')).convert('RGBA')),
    # (Kwame, who answers her in the trial: the knight's painting, cut out)
    'kwame': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/heroes/knight-portrait.webp')).convert('RGBA')),
})


def fonts():
    """The game's display face as TrueType (the game ships WOFF2), where post.py and the clock's painting both look for it."""
    out = {}
    for family, weight, style in (('cinzel-decorative', 900, 'normal'), ('cinzel-decorative', 700, 'normal'), ('im-fell-english', 400, 'italic'), ('alegreya-sans', 700, 'normal'), ('alegreya-sans', 400, 'italic')):
        src = os.path.join(ROOT, f'node_modules/@fontsource/{family}/files/{family}-latin-{weight}-{style}.woff2')
        dst = os.path.join(ROOT, 'out', 'eidolon-film', 'fonts', f'{family}-{weight}-{style}.ttf')
        if os.path.exists(src) and not os.path.exists(dst):
            from fontTools.ttLib import TTFont
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            f = TTFont(src)
            f.flavor = None
            f.save(dst)
        out[(family, weight, style)] = dst
    return out


__all__ = ['art', 'size', 'fonts', 'ROOT']
