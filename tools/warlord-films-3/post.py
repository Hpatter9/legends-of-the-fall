"""WARLORD-FILMS-3: finishes a film from its frames with EIDOLON-FILM's own finish (`tools/eidolon-film/post.py`: the grade, the dips at
the cuts, the captions in the game's faces, the sound, the two encodings), run as it is with this folder's `script.py` in place of the
kit's.

Run: python3 tools/warlord-films-3/post.py <film> <frames dir> <out dir>
"""
import os, runpy, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import script  # (this folder's words and sound; the kit's post.py then finds it already loaded under the same name)

sys.modules['script'] = script
runpy.run_path(os.path.join(HERE, '..', 'eidolon-film', 'post.py'), run_name='__main__')
