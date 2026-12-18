"""EIDOLON-FILM-Nivra: each of Nivra's films' words, frost and sound, by its time in seconds (pure: no Blender). Her films are hushed:
fewer words than Askel's, each laid slowly; one sharp crack a film, the music drawn down to nothing before it. The words are the chain's own
(src/sim/eidolonChainData.ts, src/sim/chainBattleData.ts), shortened.

A caption: (start, end, kind, text, small, face). Kinds: 'title' (the thin display face, swept in by frost from the left), 'line' (a
sentence, the italic book face), 'quote' (spoken, in quotation marks, the speaker's face in a ring of frost beside it), 'name' (the
Eidolon's name, its letters frosting in one by one, its epithet under it). `face` names a portrait in FACES (quotes only).
`crack`: the one moment a film breaks its silence (a white flash in the picture, the music gone quiet just before it).
`frost`: how far the frost has crept in from the frame's edges, as (time, amount) points, 0 none, 1 thick.
The music: (file, from, volume); it is played thinned to its high strings and given a cold, long echo (post.py `MUSIC_COLD`).
A sound: (at, file, volume) from src/sfx/cues.
"""

# (the speakers' faces: a painting and the square in it that holds the face, in the painting's own pixels)
FACES = {
    'hunter': ('src/art/quests/hunter-face.png', (8, 0, 120, 112)),
    'nivra': ('src/art/eidolons/nivra-card.webp', (62, 30, 212, 180)),
    'ayame': ('src/art/heroes/kunoichi-portrait.webp', (318, 128, 448, 258)),
}

FILMS = {
    'nivra-prologue': {
        'cuts': [5.5, 10.5],
        'captions': [
            (1.0, 4.9, 'title', 'Under the Mere', "Nivra's chain", None),
            (6.0, 10.0, 'quote', 'The pack ran south this winter. Not hunting. Running.', 'The frost-bitten hunter', 'hunter'),
            (14.0, 16.4, 'name', 'Nivra', 'The Rime Wyrm', None),
        ],
        'crack': 13.1,
        'frost': [(0.0, 0.15), (10.0, 0.25), (13.1, 0.3), (13.4, 0.75), (16.5, 0.85)],
        'music': ('opening.opus', 0.0, 0.9),
        'sounds': [(0.0, 'windGust-1.opus', 0.35), (5.6, 'windGust-2.opus', 0.25), (8.6, 'wolfHowl-2.opus', 0.22),
                   (13.1, 'frostCrack-1.opus', 1.0), (13.25, 'frostShatter-2.opus', 0.35), (14.1, 'holyChime-2.opus', 0.25)],
    },
    'nivra-trial': {
        'cuts': [5.0, 11.0],
        'captions': [
            (0.9, 4.5, 'title', 'The Glass Mere', 'A trial of the chain', None),
            (6.8, 10.6, 'quote', 'You have the pieces. Do you have the nerve?', 'Nivra', 'nivra'),
            (11.4, 14.4, 'quote', 'We came all this way. We are not going home cold.', 'Ayame', 'ayame'),
        ],
        'crack': 14.7,
        'frost': [(0.0, 0.2), (11.0, 0.3), (11.4, 0.4), (14.4, 0.85), (14.7, 1.0), (15.5, 1.0)],
        'music': ('boss.opus', 0.0, 0.7),
        'sounds': [(0.0, 'windGust-2.opus', 0.3), (5.2, 'frostShatter-1.opus', 0.25), (6.2, 'windGust-1.opus', 0.45),
                   (11.2, 'windGust-2.opus', 0.6), (14.7, 'frostCrack-2.opus', 1.0), (14.8, 'frostShatter-1.opus', 0.5)],
    },
    'nivra-binding': {
        'cuts': [5.0, 9.5],
        'captions': [
            (0.9, 4.6, 'line', 'The scale. The pearl. The breath.', '', None),
            (5.4, 9.2, 'line', 'Every brazier in the Rookery gutters blue.', '', None),
            # (no name before she is seen: the prologue named her; here one word, once she has risen)
            (13.0, 16.0, 'name', 'Bound', 'The Rime Wyrm wakes for the keep', None),
        ],
        'crack': 10.1,
        'frost': [(0.0, 0.1), (5.4, 0.15), (8.0, 0.25), (10.1, 0.3), (10.3, 0.6), (16.0, 0.5)],
        'music': ('triumph.opus', 0.0, 0.8),
        'sounds': [(0.0, 'crackle-1.opus', 0.25), (5.5, 'frostShatter-2.opus', 0.3), (6.0, 'windGust-1.opus', 0.5),
                   (10.1, 'frostCrack-1.opus', 1.0), (10.2, 'frostShatter-1.opus', 0.6), (11.3, 'holyChime-1.opus', 0.4),
                   (13.0, 'holyChime-2.opus', 0.35)],
    },
}
