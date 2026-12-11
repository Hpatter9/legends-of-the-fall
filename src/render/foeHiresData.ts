// FOE-HIRES-WIRE (docs/notes/foe-hires-wire.md): written by tools/foe-hires/pack.py. The foe sheets painted again at twice the pixel
// density that the board draws in place of the old ones (`sheets.ts`), at a resolution of `FOE_HIRES_DENSITY`: each one's cels a line
// and the line each row starts on, in its own picture (`src/art/units/hires/<sheet>.png`), and the picture's size. Pure: the tests read it.
// Do not edit by hand.

export const FOE_HIRES_DENSITY = 2;
export const FOE_HIRES_MAX_W = 4096;
export const FOE_HIRES: Readonly<Record<string, { perRow: number; lines: Readonly<Record<string, number>>; w: number; h: number }>> = {
 "alpha_werewolf": {
  "perRow": 11,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2508,
  "h": 900
 },
 "boar_king": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2144,
  "h": 1240
 },
 "bone_captain": {
  "perRow": 7,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 1512,
  "h": 780
 },
 "devil_leader": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2208,
  "h": 1180
 },
 "eidolon_vaelkhar": {
  "perRow": 6,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 1512,
  "h": 1130
 },
 "golem_iron": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2112,
  "h": 1290
 },
 "golem_magma": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2208,
  "h": 1290
 },
 "golem_stone": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2112,
  "h": 1270
 },
 "gorgon_queen": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 2,
   "idle": 4,
   "hurt": 5,
   "dead": 6
  },
  "w": 2272,
  "h": 1316
 },
 "hk_imp": {
  "perRow": 5,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "dead": 3,
   "hurt": 4
  },
  "w": 740,
  "h": 650
 },
 "hk_orc_brute": {
  "perRow": 5,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "dead": 3,
   "hurt": 4
  },
  "w": 980,
  "h": 950
 },
 "hk_orc_grunt": {
  "perRow": 5,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "dead": 3,
   "hurt": 4
  },
  "w": 720,
  "h": 680
 },
 "hk_orc_warlord": {
  "perRow": 5,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "dead": 3,
   "hurt": 4
  },
  "w": 1460,
  "h": 1180
 },
 "minotaur_champion": {
  "perRow": 12,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 3456,
  "h": 950
 },
 "orc_chieftain": {
  "perRow": 5,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "dead": 3,
   "hurt": 4
  },
  "w": 980,
  "h": 950
 },
 "satyr_2": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 1280,
  "h": 710
 },
 "satyr_3": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 1408,
  "h": 670
 },
 "skeleton_spearman": {
  "perRow": 7,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 1764,
  "h": 940
 },
 "skeleton_warrior": {
  "perRow": 7,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 1512,
  "h": 780
 },
 "werewolf_black": {
  "perRow": 11,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2508,
  "h": 900
 },
 "werewolf_red": {
  "perRow": 11,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2508,
  "h": 900
 },
 "hk_orc_archer": {
  "perRow": 5,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "dead": 3,
   "hurt": 4
  },
  "w": 740,
  "h": 690
 },
 "nine_tails": {
  "perRow": 10,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2920,
  "h": 830
 },
 "satyr_1": {
  "perRow": 8,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 1152,
  "h": 680
 },
 "skeleton_archer": {
  "perRow": 15,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2700,
  "h": 750
 },
 "werewolf_white": {
  "perRow": 11,
  "lines": {
   "walk": 0,
   "attack": 1,
   "idle": 2,
   "hurt": 3,
   "dead": 4
  },
  "w": 2508,
  "h": 900
 }
};

/** The column and line of cel `i` of `row` in a sheet painted again (in cels): a row may take more than one line, laid from its own. */
export function hiresCel(h: { perRow: number; lines: Readonly<Record<string, number>> }, row: string, i: number): [number, number] {
  return [i % h.perRow, (h.lines[row] ?? 0) + Math.floor(i / h.perRow)];
}
