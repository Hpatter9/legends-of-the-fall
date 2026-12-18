"""EIDOLON-FILM-Gorm: each of Gorm's films' words and sound, by its time in seconds (pure: no Blender). Few words; their words are the
chain's own (src/sim/eidolonChainData.ts, src/sim/eidolonTrials.ts), shortened.

A caption: (start, end, kind, text, small). Kinds: 'title' (carved in stone, stamped in), 'line' (a sentence, the italic book face, on a
slab of shadow), 'quote' (spoken, with who says it under it), 'name' (carved, biggest, its epithet under it in ember).
The music: segments (file, from, at, length, volume, lowpass Hz or 0) from src/audio, each faded in and out. The drums: slow, heavy hits
laid by `drums`. A sound: (at, file, volume) from src/sfx/cues.
"""


def drums(start, end, bpm, vol=0.8, accent=4, swell=0.0):
    """Slow, heavy drum hits from `start` to `end` at `bpm`: every `accent`-th one the big drum (a ram's thud under it), the others the war
    drum alone; `swell` makes them louder towards the end."""
    out, i, t = [], 0, start
    step = 60.0 / bpm
    while t < end:
        k = (t - start) / max(0.01, end - start)
        v = vol * (1 + swell * k)
        out.append((round(t, 3), 'drumHit-1.opus' if i % 2 == 0 else 'drumHit-2.opus', v))
        if i % accent == 0:
            out.append((round(t, 3), 'ramHit-1.opus', v * 0.6))
        t += step
        i += 1
    return out


FILMS = {
    'gorm-prologue': {
        'cuts': [6.5, 11.5],
        'quakes': [(4.55, 1.0), (6.8, 0.5), (9.1, 0.4), (13.5, 1.0), (15.2, 1.3)],
        'captions': [
            (0.6, 2.9, 'title', 'A Goat of Consequence', "Gorm's chain"),
            (5.0, 6.35, 'quote', 'Mehh.', 'Duchess'),
            (7.2, 11.0, 'line', 'The hill under your walls is him.', ''),
            (14.3, 17.3, 'name', 'Gorm', 'The Quarry Titan'),
        ],
        'music': [('comic.opus', 0.0, 0.0, 6.3, 0.42, 0), ('boss.opus', 4.0, 6.4, 11.1, 0.5, 520)],
        'sounds': [(0.0, 'windGust-1.opus', 0.45), (1.5, 'steps-1.opus', 0.5), (3.42, 'hitFist-2.opus', 0.9), (4.55, 'wallHit-1.opus', 1.0),
                   (4.55, 'earthRumble-1.opus', 0.9), (4.7, 'rustle-1.opus', 0.5), (6.45, 'cineWhoosh-1.opus', 0.4), (6.8, 'earthRumble-2.opus', 0.7),
                   (9.1, 'deathStone-1.opus', 0.5), (12.1, 'crackle-1.opus', 0.7), (13.5, 'bossImpact-1.opus', 1.0), (13.5, 'earthRumble-1.opus', 0.9),
                   (15.2, 'slam-1.opus', 1.0), (15.2, 'wallBreak-1.opus', 0.7), (14.3, 'greatHorn-1.opus', 0.45)]
                  + drums(6.6, 16.8, 50, vol=0.7, swell=0.5),
    },
    'gorm-trial': {
        'cuts': [5.5, 11.0],
        'quakes': [(6.1, 0.6), (7.4, 0.9), (8.7, 1.2), (11.5, 0.7), (12.4, 0.9), (13.3, 1.1), (14.3, 1.3)],
        'captions': [
            (0.7, 3.9, 'title', 'The Old Quarry', "Gorm's trial"),
            (7.6, 10.7, 'quote', 'Somebody has been knocking on my foundations.', 'Gorm'),
            (12.9, 15.6, 'quote', 'Do you have the weight?', 'Gorm'),
        ],
        'music': [('boss.opus', 0.0, 0.0, 16.0, 0.55, 750)],
        'sounds': [(0.0, 'windGust-2.opus', 0.5), (5.6, 'cineWhoosh-2.opus', 0.35), (6.1, 'earthRumble-1.opus', 0.8), (7.4, 'bossImpact-1.opus', 0.8),
                   (6.6, 'wallBreak-1.opus', 0.6), (7.9, 'wallBreak-2.opus', 0.6), (8.7, 'slam-2.opus', 1.0), (8.7, 'earthRumble-2.opus', 0.9),
                   (11.5, 'slam-1.opus', 0.8), (12.4, 'ramHit-2.opus', 0.9), (13.3, 'wallBreak-2.opus', 0.8), (14.3, 'bossImpact-1.opus', 1.0),
                   (14.3, 'earthRumble-1.opus', 1.0)]
                  + drums(0.3, 15.4, 66, vol=0.65, swell=0.6),
    },
    'gorm-binding': {
        'cuts': [5.5, 10.5],
        'quakes': [(5.9, 0.3), (7.1, 0.35), (8.4, 0.7), (11.0, 0.8), (12.0, 0.9), (13.0, 1.1), (13.9, 0.6)],
        'captions': [
            (0.8, 4.9, 'line', 'The flake. The mark. The stone.', ''),
            (5.9, 8.1, 'line', 'The floor lifts, the way a hill does.', ''),
            (8.45, 10.4, 'line', 'Every brazier is nudged half a pace to the left.', ''),
            (12.7, 14.7, 'name', 'Gorm', 'The Quarry Titan'),
            (14.9, 16.9, 'name', 'Bound', 'He gets up off the hill'),
        ],
        'music': [('triumph.opus', 0.0, 0.0, 10.6, 0.42, 480), ('triumph.opus', 10.4, 10.4, 6.6, 0.5, 0)],
        'sounds': [(0.2, 'windGust-1.opus', 0.35), (1.0, 'block-1.opus', 0.5), (2.6, 'block-2.opus', 0.5), (4.2, 'block-3.opus', 0.5),
                   (5.9, 'earthRumble-1.opus', 0.6), (7.1, 'earthRumble-2.opus', 0.6), (8.4, 'gateHit-1.opus', 0.7), (8.45, 'gateHit-2.opus', 0.5),
                   (11.0, 'bossImpact-1.opus', 0.9), (12.0, 'slam-1.opus', 0.9), (13.0, 'wallBreak-1.opus', 0.8), (13.0, 'earthRumble-2.opus', 0.9),
                   (14.9, 'greatHorn-1.opus', 0.55)]
                  + drums(10.6, 14.8, 50, vol=0.75, swell=0.4),
    },
}
