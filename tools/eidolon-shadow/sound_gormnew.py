"""EIDOLON-SHADOW: the sound of Gorm's three new attacks (docs/notes/eidolon-calls-3.md). Stone has no voice but its weight: each sound is several recordings played low
together, the near one sharp and the far ones late and long. Before each blow there is nothing at all."""
def fall(t, v=1.0):
    """A thing the size of a hill coming down: the crack, the body of it, the ground taking it, and what comes back off the mountains."""
    return [(t, 'bossImpact-1', 1.8 * v, 0.45), (t, 'cineHit-1', 1.3 * v, 0.5), (t, 'wallBreak-1', 1.3 * v, 0.65), (t + 0.01, 'slam-1', 1.4 * v, 0.5), (t + 0.02, 'earthRumble-1', 1.6 * v, 0.6), (t + 0.06, 'keepFall-1', 1.0 * v, 0.7), (t + 0.10, 'thunder-2', 1.0 * v, 0.45), (t + 0.22, 'earthRumble-2', 1.2 * v, 0.55), (t + 0.45, 'bossImpact-1', 0.5 * v, 0.35)]
def foot(t, v=1.0): return [(t, 'slam-2', 0.9 * v, 0.5), (t, 'ramHit-1', 0.8 * v, 0.55), (t + 0.02, 'wallHit-1', 0.7 * v, 0.6), (t + 0.05, 'earthRumble-2', 0.8 * v, 0.6)]
def grind(t0, t1, v=1.0): n = int((t1 - t0) / 0.34); return [(round(t0 + i * 0.34 + 0.05 * (i % 3), 2), ('deathStone-1', 'wallHit-2', 'deathStone-2', 'wallHit-3')[i % 4], v * (0.45 + 0.25 * i / max(1, n)), 0.5 + 0.06 * (i % 3)) for i in range(n)]
FILMS = {
    'gormnew-rise': (8.95, [('solemn.opus', 0.0, 0.0, 1.4, 0.35, 0.4, 0.3), ('villain.opus', 0.0, 2.3, 4.9, 0.60, 0.8, 0.06)], [
        (0.0, 'crackle-1', 0.8), (0.0, 'windGust-2', 0.35, 0.7), (0.85, 'earthRumble-1', 0.8, 0.5), (0.93, 'rustle-1', 0.8, 1.0), (1.0, 'rustle-2', 0.7, 0.9), (1.05, 'greatHorn-1', 0.22, 1.25),
        (1.38, 'wallBreak-1', 1.2, 0.7), (1.40, 'earthRumble-1', 1.1, 0.6), *foot(2.02, 1.3), (2.12, 'wallBreak-2', 0.8, 0.7), *foot(2.68, 1.2), *grind(2.8, 4.5, 1.0), (2.9, 'earthRumble-1', 1.4, 0.5), (3.7, 'earthRumble-2', 1.3, 0.5), (4.3, 'keepFall-1', 0.5, 0.6),
        (4.6, 'windGust-1', 0.9, 0.55), (5.2, 'cineWhoosh-1', 0.45, 0.45), (5.3, 'windGust-2', 0.7, 0.5), (5.95, 'deathStone-1', 0.6, 0.45), (6.0, 'fireWhoosh-1', 0.8, 0.5), (6.08, 'bossSkill-1', 0.9, 0.40), (6.1, 'shadowHum-1', 0.7, 0.5),
        # (nothing: the arm is up, out of sight)
        (7.56, 'cineWhoosh-1', 1.3, 0.55), (7.6, 'windGust-1', 1.4, 0.8), (7.85, 'swingHeavy-1', 1.0, 0.4), (8.10, 'earthRumble-1', 0.8, 0.8), *fall(8.22, 1.35), (8.42, 'fireBoom-1', 0.8, 0.5), (8.5, 'crackle-1', 0.9, 0.7)]),
    'gormnew-hammer': (8.8, [('spire.opus', 0.0, 0.0, 1.5, 0.45, 0.4, 0.4), ('boss.opus', 0.0, 1.55, 4.0, 0.60, 0.3, 0.06)], [
        (0.0, 'windGust-1', 0.8, 0.8), (0.0, 'windGust-2', 0.5, 0.6), (0.5, 'earthRumble-1', 0.9, 0.5), (0.55, 'rustle-1', 0.6), (1.38, 'deathStone-1', 0.6, 0.45), (1.40, 'bossSkill-1', 0.8, 0.40), (1.42, 'shadowHum-1', 0.6, 0.45), *foot(1.90, 1.0), *grind(1.95, 2.7, 1.2), (1.95, 'wallBreak-1', 1.2, 0.55), (1.95, 'earthRumble-2', 1.4, 0.55), (2.2, 'keepFall-1', 1.0, 0.6), (2.6, 'wallBreak-2', 1.3, 0.55),
        *[(a, 'cineWhoosh-%d' % (1 + i % 2), 0.7 + 0.12 * i, 0.42 + 0.05 * i) for i, a in enumerate((2.95, 3.65, 4.15, 4.5))], (2.9, 'windGust-1', 1.0, 0.5), (3.7, 'windGust-2', 1.2, 0.55), (4.4, 'windGust-1', 1.3, 0.7), (4.6, 'earthRumble-1', 0.8, 0.5), (5.0, 'windGust-2', 0.6, 0.5), (5.15, 'deathStone-2', 0.4, 0.7), (5.4, 'deathStone-1', 0.35, 0.6), (5.62, 'deathStone-2', 0.35, 0.8),
        # (nothing: it stands over them)
        (6.45, 'cineWhoosh-1', 1.4, 0.5), (6.5, 'windGust-1', 1.5, 0.7), (6.7, 'swingHeavy-1', 1.1, 0.35), *fall(7.05, 1.5), *grind(7.4, 8.7, 1.4), (7.6, 'earthRumble-1', 1.6, 0.6), (7.9, 'wallBreak-2', 1.2, 0.6), (8.2, 'keepFall-1', 1.2, 0.7), (8.35, 'wallBreak-1', 1.3, 0.6)]),
    # its short cut: his eyes; it comes down; the blow
    'gormnew-hammershort': (1.5833, [('boss.opus', 0.0, 1.0, 0.58, 0.55, 0.001, 0.1)], [
        (0.0, 'windGust-2', 0.6, 0.5), (0.05, 'deathStone-1', 0.5, 0.6), (0.40, 'cineWhoosh-1', 1.4, 0.6), (0.44, 'windGust-1', 1.5, 0.8), (0.70, 'swingHeavy-1', 1.1, 0.35), *fall(1.0, 1.5), (1.2, 'wallBreak-2', 1.2, 0.6)]),
    'gormnew-close': (8.9, [('solemn.opus', 2.0, 0.0, 5.3, 0.55, 0.3, 0.08), ('solemn.opus', 0.0, 8.0, 0.9, 0.30, 0.4, 0.2)], [
        (0.0, 'windGust-2', 0.5, 0.6), *[(round(0.05 + i * 0.27, 2), 'steps-%d' % (1 + i % 2), 0.55) for i in range(11)], (0.3, 'crackle-1', 0.35), (1.4, 'shadowHum-1', 0.5, 0.45), (2.1, 'windGust-1', 0.8, 0.5), (2.2, 'earthRumble-1', 1.1, 0.5), *grind(2.2, 3.2, 0.6), (2.5, 'rustle-1', 0.6), (3.2, 'deathStone-1', 0.6, 0.45), (3.25, 'fireWhoosh-1', 0.7, 0.45), (3.3, 'bossSkill-1', 0.8, 0.40), (3.4, 'shadowHum-1', 0.7, 0.45), (4.5, 'crackle-1', 0.4, 0.8),
        # (nothing; then the hands go back; and the clap)
        (5.86, 'windGust-1', 1.6, 0.8), (5.95, 'cineWhoosh-1', 1.5, 0.55), (5.95, 'earthRumble-1', 1.0, 0.7), (6.15, 'windGust-2', 1.5, 0.9), *fall(6.42, 1.6), (6.43, 'gateHit-1', 1.2, 0.5), (6.5, 'windGust-1', 1.5, 0.6), (6.6, 'gateBreak-1', 0.5, 0.8),
        # (and nothing; dust coming down; one small sound)
        (7.7, 'deathStone-2', 0.22, 0.9), (7.95, 'deathStone-2', 0.12, 1.2), (8.15, 'holyChime-1', 0.55, 1.0)]),
}
HUSH = {'gormnew-rise': [(6.95, 7.53)], 'gormnew-hammer': [(5.72, 6.43)], 'gormnew-close': [(5.12, 5.84), (7.30, 7.66)]}
