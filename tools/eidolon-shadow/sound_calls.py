"""EIDOLON-SHADOW: the sound of the attacks told as films (`<name>call-a`, `-b`; docs/notes/eidolon-calls.md). The blow is the loudest thing in each, and before it
everything stops."""
HUM = 'shadowHum-1'
def strike(t, v=1.0, p=1.0, n=1):
    """A strike: the crack at once, the roll after it."""
    return [(t, 'frostCrack-1', 0.5 * v, 1.5 * p), (t, 'cineHit-1', 0.30 * v, 1.25 * p), (t + 0.03, f'thunder-{n}', 0.95 * v, p)]
FILMS = {
    'askel-calllong': (8.6167, [('boss.opus', 0.0, 0.0, 4.95, 0.6, 0.25, 0.35), ('boss.opus', 8.0, 5.42, 3.1967, 0.75, 0.05, 0.3)], [
        (0.0, 'crackle-1', 0.9), (0.0, 'windGust-1', 0.4, 0.7), (0.2, 'fuse-1', 0.6, 0.8), (0.5, 'fireWhoosh-1', 0.9, 0.7), (0.95, 'earthRumble-1', 0.9, 0.6), (1.1, 'bossImpact-1', 0.6, 0.6), (1.3, 'steps-1', 0.7, 1.2), (1.5, 'steps-2', 0.7, 1.2),
        (1.80, 'dash-1', 1.2, 0.8), (1.82, 'fireWhoosh-2', 1.0), (1.93, 'hitHeavy-1', 1.0), (2.02, 'hitHeavy-2', 0.9), (2.1, 'fireBoom-1', 0.6), (2.24, 'hitHeavy-3', 1.0), (2.33, 'hitHeavy-1', 0.9, 0.9), (2.50, 'fireWhoosh-3', 0.9), (2.62, 'dash-2', 1.1, 0.8), (2.92, 'hitHeavy-2', 1.0), (3.05, 'hitHeavy-3', 1.0), (3.1, 'dash-1', 1.0, 0.7),
        (3.34, 'slam-1', 1.5, 0.7), (3.34, 'bossImpact-1', 1.0, 0.7), (3.45, 'earthRumble-1', 1.2, 0.8), (3.5, 'crackle-2', 1.0, 0.9), (3.95, 'windGust-1', 1.2, 0.8), (4.2, 'windGust-2', 1.2, 0.7), (4.5, 'cineWhoosh-1', 0.7, 0.5),
        # (every fire out, and nothing; and then all of it)
        (5.42, 'bossImpact-1', 1.8, 0.8), (5.42, 'fireBoom-1', 1.8, 0.8), (5.43, 'fireWhoosh-1', 1.5, 0.8), (5.8, 'fireWhoosh-2', 1.4, 0.7), (6.2, 'fireBoom-2', 1.5, 0.7), (6.22, 'fireWhoosh-3', 1.5, 0.7), (6.55, 'fireWhoosh-1', 1.4, 0.75), (6.6, 'deathBurn-1', 0.6), (6.9, 'fireWhoosh-2', 1.4, 0.7), (7.1, 'fireBoom-3', 1.2, 0.7), (7.3, 'fireWhoosh-3', 1.4, 0.7), (7.6, 'fireWhoosh-1', 1.4, 0.8), (7.95, 'fireBoom-1', 1.7, 0.65), (7.96, 'fireWhoosh-2', 1.7, 0.6), (8.2, 'earthRumble-1', 1.4, 0.8)]),
    'nivracall-a': (8.6, [('spire.opus', 0.0, 0.0, 2.4, 0.55, 0.2, 0.3), ('villain.opus', 0.0, 2.3, 2.5, 0.45, 0.3, 0.1), ('spire.opus', 24.0, 4.1, 2.3, 0.45, 0.2, 0.05)], [
        (0.0, 'windGust-1', 0.6), *[(round(0.05 + i * 0.26, 2), f'steps-{1 + i % 2}', 0.55 - 0.07 * max(0, i - 3)) for i in range(7)], (0.45, 'earthRumble-1', 0.9, 0.5), (0.5, 'shadowHum-1', 0.9, 0.5), (0.95, 'frostCrack-1', 0.3, 0.7), (1.3, 'poisonHiss-1', 0.3, 1.2), (1.5, 'frostCrack-2', 0.35, 0.7), (1.65, 'poisonHiss-2', 0.3, 1.1),
        (2.4, 'earthRumble-1', 1.2, 0.6), (2.45, 'frostShatter-1', 0.8, 0.6), (3.0, 'frostCrack-1', 0.4, 0.8), (3.55, 'bossImpact-1', 0.8, 0.6), (3.6, 'holyChime-1', 0.25, 0.6), (4.12, 'windGust-2', 0.4, 0.5), (4.2, 'shadowHum-1', 0.7, 0.6),
        (4.80, 'cineWhoosh-1', 0.9, 0.55), (4.82, 'windGust-2', 1.1, 0.7), (5.0, 'frostCrack-2', 0.7), (5.16, 'frostCrack-1', 0.7, 1.2), (5.38, 'windGust-1', 1.0, 1.1), (5.5, 'frostCrack-1', 0.8), (5.7, 'frostCrack-2', 0.8, 1.2), (5.92, 'rustle-1', 0.9), (6.0, 'rustle-2', 0.8), (6.12, 'frostCrack-1', 0.9, 0.85), (6.26, 'frostCrack-2', 0.8, 0.8),
        # (nothing, over the whole field of them, to the crack)
        (7.06, 'frostCrack-1', 1.0, 1.5), (7.16, 'frostCrack-2', 0.9, 1.1), (7.34, 'swingHeavy-1', 1.0, 0.5), (7.46, 'frostShatter-2', 1.2, 1.0), (7.48, 'earthRumble-1', 1.4, 0.8), (7.6, 'frostShatter-1', 1.2, 0.9), (7.80, 'frostShatter-1', 1.5, 0.8), (7.80, 'cineHit-1', 1.1, 0.7), (7.81, 'bossImpact-1', 1.3, 0.6), (8.1, 'frostShatter-2', 1.2, 0.65), (8.12, 'earthRumble-1', 1.3, 0.7)]),
    'nivracall-short': (1.6, [], [
        (0.0, 'shadowHum-1', 1.0, 0.7), (0.0, 'earthRumble-1', 1.0, 0.8), (0.02, 'steps-1', 0.5), (0.33, 'cineWhoosh-1', 0.9, 0.9), (0.33, 'windGust-2', 1.1, 1.0), (0.42, 'frostCrack-2', 0.8), (0.55, 'frostCrack-1', 0.8, 1.2), (0.72, 'swingHeavy-1', 0.9, 0.7), (0.80, 'frostShatter-2', 1.2, 1.0), (0.82, 'earthRumble-1', 1.3, 0.8), (1.08, 'frostShatter-1', 1.5, 0.8), (1.08, 'cineHit-1', 1.1, 0.7), (1.09, 'bossImpact-1', 1.3, 0.6), (1.26, 'frostShatter-2', 1.2, 0.65)]),
    'nivracall-b': (4.8, [('villain.opus', 0.0, 0.0, 1.65, 0.4, 0.3, 0.1), ('boss.opus', 0.0, 2.1, 2.7, 0.6, 0.05, 0.3)], [
        (0.0, 'windGust-1', 0.9), (0.0, 'shadowHum-1', 0.5, 0.55), (0.35, 'runeSlide-1', 0.5, 0.5), (0.9, 'runeSlide-2', 0.5, 0.5), (0.6, 'frostCrack-2', 0.25, 0.7), (0.8, 'cineWhoosh-2', 0.4, 0.5), (1.5, 'bossImpact-1', 0.5, 0.6),
        # (nothing, at the top of it)
        (2.1, 'cineWhoosh-1', 1.1, 0.7), (2.12, 'frostShatter-1', 1.0, 0.7), (2.2, 'earthRumble-1', 1.3, 0.8), (2.4, 'windGust-2', 1.2, 0.9), (2.6, 'earthRumble-2', 1.4, 0.7), (3.0, 'thunder-1', 0.9, 0.55), (3.0, 'earthRumble-1', 1.6, 0.6), (3.2, 'windGust-1', 1.4, 0.7), (3.62, 'wallBreak-1', 0.9, 0.7), (3.75, 'thunder-2', 1.2, 0.5), (3.8, 'wallBreak-2', 0.9, 0.6), (4.05, 'bossImpact-1', 1.6, 0.5), (4.05, 'cineHit-1', 1.2, 0.6), (4.1, 'frostShatter-2', 1.2, 0.6), (4.15, 'windGust-2', 1.5, 0.6)]),
    'voltaracall-a': (4.8, [('battle.opus', 0.0, 0.4, 3.2, 0.4, 0.5, 0.05)], [
        (0.0, 'windGust-1', 0.6), (0.0, HUM, 0.6, 1.5), *strike(0.42, 0.55, 0.9), *strike(1.20, 0.75, 1.0, 2), *strike(1.98, 0.95, 0.9), (2.34, 'gateHit-3', 0.8, 1.2), (2.46, 'crackle-1', 1.2, 1.3), (2.46, HUM, 1.0, 2.1),
        (2.74, 'thunder-2', 0.6, 1.5), *[(round(2.78 + i * 0.09, 2), 'gateHit-3', 0.42, 1.5 + 0.06 * i) for i in range(9)], (2.8, 'crackle-2', 1.3, 1.5), (3.15, 'crackle-1', 1.2, 1.7),
        # (a breath with nothing in it; the bolt; black; and then its thunder)
        (3.92, 'frostCrack-1', 1.6, 1.3), (3.92, 'cineHit-1', 1.3, 1.1), (3.93, 'ultImpact-1', 1.0, 1.0), (4.36, 'thunder-1', 2.2, 0.75), (4.36, 'bossImpact-1', 1.6, 0.6), (4.38, 'thunder-2', 1.6, 0.6), (4.4, 'crackle-2', 1.3, 1.2)]),
    'voltaracall-b': (4.8, [('boss.opus', 0.0, 0.2, 1.95, 0.55, 0.8, 0.05)], [
        (0.0, 'windGust-1', 0.8), (0.0, HUM, 0.6, 1.2), (0.2, 'earthRumble-1', 0.7, 0.6), (0.62, 'thunder-1', 0.5, 1.0), (0.9, 'crackle-1', 0.9, 1.2), (1.0, 'thunder-2', 0.6, 1.1), (1.0, HUM, 0.8, 1.9), (1.35, 'thunder-1', 0.8, 1.2), (1.4, 'crackle-2', 1.1, 1.4), (1.65, 'thunder-2', 0.9, 1.3), (1.7, 'crackle-1', 1.2, 1.7), (2.24, HUM, 0.35, 2.4), (2.42, 'runeSlide-1', 0.3, 0.6),
        (2.72, 'swingHeavy-1', 1.4, 0.7), (2.76, 'cineWhoosh-1', 1.2, 1.1), (2.95, 'crackle-2', 1.0, 1.8),
        (3.34, 'thunder-1', 2.0, 0.8), (3.34, 'ultImpact-1', 1.5, 0.8), (3.34, 'bossImpact-1', 1.6, 0.55), (3.35, 'cineHit-1', 1.3, 0.7), (3.4, 'frostShatter-1', 1.1, 0.9), (3.6, 'frostShatter-2', 0.9, 0.8), (3.7, 'thunder-2', 1.4, 0.65), (3.85, 'frostShatter-1', 0.8, 0.7), (3.6, 'earthRumble-1', 1.4, 0.7), (4.1, 'crackle-2', 1.0, 1.2)]),
}
HUSH = {'askel-calllong': [(5.03, 5.41)], 'voltaracall-a': [(3.60, 3.91), (4.14, 4.35)], 'voltaracall-b': [(2.02, 2.22), (3.26, 3.33)], 'nivracall-a': [(6.44, 7.05)], 'nivracall-b': [(1.74, 2.08)]}
