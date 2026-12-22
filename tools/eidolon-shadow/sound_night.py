"""EIDOLON-SHADOW: Vaelkhar's sound. He has none of his own until he is seen: what frightens is what stops. The fires' crackle, the wind and the hymn go out one
by one as the panes do; then a low hum, and single things heard in the quiet (paper, a step, a breath). His music is the solemn track slowed by a third."""
HUM = 'shadowHum-1'
def pane(a, b, n, v=0.14): return [(round(a + (b - a) * (i / n) ** 0.8, 2), 'frostCrack-' + str(1 + i % 2), v * (0.7 + 0.5 * (i % 3) / 2), 1.5 + 0.13 * (i % 5)) for i in range(n)]
def steps(a, b, gap, v=0.3): return [(round(a + i * gap, 2), f'steps-{1 + i % 2}', v) for i in range(int((b - a) / gap) + 1)]
def breath(t, v=0.5): return [(t, 'windGust-2', v, 0.36), (t + 0.3, HUM, v * 0.5, 0.5)]
SLOW = 'asetrate=33600,aresample=48000,lowpass=f=4200,'
TONES = {'vaelkhar-prologue': SLOW, 'vaelkhar-part': SLOW, 'vaelkhar-binding': SLOW}
HUSH = {'vaelkhar-prologue': [(7.86, 8.10)], 'vaelkhar-part': [(9.62, 9.84), (10.25, 10.66)]}
FILMS = {
    'vaelkhar-prologue': (17.0, [('solemn.opus', 0.0, 0.0, 4.6, 0.6, 1.0, 0.15), ('villain.opus', 0.0, 9.0, 3.7, 0.75, 0.1, 0.25), ('solemn.opus', 8.0, 13.0, 4.0, 0.7, 0.8, 1.3)], [
        (0.0, 'crackle-1', 0.25, 0.8), (1.6, 'crackle-2', 0.22, 0.8), (2.0, 'windGust-2', 0.4, 0.8), (2.1, 'fireWhoosh-1', 0.3, 0.7), (3.35, 'rustle-1', 0.45), (4.65, HUM, 0.5, 0.6), (4.7, 'rustle-2', 0.35, 0.55), (5.0, 'windGust-1', 0.35, 0.4),
        (5.35, 'frostCrack-1', 0.35, 0.45), (5.8, 'frostCrack-2', 0.4, 0.4), (6.1, 'rustle-1', 0.8, 0.35), (6.5, 'cineWhoosh-1', 0.6, 0.5), *[(6.2 + 0.22 * i, 'poisonHiss-1', 0.22, 1.2 + 0.05 * i) for i in range(5)], *pane(6.7, 7.9, 16, 0.22),
        (8.12, 'bossImpact-1', 0.75, 0.5), (8.2, HUM, 0.7, 0.45), (8.72, 'block-1', 0.12, 0.5),
        (9.0, 'fireBoom-1', 0.7, 0.7), (9.0, 'crackle-1', 0.8), (10.4, 'crackle-2', 0.8), (11.6, 'crackle-1', 0.8, 0.9), *steps(9.1, 11.4, 0.13, 0.32), (9.5, 'gateHit-2', 0.35), *breath(9.6, 0.4), (11.3, 'wallBreak-1', 0.5, 0.8), (11.9, 'wallBreak-2', 0.7, 0.7), (12.2, 'bossSkill-1', 0.45, 0.45),
        (12.76, HUM, 0.5, 0.5), (13.62, 'rustle-3', 0.6, 0.9), (13.7, 'coin-1', 0.12, 0.5), (14.3, 'bossImpact-1', 0.35, 0.45), *breath(14.6, 0.6), (15.0, 'holyChime-1', 0.35, 0.5)]),
    'vaelkhar-part': (17.5, [('deploy.opus', 0.0, 0.0, 2.6, 0.6, 0.6, 0.3), ('villain.opus', 0.0, 3.2, 6.35, 0.85, 0.5, 0.03), ('solemn.opus', 0.0, 11.0, 3.4, 0.45, 1.0, 0.6), ('triumph.opus', 0.0, 14.2, 3.3, 0.8, 0.7, 1.1)], [
        (0.0, 'windGust-1', 0.7, 0.8), (1.8, 'windGust-2', 0.6, 0.7), *steps(0.1, 2.9, 0.42, 0.4), (0.2, 'crackle-1', 0.35), (2.1, HUM, 0.8, 0.6), (3.35, 'bossImpact-1', 0.7, 0.5), (3.4, 'cineWhoosh-2', 0.6, 0.5), (4.4, 'fireWhoosh-2', 0.6, 0.6), *breath(4.0, 0.7), (4.6, 'crackle-2', 0.35),
        (5.4, 'rustle-1', 0.8, 0.32), (5.9, HUM, 0.8, 0.8), (6.5, 'runeSlide-1', 0.7, 0.6), (6.55, 'slam-1', 0.8, 0.7), (6.6, 'block-2', 0.5, 0.8), (7.2, 'runeSlide-2', 0.8, 0.6), (7.3, 'slam-2', 0.9, 0.7), (7.35, 'hitHeavy-1', 0.5), (8.2, 'cineWhoosh-1', 0.7, 0.5), (8.4, 'bossSkill-1', 0.4, 0.5), (9.0, 'swingHeavy-1', 0.5, 0.8),
        (9.5, 'fireWhoosh-3', 0.6, 1.2), (9.54, 'poisonHiss-1', 0.6, 1.0), (9.86, 'deathThud-1', 1.0, 0.8), (9.88, 'block-1', 0.4, 0.8), (10.7, 'windGust-2', 0.9, 0.34), (10.75, 'bossImpact-1', 0.5, 0.4), *breath(12.6, 0.7), (12.0, 'rustle-1', 0.25, 0.8),
        (14.3, 'holyChime-1', 0.5, 0.6), (14.6, 'rustle-2', 0.9, 0.35), (15.1, 'rustle-3', 0.9, 0.33), (15.6, 'windGust-1', 0.5, 0.8), (15.9, 'holyChime-2', 0.4, 0.9)]),
    'vaelkhar-binding': (17.6, [('solemn.opus', 0.0, 0.0, 3.6, 0.55, 0.6, 0.3), ('villain.opus', 14.0, 4.6, 6.0, 0.4, 1.4, 0.6), ('triumph.opus', 0.0, 12.6, 5.0, 0.95, 0.8, 1.3)], [
        (0.5, 'block-1', 0.45, 0.7), (1.0, 'rustle-3', 0.5), (1.5, 'coin-1', 0.45, 0.6), (2.0, 'gateHit-3', 0.35, 1.3), (2.5, 'ledger-1', 0.6), *pane(3.4, 5.6, 22, 0.2), (3.4, HUM, 0.5, 0.6), (4.6, 'fireWhoosh-2', 0.9, 0.6), (4.9, 'fireBoom-1', 0.5, 0.6), (5.6, HUM, 0.7, 0.45), (5.8, 'earthRumble-1', 0.7, 0.55), (7.0, 'bossImpact-1', 0.6, 0.45),
        *breath(7.2, 0.6), (7.95, 'rustle-1', 0.5), (8.5, 'ledger-2', 0.35, 0.8), *breath(9.1, 0.7), (10.25, 'fireWhoosh-1', 0.4, 1.2), (10.5, 'rustle-2', 0.5, 0.7), (11.05, HUM, 0.6, 0.7), (11.8, 'rustle-1', 0.7, 0.5), (12.6, 'cineWhoosh-2', 0.6, 0.6), (13.0, 'holyChime-1', 0.6, 0.6), (13.9, 'bossImpact-1', 0.3, 0.5), *[(13.05 + 0.13 * i, 'fuse-1', 0.18, 0.9 + 0.05 * i) for i in range(6)], (14.6, 'holyChime-2', 0.4, 0.8), *breath(15.0, 0.4)]),
}
