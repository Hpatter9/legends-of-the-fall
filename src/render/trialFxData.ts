// Where each of the battle-effects trial's clips lies on its sheet (written by tools/battle-fx/paint.py; do not edit).

export interface TrialCell {
  x: number;
  y: number;
  w: number;
  h: number;
  n: number;
  ax: number;
  ay: number;
}

export const TRIAL_CELLS = {
  crit: { x: 0, y: 0, w: 256, h: 256, n: 8, ax: 0.5, ay: 0.5 },
  fire: { x: 0, y: 256, w: 224, h: 224, n: 9, ax: 0.5, ay: 0.84 },
  frost: { x: 0, y: 480, w: 224, h: 224, n: 9, ax: 0.5, ay: 0.84 },
  death: { x: 0, y: 704, w: 224, h: 224, n: 9, ax: 0.5, ay: 0.84 },
  heal: { x: 0, y: 928, w: 192, h: 240, n: 10, ax: 0.5, ay: 0.88 },
  slash: { x: 0, y: 1168, w: 192, h: 192, n: 6, ax: 0.5, ay: 0.5 },
  spark: { x: 1152, y: 1168, w: 176, h: 176, n: 5, ax: 0.5, ay: 0.5 },
  bolt: { x: 0, y: 1360, w: 384, h: 128, n: 5, ax: 0, ay: 0.5 },
  bite: { x: 0, y: 1488, w: 128, h: 128, n: 5, ax: 0.5, ay: 0.5 },
  ball: { x: 640, y: 1488, w: 160, h: 96, n: 4, ax: 0.74, ay: 0.5 },
  dart: { x: 1280, y: 1488, w: 128, h: 64, n: 3, ax: 0.7, ay: 0.5 },
  arrow: { x: 1664, y: 1488, w: 160, h: 40, n: 1, ax: 0.8, ay: 0.5 },
} satisfies Record<string, TrialCell>;
