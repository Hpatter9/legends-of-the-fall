// Positions on the painted overlook, in the same scene pixels as the party rigs. The five hero spots are the party's ring round the
// campfire in the ledge's middle (OVERLOOK-FIRE, `fireRing.ts`).
// Relative positions keep the distant army and foreground feet on their own ground
// when the portrait changes height. Mode buttons occupy a separate strip at the foot.
import type { Camp, Place } from './campSpots';
import type { Army } from '../sim/armies';
import { fireAt, ringSpots } from './fireRing';

export function overlookLayout(w: number, h: number): Camp {
  const cx = Math.round(w / 2);
  const place = (x: number, y: number, width: number, height: number): Place => ({
    x: x + width / 2, foot: y,
    box: { x, y, w: width, h: height },
    plate: { x, y: y + height - 44, w: width, h: 44 },
  });
  return {
    w, h, cx, gateY: Math.round(h * 0.22), wall: [], props: [],
    // (OVERLOOK-FIRE: the campfire in the middle of the ledge, the party in a ring round it: `fireRing.ts`; the camp lays out a ring for
    //  the party's own size, and this is the full five's)
    fire: fireAt(w, h),
    heroes: ringSpots(5, w, h).map(({ x, y, face }) => ({ x, y, face })),
    table: { x: cx, y: h - 120 },
    cart: { x: Math.round(w * 0.17), y: h - 65 },
    stash: { x: 8, y: h - 114, w: 58, h: 54 },
    places: {
      // (the Daily is a small icon at the right edge, so it no longer takes a plaque's room across the scene; DAILY-LOW: it sits down in
      //  the scene's bottom corner, its foot level with the enemy banner's beside it, not floating over the cliff)
      daily: place(w - DAILY_ICON - 8, h - DAILY_FOOT - DAILY_ICON, DAILY_ICON, DAILY_ICON),
      // (the Last Stand's place is the watchtower painted on the left of the overlook, as the Calamity's is the citadel on the right)
      tower: standPlace(h),
      calamity: place(w - 116, 4, 108, Math.max(112, Math.round(h * 0.23))),
      // (LONG-ROAD: the Long Road's signpost, a piece of its own on the left of the scene, below the painted watchtower)
      road: roadPlace(h),
      // (CLIFF-ROAM: Hester's Stall has left the ledge for the tavern, so the heroes have its ground to wander; `cliffRoam.ts`)
    },
    buttonTop: h - 60,
  };
}

/** The Daily's icon button at the scene's right edge: a thumb's width, square. */
export const DAILY_ICON = 56;
/** The gap under the Daily's icon to the scene's foot (DAILY-LOW: was 68, which left it floating halfway up the cliff). */
export const DAILY_FOOT = 12;

/** The watchtower in the overlook painting (`art/camp/overlook.png`, drawn over the whole scene), as fractions of the scene: its body,
 *  its lit window, its doorway and the lamp at its foot. The Last Stand's place sits over it; its life is drawn at these points. */
export const STAND_TOWER = {
  left: 0.07, right: 0.135, top: 0.088, base: 0.182,
  window: [0.111, 0.117] as const,
  door: [0.115, 0.155] as const,
  lamp: [0.143, 0.176] as const,
};
/** The Last Stand's place: the tap box over the painted tower, its plate under the tower's foot (the Calamity's plate hangs under its citadel the same way). */
export const STAND = { w: 132, plate: 40 };
function standPlace(h: number): Place {
  const x = 4;
  const top = Math.round(h * (STAND_TOWER.top - 0.02));
  const foot = Math.round(h * STAND_TOWER.base) + 2;
  return { x: x + STAND.w / 2, foot, box: { x, y: top, w: STAND.w, h: foot + STAND.plate - top }, plate: { x, y: foot, w: STAND.w, h: STAND.plate } };
}

/** LONG-ROAD: the Long Road's signpost on the Overlook: its picture (the stand-in signpost, 37 x 74) over a plate, on the scene's left
 *  below the painted watchtower and clear of the heading, the ledge and the heroes. */
export const ROAD = { w: 104, sign: 78 };
export const ROAD_PLATE = 38;
function roadPlace(h: number): Place {
  const x = 6;
  const top = Math.round(h * 0.215);
  const foot = top + ROAD.sign;
  return { x: x + ROAD.w / 2, foot, box: { x, y: top, w: ROAD.w, h: ROAD.sign + ROAD_PLATE }, plate: { x, y: foot, w: ROAD.w, h: ROAD_PLATE } };
}

/** The actual army's field troops, excluding its bosses, in first-seen order. */
export function overlookCrew(army: Army): string[] {
  const bosses = new Set(army.waves.filter((w) => w.boss).map((w) => w.foes[0]));
  return [...new Set(army.waves.flatMap((w) => [...w.foes]))].filter((k) => !bosses.has(k));
}

interface ScoutCamp {
  atlas: 'war' | 'wild' | 'arcane';
  row: number;
  name: string;
  /** Normalised positions inside the camp painting, rather than parade rows. */
  patrols: readonly (readonly [number, number])[];
  boss: readonly [number, number];
}

export const SCOUT_CAMPS: Readonly<Record<string, ScoutCamp>> = {
  orcs: { atlas: 'war', row: 0, name: 'Siege encampment', boss: [0.62, 0.77], patrols: [[0.27, 0.45], [0.32, 0.5], [0.4, 0.68], [0.47, 0.76], [0.56, 0.65], [0.62, 0.68], [0.69, 0.57], [0.73, 0.6], [0.77, 0.78], [0.36, 0.8], [0.49, 0.4], [0.55, 0.45]] },
  undead: { atlas: 'war', row: 1, name: 'Necropolis graveyard', boss: [0.55, 0.57], patrols: [[0.24, 0.55], [0.3, 0.66], [0.38, 0.72], [0.44, 0.55], [0.49, 0.68], [0.6, 0.76], [0.64, 0.62], [0.71, 0.45], [0.75, 0.72], [0.8, 0.58], [0.4, 0.38], [0.57, 0.36]] },
  beasts: { atlas: 'war', row: 2, name: 'Frozen hunting grounds', boss: [0.66, 0.65], patrols: [[0.26, 0.56], [0.29, 0.59], [0.32, 0.55], [0.43, 0.71], [0.48, 0.76], [0.58, 0.5], [0.62, 0.53], [0.72, 0.72], [0.76, 0.68], [0.39, 0.43], [0.42, 0.47]] },
  wildwood: { atlas: 'wild', row: 0, name: 'Elder-root stronghold', boss: [0.57, 0.67], patrols: [[0.25, 0.62], [0.34, 0.72], [0.41, 0.55], [0.47, 0.75], [0.53, 0.44], [0.62, 0.49], [0.7, 0.64], [0.74, 0.77], [0.8, 0.55], [0.35, 0.43]] },
  labyrinth: { atlas: 'wild', row: 1, name: 'The stone labyrinth', boss: [0.52, 0.51], patrols: [[0.24, 0.7], [0.32, 0.7], [0.32, 0.5], [0.4, 0.5], [0.4, 0.36], [0.48, 0.74], [0.57, 0.74], [0.65, 0.59], [0.73, 0.59], [0.73, 0.78], [0.81, 0.78]] },
  ogres: { atlas: 'wild', row: 2, name: 'Bonefire clan camp', boss: [0.58, 0.72], patrols: [[0.26, 0.56], [0.35, 0.68], [0.43, 0.75], [0.49, 0.55], [0.64, 0.56], [0.71, 0.71], [0.78, 0.61], [0.54, 0.38]] },
  infernal: { atlas: 'arcane', row: 0, name: 'Infernal mustering grounds', boss: [0.59, 0.7], patrols: [[0.28, 0.55], [0.34, 0.6], [0.43, 0.74], [0.49, 0.7], [0.56, 0.54], [0.64, 0.6], [0.72, 0.74], [0.77, 0.69], [0.4, 0.39], [0.69, 0.37]] },
  yokai: { atlas: 'arcane', row: 1, name: 'Haunted shrine', boss: [0.58, 0.52], patrols: [[0.26, 0.69], [0.34, 0.62], [0.42, 0.73], [0.49, 0.62], [0.57, 0.76], [0.65, 0.7], [0.72, 0.56], [0.78, 0.65], [0.4, 0.42], [0.67, 0.4]] },
  golems: { atlas: 'arcane', row: 2, name: 'War foundry', boss: [0.62, 0.68], patrols: [[0.28, 0.6], [0.37, 0.73], [0.46, 0.62], [0.54, 0.76], [0.67, 0.52], [0.73, 0.65], [0.78, 0.76], [0.42, 0.42]] },
};

export const scoutCamp = (army: string): ScoutCamp => SCOUT_CAMPS[army] ?? SCOUT_CAMPS.orcs;
export const CAMP_PAINT = { y: 0.32, h: 0.32 };

export function overlookRanks(w: number, h: number, army = 'orcs'): { x: number; y: number; size: number; kind: number }[] {
  return scoutCamp(army).patrols.map(([x, y], i) => ({
    x: Math.round(w * x), y: Math.round(h * (CAMP_PAINT.y + y * CAMP_PAINT.h)),
    size: Math.round(6 + y * 6), kind: i,
  })).sort((a, b) => a.y - b.y);
}
