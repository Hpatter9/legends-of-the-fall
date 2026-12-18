"""INTRO-FILM: the intro's words and sound, by its time in seconds (pure: no Blender). Few words, as a trailer has them: one line a shot,
none over the armies' lords, then the title. Its second cut (docs/notes/intro-film-v2.md): the hook, the threat, the turn, the rise, the
peak, in 35.6 s (its third pass: the heroes' beats held 1.125 s each, two beats of the victory theme, and cut on its beat).

A caption: (start, end, kind, text, small). Kinds as the Eidolon films' (`tools/eidolon-film/script.py`: 'title', 'line', 'quote', 'name'),
and 'logo', the game's name: LEGENDS OF THE over LAST KEEP, with rules and a glow.
The music: pieces of the game's own tracks (src/audio), each (file, from, at, length, volume), crossfaded where they meet; the hook of
the main theme arrives with the heroes (`victory`, the theme's hook on trumpets, horns and violins), the theme's music box under the plea
(`camp`, the theme slowed), its fragments under the lords (`boss`).
A sound: (at, file, volume) from src/sfx/cues.
"""

FPS = 24
# (each shot's length in frames, as film.py renders them, in order; the cuts fall between)
SHOT_FRAMES = [
    ('siege', 120), ('table', 108), ('lord_lichKing', 36), ('lord_demonLord', 34), ('lord_orcWarlord', 32), ('plea', 90),
    ('ravens', 96), ('heroes', 72), ('beat', 27), ('beat', 27), ('beat', 27), ('beat', 27), ('beat', 27), ('title', 132),
]
SHOTS = {name: n / FPS for name, n in SHOT_FRAMES}


def _starts():
    out, f = [], 0
    for _, n in SHOT_FRAMES:
        out.append(f / FPS)
        f += n
    return out, f / FPS


STARTS, TOTAL = _starts()
# (the victory theme, 108 to the minute, laid so a beat of it falls on each cut between the heroes' beats: two beats a hero)
VICTORY_BEAT = 60 / 108
VICTORY_AT = STARTS[8] - 6 * VICTORY_BEAT
CUTS = STARTS[1:]
# (the cut into each warlord, out of the last into the plea's white, and between the heroes' beats: hard, no dip through black)
HARD = STARTS[2:6] + STARTS[8:13]

FILMS = {
    'intro': {
        'cuts': CUTS,
        'hard': HARD,
        'captions': [
            (0.8, 2.6, 'line', 'The realm has fallen.', ''),
            (2.9, 4.8, 'line', 'One keep still stands.', ''),
            (5.4, 8.6, 'line', 'Nine armies close in.', ''),
            (14.3, 17.5, 'line', 'The king sends one last plea\u2026', ''),
            (STARTS[6] + 0.5, STARTS[7] - 0.2, 'line', '\u2026to every land.', ''),
            (STARTS[7] + 0.35, STARTS[8] - 0.1, 'line', 'And heroes answer.', ''),
            (STARTS[13] - 0.2, TOTAL, 'logo', 'Legends of the', 'Last Keep'),
        ],
        # (a lightning flash, a hit of white at each warlord, and the last one blown to white for the plea to come out of)
        'flashes': [
            (0.35, 0.25, (0.85, 0.88, 1.0)), (STARTS[2], 0.18, (1.0, 1.0, 1.0)), (STARTS[3], 0.18, (1.0, 0.9, 0.8)),
            (STARTS[4], 0.18, (1.0, 0.95, 0.85)), (STARTS[5] - 0.04, 0.55, (1.0, 1.0, 1.0)),
        ],
        # (no glow over the heroes' close beats: sharp, their pale cloth not washed out)
        'glow': [(STARTS[8], STARTS[13], 0.0)],
        # (the air over the near fires wavering)
        'shimmer': [
            (1.2, 5.0, 0.55, 0.45, 1.0, 0.9, 3.0), (1.2, 5.0, 0.0, 0.5, 0.42, 0.92, 2.5),
            (STARTS[3], STARTS[4], 0.0, 0.25, 0.25, 0.8, 2.0), (STARTS[3], STARTS[4], 0.75, 0.25, 1.0, 0.8, 2.0),
        ],
        'music': [
            ('villain.opus', 0.0, 0.0, 9.9, 0.55),
            ('boss.opus', 0.0, 9.3, 4.6, 0.62),
            ('camp.opus', 0.0, 13.5, STARTS[7] + 0.15 - 13.5, 0.7),
            ('victory.opus', 0.0, VICTORY_AT, TOTAL - VICTORY_AT, 0.75),
        ],
        'sounds': [
            (0.0, 'windGust-1.opus', 0.5), (0.3, 'thunder-1.opus', 0.95), (1.0, 'crackle-1.opus', 0.6), (1.1, 'trebLoose-1.opus', 0.5),
            (1.2, 'fireWhoosh-1.opus', 0.45), (2.6, 'wallHit-1.opus', 0.55), (3.4, 'wallHit-2.opus', 0.5), (3.9, 'thunder-1.opus', 0.45),
            (4.3, 'wallHit-3.opus', 0.5),
            (5.0, 'earthRumble-1.opus', 0.5), (5.2, 'runeSlide-1.opus', 0.5), (5.8, 'runeSlide-2.opus', 0.5), (6.5, 'runeSlide-1.opus', 0.45),
            (7.2, 'runeSlide-2.opus', 0.45), (STARTS[1] + 3.55, 'slam-1.opus', 0.85), (STARTS[1] + 3.57, 'earthRumble-1.opus', 0.5),
            (STARTS[2], 'cineHit-1.opus', 0.9), (STARTS[2] + 0.05, 'boneClatter-1.opus', 0.5),
            (STARTS[3], 'cineHit-1.opus', 0.9), (STARTS[3] + 0.05, 'fireBoom-1.opus', 0.7),
            (STARTS[4], 'bossImpact-1.opus', 0.9), (STARTS[4] + 0.05, 'horn-1.opus', 0.55),
            (STARTS[5] + 0.3, 'crackle-2.opus', 0.35), (STARTS[5] + 1.0, 'rustle-1.opus', 0.5), (STARTS[5] + 2.15, 'rustle-2.opus', 0.6),
            (STARTS[5] + 2.7, 'cineWhoosh-1.opus', 0.65),
            (STARTS[6], 'rustle-1.opus', 0.6), (STARTS[6] + 0.15, 'rustle-2.opus', 0.5), (STARTS[6] + 0.3, 'windGust-2.opus', 0.45),
            (STARTS[6] + 0.5, 'cineWhoosh-1.opus', 0.5),
            (STARTS[7] - 0.35, 'greatHorn-1.opus', 0.6),
            (STARTS[8], 'arrowFly-1.opus', 0.4), (STARTS[9], 'swingSword-1.opus', 0.45), (STARTS[10], 'swingSword-2.opus', 0.45),
            (STARTS[11], 'frostCrack-1.opus', 0.35), (STARTS[12], 'holyChime-2.opus', 0.35),
            (STARTS[13], 'cineHit-1.opus', 0.8), (STARTS[13] - 0.2, 'holyChime-1.opus', 0.5),
        ],
    },
}
