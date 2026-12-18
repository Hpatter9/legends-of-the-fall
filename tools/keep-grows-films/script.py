"""KEEP-GROWS-FILMS: each film's few words and its sound, by its time in seconds (pure: no Blender). The film's times come from film.py's
SPEC (its length and the two cuts); the settle into the map's view is the last part of the third shot (`settle`), and post.py eases the
film's grade into the map's own finish over it, so the film's last frame is the map's picture.

A caption: (start, end, kind, text, small), the kinds of tools/eidolon-film/script.py ('title', 'line', 'name').
A sound: (at, file, volume) from src/sfx/cues; the music: (file, from, volume) from src/audio.
"""

# (each film's length and its two cuts as shares of it; film.py reads them from here)
TIMES = {1: (6.5, 0.28, 0.58), 2: (7.0, 0.28, 0.6), 3: (8.0, 0.27, 0.6), 4: (9.0, 0.26, 0.6), 5: (10.0, 0.25, 0.58)}
# (the keep's stage each film rises to: its name and a line under it, from the stage's look in docs/notes/keep-map-3.md)
STAGES = {
    1: ('The Turreted Keep', 'Turrets and a great hall'),
    2: ('The Donjon', 'Four towers stand'),
    3: ('The Chapel Wing', 'A rose window and buttresses'),
    4: ('The Spired Keep', 'Spires, pinnacles and heraldry'),
    5: ('The Citadel', 'Its great spire crowned in gold'),
}
ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI']
MUSIC = {1: 'camp.opus', 2: 'deploy.opus', 3: 'spire.opus', 4: 'opening.opus', 5: 'triumph.opus'}


def spec(n):
    secs, c1, c2 = TIMES[n]
    cut1, cut2 = secs * c1, secs * c2
    crown = secs - cut2
    settle = (cut2 + crown * 0.42, cut2 + crown * 0.93)
    name, line = STAGES[n]
    rise = cut2 - cut1
    sounds = [(0.0, 'windGust-1.opus', 0.45), (cut1 * 0.45, 'ladderUp-1.opus', 0.5), (cut1 * 0.75, 'steps-1.opus', 0.4),
              (cut1 + 0.05, 'earthRumble-1.opus', 0.7 + 0.05 * n)]
    # (the stone landing as it rises: more blows for a bigger keep)
    for i in range(1 + n):
        sounds.append((cut1 + rise * (0.15 + 0.7 * i / (1 + n)), ('wallHit-1.opus', 'slam-1.opus', 'wallHit-2.opus')[i % 3], 0.35 + 0.05 * n))
    if n >= 3:
        sounds.append((cut1 + rise * 0.5, 'earthRumble-2.opus', 0.6))
    sounds += [(cut2 + 0.05, 'wallBreak-1.opus', 0.35), (cut2 + crown * 0.15, 'rustle-1.opus', 0.5), (cut2 + crown * 0.2, 'holyChime-1.opus', 0.7)]
    if n >= 3:
        sounds.append((cut2 + crown * 0.25, 'greatHorn-1.opus', 0.45 + 0.1 * (n - 3)))
    if n >= 4:
        sounds.append((cut2 + crown * 0.3, 'crowdCheer-1.opus', 0.4 + 0.15 * (n - 4)))
    if n == 5:
        sounds += [(cut2 - 0.1, 'drumHit-1.opus', 0.7), (cut2 + crown * 0.22, 'holyChime-2.opus', 0.6)]
    return {
        'cuts': [cut1, cut2],
        'settle': settle,
        'captions': [
            (0.3, cut1 + 0.6, 'title', 'The Keep Grows', f'The keep, {ROMAN[n - 1]} to {ROMAN[n]}'),
            # (the stage's name from the crown until a moment before the end: the last frames are the map's, with nothing over them)
            (cut2 + crown * 0.1, secs - 0.4, 'name', name, line),
        ],
        'music': (MUSIC[n], 0.0, 0.5),
        'sounds': sounds,
    }


FILMS = {f'keep-grows-{n}': spec(n) for n in TIMES}
