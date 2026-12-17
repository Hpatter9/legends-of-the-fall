"""WARLORD-FILMS-1: each film's words and sound, by its time in seconds (pure: no Blender). A title, a line and the warlord's name with his
title, as a trailer has them. The words are the game's own: each army's title and setup line from its story film (src/sim/sceneFamilies.ts,
shortened), each boss's name (src/sim/foes.ts) and title line (src/render/bossTitles.ts).

A caption: (start, end, kind, text, small), laid by the kit's caption faces (tools/eidolon-film/post.py). A sound: (at, file, volume) from
src/sfx/cues, or (at, file, volume, rate) played at `rate` of its speed (the bell: the game's chime an octave down). The music: (file, from,
volume) from src/audio. `cuts`: the dips through black between shots (film.py's shots are 4.5, 4.5 and 6 s).
"""

ORC_DRUMS = [0.3, 0.9, 1.2, 1.5, 2.1, 2.7, 3.0, 3.3, 3.9, 4.2] + [4.5 + b for b in (0.0, 0.6, 1.2, 1.8, 2.4, 3.0, 3.6, 4.2)]

FILMS = {
    'warlord-orcs': {
        'cuts': [4.5, 9.0],
        'captions': [
            (0.8, 4.0, 'title', 'The Red Tusk Rides', 'The Orc Warband'),
            (5.3, 8.4, 'line', 'Smoke on the horizon. Drums.', ''),
            (13.0, 15.0, 'name', 'Orc Warlord', 'Lord of the Red Tusk'),
        ],
        'music': ('boss.opus', 0.0, 0.4),
        'sounds': [(0.0, 'greatHorn-1.opus', 0.7)] + [(b, f'drumHit-{1 + i % 2}.opus', 0.95 if i % 3 == 0 else 0.75) for i, b in enumerate(ORC_DRUMS)]
                  + [(6.6, 'crowdCheer-1.opus', 0.45), (9.0, 'windGust-1.opus', 0.5), (9.3, 'earthRumble-1.opus', 0.8), (9.6, 'fireWhoosh-2.opus', 0.8),
                     (9.8, 'fireBoom-1.opus', 0.7)] + [(9.0 + s, 'hitHeavy-1.opus', 0.55) for s in (1.3, 1.9, 2.5, 3.1)]
                  + [(12.9, 'bossImpact-1.opus', 1.0), (12.9, 'fireBoom-2.opus', 0.6)],
    },
    'warlord-undead': {
        'cuts': [4.5, 9.0],
        'captions': [
            (0.8, 4.0, 'title', 'The Graves Open', 'The Undead Legion'),
            (5.3, 8.5, 'line', 'The graves along the old road have been opened from the inside.', ''),
            (12.8, 15.0, 'name', 'Lich King', 'The Frozen Crown'),
        ],
        'music': ('opening.opus', 0.0, 0.55),
        'sounds': [(0.0, 'windGust-1.opus', 0.5), (0.5, 'holyChime-1.opus', 1.0, 0.5), (2.5, 'holyChime-2.opus', 0.9, 0.45),
                   (4.6, 'shadowHum-1.opus', 0.6), (4.9, 'boneClatter-1.opus', 0.8), (5.9, 'boneClatter-2.opus', 0.8), (6.6, 'deathBones-1.opus', 0.6),
                   (7.4, 'boneClatter-1.opus', 0.7), (9.1, 'frostCrack-1.opus', 0.8), (9.9, 'frostCrack-2.opus', 0.7), (10.2, 'shadowHum-2.opus', 0.7),
                   (11.6, 'frostShatter-1.opus', 0.8), (12.6, 'bossSkill-1.opus', 0.8), (12.8, 'holyChime-1.opus', 0.7, 0.4)],
    },
    'warlord-beasts': {
        'cuts': [4.5, 9.0],
        'captions': [
            (0.8, 4.0, 'title', 'The Thundering Herd', 'The Beast Packs'),
            (5.6, 8.6, 'line', 'The grass lies flat in a line that points at the keep.', ''),
            (12.8, 15.0, 'name', 'Boar King', 'King of the Thundering Herd'),
        ],
        'music': ('battle.opus', 0.0, 0.38),
        'sounds': [(0.0, 'windGust-2.opus', 0.6), (1.0, 'rustle-1.opus', 0.7), (2.2, 'rustle-2.opus', 0.7), (3.2, 'rustle-3.opus', 0.7),
                   (5.5, 'wolfHowl-1.opus', 0.9), (6.3, 'wolfHowl-2.opus', 0.7), (7.6, 'windGust-1.opus', 0.4),
                   (9.0, 'earthRumble-1.opus', 0.9), (10.3, 'earthRumble-2.opus', 0.9), (10.6, 'steps-1.opus', 0.7), (11.3, 'steps-2.opus', 0.7),
                   (12.6, 'slam-1.opus', 0.9), (12.6, 'bossImpact-1.opus', 1.0)],
    },
}
