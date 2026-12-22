"""EIDOLON-SHADOW: Aurelan's sound. He is warm where the others are cold, slow where they are quick: his music is the hall's hymn and the triumph with the top
rolled off in the dark, and opened as the light comes (each film's first music is muffled, its last is not). His breath is the wind played very low, his
roar the great horn, the ground and the wall's fall played together."""
def breath(t, v=0.5): return [(t, 'windGust-2', v, 0.42), (t + 2.1, 'windGust-1', v * 0.7, 0.36)]
def roar(t, v=1.0): return [(t, 'greatHorn-1', 0.75 * v, 0.62), (t, 'thunder-2', 0.8 * v, 0.55), (t + 0.02, 'bossSkill-1', 0.8 * v, 0.5), (t + 0.05, 'earthRumble-1', 0.9 * v, 0.7), (t + 0.1, 'windGust-1', 1.1 * v, 0.8), (t + 0.5, 'fireBoom-1', 0.5 * v, 0.5)]
def walk(a, b, step, v=0.3): return [(round(a + i * step, 2), f'steps-{1 + i % 2}', v) for i in range(int((b - a) / step) + 1)]
def lance(t): return [(t - 0.2, 'arrowFly-1', 0.6, 0.6), (t, 'fireBoom-2', 0.6, 1.1), (t, 'holyChime-1', 0.45, 1.3)]
TONES = {
    'aurelan-prologue': 'lowpass=f=5200,',
    'aurelan-trial': 'lowpass=f=6500,',
}
HUSH = {'aurelan-prologue': [(8.62, 8.86)]}
FILMS = {
    'aurelan-prologue': (17.0, [('camp.opus', 0.0, 0.0, 7.7, 0.6, 1.2, 0.25), ('solemn.opus', 0.0, 8.95, 3.4, 0.6, 0.9, 0.8), ('triumph.opus', 0.0, 11.7, 5.3, 0.95, 0.5, 1.3)], [
        (0.0, 'windGust-2', 0.35, 0.7), (1.15, 'rustle-1', 0.6, 0.6), (1.2, 'poisonHiss-1', 0.25, 1.3), (1.75, 'poisonHiss-1', 0.35, 1.2), (2.45, 'poisonHiss-1', 0.45, 1.1), (1.75, 'coin-1', 0.12, 0.5), (2.45, 'coin-1', 0.14, 0.5),
        *walk(3.5, 6.9, 0.46, 0.4), (4.4, 'rustle-2', 0.35), (5.6, 'rustle-3', 0.45, 0.8), (6.4, 'rustle-1', 0.4, 0.8), *breath(5.0, 0.45), *breath(6.6, 0.5), (7.0, 'holyChime-1', 0.25, 0.6),
        (7.4, 'windGust-2', 0.8, 0.5), (7.55, 'poisonHiss-1', 0.6, 1.0), (8.25, 'shadowHum-1', 0.5, 0.7), (8.9, 'earthRumble-1', 1.1, 0.7), (8.95, 'bossImpact-1', 0.6, 0.6), *walk(9.0, 10.4, 0.2, 0.4), (9.6, 'earthRumble-2', 0.9, 0.7), (10.3, 'rustle-2', 0.7, 0.5), (11.0, 'fireWhoosh-1', 0.6, 0.5),
        (12.2, 'greatHorn-1', 0.6, 0.75), (12.3, 'holyChime-1', 0.6, 0.8), (13.0, 'arrowRain-1', 0.18, 1.3), (14.4, 'holyChime-2', 0.45, 0.7), *breath(14.2, 0.4)]),
    'aurelan-trial': (17.0, [('deploy.opus', 0.0, 0.0, 4.5, 0.6, 0.8, 0.2), ('boss.opus', 4.0, 4.6, 5.7, 0.55, 0.1, 0.5), ('solemn.opus', 0.0, 10.4, 3.4, 0.7, 0.8, 0.5), ('triumph.opus', 0.0, 13.4, 3.6, 0.75, 0.5, 1.1)], [
        *walk(0.1, 4.3, 0.42, 0.4), (0.0, 'windGust-2', 0.4, 0.6), (3.2, 'shadowHum-1', 0.4, 0.8), (3.4, 'slam-1', 0.4, 0.6), *roar(4.55, 0.8), (5.0, 'rustle-1', 0.6), (5.5, 'poisonHiss-1', 0.3, 0.9),
        *lance(6.45), *lance(6.95), (7.0, 'dash-1', 0.6, 0.9), (7.27, 'steps-1', 0.7), *lance(7.4), (8.0, 'windGust-1', 0.6, 0.5), *roar(8.1, 1.35), (8.3, 'rustle-2', 0.9, 0.8), (9.0, 'windGust-2', 1.3, 0.9), (9.3, 'earthRumble-2', 0.9, 0.8), (9.9, 'windGust-1', 0.8, 0.7),
        (10.7, 'rustle-1', 0.5), (11.0, 'slam-1', 0.35, 0.6), (11.7, 'slam-2', 0.4, 0.55), (12.1, 'coin-1', 0.2, 0.7), (12.8, 'windGust-2', 0.7, 0.45), (13.55, 'fireWhoosh-1', 0.7, 0.8), (13.7, 'holyChime-1', 0.6, 0.9), (14.6, 'holyChime-2', 0.4, 0.7)]),
    'aurelan-binding': (17.4, [('solemn.opus', 0.0, 0.0, 5.0, 0.6, 0.6, 0.6), ('villain.opus', 0.0, 4.9, 4.8, 0.45, 0.8, 0.2), ('triumph.opus', 0.0, 9.8, 7.6, 0.95, 0.4, 1.4)], [
        (0.0, 'windGust-2', 0.25, 0.5), (0.8, 'holyChime-2', 0.3, 1.4), (1.6, 'coin-1', 0.5, 0.6), (1.62, 'holyChime-1', 0.3, 1.1), (3.4, 'rustle-1', 0.4), (3.9, 'fuse-1', 0.7), (4.0, 'fireWhoosh-1', 0.7, 0.8), (4.4, 'fireBoom-1', 0.4, 1.1), (4.6, 'fireBoom-1', 0.4, 1.0), (4.5, 'fireWhoosh-2', 0.6, 0.7),
        *[(5.0 + i * 0.489, 'slam-1', 0.16 + 0.12 * i, 0.72 - 0.02 * i) for i in range(9)], *[(5.0 + i * 0.489, 'gateHit-1', 0.06 * i, 0.6) for i in range(3, 9)], (6.0, 'holyChime-1', 0.3, 0.7), (7.0, 'holyChime-1', 0.4, 0.8), (8.0, 'holyChime-1', 0.5, 0.9), (8.6, 'windGust-2', 0.7, 0.45),
        (9.35, 'rustle-1', 0.9, 0.5), (9.6, 'cineWhoosh-1', 0.6, 0.6), (10.4, 'holyChime-1', 0.4, 1.1), (11.6, 'holyChime-1', 0.8, 0.8), (11.62, 'coin-1', 0.4, 0.6), (11.9, 'slam-1', 0.6, 0.5), *breath(12.2, 0.5), *walk(12.5, 14.1, 0.4, 0.3), (14.35, 'fuse-1', 0.4), (15.2, 'windGust-2', 0.35, 0.4)]),
}
