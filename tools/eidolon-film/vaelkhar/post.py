"""EIDOLON-FILM-Vaelkhar: finishes a film with the kit's own finish (`../post.py`: the grade, the dips, the captions, the sound and the
encodings), reading this film's words and sound from `script.py` beside this file rather than the kit's.
Run: python3 tools/eidolon-film/vaelkhar/post.py <film> <frames dir> <out dir>"""
import importlib.util, os, runpy, sys
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('script', os.path.join(HERE, 'script.py'))
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
sys.modules['script'] = mod
sys.argv = [os.path.join(os.path.dirname(HERE), 'post.py')] + sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')
