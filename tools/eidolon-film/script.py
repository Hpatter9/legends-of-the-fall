"""EIDOLON-FILM: each film's words and sound, by its time in seconds (pure: no Blender). Few words, as a trailer has them: a title, a
line, a name. Their words are the chain's own (src/sim/eidolonChainData.ts, src/sim/chainBattleData.ts), shortened.

A caption: (start, end, kind, text, small). Kinds: 'title' (big, the display face, spaced), 'line' (a sentence, the italic book face),
'quote' (spoken, in quotation marks), 'name' (the Eidolon's name, biggest, with its epithet under it).
A sound: (at, file, volume) from src/sfx/cues; the music: (file, from, volume) from src/audio.
"""

FILMS = {
    'askel-prologue': {
        'cuts': [5.0, 10.0],
        'captions': [
            (0.9, 4.4, 'title', 'The Hearth Below', "Askel's chain"),
            (5.7, 9.4, 'line', 'Under the Rookery floor, something breathes.', ''),
            (12.2, 15.6, 'name', 'Askel', 'The Cinderhound'),
        ],
        'music': ('solemn.opus', 0.0, 0.55),
        'sounds': [(0.0, 'windGust-1.opus', 0.6), (6.6, 'earthRumble-1.opus', 0.8), (10.4, 'earthRumble-2.opus', 0.9), (11.4, 'fireBoom-1.opus', 0.9),
                   (11.6, 'fireWhoosh-2.opus', 0.8), (12.6, 'wolfHowl-1.opus', 0.7)],
    },
    'askel-trial': {
        'cuts': [5.0, 10.0],
        'captions': [
            (0.9, 4.4, 'title', 'The Kennel Fires', "Askel's chain"),
            (7.4, 9.8, 'quote', "The fire's kennel is mine.", 'The Ash-Mane'),
            (10.7, 13.6, 'line', 'An iron collar, warm as a hearth-stone.', ''),
        ],
        'music': ('villain.opus', 0.0, 0.5),
        'sounds': [(0.1, 'fireWhoosh-1.opus', 0.7), (1.8, 'windGust-2.opus', 0.5), (4.6, 'cineWhoosh-1.opus', 0.5), (6.9, 'wolfHowl-2.opus', 0.85),
                   (9.9, 'fireBoom-2.opus', 0.6), (10.4, 'fireWhoosh-3.opus', 0.5)],
    },
    'askel-binding': {
        'cuts': [5.0, 9.5],
        'captions': [
            (0.9, 4.5, 'line', 'The heart. The collar. The bell.', ''),
            (5.4, 8.8, 'line', 'The Summoner rings the kennel bell, once.', ''),
            (10.4, 13.2, 'name', 'Askel', 'The Cinderhound'),
            (13.6, 15.9, 'title', 'Bound', 'The Cinderhound has come home'),
        ],
        'music': ('spire.opus', 0.0, 0.5),
        'sounds': [(0.0, 'windGust-1.opus', 0.4), (5.1, 'holyChime-1.opus', 0.9), (5.6, 'fireWhoosh-1.opus', 0.7), (6.6, 'fireWhoosh-3.opus', 0.6),
                   (9.6, 'earthRumble-1.opus', 0.8), (9.9, 'fireBoom-3.opus', 0.9), (11.2, 'wolfHowl-1.opus', 0.8), (13.6, 'holyChime-2.opus', 0.6)],
    },
}
