// HERO-FIELD: written by tools/hero-field/pack.py from the owner's paintings (art-source/hero-field/). The spirit plain (served as
// ui/hero-field/field.webp): its size, its horizon and the stars of its rune ring and the glints of its far stones, as shares of
// its size. The war table's quest board bundle (ui/war-table/quest-bundle.webp): its trimmed picture's size and its seal in px of it.
// Do not edit by hand.
export const FIELD_ART = {"w": 1440, "h": 1560, "horizon": 0.222, "runes": [[0.1481, 0.6103], [0.1889, 0.6803], [0.213, 0.5504], [0.3333, 0.5162], [0.4722, 0.5043], [0.6296, 0.5094], [0.7685, 0.547], [0.8426, 0.5983], [0.8241, 0.6838], [0.6759, 0.7316], [0.5037, 0.7521], [0.3333, 0.7316]], "stones": [[0.0296, 0.1709], [0.0833, 0.2188], [0.9593, 0.188], [0.8704, 0.2222]], "shafts": [[0.02, 0.0], [0.12, 0.0], [0.22, 0.0]], "bigRune": 10} as const;
export const QUEST_ART: Record<string, { w: number; h: number; ox: number; oy: number; seal?: number[] }> = {"quest-bundle": {"w": 250, "h": 256, "ox": 34, "oy": 32, "seal": [177, 151]}};
