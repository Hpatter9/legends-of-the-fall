"""WARLORD-FILMS-3: each film's words and sound, by its time in seconds (pure: no Blender), in EIDOLON-FILM's form
(`tools/eidolon-film/script.py`): few words, as a trailer has them: the army, a line or the warlord's own words, and the warlord's name
and title as the boss card has them (`src/render/bossTitles.ts`; the quotes are `src/bossWords.ts`'s).

A caption: (start, end, kind, text, small). A sound: (at, file, volume) from src/sfx/cues; the music: (file, from, volume) from src/audio.
"""

FILMS = {
    # (4.5 + 4 + 5.5 s: the ash plain, the Host on the ridge, the Demon Lord through the fire)
    'infernal-warlord': {
        'cuts': [4.5, 8.5],
        'captions': [
            (0.8, 4.0, 'title', 'The Infernal Host', 'The warlord comes'),
            (5.0, 8.1, 'quote', 'My imps are hungry, little king. Feed them.', ''),
            (11.0, 13.6, 'name', 'Demon Lord', 'Master of the Imp Hordes'),
        ],
        'music': ('boss.opus', 0.0, 0.5),
        'sounds': [(0.0, 'windGust-1.opus', 0.7), (0.4, 'fireWhoosh-1.opus', 0.5), (2.6, 'windGust-2.opus', 0.5), (4.7, 'earthRumble-1.opus', 0.6),
                   (6.2, 'fireWhoosh-2.opus', 0.5), (8.7, 'fireBoom-1.opus', 0.9), (8.9, 'fireWhoosh-3.opus', 0.8), (10.2, 'slam-1.opus', 0.8),
                   (11.2, 'slam-2.opus', 0.85), (11.4, 'bossImpact-1.opus', 0.7), (12.2, 'slam-1.opus', 0.9), (12.3, 'fireBoom-2.opus', 0.7)],
    },
    # (4.5 + 4.5 + 5 s: the lanterns at the shrine, the parade passing, the Oni King under the torii)
    'yokai-warlord': {
        'cuts': [4.5, 9.0],
        'captions': [
            (0.8, 4.0, 'title', 'Yokai Night Parade', 'The warlord comes'),
            (5.2, 8.6, 'line', 'Where the parade walks, the blossom dies.', ''),
            (11.0, 13.6, 'name', 'Oni King', 'Lord of the Night Parade'),
        ],
        'music': ('opening.opus', 0.0, 0.55),
        'sounds': [(0.0, 'windGust-1.opus', 0.35), (0.9, 'holyChime-1.opus', 0.45), (2.0, 'holyChime-2.opus', 0.35), (4.8, 'shadowHum-1.opus', 0.6),
                   (6.4, 'rustle-1.opus', 0.4), (7.6, 'shadowHum-2.opus', 0.5), (10.6, 'drumHit-1.opus', 1.0), (11.15, 'drumHit-2.opus', 0.9),
                   (10.7, 'thunder-1.opus', 0.6), (11.4, 'windGust-2.opus', 0.5)],
    },
    # (4.5 + 4 + 5.5 s: the forge's hall, the crystal deep, the Forge Titan waking)
    'golems-warlord': {
        'cuts': [4.5, 8.5],
        'captions': [
            (0.8, 4.0, 'title', 'The Golem Forge', 'The warlord comes'),
            (5.0, 8.1, 'line', 'Deep under the forge, the stone remembers.', ''),
            (11.0, 13.6, 'name', 'Forge Titan', 'Master of the Eternal Forge'),
        ],
        'music': ('warend.opus', 0.0, 0.5),
        'sounds': [(0.0, 'crackle-1.opus', 0.5), (0.05, 'hitHeavy-1.opus', 0.45), (1.15, 'hitHeavy-2.opus', 0.45), (2.25, 'hitHeavy-1.opus', 0.45),
                   (3.35, 'hitHeavy-2.opus', 0.45), (4.8, 'frostShatter-1.opus', 0.35), (6.4, 'shadowHum-1.opus', 0.5), (8.5, 'earthRumble-1.opus', 0.8),
                   (9.9, 'bossImpact-1.opus', 0.8), (9.95, 'fireBoom-1.opus', 0.7), (10.4, 'gateHit-1.opus', 0.6), (11.2, 'slam-2.opus', 0.8)],
    },
}
