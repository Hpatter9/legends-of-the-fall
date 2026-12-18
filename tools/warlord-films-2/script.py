"""WARLORD-FILMS-2: each film's few words and its sound, by its time in seconds (pure: no Blender). The words are the game's own: the
army's name, the boss's name and title (`src/render/bossTitles.ts`) and its line (`src/bossWords.ts`), with one line of our own a film.

A caption: (start, end, kind, text, small), as EIDOLON-FILM's (`tools/eidolon-film/script.py`). A sound: (at, file, volume) from
src/sfx/cues; the music: (file, from, volume) from src/audio. `grade`: the film's own cast laid over the kit's grade (red, green, blue)."""

FILMS = {
    'wildwood-warlord': {
        'cuts': [4.5, 8.5],
        'captions': [
            (0.8, 4.0, 'title', 'The Wildwood', 'Its warlord wakes'),
            (5.1, 8.1, 'line', 'The roots are listening.', ''),
            (10.0, 12.4, 'name', 'Grove Spearlord', 'Spear of the Old Grove'),
            (12.5, 14.4, 'quote', 'The old grove has waited long for this spear.', 'The Grove Spearlord'),
        ],
        'music': ('opening.opus', 0.0, 0.6),
        'grade': (0.96, 1.03, 0.88),
        'sounds': [(0.0, 'windGust-1.opus', 0.45), (4.6, 'rustle-1.opus', 0.8), (5.6, 'rustle-2.opus', 0.7), (6.6, 'poisonHiss-1.opus', 0.35),
                   (7.2, 'rustle-3.opus', 0.7), (8.7, 'earthRumble-1.opus', 0.6), (9.0, 'shadowHum-1.opus', 0.6), (9.2, 'cineWhoosh-1.opus', 0.5),
                   (11.9, 'holyChime-1.opus', 0.7), (12.4, 'cineHit-1.opus', 0.5)],
    },
    'labyrinth-warlord': {
        'cuts': [5.0, 9.0],
        'captions': [
            (0.8, 3.6, 'title', 'The Labyrinth', 'Its warlord waits'),
            (5.5, 8.6, 'line', 'The walls move.', ''),
            (10.0, 12.3, 'quote', 'No one leaves the maze. No one.', 'The Minotaur Champion'),
            (12.75, 14.9, 'name', 'Minotaur Champion', 'Champion of the Labyrinth'),
        ],
        'music': ('villain.opus', 20.0, 0.5),
        'grade': (1.03, 0.99, 0.92),
        'sounds': [(0.2, 'steps-1.opus', 0.5), (0.5, 'crackle-1.opus', 0.5), (2.5, 'poisonHiss-2.opus', 0.6), (2.9, 'shadowHum-2.opus', 0.6),
                   (5.0, 'earthRumble-1.opus', 0.9), (5.8, 'wallHit-1.opus', 0.5), (6.9, 'earthRumble-2.opus', 0.8), (7.6, 'wallHit-2.opus', 0.4),
                   (9.5, 'fireWhoosh-1.opus', 0.5), (10.3, 'fireWhoosh-2.opus', 0.5), (11.1, 'fireWhoosh-3.opus', 0.5),
                   (12.7, 'bossImpact-1.opus', 1.0), (12.7, 'slam-1.opus', 0.7)],
    },
    'ogres-warlord': {
        'cuts': [4.5, 8.5],
        'captions': [
            (0.8, 4.0, 'title', 'The Ogre Clans', 'Their warlord comes'),
            (5.0, 8.2, 'line', 'The ground knows him first.', ''),
            (9.0, 11.3, 'quote', 'Mountains do not step aside. Neither do I.', 'The Horned Ogre'),
            (11.7, 13.9, 'name', 'Horned Ogre', 'The Mountain That Walks'),
        ],
        'music': ('boss.opus', 0.0, 0.5),
        'grade': (0.93, 0.98, 1.06),
        'sounds': [(0.0, 'windGust-2.opus', 0.6), (0.4, 'crackle-2.opus', 0.5), (1.2, 'drumHit-1.opus', 0.5), (2.4, 'drumHit-2.opus', 0.5),
                   (4.95, 'earthRumble-1.opus', 0.5), (6.05, 'hitHeavy-1.opus', 0.6), (7.05, 'hitHeavy-2.opus', 0.8), (7.9, 'earthRumble-2.opus', 0.9),
                   (9.1, 'hitHeavy-3.opus', 0.7), (10.0, 'slam-1.opus', 0.7), (10.9, 'slam-2.opus', 0.8), (11.8, 'bossImpact-1.opus', 0.9),
                   (12.2, 'greatHorn-1.opus', 0.5)],
    },
}
