"""WITCH-FILM: each of the Frost Witch's two films' words, frost and sound, by its time in seconds (pure: no Blender). The words are her
quest's own (src/sim/questBattleData/kings.ts, `kbWitchWinter`: the story before the battle and after it), every line the player reads
there kept whole. The finish (post.py, from Nivra's) reads this as Nivra's films read theirs.

A caption: (start, end, kind, text, small, face). Kinds: 'title' (the thin display face, swept in by frost from the left), 'line' (a
sentence, the italic book face), 'quote' (spoken, in quotation marks, the speaker's face in a ring of frost beside it), 'name' (a name,
its letters frosting in one by one, its epithet under it). `face` names a portrait in FACES (quotes only).
`cuts`: where the shots change (a breath of haze, and a hit in the sound). `crack`: the one hard moment a film has (a white flash, the
music drawn down just before it): the Last Reader lit; her banner. `frost`: how far the frost has crept in from the frame's edges.
The music: (file, from, volume), played cold (post.py `MUSIC_COLD`). A sound: (at, file, volume) from src/sfx/cues.
"""

# (the speakers' faces: a painting and the square in it that holds the face, in the painting's own pixels)
FACES = {
    'witch': ('src/art/king/frost_witch-face.webp', (44, 8, 212, 176)),
    'reader': ('src/art/cine/foe-forestBoss3.webp', (380, 70, 600, 290)),
}

# (a hit on each cut, as every film of the game's has)
HIT = 'cineHit-1.opus'

FILMS = {
    'witch-winter': {
        'cuts': [5.5, 11.5],
        'captions': [
            (0.8, 5.1, 'title', 'The Annotated Winter', 'The heart of the Wildwood', None),
            (5.9, 11.3, 'quote', 'The oldest spirit in the wood has read everything I ever wrote. It has come to close the book.', 'The Frost Witch', 'witch'),
            (14.2, 16.1, 'name', 'The Last Reader', 'Who Closes Every Book', None),
            (15.9, 17.9, 'quote', 'The end. Turn the page.', 'The Last Reader', 'reader'),
        ],
        'crack': 14.1,
        'frost': [(0.0, 0.2), (5.5, 0.3), (11.5, 0.35), (14.1, 0.2), (18.0, 0.25)],
        'music': ('spire.opus', 0.0, 0.85),
        'sounds': [(0.0, 'windGust-1.opus', 0.3), (0.9, 'ledger-1.opus', 0.35), (2.4, 'ledger-2.opus', 0.25), (5.5, HIT, 0.55),
                   (6.4, 'ledger-3.opus', 0.35), (11.5, HIT, 0.55), (12.2, 'earthRumble-1.opus', 0.5), (12.6, 'windGust-2.opus', 0.55),
                   (12.7, 'rustle-1.opus', 0.6), (13.2, 'rustle-2.opus', 0.45), (14.1, 'bossImpact-1.opus', 1.0),
                   (14.15, 'frostShatter-1.opus', 0.45), (15.9, 'rustle-3.opus', 0.35)],
    },
    'witch-joins': {
        'cuts': [5.5, 10.5],
        'captions': [
            (0.7, 5.3, 'quote', 'Not the end, then. A new chapter. I have always wanted to write one about a keep that would not fall.', 'The Frost Witch', 'witch'),
            (5.8, 10.3, 'quote', 'I shall need to study it closely. From the inside. Find me a desk and a very cold room.', 'The Frost Witch', 'witch'),
            (11.6, 15.9, 'line', 'The Frost Witch joins your banner.', '', None),
        ],
        'crack': 11.3,
        'frost': [(0.0, 0.25), (5.5, 0.3), (10.5, 0.35), (11.3, 0.7), (16.0, 0.6)],
        'music': ('triumph.opus', 0.0, 0.8),
        'sounds': [(0.0, 'windGust-1.opus', 0.25), (1.2, 'frostShatter-2.opus', 0.2), (5.5, HIT, 0.5), (6.2, 'ledger-1.opus', 0.35),
                   (10.5, HIT, 0.55), (11.3, 'frostCrack-1.opus', 0.7), (11.35, 'holyChime-1.opus', 0.5), (12.2, 'holyChime-2.opus', 0.35)],
    },
}
