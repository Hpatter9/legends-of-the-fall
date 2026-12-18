"""EIDOLON-FILM, Aurelan: each film's words and sound, by its time in seconds (pure: no Blender). Few words, the chain's own
(src/sim/eidolonChainData.ts, src/sim/eidolonTrials.ts), shortened.

A caption: (start, end, kind, text, small). Kinds: 'title' (the film's name, gold leaf, a small sun above it), 'line' (a sentence, the
italic book face), 'quote' (spoken: in quotation marks, the speaker under it), 'name' (Aurelan's name over a halo of rays, his epithet
under it). A sound: (at, file, volume) from src/sfx/cues; the music: (file, from, volume) from src/audio; the choir: a swell of voices
on `chord` (Hz), rising from `start` to its `peak`, held, gone by `end`, with an optional `then` chord it turns to at `turn`.
"""

FILMS = {
    'aurelan-prologue': {
        'cuts': [5.5, 10.5],
        'captions': [
            (0.8, 4.9, 'title', 'The Late Dawn', "Aurelan's chain"),
            (6.0, 10.0, 'quote', 'The lamps go out at dusk. And the dawn comes late.', 'Gwen Tallow'),
            (12.2, 15.6, 'name', 'Aurelan', 'the Lion of Dawn'),
        ],
        'music': ('warend.opus', 0.0, 0.42),
        # (D major: D3, F#3, A3, D4, F#4, A4)
        'choir': {'chord': [146.8, 185.0, 220.0, 293.7, 370.0, 440.0], 'start': 9.4, 'peak': 12.6, 'end': 16.0, 'level': 0.32},
        'sounds': [(0.0, 'windGust-1.opus', 0.25), (1.2, 'holyChime-1.opus', 0.35), (7.0, 'crackle-1.opus', 0.25),
                   (10.4, 'cineWhoosh-1.opus', 0.45), (10.6, 'holyChime-2.opus', 0.8), (11.2, 'heal-1.opus', 0.6), (12.3, 'ultImpact-1.opus', 0.35)],
    },
    'aurelan-trial': {
        'cuts': [5.0, 10.0],
        'captions': [
            (0.8, 4.5, 'title', 'The Dawn Hill', "Aurelan's trial"),
            # (Kwame's own answer to the Lion's challenge, over Kwame: the Lion speaks only once he is on the screen)
            (5.8, 9.6, 'quote', 'We have been standing in the dark a long time. Show us the dawn.', 'Kwame'),
            (10.9, 14.5, 'quote', 'The dawn is here. Stand in my light, if you can.', 'Aurelan'),
        ],
        'music': ('deploy.opus', 0.0, 0.36),
        # (E minor, turning to E major as the sun clears the hill)
        'choir': {'chord': [164.8, 196.0, 246.9, 329.6, 392.0], 'start': 4.2, 'peak': 11.0, 'end': 15.0, 'level': 0.3,
                  'then': [164.8, 207.7, 246.9, 329.6, 415.3], 'turn': 10.0},
        'sounds': [(0.0, 'windGust-2.opus', 0.45), (2.5, 'windGust-1.opus', 0.3), (5.4, 'steps-1.opus', 0.4), (6.0, 'earthRumble-1.opus', 0.35),
                   (10.0, 'cineWhoosh-2.opus', 0.5), (10.2, 'holyChime-1.opus', 0.8), (10.5, 'ultImpact-1.opus', 0.4), (12.0, 'heal-2.opus', 0.5)],
    },
    'aurelan-binding': {
        'cuts': [5.0, 9.5],
        'captions': [
            (0.8, 4.5, 'line', 'The thread, the crown, the lamp.', ''),
            (5.4, 9.1, 'line', 'Gold and rose run out across the floor.', ''),
            (10.4, 13.1, 'name', 'Aurelan', 'the Lion of Dawn'),
            (13.4, 15.8, 'name', 'Bound', 'The Lion of Dawn comes home'),
        ],
        'music': ('triumph.opus', 0.0, 0.42),
        # (C major: C3, E3, G3, C4, E4, G4)
        'choir': {'chord': [130.8, 164.8, 196.0, 261.6, 329.6, 392.0], 'start': 4.6, 'peak': 10.4, 'end': 16.0, 'level': 0.34},
        'sounds': [(0.0, 'holyChime-1.opus', 0.35), (2.0, 'crackle-1.opus', 0.2), (5.0, 'holyChime-2.opus', 0.9), (5.2, 'cineWhoosh-1.opus', 0.5),
                   (6.0, 'heal-1.opus', 0.55), (9.6, 'ultImpact-1.opus', 0.45), (10.0, 'earthRumble-2.opus', 0.35), (13.4, 'holyChime-1.opus', 0.7)],
    },
}
