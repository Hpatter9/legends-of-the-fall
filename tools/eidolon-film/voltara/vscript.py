"""EIDOLON-FILM, Voltara: each film's shots, strikes, words and sound (pure: no Blender). The storm's films cut on the lightning: every
cut lands on a strike, so the first frame of a shot is the flash and the thunder hits on it. Their words are the chain's own
(src/sim/eidolonChainData.ts, src/sim/eidolonTrials.ts), shortened.

A shot: (name, seconds, strikes), its strikes (time in the shot, strength 0 to 1) lighting the scene (film.py) and the finish (post.py).
A caption: (start, end, kind, text, small), in the film's time. Kinds: 'title' (struck in on a flash, crackling), 'quote' (spoken, typed
on fast, the speaker over it), 'line' (the same, unspoken), 'name' (the Eidolon's name, its letters striking in one by one).
Weather: (start, end, kind, amount) laid in the finish (and 'exposure', how far the finish opens up the night, 1.55 if not given): 'rain' (driven sideways by the wind) or 'grit' (a dry storm's dust).
A sound: (at, file, volume) from src/sfx/cues; the music: (file, from, volume) from src/audio.
"""

FILMS = {
    'voltara-prologue': {
        'shots': [
            ('keep', 4.6, [(1.1, 0.4), (2.5, 0.65), (4.38, 1.0)]),
            ('tower', 3.6, [(0.0, 1.0), (1.2, 0.85), (2.5, 1.0)]),
            ('sanctum', 3.4, [(0.0, 0.9), (1.9, 0.6)]),
            ('goddess', 4.6, [(0.0, 1.0), (0.9, 0.7), (2.0, 0.9), (3.3, 0.6)]),
        ],
        'captions': [
            (0.5, 3.9, 'title', 'The Dry Storm', "Voltara's chain"),
            (4.9, 8.0, 'quote', 'Seven nights the same tower. Never once the rod.', 'The Crown'),
            (8.6, 11.3, 'quote', 'It is looking for a house.', 'The Summoner'),
            (12.4, 16.0, 'name', 'Voltara', 'The Copper Goddess'),
        ],
        'weather': [(0.0, 8.2, 'grit', 0.9), (11.6, 16.2, 'grit', 0.5)],
        'music': ('battle.opus', 0.0, 0.42),
        'sounds': [(0.0, 'windGust-1.opus', 0.7), (1.3, 'thunder-2.opus', 0.35), (2.6, 'crackle-1.opus', 0.4), (3.0, 'windGust-2.opus', 0.5),
                   (4.6, 'thunder-1.opus', 1.0), (4.62, 'cineHit-1.opus', 0.6), (5.8, 'crackle-2.opus', 0.6), (6.7, 'thunder-2.opus', 0.7),
                   (8.2, 'thunder-1.opus', 0.75), (10.1, 'windGust-1.opus', 0.4), (11.6, 'thunder-2.opus', 1.0), (11.62, 'bossImpact-1.opus', 0.6),
                   (12.5, 'crackle-1.opus', 0.6), (13.6, 'thunder-1.opus', 0.6), (14.9, 'crackle-2.opus', 0.5)],
    },
    'voltara-trial': {
        'shots': [
            ('heights', 4.2, [(0.55, 0.55), (2.1, 0.8), (3.5, 0.5)]),
            ('hanging', 3.6, [(0.0, 1.0), (1.5, 0.6), (2.8, 0.75)]),
            ('kwame', 2.6, [(0.0, 0.85), (1.7, 0.45)]),
            ('strike', 2.2, [(0.0, 0.5), (0.3, 1.0), (1.25, 0.8)]),
            ('rain', 3.4, [(0.0, 0.5)]),
        ],
        'captions': [
            (0.5, 3.8, 'title', 'The Lightning Heights', 'The trial'),
            (4.5, 7.6, 'quote', 'Do you have the nerve to be struck?', 'Voltara'),
            (8.0, 10.2, 'quote', 'Strike, then.', 'Kwame'),
            (12.9, 15.8, 'line', 'And the storm breaks into an ordinary rain.', ''),
        ],
        'weather': [(0.0, 12.6, 'rain', 1.0), (12.6, 16.0, 'rain', 0.55)],
        'music': ('boss.opus', 0.0, 0.42),
        'sounds': [(0.0, 'windGust-2.opus', 0.7), (0.7, 'thunder-2.opus', 0.45), (2.2, 'thunder-1.opus', 0.6), (2.3, 'crackle-1.opus', 0.4),
                   (4.2, 'thunder-1.opus', 1.0), (4.22, 'cineHit-1.opus', 0.5), (5.0, 'crackle-2.opus', 0.6), (6.6, 'crackle-1.opus', 0.5),
                   (7.8, 'thunder-2.opus', 0.8), (9.6, 'cineWhoosh-2.opus', 0.6), (10.4, 'fuse-1.opus', 0.5), (10.7, 'thunder-1.opus', 1.0),
                   (10.72, 'ultImpact-1.opus', 0.9), (10.8, 'crackle-2.opus', 0.8), (11.7, 'thunder-2.opus', 0.7), (12.6, 'windGust-1.opus', 0.4)],
    },
    'voltara-binding': {
        'shots': [
            ('altar', 4.4, [(1.5, 0.5), (3.3, 0.4)]),
            ('cork', 2.4, [(0.0, 0.35), (0.95, 0.9)]),
            ('ring', 3.0, [(0.0, 0.8), (1.3, 0.5)]),
            ('descent', 3.2, [(0.0, 1.0), (0.5, 0.8), (1.2, 0.7)]),
            ('bound', 4.4, [(0.0, 0.7)]),
        ],
        'captions': [
            (0.6, 4.1, 'line', 'The coil. The clock. The glass.', ''),
            (7.0, 9.6, 'line', 'Copper and blue run across the floor in a ring.', ''),
            (10.6, 13.6, 'name', 'Voltara', 'The Copper Goddess'),
            (14.0, 17.2, 'name', 'Bound', 'In out of the storm'),
        ],
        'weather': [],
        # (indoors, lit closer: less opening up in the finish than the open-air films)
        'exposure': 1.2,
        'music': ('triumph.opus', 0.0, 0.42),
        'sounds': [(0.0, 'windGust-1.opus', 0.35), (1.6, 'thunder-2.opus', 0.35), (3.4, 'thunder-1.opus', 0.3), (4.6, 'crackle-1.opus', 0.5),
                   (5.2, 'fuse-1.opus', 0.5), (5.35, 'cineWhoosh-1.opus', 0.6), (5.4, 'crackle-2.opus', 0.8), (6.8, 'thunder-1.opus', 0.8),
                   (7.0, 'crackle-1.opus', 0.7), (8.0, 'crackle-2.opus', 0.6), (9.8, 'thunder-2.opus', 1.0), (9.82, 'ultImpact-1.opus', 0.8),
                   (10.4, 'crackle-1.opus', 0.6), (13.0, 'holyChime-1.opus', 0.8), (14.1, 'holyChime-2.opus', 0.6)],
    },
}


def timeline(film):
    """A film's shots laid end to end: (name, start, seconds, strikes in the film's time), its cuts and its length."""
    t, out = 0.0, []
    for name, secs, strikes in FILMS[film]['shots']:
        out.append((name, t, secs, [(t + s, k) for s, k in strikes]))
        t += secs
    cuts = [s for _, s, _, _ in out[1:]]
    return out, cuts, t


def strikes(film):
    return [s for _, _, _, ss in timeline(film)[0] for s in ss]
