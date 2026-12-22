"""EIDOLON-SHADOW: Voltara's sound. Her music is the battle's own drums and strings with the bottom taken out and a tremor put in, as a wire hums; under it
the hum itself (`HUM`), which stops dead before the great strike, and for good once she is indoors. Between the strikes, a clock."""
HUM = 'shadowHum-1'
tick = lambda a, b, step, v=0.22, p=1.9: [(round(a + i * step, 2), 'block-1', v if i % 2 else v * 0.7, p if i % 2 else p * 0.84) for i in range(int((b - a) / step) + 1)]
def strike(t, v=1.0, p=1.0, n=1):
    """A strike: the crack at once, the roll after it."""
    return [(t, 'frostCrack-1', 0.5 * v, 1.5 * p), (t, 'cineHit-1', 0.30 * v, 1.25 * p), (t + 0.03, f'thunder-{n}', 0.95 * v, p)]
TONES = {
    'voltara-prologue': 'highpass=f=150,tremolo=f=11:d=0.35,',
    'voltara-trial': 'highpass=f=110,tremolo=f=11:d=0.22,',
    'voltara-binding': 'highpass=f=120,',
}
# (nothing at all before the great strike; and the storm stopped as the door shuts, till the clock is heard)
HUSH = {'voltara-trial': [(11.68, 12.34)]}
FILMS = {
    'voltara-prologue': (16.5, [('battle.opus', 0.0, 0.0, 6.9, 0.55, 1.0, 0.25), ('spire.opus', 2.0, 7.0, 4.7, 0.45, 0.8, 0.5), ('boss.opus', 0.0, 11.6, 4.9, 0.85, 0.35, 1.0)], [
        (0.0, 'windGust-1', 0.8), (0.3, 'gateHit-3', 0.12, 2.0), (0.8, 'gateHit-3', 0.10, 2.2), (1.5, 'gateHit-3', 0.10, 2.0), (0.1, HUM, 0.4, 1.6), (2.4, HUM, 0.45, 1.7), (4.6, HUM, 0.6, 1.9), (1.8, 'windGust-2', 0.5),
        *strike(0.95, 0.5, 0.9), *strike(2.35, 0.65, 1.0, 2), *strike(3.35, 0.7, 1.05), *strike(4.1, 0.75, 0.95, 2), *strike(4.65, 0.8, 1.05), *strike(5.05, 0.85, 1.0, 2), *strike(5.4, 1.1, 0.8), (5.45, 'bossImpact-1', 0.7, 0.7), (5.9, 'earthRumble-1', 0.5, 0.7),
        (6.9, 'cineWhoosh-2', 0.35, 0.7), (7.0, HUM, 0.35, 1.7), *strike(7.35, 0.55, 0.85, 2), (7.95, 'gateHit-3', 0.15, 1.6), (8.55, 'gateHit-1', 1.0, 0.85), (8.56, 'frostCrack-1', 0.3, 1.6), (8.86, 'gateHit-1', 0.9, 0.85), (8.87, 'thunder-2', 0.4, 1.2), (9.17, 'gateHit-1', 1.1, 0.8), (9.18, 'thunder-1', 0.6, 0.9), (8.75, 'rustle-1', 0.5),
        (10.25, 'holyChime-1', 0.6, 0.8), (10.3, 'fuse-1', 0.4, 0.8), (10.4, HUM, 0.5, 2.1), (11.5, 'cineWhoosh-1', 0.7, 0.8), (11.8, 'windGust-1', 0.7, 0.8), (12.6, 'cineWhoosh-2', 0.5), *strike(12.95, 1.0, 0.9), (13.0, 'crackle-2', 0.5, 1.5), *strike(13.5, 0.75, 1.0, 2), *strike(14.75, 0.6, 0.9), *strike(15.5, 0.45, 0.8, 2)]),
    'voltara-trial': (17.6, [('battle.opus', 8.0, 0.0, 10.4, 0.75, 0.3, 0.6), ('boss.opus', 6.0, 10.4, 1.25, 0.8, 0.25, 0.05), ('triumph.opus', 0.0, 14.0, 3.6, 0.5, 1.0, 1.0)], [
        (0.0, 'arrowRain-1', 0.35, 0.7), (1.7, 'arrowRain-1', 0.3, 0.75), (3.4, 'arrowRain-1', 0.3, 0.7), (5.1, 'arrowRain-1', 0.3, 0.75), (7.0, 'arrowRain-1', 0.3, 0.7), (8.8, 'arrowRain-1', 0.3, 0.75), (0.0, 'windGust-1', 0.8), (2.2, 'windGust-2', 0.6),
        *[(0.2 + i * 0.47, 'steps-' + str(1 + i % 2), 0.28) for i in range(8)], *strike(0.6, 0.6, 0.9), *strike(1.9, 0.7, 1.0, 2), *strike(2.95, 0.85, 1.0), *strike(3.85, 1.2, 0.85, 2), (3.9, 'wallBreak-1', 0.8), (4.0, 'block-2', 0.5),
        *strike(5.45, 0.7, 0.9), (5.4, 'runeSlide-1', 0.4, 0.7), (6.05, 'slam-1', 1.0, 0.8), (6.55, 'slam-1', 0.9, 0.75), (6.1, HUM, 0.4, 1.7), (7.1, 'swingHeavy-1', 0.6, 0.8), (7.5, 'gateHit-1', 1.0), (7.52, 'block-3', 0.8, 0.9), (7.5, 'thunder-1', 0.4, 1.2), (8.15, 'dash-1', 0.6), (8.42, 'swingSword-1', 1.0), (8.44, 'gateHit-3', 0.6, 2.1), *strike(8.42, 0.7, 1.1, 2),
        (8.75, 'wallBreak-1', 1.0, 0.8), (9.1, 'slam-1', 0.6), (9.6, 'gateHit-3', 0.25, 1.6), (9.7, 'earthRumble-1', 0.35), (10.5, 'crackle-1', 0.6, 1.5), (10.7, HUM, 0.8, 1.4), (10.9, 'fuse-1', 0.7, 0.9), (11.1, HUM, 0.8, 2.0),
        # (nothing at all from 11.65 to the strike)
        (12.35, 'thunder-1', 1.6, 0.8), (12.35, 'frostShatter-1', 0.8, 0.9), (12.35, 'ultImpact-1', 1.1, 0.9), (12.36, 'bossImpact-1', 1.1, 0.7), (12.6, 'thunder-2', 1.2, 0.9), (12.5, 'crackle-2', 1.0, 1.4), (13.1, 'thunder-1', 0.8, 0.7), (13.0, 'crackle-1', 0.6, 1.2), (13.9, 'crackle-1', 0.35), (14.5, 'rustle-1', 0.6), (14.8, 'steps-1', 0.5),
        (14.1, 'cineWhoosh-2', 0.45, 0.6), (15.4, 'holyChime-1', 0.4, 0.75), *tick(15.0, 17.2, 0.5, 0.3)]),
    'voltara-binding': (17.6, [('solemn.opus', 0.0, 0.0, 4.4, 0.6, 0.6, 0.1), ('battle.opus', 20.0, 4.5, 2.7, 0.45, 0.5, 0.2), ('boss.opus', 0.0, 9.95, 3.4, 0.75, 0.1, 0.4), ('triumph.opus', 0.0, 13.9, 3.7, 0.9, 0.9, 1.1)], [
        (0.0, 'windGust-1', 0.45, 0.8), (0.8, HUM, 0.3, 1.8), (1.6, 'thunder-1', 0.25, 0.7), (0.95, 'gateHit-3', 0.3, 1.9), (1.85, 'gateHit-3', 0.35, 1.5), (1.9, 'coin-1', 0.25, 0.7), (2.85, 'coin-1', 0.35, 1.3), (2.9, 'fuse-1', 0.25), (3.4, 'rustle-1', 0.5), (4.2, 'coin-1', 0.5, 0.6), *strike(4.35, 0.9, 1.1), (4.45, 'crackle-2', 0.7, 1.5), *strike(4.95, 0.6, 1.0, 2), (4.6, 'holyChime-1', 0.4, 1.2),
        *tick(5.4, 9.9, 0.5, 0.42), (5.6, 'thunder-2', 0.2, 0.7), (7.35, 'gateHit-1', 1.2, 0.75), (7.36, 'thunder-1', 0.5), (7.85, 'gateHit-1', 1.2, 0.75), (7.86, 'thunder-2', 0.45), (8.35, 'gateHit-1', 1.4, 0.7), (8.36, 'thunder-1', 0.7, 0.9), (9.15, 'ladderUp-1', 0.6, 0.7), (9.65, 'gateHit-2', 0.5, 0.9),
        (9.95, 'gateBreak-1', 0.6, 0.9), (10.0, 'windGust-1', 1.2), *strike(10.25, 1.1, 0.9), *strike(10.95, 0.8, 1.0, 2), *strike(11.7, 0.75, 0.95), *strike(12.5, 0.65, 0.9, 2), (11.4, 'windGust-1', 0.9, 0.9), *[(11.05 + i * 0.6, 'gateHit-3', 0.35, 1.3) for i in range(4)],
        # (the door shut: the storm stops)
        (13.75, 'gateHit-1', 1.2, 0.7), (13.8, 'slam-1', 0.6, 0.8), (13.95, 'gateHit-3', 0.3, 1.5), (14.1, 'arrowRain-1', 0.22, 0.6), (15.7, 'arrowRain-1', 0.22, 0.6), (14.35, 'holyChime-1', 0.5, 0.8), *tick(14.5, 17.0, 0.5, 0.25)]),
}
