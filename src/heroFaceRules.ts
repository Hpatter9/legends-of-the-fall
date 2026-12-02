// HUD-FACES (docs/notes/hud-faces.md): where each hero's face sits in its painted art, so the fight's stat views (the hero rows, the unit
// info card, the Last Stand's paused sheet) can show the painting cropped to the face instead of the pixel sprite. Pure data and maths: no
// DOM, so the tests read it. The crops were framed by eye against a contact sheet (docs/samples/hud-faces-sheet.png).

import { ALL_HEROES } from './sim/units';

/** A face's square in a picture: its centre (`cx`, `cy`, as shares of the picture's width and height) and its side (a share of the width). */
export type FaceBox = readonly [cx: number, cy: number, side: number];

/** Each hero's face in its two paintings: the plain art (`heroes/<kind>-portrait.webp`) and the awakened form (`heroes/awakened-<kind>.webp`).
 *  HERO-HIRES-WIRE (docs/notes/hero-hires.md): the 45 awakened pictures repainted at full detail leave a margin round the figure, as the twenty
 *  newer ones do, where the old ones were cropped to it: their awakened boxes were moved with the figure (`tools/hero-hires/faces.py`). */
export const HUD_FACES: Readonly<Record<string, { art: FaceBox; awakened: FaceBox }>> = {
  vael: { art: [0.51, 0.235, 0.28], awakened: [0.51, 0.235, 0.28] },
  astrax: { art: [0.59, 0.21, 0.32], awakened: [0.59, 0.21, 0.32] },
  ilyra: { art: [0.52, 0.19, 0.27], awakened: [0.52, 0.19, 0.27] },
  orrun: { art: [0.57, 0.25, 0.4], awakened: [0.57, 0.25, 0.4] },
  nyxara: { art: [0.51, 0.205, 0.27], awakened: [0.51, 0.205, 0.27] },
  knight: { art: [0.57, 0.115, 0.26], awakened: [0.57, 0.202, 0.338] },
  samurai: { art: [0.68, 0.33, 0.42], awakened: [0.538, 0.39, 0.293] },
  kunoichi: { art: [0.59, 0.22, 0.3], awakened: [0.645, 0.334, 0.377] },
  archer: { art: [0.49, 0.155, 0.32], awakened: [0.54, 0.312, 0.274] }, // (NATSU-CUTOUT: her action-pose cut-out, re-measured)
  wizard: { art: [0.57, 0.22, 0.26], awakened: [0.463, 0.37, 0.411] },
  peasant: { art: [0.41, 0.185, 0.25], awakened: [0.471, 0.402, 0.416] },
  ninjaMonk: { art: [0.53, 0.21, 0.4], awakened: [0.561, 0.243, 0.418] },
  wanderer: { art: [0.57, 0.22, 0.42], awakened: [0.558, 0.323, 0.388] },
  lightningMage: { art: [0.62, 0.175, 0.26], awakened: [0.541, 0.353, 0.367] },
  kitsune: { art: [0.53, 0.13, 0.3], awakened: [0.584, 0.269, 0.42] },
  karasu: { art: [0.775, 0.33, 0.45], awakened: [0.612, 0.25, 0.277] },
  yamabushi: { art: [0.72, 0.19, 0.45], awakened: [0.5, 0.3, 0.349] },
  werewolf: { art: [0.775, 0.24, 0.45], awakened: [0.697, 0.241, 0.375] },
  minotaur: { art: [0.68, 0.24, 0.5], awakened: [0.5, 0.299, 0.347] },
  satyr: { art: [0.6, 0.18, 0.42], awakened: [0.52, 0.272, 0.544] },
  gorgon: { art: [0.43, 0.17, 0.26], awakened: [0.471, 0.219, 0.396] },
  samuraiCommander: { art: [0.5, 0.23, 0.45], awakened: [0.52, 0.367, 0.323] },
  paladin: { art: [0.49, 0.1, 0.25], awakened: [0.626, 0.296, 0.517] },
  cleric: { art: [0.48, 0.135, 0.25], awakened: [0.527, 0.323, 0.576] },
  druid: { art: [0.56, 0.25, 0.42], awakened: [0.526, 0.347, 0.441] },
  barbarian: { art: [0.56, 0.17, 0.42], awakened: [0.499, 0.302, 0.347] },
  ranger: { art: [0.52, 0.12, 0.26], awakened: [0.622, 0.28, 0.514] },
  warlock: { art: [0.56, 0.29, 0.42], awakened: [0.5, 0.291, 0.295] },
  illusionist: { art: [0.52, 0.13, 0.28], awakened: [0.61, 0.278, 0.442] },
  gunslinger: { art: [0.4, 0.14, 0.42], awakened: [0.576, 0.274, 0.433] },
  shambler: { art: [0.4, 0.13, 0.45], awakened: [0.645, 0.273, 0.389] },
  rifleBot: { art: [0.52, 0.24, 0.55], awakened: [0.403, 0.189, 0.317] },
  mercenary: { art: [0.53, 0.125, 0.28], awakened: [0.663, 0.196, 0.345] },
  mummy: { art: [0.57, 0.15, 0.42], awakened: [0.497, 0.3, 0.34] },
  buccaneer: { art: [0.42, 0.13, 0.28], awakened: [0.502, 0.295, 0.338] },
  wolfBard: { art: [0.48, 0.2, 0.48], awakened: [0.519, 0.293, 0.324] },
  beastmaster: { art: [0.49, 0.12, 0.26], awakened: [0.619, 0.2, 0.418] },
  kraken: { art: [0.42, 0.17, 0.5], awakened: [0.501, 0.3, 0.347] },
  lancer: { art: [0.43, 0.23, 0.25], awakened: [0.43, 0.182, 0.247] },
  reaper: { art: [0.57, 0.26, 0.42], awakened: [0.588, 0.421, 0.328] },
  timeWitch: { art: [0.57, 0.18, 0.28], awakened: [0.619, 0.4, 0.298] },
  arcBlade: { art: [0.53, 0.2, 0.42], awakened: [0.549, 0.221, 0.346] },
  dreadPirate: { art: [0.51, 0.29, 0.42], awakened: [0.501, 0.3, 0.346] },
  siegeBot: { art: [0.43, 0.27, 0.26], awakened: [0.574, 0.235, 0.338] },
  priestess: { art: [0.52, 0.27, 0.42], awakened: [0.539, 0.364, 0.4] },
  dragoon: { art: [0.55, 0.14, 0.26], awakened: [0.498, 0.294, 0.282] },
  juggernaut: { art: [0.56, 0.26, 0.45], awakened: [0.596, 0.197, 0.342] },
  sage: { art: [0.45, 0.17, 0.28], awakened: [0.434, 0.404, 0.336] },
  demonSwordsman: { art: [0.61, 0.21, 0.42], awakened: [0.534, 0.304, 0.341] },
  tyrant: { art: [0.5, 0.2, 0.28], awakened: [0.527, 0.417, 0.346] },
  vampireLord: { art: [0.44, 0.11, 0.2], awakened: [0.41, 0.44, 0.28] },
  hemomancer: { art: [0.48, 0.15, 0.2], awakened: [0.52, 0.43, 0.28] },
  nightstalker: { art: [0.51, 0.1, 0.22], awakened: [0.5, 0.45, 0.28] },
  bloodGargoyle: { art: [0.5, 0.13, 0.24], awakened: [0.57, 0.4, 0.28] },
  dhampir: { art: [0.48, 0.12, 0.22], awakened: [0.5, 0.44, 0.26] },
  warDrummer: { art: [0.4, 0.19, 0.22], awakened: [0.7, 0.43, 0.28] },
  geomancer: { art: [0.49, 0.1, 0.18], awakened: [0.53, 0.43, 0.28] },
  bellWarden: { art: [0.4, 0.18, 0.24], awakened: [0.52, 0.37, 0.26] },
  falconer: { art: [0.53, 0.1, 0.2], awakened: [0.63, 0.43, 0.28] },
  banneret: { art: [0.51, 0.2, 0.17], awakened: [0.42, 0.31, 0.25] },
  astralSphinx: { art: [0.65, 0.18, 0.19], awakened: [0.65, 0.3, 0.25] },
  mirageDancer: { art: [0.5, 0.09, 0.18], awakened: [0.5, 0.25, 0.25] },
  plagueDoctor: { art: [0.46, 0.12, 0.18], awakened: [0.43, 0.3, 0.25] },
  bombardier: { art: [0.5, 0.12, 0.2], awakened: [0.45, 0.26, 0.25] },
  astrologer: { art: [0.45, 0.11, 0.16], awakened: [0.5, 0.36, 0.25] },
  inquisitor: { art: [0.48, 0.1, 0.16], awakened: [0.53, 0.34, 0.25] },
  seraph: { art: [0.5, 0.15, 0.19], awakened: [0.45, 0.35, 0.25] },
  corsairSurgeon: { art: [0.48, 0.1, 0.18], awakened: [0.51, 0.34, 0.25] },
  harpooner: { art: [0.47, 0.1, 0.19], awakened: [0.47, 0.3, 0.25] },
  seaReaver: { art: [0.5, 0.1, 0.19], awakened: [0.4, 0.33, 0.25] },
};

/** The painting a hero's face is cut from: the awakened form's once it has awakened, else the plain art's half-length portrait. */
export const faceUrl = (kind: string, awakened: number): string => (awakened > 0 ? `heroes/awakened-${kind}.webp` : `heroes/${kind}-portrait.webp`);

/** The face's box for `kind` in the painting `faceUrl` names, or none (a summon, a guest, a foe, a hero without a painting: they keep their sprite). */
export function faceBox(kind: string, awakened: number): FaceBox | undefined {
  const f = HUD_FACES[kind];
  return f && (awakened > 0 ? f.awakened : f.art);
}

/** Whether `kind` is a hero whose painted face can stand in for its sprite. */
export const hasFace = (kind: string): boolean => ALL_HEROES.includes(kind) && !!HUD_FACES[kind];

/** The square (in the picture's pixels: left, top, side) a box cuts from a `w` x `h` picture, kept inside the picture (shrunk if it must be). */
export function faceRect(box: FaceBox, w: number, h: number): { x: number; y: number; side: number } {
  const side = Math.max(1, Math.min(box[2] * w, w, h));
  const x = Math.min(Math.max(0, box[0] * w - side / 2), w - side);
  const y = Math.min(Math.max(0, box[1] * h - side / 2), h - side);
  return { x: Math.round(x), y: Math.round(y), side: Math.round(side) };
}

/** A bust's cut (RECAP-SPOILS: the MVP's bigger piece of art): `aspect` (width over height) wide, about twice the face's square across,
 *  its top a little above the face so the face sits in its upper third; kept inside the picture. */
export function bustRect(box: FaceBox, w: number, h: number, aspect: number): { x: number; y: number; w: number; h: number } {
  let bw = Math.min(box[2] * w * 2, w, h * aspect);
  let bh = bw / aspect;
  if (bh > h) {
    bh = h;
    bw = bh * aspect;
  }
  const side = box[2] * w;
  const x = Math.min(Math.max(0, box[0] * w - bw / 2), w - bw);
  const y = Math.min(Math.max(0, box[1] * h - side * 0.85), h - bh);
  return { x: Math.round(x), y: Math.round(y), w: Math.round(bw), h: Math.round(bh) };
}
