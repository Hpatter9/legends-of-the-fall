"""EIDOLON-FILM-Vaelkhar: each film's words and sound, by its time in seconds (pure: no Blender), in the kit's form (`../script.py`).
His words are the chain's own (src/sim/eidolonChainData.ts, src/sim/chainBattleData.ts), shortened. His sound is near-silence, the music
kept low under a hum of shadow, and then a deep sting as his eyes open."""

FILMS = {
    'vaelkhar-prologue': {
        'cuts': [5.0, 10.0],
        'captions': [
            (0.9, 4.4, 'title', "The Guest's Things", "Vaelkhar's chain"),
            (5.8, 9.4, 'line', 'The sixth alcove, empty since the pacts broke, has cracked.', ''),
            (12.4, 15.0, 'name', 'Vaelkhar', 'The Dragon King'),
        ],
        'music': ('solemn.opus', 0.0, 0.22),
        'sounds': [(0.0, 'windGust-1.opus', 0.3), (3.4, 'shadowHum-1.opus', 0.5), (6.2, 'shadowHum-2.opus', 0.7), (8.6, 'frostCrack-1.opus', 0.5),
                   (10.1, 'cineWhoosh-2.opus', 0.5), (11.0, 'earthRumble-1.opus', 0.6), (13.6, 'bossImpact-1.opus', 1.0), (13.65, 'ultImpact-1.opus', 0.6)],
    },
    'vaelkhar-guestwing': {
        'cuts': [5.0, 10.0],
        'captions': [
            (0.9, 4.3, 'title', 'The Guest Wing', "Vaelkhar's chain"),
            (7.5, 9.8, 'quote', 'THE GUEST HAS NOT CHECKED OUT.', 'The Chamberlain'),
            (11.4, 14.1, 'quote', 'To the Keep. Re: my things.', 'In violet wax'),
        ],
        'music': ('villain.opus', 0.0, 0.25),
        'sounds': [(0.2, 'windGust-2.opus', 0.35), (1.2, 'steps-1.opus', 0.35), (6.0, 'ledger-1.opus', 0.7), (7.4, 'bossImpact-1.opus', 0.9),
                   (7.4, 'slam-1.opus', 0.7), (7.7, 'boneClatter-1.opus', 0.5), (10.2, 'gateHit-1.opus', 0.45), (10.4, 'runeSlide-1.opus', 0.6),
                   (11.2, 'shadowHum-1.opus', 0.6)],
    },
    'vaelkhar-binding': {
        'cuts': [6.0, 10.5],
        'captions': [
            (0.9, 5.3, 'line', 'The scale, the letter, the tine, the seal, the ledger.', ''),
            (8.5, 10.3, 'line', 'For a moment, the whole keep is under a crown.', ''),
            (12.6, 14.8, 'name', 'Vaelkhar', 'The Dragon King'),
            (15.0, 17.2, 'quote', 'Kneel, little king. No. Do not kneel. Stand, and watch.', 'Vaelkhar'),
            (17.5, 19.4, 'name', 'Bound', 'The sixth alcove is full'),
        ],
        'music': ('spire.opus', 0.0, 0.3),
        'sounds': [(0.0, 'windGust-1.opus', 0.3), (2.0, 'shadowHum-1.opus', 0.5), (4.4, 'shadowHum-2.opus', 0.6), (5.2, 'blink-1.opus', 0.4),
                   (8.3, 'fireWhoosh-2.opus', 0.8), (8.35, 'fireBoom-1.opus', 0.7), (10.9, 'bossImpact-1.opus', 1.0), (12.1, 'earthRumble-2.opus', 0.7),
                   (12.2, 'ultImpact-1.opus', 0.6), (17.5, 'holyChime-2.opus', 0.45)],
    },
}
