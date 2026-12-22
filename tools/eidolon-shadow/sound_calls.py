"""EIDOLON-SHADOW: the sound of the attacks told as films (`<name>call-a`, `-b`; docs/notes/eidolon-calls.md). The blow is the loudest thing in each, and before it
everything stops."""
HUM = 'shadowHum-1'
def strike(t, v=1.0, p=1.0, n=1):
    """A strike: the crack at once, the roll after it."""
    return [(t, 'frostCrack-1', 0.5 * v, 1.5 * p), (t, 'cineHit-1', 0.30 * v, 1.25 * p), (t + 0.03, f'thunder-{n}', 0.95 * v, p)]
FILMS = {
    'nivracall-a': (4.8, [('spire.opus', 24.0, 0.0, 2.85, 0.45, 0.3, 0.05)], [
        (0.0, 'windGust-1', 0.7), (0.4, 'earthRumble-1', 1.0, 0.6), (0.3, 'shadowHum-1', 0.6, 0.55), (1.3, 'frostCrack-1', 0.4, 0.8), (1.72, 'bossImpact-1', 0.7, 0.6), (1.75, 'holyChime-1', 0.25, 0.6),
        (2.05, 'cineWhoosh-1', 0.9, 0.55), (2.1, 'windGust-2', 1.1, 0.7), (2.3, 'frostCrack-2', 0.7), (2.5, 'frostCrack-1', 0.7, 1.2), (2.66, 'frostCrack-2', 0.7, 0.9), (2.85, 'windGust-1', 1.0, 1.1), (2.95, 'frostCrack-1', 0.8), (3.1, 'frostCrack-2', 0.8, 1.2), (3.24, 'frostCrack-1', 0.7, 0.85),
        # (nothing, from the last of them stopping to the crack)
        (3.73, 'frostCrack-1', 1.0, 1.5), (3.82, 'frostCrack-2', 0.9, 1.1), (4.02, 'frostShatter-1', 1.5, 0.8), (4.02, 'cineHit-1', 1.0, 0.7), (4.03, 'bossImpact-1', 1.0, 0.6), (4.34, 'frostShatter-2', 1.2, 0.65), (4.36, 'earthRumble-1', 1.3, 0.7)]),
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
HUSH = {'voltaracall-a': [(3.60, 3.91), (4.14, 4.35)], 'voltaracall-b': [(2.02, 2.22), (3.26, 3.33)], 'nivracall-a': [(3.42, 3.72)], 'nivracall-b': [(1.74, 2.08)]}
