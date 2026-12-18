"""EIDOLON-FILM, Nivra: the paintings Nivra's films are shot on, added to the shared prep (`../prep.py`, imported, not edited): her figure
trimmed to herself, the snowy road up to the Rookery, and its far peaks cut from the top of the same painting for the mere's horizon. A
painting delivered later under one of these names in `src/art/eidolon-film/` is used in its place, as the shared prep does
(docs/notes/eidolon-film-nivra-art-prompts.md asks for them)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from PIL import Image, ImageEnhance
import prep
from prep import ROOT, _trim

prep.SOURCES.update({
    'nivra': lambda: _trim(Image.open(os.path.join(ROOT, 'src/art/eidolons/nivra-figure.webp')).convert('RGBA')),
    # (the Rookery's road under snow: the land's painting, its torches the one warm thing in it)
    'nivra-road': lambda: Image.open(os.path.join(ROOT, 'src/art/cine/land-snow.webp')).convert('RGB'),
    # (the mere's far shore: the top third of the snow painting, its peaks and sky, cooled and darkened to the night)
    'nivra-peaks': lambda: ImageEnhance.Brightness(Image.open(os.path.join(ROOT, 'src/art/cine/land-snow.webp')).convert('RGB').crop((0, 0, 1024, 560))).enhance(0.8),
})

art, size = prep.art, prep.size
