"""INTRO-FILM: the intro's words and sound, by its time in seconds (pure: no Blender). Few words, as a trailer has them: one line a shot,
none over the armies' lords, then the title.

A caption: (start, end, kind, text, small). Kinds as the Eidolon films' (`tools/eidolon-film/script.py`: 'title', 'line', 'quote', 'name'),
and 'logo', the game's name: LEGENDS OF THE over LAST KEEP, with rules and a glow.
The music: pieces of the game's own tracks (src/audio), each (file, from, at, length, volume), crossfaded where they meet; the hook of
the main theme arrives with the heroes (`victory`, the theme's hook on trumpets, horns and violins), the theme's music box under the plea
(`camp`, the theme slowed), its fragments under the lords (`boss`).
A sound: (at, file, volume) from src/sfx/cues.
"""

FPS = 24
# (each shot's length in frames, as film.py renders them; the cuts fall between)
SHOT_FRAMES = [108, 120, 132, 42, 42, 42, 108, 120, 132, 168]


def _cuts():
    out, f = [], 0
    for n in SHOT_FRAMES[:-1]:
        f += n
        out.append(f / FPS)
    return out


FILMS = {
    'intro': {
        'cuts': _cuts(),
        'captions': [
            (0.7, 4.1, 'line', 'The realm has fallen.', ''),
            (5.3, 9.1, 'line', 'One keep still stands.', ''),
            (10.4, 14.5, 'line', 'Nine armies close in.', ''),
            (20.9, 24.4, 'line', 'The king seals one last plea\u2026', ''),
            (25.6, 29.4, 'line', '\u2026carried by raven to every land.', ''),
            (30.9, 34.9, 'line', 'And heroes answer.', ''),
            (36.4, 42.25, 'logo', 'Legends of the', 'Last Keep'),
        ],
        'music': [
            ('villain.opus', 0.0, 0.0, 15.4, 0.55),
            ('boss.opus', 0.0, 14.9, 5.8, 0.6),
            ('camp.opus', 0.0, 20.1, 10.0, 0.7),
            ('victory.opus', 0.0, 29.6, 12.65, 0.75),
        ],
        'sounds': [
            (0.0, 'windGust-1.opus', 0.5), (0.2, 'crackle-1.opus', 0.6), (1.2, 'fireWhoosh-1.opus', 0.45),
            (4.6, 'windGust-2.opus', 0.4), (7.0, 'thunder-1.opus', 0.9),
            (9.7, 'earthRumble-1.opus', 0.6), (10.4, 'runeSlide-1.opus', 0.5), (11.6, 'runeSlide-2.opus', 0.5), (13.0, 'drumHit-1.opus', 0.6),
            (15.0, 'cineHit-1.opus', 0.9), (15.3, 'boneClatter-1.opus', 0.5),
            (16.75, 'cineHit-1.opus', 0.85), (16.85, 'fireBoom-1.opus', 0.7),
            (18.5, 'cineHit-1.opus', 0.9), (18.6, 'horn-1.opus', 0.55),
            (20.4, 'crackle-2.opus', 0.35), (21.2, 'ledger-1.opus', 0.5),
            (24.8, 'cineWhoosh-1.opus', 0.7), (25.0, 'rustle-1.opus', 0.6), (25.4, 'rustle-2.opus', 0.5), (25.6, 'windGust-2.opus', 0.45),
            (29.9, 'greatHorn-1.opus', 0.6),
            (36.3, 'cineHit-1.opus', 0.8), (36.5, 'holyChime-1.opus', 0.5),
        ],
    },
}
