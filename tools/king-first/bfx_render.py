"""KING-FIRST art: render the new spells' Blender effects only (the rest of the effects keep their packed atlases).

    python3 tools/king-first/bfx_render.py            render every spell effect of the KING-FIRST spells that is missing or changed
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BFX = os.path.join(os.path.dirname(HERE), 'blender-fx')
sys.path.insert(0, BFX)
import build  # noqa: E402
from effects import EFFECTS  # noqa: E402
from render import stale  # noqa: E402

NEW = os.environ.get('KF_IDS', '').split(',') if os.environ.get('KF_IDS') else []


def kf_keys():
    sys.path.insert(0, HERE)
    from kf_ids import KF_SPELLS
    return [k for k in EFFECTS if k.startswith('spell-') and k.split('-')[1] in KF_SPELLS]


if __name__ == '__main__':
    keys = NEW or kf_keys()
    print(len(keys), 'effects', flush=True)
    build.render_all(keys, EFFECTS, stale)
    print('rendered', flush=True)
