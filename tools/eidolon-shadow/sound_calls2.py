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
}
HUSH = {'aurelancall-a': [(2.60, 2.84)], 'aurelancall-b': [(2.46, 3.0), (3.30, 3.44)]}
