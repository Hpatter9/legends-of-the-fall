"""ARMY-BROKEN-FILMS: each film's few words and its sound, by time (pure: no Blender), in the shape EIDOLON-FILM's finish reads
(`tools/eidolon-film/script.py`): a caption is (start, end, kind, text, small), a sound (at, cue file, volume), the music (file, from,
volume). The words are the game's own: the warlord's name (`src/sim/foes.ts`) and the army's clear title (`src/sim/sceneFamilies.ts`,
"Orc Warband: Routed").

Every film: the warlord falls (0 to 2.5 s), the banner (2.5 to 4.75 s), the table (4.75 to 7.5 s); the game's victory music under it.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from armies import ARMIES, BANNER, FALL, ORDER, TABLE

C1, C2 = FALL, FALL + BANNER

# (the warlord's fall: the blow at 0.2 s, then how he goes down)
FALL_SOUNDS = {
    'topple': [(0.2, 'bossImpact-1.opus', 0.8), (0.6, 'windGust-1.opus', 0.35), (1.5, 'slam-1.opus', 0.9), (1.55, 'deathThud-1.opus', 0.7)],
    'stone': [(0.2, 'bossImpact-1.opus', 0.8), (0.35, 'frostCrack-1.opus', 0.6), (1.5, 'deathStone-1.opus', 0.9), (1.55, 'wallBreak-1.opus', 0.7)],
    'undead': [(0.2, 'bossImpact-1.opus', 0.8), (0.5, 'deathBones-1.opus', 0.8), (0.9, 'shadowHum-1.opus', 0.6), (1.3, 'boneClatter-1.opus', 0.6)],
    'infernal': [(0.2, 'bossImpact-1.opus', 0.8), (0.45, 'deathBurn-1.opus', 0.9), (0.6, 'fireWhoosh-1.opus', 0.7)],
    'yokai': [(0.2, 'bossImpact-1.opus', 0.8), (0.45, 'shadowHum-2.opus', 0.7), (0.6, 'fireWhoosh-2.opus', 0.5), (1.4, 'holyChime-1.opus', 0.35)],
}
# (the banner's death, from the shot's start)
BANNER_SOUNDS = {
    'burn': [(0.1, 'fireWhoosh-1.opus', 0.7), (0.5, 'crackle-1.opus', 0.7), (1.2, 'crackle-2.opus', 0.6)],
    'crumble': [(0.1, 'frostCrack-1.opus', 0.5), (0.85, 'deathStone-2.opus', 0.7), (1.1, 'boneClatter-2.opus', 0.5)],
    'slash': [(0.38, 'bossSlash-1.opus', 0.9), (0.45, 'windGust-2.opus', 0.5)],
    'rot': [(0.1, 'rustle-1.opus', 0.7), (0.8, 'rustle-2.opus', 0.6), (1.4, 'rustle-3.opus', 0.5)],
    'snap': [(0.45, 'gateBreak-1.opus', 0.8), (0.55, 'windGust-1.opus', 0.5), (1.35, 'slam-2.opus', 0.8)],
    'hot': [(0.1, 'fireBoom-1.opus', 0.6), (0.8, 'frostCrack-2.opus', 0.6), (1.0, 'wallBreak-2.opus', 0.6)],
}
# (the piece goes over on the table)
TABLE_SOUNDS = [(1.05, 'hitHeavy-1.opus', 0.5), (1.1, 'drumHit-1.opus', 0.9), (1.2, 'cineHit-1.opus', 0.5)]


def _film(army):
    a = ARMIES[army]
    f, d = a['fall'], a['death']
    fall_key = army if army in FALL_SOUNDS else ('stone' if f.get('stone') else 'topple')
    death_key = 'hot' if d.get('hot') else d['kind']
    sounds = list(FALL_SOUNDS[fall_key])
    sounds += [(C1 + t, c, v) for t, c, v in BANNER_SOUNDS[death_key]]
    sounds += [(C2 + t, c, v) for t, c, v in TABLE_SOUNDS]
    return {
        'cuts': [C1, C2],
        'captions': [
            (0.55, 2.3, 'line', f"{a['boss_name']} falls.", ''),
            (C2 + 1.2, C2 + TABLE - 0.1, 'name', a['name'], a['word']),
        ],
        'music': ('victory.opus', 0.0, 0.5),
        'sounds': sounds,
    }


FILMS = {f'army-broken-{army}': _film(army) for army in ORDER}
