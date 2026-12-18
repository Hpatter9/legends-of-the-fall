"""ENDING-ROAD-FILMS: each film's words and sound, by its time in seconds (pure: no Blender). Few words, as a trailer has them.

A caption: (start, end, kind, text, small), the kinds `tools/eidolon-film/post.py` draws: 'title' (the display face, spaced, its small
line above it), 'line' (a sentence, the italic book face), 'quote' (spoken, in quotation marks, the speaker under it), 'name'.
The music: beds of (file in src/audio, from, at, volume, fade in, fade out at, fade out length); a fade out at None runs to the film's end.
A sound: (at, file in src/sfx/cues, volume).
"""

FILMS = {
    # (the main theme twice: the triumph bed under the siege, the banners, the walls and the king, then the victory fanfare, the theme's
    #  hook on trumpets and horns, as the camera draws back from the keep at dawn and the title comes up)
    'the-ending': {
        'cuts': [6.5, 13.5, 21.0, 27.0],
        'captions': [
            (1.2, 5.6, 'line', 'The siege is lifted.', ''),
            (7.4, 12.6, 'line', 'Nine armies. Nine banners, thrown down.', ''),
            (14.4, 20.2, 'line', 'They answered the ravens, and they held.', ''),
            (21.9, 26.4, 'quote', 'Ring every bell in the keep.', 'The King'),
            (28.8, 35.2, 'title', 'The Last Keep Stands', 'Legends of the Last Keep'),
        ],
        'music': [('triumph.opus', 0.0, 0.0, 0.62, 2.5, 26.4, 1.2), ('victory.opus', 0.0, 26.9, 0.62, 0.05, None, 0)],
        'sounds': [(0.0, 'windGust-1.opus', 0.45), (0.2, 'crackle-1.opus', 0.45), (3.4, 'crackle-2.opus', 0.3), (6.3, 'cineWhoosh-1.opus', 0.4),
                   (7.0, 'rustle-1.opus', 0.5), (10.2, 'rustle-2.opus', 0.4), (13.3, 'cineWhoosh-2.opus', 0.4), (14.2, 'greatHorn-1.opus', 0.55),
                   (15.4, 'crowdCheer-1.opus', 0.5), (18.4, 'crowdCheer-2.opus', 0.35), (21.2, 'windGust-2.opus', 0.35),
                   (22.0, 'holyChime-1.opus', 0.7), (23.2, 'holyChime-2.opus', 0.6), (24.4, 'holyChime-1.opus', 0.5), (25.6, 'holyChime-2.opus', 0.4)],
    },
    # (the deploy march under the warband setting out and the road through the lands; each waystone's catch a rune's chime, then the
    #  march falls away to wind and a low hum as the road goes on into the dark)
    'the-long-road': {
        'cuts': [5.0, 11.5],
        'captions': [
            (0.9, 4.5, 'line', 'Past the last army, the road goes on.', ''),
            (6.0, 10.8, 'line', 'Every tenth stage, a waystone.', ''),
            (12.0, 15.8, 'title', 'The Long Road', 'No one has seen its end'),
        ],
        'music': [('deploy.opus', 0.0, 0.0, 0.55, 1.0, 11.0, 2.4)],
        'sounds': [(0.2, 'steps-1.opus', 0.5), (1.4, 'steps-2.opus', 0.45), (1.3, 'runeSlide-1.opus', 0.45), (2.6, 'steps-1.opus', 0.4),
                   (4.8, 'cineWhoosh-1.opus', 0.4), (5.4, 'runeSlide-2.opus', 0.35), (6.6, 'runeSlide-1.opus', 0.35), (7.8, 'runeSlide-2.opus', 0.3),
                   (9.0, 'holyChime-2.opus', 0.35), (11.3, 'windGust-2.opus', 0.5), (11.8, 'shadowHum-1.opus', 0.55), (13.5, 'windGust-1.opus', 0.35)],
    },
}


# The rulers (src/rulerRules.ts `RULERS`): each has its own cut of the ending, `the-ending-<ruler>`, the king's shot rendered with that ruler
# on the tower and the line spoken in that ruler's name. `the-ending` is the Iron Stag's.
RULERS = {'iron_stag': 'Iron Stag', 'sun_viper': 'Sun Viper', 'frost_witch': 'Frost Witch', 'ash_empress': 'Ash Empress',
          'rose_duchess': 'Rose Duchess', 'moon_oracle': 'Moon Oracle', 'storm_corsair': 'Storm Corsair',
          'gilded_necromancer': 'Gilded Necromancer', 'ember_sovereign': 'Ember Sovereign', 'starlit_empress': 'Starlit Empress'}


def film_spec(film):
    """A film's words and sound; a ruler's cut of the ending is the ending's with the king's line in that ruler's name."""
    if film.startswith('the-ending-'):
        name = RULERS[film[len('the-ending-'):]]
        base = FILMS['the-ending']
        caps = [(a, b, k, t, name if k == 'quote' else sm) for (a, b, k, t, sm) in base['captions']]
        return {**base, 'captions': caps}
    if film == 'the-ending':
        base = FILMS['the-ending']
        return {**base, 'captions': [(a, b, k, t, RULERS['iron_stag'] if k == 'quote' else sm) for (a, b, k, t, sm) in base['captions']]}
    return FILMS[film]
