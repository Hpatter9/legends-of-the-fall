"""EIDOLON-SHADOW: the sound of Aurelan's and Gorm's attacks told as films (docs/notes/eidolon-calls.md). Each is one build, one stop, one blow; the blow is made of
several recordings played low together, and the last thing heard is its own weight going away."""
def roar(t, v=1.0): return [(t, 'greatHorn-1', 0.8 * v, 0.55), (t, 'bossSkill-1', 1.0 * v, 0.45), (t, 'thunder-2', 1.0 * v, 0.55), (t + 0.02, 'earthRumble-1', 1.2 * v, 0.7), (t + 0.05, 'windGust-1', 1.3 * v, 0.7), (t + 0.25, 'fireBoom-1', 0.8 * v, 0.5)]
FILMS = {
    'aurelancall-a': (4.8, [('solemn.opus', 2.0, 0.0, 2.55, 0.55, 0.2, 0.08), ('triumph.opus', 0.0, 3.3, 1.5, 0.6, 0.3, 0.3)], [
        (0.0, 'windGust-2', 0.5, 0.5), (0.3, 'earthRumble-1', 0.9, 0.55), (0.55, 'holyChime-1', 0.4, 0.6), (0.95, 'bossImpact-1', 0.5, 0.55), (1.3, 'earthRumble-2', 0.8, 0.6), (1.35, 'rustle-1', 0.7, 0.35), (1.6, 'holyChime-2', 0.45, 0.6), (1.95, 'cineWhoosh-1', 0.8, 0.45), (2.0, 'windGust-1', 0.9, 0.4), (2.2, 'shadowHum-1', 0.6, 0.6),
        # (nothing: the breath held)
        *roar(2.86, 1.25), (2.86, 'ultImpact-1', 1.1, 0.7), (3.1, 'frostCrack-1', 0.3, 0.8), (3.2, 'earthRumble-2', 1.1, 0.7), (3.3, 'rustle-2', 0.7, 0.6), (3.72, 'fireWhoosh-1', 0.9, 0.5), (4.0, 'cineHit-1', 0.9, 0.6), (4.1, 'holyChime-1', 0.9, 0.7), (4.35, 'holyChime-2', 0.7, 0.9)]),
    'aurelancall-b': (4.75, [('boss.opus', 0.0, 0.0, 2.4, 0.55, 0.15, 0.06), ('triumph.opus', 0.0, 3.5, 1.25, 0.65, 0.1, 0.3)], [
        (0.0, 'windGust-1', 0.9, 0.9), (0.15, 'cineWhoosh-1', 0.7, 0.7), (0.42, 'slam-1', 0.7, 0.5), (0.9, 'slam-2', 0.8, 0.5), (0.6, 'fireWhoosh-1', 0.6, 0.6), (0.95, 'fireWhoosh-2', 0.7, 0.6), (1.34, 'greatHorn-1', 0.6, 0.8), (1.36, 'bossImpact-1', 0.8, 0.6), (1.4, 'cineWhoosh-2', 0.8, 0.5), (1.9, 'windGust-2', 0.9, 0.6), (2.0, 'bossSkill-1', 0.6, 0.45),
        # (nothing: he hangs there)
        (3.02, 'cineWhoosh-1', 1.2, 0.9), (3.06, 'windGust-1', 1.0, 1.2),
        (3.45, 'bossImpact-1', 1.8, 0.45), (3.45, 'cineHit-1', 1.5, 0.5), (3.45, 'ultImpact-1', 1.4, 0.6), (3.46, 'thunder-1', 1.2, 0.55), (3.47, 'earthRumble-1', 1.6, 0.6), (3.5, 'fireBoom-1', 1.0, 0.5), (3.6, 'wallBreak-1', 0.8, 0.7), (3.7, 'holyChime-1', 0.9, 0.6), (3.95, 'fireWhoosh-1', 1.0, 0.5), (4.1, 'holyChime-2', 0.8, 0.8)]),
    'gormcall-a': (5.0, [('solemn.opus', 12.0, 0.95, 1.95, 0.55, 0.3, 0.06)], [
        (0.0, 'windGust-2', 0.35, 0.7), *[(0.06 + 0.115 * i, 'coin-1' if i % 3 == 0 else 'block-1', 0.16 + 0.02 * i, 0.55 + 0.03 * i) for i in range(8)], (0.55, 'earthRumble-1', 0.8, 0.5), (0.9, 'runeSlide-1', 0.8, 0.5),
        (0.98, 'earthRumble-2', 1.4, 0.55), (1.0, 'wallBreak-1', 0.8, 0.55), (1.2, 'rustle-1', 0.7, 0.6), (1.32, 'wallBreak-2', 0.6, 0.6), (1.52, 'bossSkill-1', 0.8, 0.4), (1.74, 'bossImpact-1', 0.8, 0.5), (2.02, 'slam-1', 0.9, 0.45), (2.05, 'runeSlide-2', 0.9, 0.42), (2.3, 'cineWhoosh-1', 0.8, 0.4), (2.4, 'gateHit-1', 0.6, 0.45), (2.80, 'slam-2', 1.1, 0.42), (2.80, 'gateHit-2', 0.8, 0.4),
        # (nothing: it stays up there)
        (3.22, 'cineWhoosh-2', 1.3, 0.7), (3.24, 'windGust-1', 1.0, 0.6),
        (3.47, 'bossImpact-1', 2.0, 0.40), (3.47, 'cineHit-1', 1.6, 0.45), (3.48, 'ultImpact-1', 1.4, 0.5), (3.48, 'earthRumble-1', 1.8, 0.5), (3.5, 'thunder-2', 1.2, 0.5), *[(3.52 + 0.062 * i, ('slam-1', 'wallBreak-1', 'slam-2', 'gateHit-1', 'wallBreak-2')[i % 5], 0.62 + 0.10 * (i % 3), 0.50 + 0.05 * (i % 4)) for i in range(12)], (3.6, 'crackle-1', 0.6, 0.6), (4.0, 'fireWhoosh-1', 0.5, 0.45),
        # (the last of them, over his eyes; then the crack)
        (4.36, 'slam-1', 1.4, 0.42), (4.36, 'bossImpact-1', 1.0, 0.42), (4.50, 'frostCrack-1', 1.3, 0.6), (4.56, 'frostCrack-2', 1.1, 0.5), (4.62, 'fireBoom-1', 1.3, 0.5), (4.62, 'cineHit-1', 1.3, 0.5), (4.64, 'thunder-1', 1.2, 0.5), (4.66, 'fireWhoosh-2', 1.2, 0.5)]),
}
HUSH = {'gormcall-a': [(2.98, 3.20)], 'aurelancall-a': [(2.60, 2.84)], 'aurelancall-b': [(2.46, 3.0), (3.30, 3.44)]}
