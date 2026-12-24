// MAP-SENSE (docs/notes/map-sense.md): an army's road told as a journey. The road's sections (`sim/scenario.ts`) each had the land beside them
// drawn tile by tile from a patchy noise: a tree, a rock, a bone, a scrap of fence, the same mix from the first wave to the last. Here
// each army's road is a few CHAPTERS, each a place, in the order a host marching on that army would come to them, and what stands beside the
// road is written out as the lands' scenes are (`landScenes.ts`). Looks only: the ground, the road and what blocks a shot are the sim's,
// as they always were, so a saved run's road is the same road. Pure: no Pixi, no DOM.
//
// - A chapter's strips run ALONG the road, one down each side: three rows, the furthest from the road first. A strip's place is counted
//   from the road's start, not the section's, so a fence, a palisade or a line of trees goes on through a join.
// - Where one chapter gives way to the next they mingle over a section.
// - Nothing tall stands on the side nearer the screen, where it would hide a fighter, nor by a join.
// - One worn track runs the whole way, from the edge the heroes came in by to the edge they leave by.

import { DIRS, RAMP, canStep, standable, type Area, type Board, type PieceKind, type Tile } from '../sim/board';
import { turnDir, type Rot } from '../sim/turn';
import type { Role } from './floorRules';
import type { RimPiece } from './landRimRules';
import type { Mark } from './landScenes';
import { hash, noise } from './tileNoise';

/** A mark beside a road; `low`: no taller than a man's waist, so it may stand on the side nearer the screen. */
export interface RoadMark extends Mark {
  low?: boolean;
  /** What it is on one of the army's lands, where that land's is another (an oak on the meadows, a maple in the autumn wood). */
  by?: Partial<Record<Area, string | string[] | Partial<RoadMark>>>;
}
export interface Chapter {
  /** The last wave of it. */
  to: number;
  place: string;
  strips: [string, string, string][];
}
export interface RoadPlan {
  key: Record<string, RoadMark>;
  chapters: Chapter[];
  /** The army's own look for its arena's set pieces, where the shared one is not its. */
  arena?: Partial<Record<PieceKind, { name: string; scale: number }>>;
}

const WARM = 0xffa040;
const COLD = 0x70e8c8;
export const ROADS: Partial<Record<string, RoadPlan>> = {
  orcs: {
    arena: { tent: { name: 'yurt', scale: 0.95 }, flag: { name: 'greatBanner', scale: 0.5 }, drum: { name: 'warDrum', scale: 0.85 }, warGate: { name: 'southGate', scale: 0.95 }, campfire: { name: 'bonefire', scale: 0.6 } },
    key: {
      T: { name: ['land:youngOak', 'land:greatOak', 'land:youngOak'], scale: 0.95 },
      H: { name: 'land:haystack', scale: 0.62, role: 'second', still: true },
      f: { name: 'land:fenceFB', scale: 0.36, dy: 9, runs: 'v', still: true, low: true },
      s: { name: 'land:sheep', scale: 0.36, low: true },
      M: { name: 'land:windmill', scale: 1.25, still: true, dy: 8 },
      p: { name: 'woodpile', scale: 0.65, low: true },
      w: { name: 'land:wildflowers', scale: 0.42, low: true },
      B: { name: 'burntShell', scale: 0.95, still: true, role: 'outcrop' },
      h: { name: 'burntHeap', scale: 0.85, still: true, role: 'outcrop' },
      b: { name: 'burntTree', scale: 0.9 },
      a: { name: 'driftArrows', scale: 0.8, low: true },
      o: { name: ['stump1', 'stump2'], scale: 0.9, low: true },
      S: { name: 'stakeLine', scale: 0.95, runs: 'u', still: true, low: true },
      Y: { name: 'watchtower', scale: 0.85, still: true },
      C: { name: 'catapult', scale: 0.75, still: true },
      d: { name: 'driftShield', scale: 0.8, low: true },
      P: { name: 'kitSpikedWall', scale: 0.46, runs: 'u', still: true, dy: 8 },
      t: { name: 'warTent', scale: 0.72, still: true },
      c: { name: 'conicalTent', scale: 0.95, still: true },
      F: { name: 'firepit', scale: 0.8, still: true, low: true, role: 'second', light: { colour: WARM, up: 18, reach: 1.8 } },
      R: { name: 'weaponStall', scale: 0.75, still: true },
      m: { name: 'meatRacks', scale: 0.7, still: true },
      L: { name: 'longhouse', scale: 0.9, still: true },
      y: { name: 'yurt', scale: 0.85, still: true },
      k: { name: 'skullTorch', scale: 0.62, still: true, light: { colour: WARM, up: 116, reach: 1.6 } },
      n: { name: 'smallBanner', scale: 0.8, still: true },
      W: { name: 'wargPen', scale: 0.85, still: true },
      z: { name: 'skullPile', scale: 0.7, low: true },
    },
    chapters: [
      { to: 3, place: 'Farms the warband has not reached: hay in its rows, sheep, a mill.', strips: [['T.TT..T.TT.T', '.H.H.H...T..', 'ffffffff..w.'], ['.TT.T.TT.T.T', '..s.s....M..', 'fffffff...p.']] },
      { to: 6, place: 'Farms it has: burnt walls, burnt trees, the fences broken down.', strips: [['b..b.b..b.b.', '..B.....h...', 'ff..f....f..'], ['.b.b...b.b.b', '....h.....B.', '.f..a..ff.f.']] },
      { to: 9, place: 'Its outworks: the wood felled for stakes, the watchtowers, the engines.', strips: [['.o.oo..o.oo.', '..Y....o....', 'SSSSSS...SSS'], ['o.oo.o..o.o.', '....C.....o.', '.SSSS.d.SSS.']] },
      { to: 12, place: 'Its camp behind the palisade: tents about their fires, spears, meat hung to dry.', strips: [['PPPPPPPPPPPP', '.t...c...t..', '...F....F...'], ['PPPPPPPPPPPP', '..R...c..m..', '............']] },
      { to: 99, place: 'The warlord\'s own yard: longhouses, his banners, torches in skulls the whole way in.', strips: [['PPPPPPPPPPPP', '..L.....y...', 'k..n..k..n..'], ['PPPPPPPPPPPP', '.W.....L....', 'n..k.z.n..k.']] },
    ],
  },
  undead: {
    arena: { mausoleum: { name: 'mausoleum', scale: 1 }, lamp: { name: 'skullTorch', scale: 0.55 }, skulls: { name: 'skullPile', scale: 0.85 } },
    key: {
      h: { name: ['longhouse', 'hideHut'], by: { dungeon: ['crypt', 'mausoleum'] }, scale: 0.85, still: true },
      T: { name: ['gnarledTree', 'bareTree'], by: { dungeon: { name: 'land:cobwebPillar', scale: 0.72, still: true } }, scale: 0.85 },
      p: { name: 'pine1', by: { dungeon: { name: 'land:cobwebPillar', scale: 0.72, still: true } }, scale: 0.8 },
      f: { name: 'land:fenceFB', by: { dungeon: { name: 'crenelInner', scale: 0.85, dy: 4, runs: 'u' } }, scale: 0.36, dy: 9, runs: 'v', still: true, low: true },
      w: { name: 'well', scale: 0.85, still: true },
      c: { name: 'prop6', scale: 0.85, low: true },
      g: { name: 'prop1', scale: 0.85, still: true, low: true },
      x: { name: 'prop2', scale: 0.72, still: true },
      F: { name: 'land:ironFenceFB', by: { dungeon: { name: 'crenelInner', scale: 0.85, dy: 4, runs: 'u' } }, scale: 0.36, dy: 9, runs: 'v', still: true, low: true },
      C: { name: 'chapel', scale: 0.95, still: true },
      a: { name: 'prop9', scale: 0.95, still: true, low: true },
      e: { name: 'prop5', scale: 0.8, low: true },
      B: { name: 'prop15', scale: 1, still: true, low: true },
      K: { name: 'crypt', scale: 0.95, still: true },
      s: { name: 'skullPile', scale: 0.75, low: true },
      o: { name: 'coffinStack', scale: 0.85, still: true, low: true },
      i: { name: 'land:cobwebPillar', scale: 0.72, still: true },
      k: { name: 'wallHorn', scale: 0.85, still: true, low: true, light: { colour: WARM, up: 20, reach: 1.2 } },
      W: { name: 'kitSpikedWall', scale: 0.46, runs: 'u', still: true, dy: 8 },
      L: { name: 'skullTorch', scale: 0.5, still: true, light: { colour: COLD, up: 140, reach: 1.6 } },
      n: { name: 'pennantPole', scale: 0.8, still: true },
      t: { name: 'throne', scale: 0.85, still: true },
    },
    chapters: [
      { to: 3, place: 'A village nobody answers in, dark houses along the road.', strips: [['p.T..p..T.p.', '..h...h..w..', 'fff.fff.fff.'], ['.p..T..p.T..', '...h....h...', '.fff..c.fff.']] },
      { to: 6, place: 'Its churchyard, graves in their rows, the chapel over them.', strips: [['.T...T...T..', 'g.g.g.g.g.g.', 'FFFFFFFFFFFF'], ['T...T....T..', '..C....x.a.x', 'FFF...FFFFFF']] },
      { to: 9, place: 'The barrows and the crypts, dug open.', strips: [['T..T..T..T..', '..K.....x.x.', '....e.B...e.'], ['.T...T..T...', 'x..x...K....', '.B..e...s...']] },
      { to: 12, place: 'The catacombs: pillars, coffins by the wall, candles somebody lit.', strips: [['WWWWWWWWWWWW', 'i...i...i...', '..o.k.o..k..'], ['WWWWWWWWWWWW', '..i...i...i.', 'k..s..o.k...']] },
      { to: 99, place: 'The way to the throne, cold torches at each side.', strips: [['WWWWWWWWWWWW', 'L..n..L..n..', '...k....k...'], ['WWWWWWWWWWWW', 'n..L..t..L..', '.s....k...s.']] },
    ],
  },
  beasts: {
    key: {
      T: { name: ['land:youngOak', 'land:greatOak'], by: { autumn: ['land:maple', 'land:birch', 'land:maple'] }, scale: 0.95 },
      f: { name: 'land:fenceFB', scale: 0.36, dy: 9, runs: 'v', still: true, low: true },
      s: { name: 'land:sheep', scale: 0.36, low: true },
      r: { name: 'land:ribcage', scale: 0.55, low: true },
      b: { name: ['bones2', 'bones3'], scale: 0.7, low: true },
      m: { name: 'land:mossLog', scale: 0.55, low: true },
      H: { name: 'meatRacks', scale: 0.75, still: true },
      d: { name: 'hideFrame', scale: 0.8, still: true },
      l: { name: 'leanTo', scale: 0.95, still: true, low: true },
      F: { name: 'firepit', scale: 0.8, still: true, low: true, light: { colour: WARM, up: 18, reach: 1.7 } },
      R: { name: 'land:mossBoulder', scale: 0.8 },
      w: { name: 'wolfTotem', scale: 0.85, still: true },
      G: { name: 'boneHut', scale: 0.85, still: true },
      z: { name: 'skullPile', scale: 0.75, low: true },
      S: { name: 'stakeLine', scale: 0.95, runs: 'u', still: true, low: true },
    },
    chapters: [
      { to: 3, place: 'Pasture, the flock still on it, the fence down in one place.', strips: [['T..T.T...T.T', '..s.s..s....', 'ffff..fffff.'], ['.T.T...T.T..', '....s.s.....', 'fff.ffff..ff']] },
      { to: 6, place: 'The killing ground: what the packs have left.', strips: [['T...T....T..', '.r....b...r.', '...b....r...'], ['..T....T...T', 'b...r....b..', '.....b......']] },
      { to: 9, place: 'The wood they hunt in, trees thick on both sides.', strips: [['TTTTTTTTTTTT', 'T.TT.T.TT.T.', '..m.....b...'], ['TTTTTTTTTTTT', '.T.TT.T..TT.', '....b..m....']] },
      { to: 12, place: 'Their camp: hides stretched, meat hung, low fires.', strips: [['T.T..T.T..T.', '..G...H..d..', 'l..F.....F..'], ['.T..T..T.T..', '.H..d...G...', '...F..l.....']] },
      { to: 99, place: 'The den\'s own country, its totems and its bones.', strips: [['R.RR.R.RR.R.', 'w....w....w.', '..z...b..z..'], ['.RR.R.RR.RR.', '..w...G...w.', 'SSS..z..SSS.']] },
    ],
  },
  wildwood: {
    key: {
      T: { name: ['greatOak', 'greatOak', 'pine2'], by: { swamp: ['land:mangrove', 'land:mossCypress'] }, scale: 0.85 },
      t: { name: ['land:youngOak', 'pine2'], by: { swamp: 'land:mossCypress' }, scale: 0.8 },
      e: { name: 'land:ferns', by: { swamp: 'land:cattails' }, scale: 0.42, low: true },
      o: { name: ['stump1', 'stump2'], scale: 0.9, low: true },
      h: { name: 'land:hollowLog', scale: 0.62, low: true },
      m: { name: 'land:toadstoolRing', scale: 0.5, low: true },
      u: { name: 'prop5', scale: 0.95, low: true },
      G: { name: 'glowBush', scale: 0.62, still: true, light: { colour: 0x9ab8ff, up: 40, reach: 1.5 } },
      W: { name: 'weepingWillow', scale: 0.95 },
      w: { name: 'waterProp14', scale: 0.8, dy: -8, low: true, light: { colour: 0x9affd0, up: 8, reach: 1.2 } },
      H: { name: ['boneHut', 'longhouse'], scale: 0.9, still: true },
      L: { name: 'pier', scale: 0.95, still: true, light: { colour: WARM, up: 34, reach: 1.4 } },
      K: { name: 'kitSpikedWall', scale: 0.42, runs: 'u', still: true, dy: 6 },
      S: { name: 'standingStone', scale: 0.85, still: true },
      Q: { name: 'skullTorch', scale: 0.55, still: true, light: { colour: 0xffb060, up: 140, reach: 1.5 } },
      C: { name: 'stoneCircle', scale: 0.95, still: true },
    },
    chapters: [
      { to: 3, place: 'The edge of the wood, where men still cut.', strips: [['t.T..t.T..t.', '.t..o...t...', 'e..o..o...e.'], ['T..t..T..t..', '..t...o..t..', '.o..e....o..']] },
      { to: 6, place: 'The old wood, nobody\'s axe in it.', strips: [['TTTTTTTTTTTT', 'T.T.TT.T.T.T', 'e..h..e.....'], ['TTTTTTTTTTTT', '.TT.T.T.TT.T', '..e...e.h...']] },
      { to: 9, place: 'The lit wood: rings of toadstools, bushes that shine, wisps.', strips: [['T.TT.T.TT.T.', '.G...W...G..', 'm...w..u....'], ['TT.T.TT.T.T.', '..W...G...W.', '...u..m...w.']] },
      { to: 12, place: 'The wood folk\'s halls behind their hedge, lamps in the trees.', strips: [['KKKKKKKKKKKK', '..H....H....', 'L....L....L.'], ['KKKKKKKKKKKK', 'T...H...T...', '..L....L....']] },
      { to: 99, place: 'The grove of stones, older than the wood.', strips: [['TTTTTTTTTTTT', 'S..S..S..S..', '.....Q......'], ['TTTTTTTTTTTT', '..S..C...S..', 'Q.......Q...']] },
    ],
  },
  labyrinth: {
    key: {
      o: { name: 'prop2', scale: 1 },
      y: { name: 'prop3', scale: 1, still: true },
      j: { name: 'prop1', scale: 0.75, still: true, low: true },
      A: { name: 'ruinA', scale: 0.95, still: true },
      C: { name: 'land:marbleColumn', scale: 0.72, still: true },
      c: { name: 'land:columnStump', scale: 0.62, still: true },
      q: { name: 'land:columnDrum', scale: 0.58, low: true },
      v: { name: ['mazeVine', 'mazeRun', 'mazeCracked'], scale: 1, runs: 'u', still: true, dy: 6 },
      x: { name: 'mazeBroken', scale: 1, runs: 'u', still: true, dy: 6, low: true },
      m: { name: ['mazeRun', 'mazeRun', 'mazeNiche'], scale: 1, runs: 'u', still: true, dy: 6 },
      l: { name: 'mazeTorch', scale: 1, runs: 'u', still: true, dy: 6, light: { colour: WARM, up: 26, reach: 1.4 } },
      n: { name: 'mazeBanner', scale: 1, runs: 'u', still: true, dy: 6 },
      b: { name: 'prop7', scale: 1, still: true },
      f: { name: 'prop6', scale: 0.95, still: true, low: true, light: { colour: WARM, up: 24, reach: 1.6 } },
      z: { name: 'skullPile', scale: 0.7, low: true },
    },
    chapters: [
      { to: 3, place: 'Olive groves and cypress, the last farms before the maze.', strips: [['y.y.y.y.y.y.', '.o..o..o..o.', '....j.......'], ['o..o..o..o..', 'y..o..y..o..', '.......j....']] },
      { to: 6, place: 'The villas it has emptied, a column standing here and there.', strips: [['.y...y...y..', '..A...C.C.C.', '....q....x..'], ['y...y....y..', 'C.C.c...A...', '..x...q.....']] },
      { to: 9, place: 'The outer walls, vines on them, half of them down.', strips: [['vvvvvvvvvvvv', '..C....c....', 'xx.xx...xxx.'], ['vvvvvvvvvvvv', 'c.....C.....', '.xxx..xx..x.']] },
      { to: 12, place: 'The maze itself: a wall each side, torches in it.', strips: [['............', 'mmlmmmlmmmlm', '..z.....j...'], ['............', 'mlmmmlmmmlmm', '....j....z..']] },
      { to: 99, place: 'The bull\'s own way in, his banners, his likeness, his fires.', strips: [['............', 'mnmmnmmnmmnm', 'b..f..b..f..'], ['............', 'nmmnmmnmmnmm', 'f..b..f..b..']] },
    ],
  },
  ogres: {
    key: {
      P: { name: 'pine1', by: { snow: 'snowyPine' }, scale: 0.95 },
      n: { name: 'land:windPine', by: { snow: 'land:frozenTree' }, scale: 0.85 },
      s: { name: 'land:sheep', scale: 0.36, low: true },
      f: { name: 'land:fenceFB', scale: 0.36, dy: 9, runs: 'v', still: true, low: true },
      R: { name: 'land:mossBoulder', by: { snow: 'land:iceBoulder' }, scale: 0.8 },
      r: { name: 'land:mossBoulder', by: { snow: 'land:snowDrift' }, scale: 0.48, low: true },
      a: { name: 'land:cairn', by: { snow: { name: 'rocks', scale: 0.8 } }, scale: 0.5, still: true, low: true },
      H: { name: ['boneHut', 'hideHut'], scale: 0.9, still: true },
      m: { name: 'meatRacks', scale: 0.8, still: true },
      c: { name: 'cauldron', scale: 0.95, still: true, low: true, light: { colour: WARM, up: 14, reach: 1.5 } },
      F: { name: 'bonfire', scale: 0.62, still: true, light: { colour: WARM, up: 50, reach: 2 } },
      b: { name: ['bones2', 'bones3'], scale: 0.7, low: true },
      S: { name: 'standingStone', scale: 0.85, still: true },
      z: { name: 'skullPile', scale: 0.8, low: true },
      T: { name: 'tuskTotem', scale: 0.95, still: true },
    },
    chapters: [
      { to: 3, place: 'The last sheep walks under the mountain.', strips: [['P..P..P..P..', '..s..s....s.', 'ffff.ffff.ff'], ['.P...P..P.P.', '....s..s....', 'ff.fffff.ff.']] },
      { to: 6, place: 'Pine woods, climbing.', strips: [['PPPPPPPPPPPP', 'P.P.PP.P.P.P', '...r....a...'], ['PPPPPPPPPPPP', '.P.PP.P.PP..', '.a....r.....']] },
      { to: 9, place: 'The bare pass and what has come down on to it.', strips: [['n...n...n...', '.RR..R.RR..R', '..r.....r...'], ['..n...n...n.', 'R..RR...R.RR', '.....r.....a']] },
      { to: 12, place: 'The ogres\' camp: hide halls, pots big enough for a man.', strips: [['P..P..P..P..', '..H...m...H.', 'c....b...c..'], ['.P..P..P..P.', '.m...H...F..', '...c....b...']] },
      { to: 99, place: 'The old stones they hold their moots by.', strips: [['n..n..n..n..', 'S..S..S..S..', '..z....z....'], ['.n..n..n..n.', '..T..S..T..S', '.....z......']] },
    ],
  },
  infernal: {
    key: {
      T: { name: 'burntTree', scale: 0.9 },
      B: { name: 'burntShell', scale: 0.95, still: true },
      r: { name: 'land:ashHeap', by: { desert: 'land:duneCrest' }, scale: 0.6, low: true },
      R: { name: 'darkRocksB', by: { desert: 'boulders' }, scale: 0.95 },
      b: { name: ['bones2', 'bones3'], scale: 0.75, low: true },
      i: { name: 'land:ribcage', scale: 0.6, low: true },
      z: { name: 'skullPile', scale: 0.8, low: true },
      c: { name: 'cage', scale: 0.95, still: true },
      p: { name: 'pigPen', scale: 0.85, still: true },
      g: { name: 'gibbet', scale: 0.85, still: true },
      W: { name: 'wallSpikes', scale: 0.6, runs: 'u', still: true, dy: 6 },
      F: { name: 'forgeFire', scale: 0.85, still: true, light: { colour: WARM, up: 30, reach: 1.7 } },
      C: { name: 'cauldron', scale: 0.9, still: true, light: { colour: 0xff7a30, up: 34, reach: 1.5 } },
      a: { name: 'anvil', scale: 0.85, still: true, low: true },
      w: { name: 'winch', scale: 0.8, still: true },
      P: { name: 'palisadeRun', scale: 0.62, runs: 'u', still: true, dy: 6 },
      L: { name: 'skullTorch', by: { desert: 'brazier' }, scale: 0.6, still: true, light: { colour: 0xff5a30, up: 120, reach: 1.7 } },
      n: { name: 'greatBanner', scale: 0.5, still: true },
    },
    chapters: [
      { to: 3, place: 'Country the host has burnt behind it.', strips: [['T.T..TT..T..', '...B.....T..', 'r....r....r.'], ['.T..T.T...T.', '.T.....B....', '....r....r..']] },
      { to: 6, place: 'The field where the last army met it.', strips: [['R...R....R..', '.i...b..i...', '...b....z...'], ['..R....R...R', 'b...i....b..', '.z.....b....']] },
      { to: 9, place: 'The pens: what it takes alive.', strips: [['WWWWWWWWWWWW', '.c...p...c..', '......b.....'], ['WWWWWWWWWWWW', '..g...c...g.', '...z........']] },
      { to: 12, place: 'Its forges, working day and night.', strips: [['R..R..R..R..', '.F...C...F..', '...a.....a..'], ['..R..R..R..R', '..C...w...F.', 'a.....a.....']] },
      { to: 99, place: 'The last mile, walled in iron and lit red.', strips: [['PPPPPPPPPPPP', 'L..n..L..n..', '....z.......'], ['PPPPPPPPPPPP', 'n..L..n..L..', '.z.......z..']] },
    ],
  },
  yokai: {
    key: {
      b: { name: 'prop3', by: { forest: 'pine2' }, scale: 0.9 },
      T: { name: 'land:cherryTree', scale: 0.95 },
      W: { name: 'bareTree', scale: 0.9 },
      e: { name: 'land:ferns', scale: 0.42, low: true },
      i: { name: 'land:bluebells', scale: 0.4, low: true },
      L: { name: 'land:stoneLantern', scale: 0.6, still: true, light: { colour: 0xffd890, up: 70, reach: 1.5 } },
      s: { name: 'land:lanternString', scale: 0.7, still: true, light: { colour: 0xffb060, up: 80, reach: 1.5 } },
      H: { name: ['boneHut', 'longhouse'], scale: 0.85, still: true },
      f: { name: 'kitStakeFence', scale: 0.62, runs: 'v', still: true, dy: 6, low: true },
      x: { name: 'land:foxStatue', scale: 0.58, still: true },
      w: { name: 'waterProp14', by: { shrine: 'prop15' }, scale: 0.9, dy: -8, low: true, light: { colour: 0xb090ff, up: 10, reach: 1.3 } },
      m: { name: 'land:toadstoolRing', scale: 0.5, low: true },
      t: { name: 'land:torii', scale: 1, still: true },
      G: { name: 'darkRocksB', by: { shrine: 'darkRocks' }, scale: 0.75, still: true, light: { colour: 0x9ab8ff, up: 40, reach: 1.4 } },
    },
    chapters: [
      { to: 3, place: 'A quiet wood, tall stems close together.', strips: [['bbbbbbbbbbbb', 'b.bb.b.bb.b.', 'e....e...i..'], ['bbbbbbbbbbbb', '.bb.b.bb..bb', '..i....e....']] },
      { to: 6, place: 'A path somebody lights every night.', strips: [['T.b.T.b.T.b.', 'L...L...L...', '..i....i....'], ['b.T.b.T.b.T.', '..L...L...L.', 'i....i......']] },
      { to: 9, place: 'A village of small houses, lanterns strung between them.', strips: [['T..T..T..T..', '.H...s..H...', 'fff..ffff.ff'], ['..T..T..T..T', '.s..H...s..H', 'ff.fff..fff.']] },
      { to: 12, place: 'The pale wood, lights moving in it.', strips: [['WWWWWWWWWWWW', '.G...W..G...', 'w...m...w...'], ['WWWWWWWWWWWW', '..W..G...W..', '..w....w..m.']] },
      { to: 99, place: 'The shrine way: gates, foxes, blossom.', strips: [['TTTTTTTTTTTT', 'x..L..x..L..', '....i.....i.'], ['TTTTTTTTTTTT', 'L..x..t..x..', '.i......i...']] },
    ],
  },
  golems: {
    arena: { foundry: { name: 'landmarkA', scale: 1.1 }, lamp: { name: 'skullTorch', scale: 0.75 } },
    key: {
      R: { name: 'boulders', scale: 0.9 },
      r: { name: 'rubblePile', scale: 0.85, low: true },
      W: { name: 'warCart', scale: 0.95, still: true },
      t: { name: 'prop16', scale: 0.95, low: true },
      l: { name: 'pier', scale: 0.75, still: true, light: { colour: WARM, up: 46, reach: 1.5 } },
      X: { name: 'darkRocksB', scale: 1.2, light: { colour: 0xb090ff, up: 34, reach: 1.7 } },
      x: { name: 'prop13', scale: 0.85, low: true, light: { colour: 0x70d8e8, up: 16, reach: 1.2 } },
      M: { name: 'waterFlowers', scale: 1, still: true },
      G: { name: 'prop4', scale: 0.85, low: true },
      s: { name: 'prop5', scale: 0.85, still: true },
      p: { name: 'land:steamPipe', scale: 0.55, still: true },
      F: { name: 'land:furnace', scale: 0.68, still: true, light: { colour: WARM, up: 40, reach: 1.7 } },
      h: { name: 'prop2', scale: 0.85, still: true },
      i: { name: 'wallGoods', scale: 0.8, still: true, low: true },
      C: { name: 'cauldron', scale: 0.9, still: true, light: { colour: 0xff7a30, up: 34, reach: 1.5 } },
      K: { name: 'kitSpikedWall', scale: 0.46, runs: 'u', still: true, dy: 8 },
      Q: { name: 'skullTorch', scale: 0.72, still: true, light: { colour: WARM, up: 76, reach: 1.7 } },
      n: { name: 'greatBanner', scale: 0.48, still: true },
    },
    chapters: [
      { to: 3, place: 'The quarry: cut rock, carts, the picks put down.', strips: [['R.RR.R.RR.R.', '..W...l..W..', 'r...t....r..'], ['.R.RR.R.RR.R', '.l...W....l.', '..r....t....']] },
      { to: 6, place: 'The veins, crystal standing out of the ground.', strips: [['R..R..R..R..', '.X..X...X...', '..x....x....'], ['..R..R..R..R', 'X...X..X....', '.x....x...x.']] },
      { to: 9, place: 'The mills, wheels and pipes turning for nobody.', strips: [['R...R...R...', '..M...p...M.', 'G....G......'], ['..R...R...R.', '.s..M...s..p', '...G....G...']] },
      { to: 12, place: 'The foundry: furnaces in a row, hot bar in the racks.', strips: [['KKKKKKKKKKKK', '.F.F.F.F.F..', '...i.....i..'], ['KKKKKKKKKKKK', '..C...h...C.', 'i....G...i..']] },
      { to: 99, place: 'The great works, where they are made.', strips: [['KKKKKKKKKKKK', 'Q..n..Q..n..', '....i.......'], ['KKKKKKKKKKKK', 'n..Q..C..Q..', '.G.......G..']] },
    ],
  },
};

/** Whether a tile the sim calls water or lava beside a road is drawn as land: only a stream's own tiles and a lake at its level are
 *  water. The rest were single pools up a hillside, each at a height of its own (looks only: to the rules it is what it was). */
export const dryLand = (b: Board, t: Tile): boolean => !!b.road && b.road.theme in ROADS && !t.stream && !t.ring && t.ground !== 'deep' && (t.scene === 'water' || t.scene === 'lava');

export interface Roadside {
  pieces: RimPiece[];
  role?: Role;
}

const kept = new WeakMap<Board['tiles'], Map<number, Roadside>>();
/** What stands on each tile beside a section's road (by its index), or null for a board that is no army's road, or whose army has no plan. */
export function roadsideOf(b: Board, depth: readonly number[], rot: Rot): Map<number, Roadside> | null {
  const road = b.road;
  const plan = road && ROADS[road.theme];
  if (!road || !plan) return null;
  const had = kept.get(b.tiles);
  if (had) return had;
  const out = new Map<number, Roadside>();
  const { w, d } = b;
  const at = (u: number, v: number) => (u >= 0 && v >= 0 && u < w && v < d ? b.tiles[v * w + u] : null);
  const open = (u: number, v: number) => { const t = at(u, v); return !!t && !t.scene; };
  // (the middle of the road on each row, to tell its two sides apart)
  const mid = Array.from({ length: d }, (_, v) => {
    const us = [...Array(w).keys()].filter((u) => open(u, v));
    return us.length ? us.reduce((x, y) => x + y, 0) / us.length : w / 2;
  });
  // (the steps on this board that go away from the screen, whichever way the section lies)
  const away = (['1,0', '0,1', '-1,0', '0,-1'] as const).map((s) => s.split(',').map(Number) as [number, number]).filter(([du, dv]) => { const [x, y] = turnDir(rot, du, dv); return x + y < 0; });
  const [a1, a2] = away;
  const seed = road.seed & 0xffff;
  b.tiles.forEach((t, i) => {
    if (!t.scene || t.ring || (!dryLand(b, t) && (t.scene === 'water' || t.scene === 'lava')) || (t.scene === 'grave' && b.arenaMid)) return;
    const u = i % w;
    const v = Math.floor(i / w);
    const far = depth[i];
    // (how far along the whole road this row lies, and which chapter that is: the two mingle over a section about their border)
    const along = (road.wave - 1) * d + (d - 1 - v);
    const wave = road.wave + (d - 1 - v) / d - 0.5 + (noise(u + road.wave * 31, v, 2.6, seed) - 0.5) * 1.1;
    const n = Math.max(0, plan.chapters.findIndex((c) => wave <= c.to + 0.5));
    const chapter = plan.chapters[n];
    const side = u < mid[v] ? 0 : 1;
    const rows = chapter.strips[(side + n) % chapter.strips.length];
    const row = rows[Math.max(0, 3 - far)];
    const mark = plan.key[row[along % row.length]];
    const m = mark && onLand(mark, b.area);
    // (a wall or a fence is one line, at its own distance from the road; what stands thick behind goes on to the land's edge)
    if (!m || (m.runs && far > 3)) return;
    // (in front of the road, or by a join, only what is low)
    let hides = false;
    for (let k = 1; k <= 3 && !hides; k++) hides = open(u + (a1[0] + a2[0]) * k, v + (a1[1] + a2[1]) * k) || open(u + a1[0] * k, v + a1[1] * k) || open(u + a2[0] * k, v + a2[1] * k);
    const join = [road.in, road.out].some((p) => !!p && Math.hypot(p[0] - u, p[1] - v) < 4.6);
    const stands = m.name && (m.low || (!hides && !join));
    out.set(i, { pieces: stands ? [lay(m, u, v, rot, seed + road.wave)] : [], role: m.role });
  });
  kept.set(b.tiles, out);
  return out;
}

/** A mark's piece on a tile: a run lies the way the road does. */
/** A mark as it is on a land. */
function onLand(m: RoadMark, area: Area): RoadMark {
  const x = m.by?.[area];
  return x === undefined ? m : typeof x === 'string' || Array.isArray(x) ? { ...m, name: x } : { ...m, ...x };
}
const namesOf = (m: RoadMark, area: Area): string[] => { const n = onLand(m, area).name ?? []; return Array.isArray(n) ? n : [n]; };
function lay(m: RoadMark, u: number, v: number, rot: Rot, salt: number): RimPiece {
  const names = Array.isArray(m.name) ? m.name : [m.name!];
  const j = (k: number, by: number) => (m.still ? 0 : Math.round((hash(u + 40, v + 40, salt + k) - 0.5) * by));
  const runs = rot % 2 ? 'u' : 'v';
  return {
    name: names[Math.floor(hash(u + 40, v + 40, salt) * names.length)],
    scale: m.scale ?? 1,
    dx: (m.dx ?? 0) + j(9, 12),
    dy: (m.dy ?? 3) + j(11, 6),
    ...(m.runs && m.runs !== runs ? { flip: true } : {}),
    ...(m.light ? { light: m.light } : {}),
  };
}

/** Every piece an army's road can stand on a land (the tests check each against the land's sheets). */
export const roadNames = (theme: string, area: Area): string[] => [...new Set([...Object.values(ROADS[theme]?.key ?? {}).flatMap((m) => namesOf(m, area)), ...Object.values(ROADS[theme]?.arena ?? {}).map((x) => x.name)])];

/** The worn track down a section's road (looks only), two tiles wide: from where it comes in to where it goes on, keeping to the middle. */
export function roadTrack(b: Board): Set<number> {
  const out = new Set<number>();
  const road = b.road;
  if (!road) return out;
  const { w, d } = b;
  // (how far each tile lies from the road's edge: the middle is cheapest)
  const room = new Array<number>(w * d).fill(Infinity);
  const queue: number[] = [];
  b.tiles.forEach((t, i) => { if (t.scene) (room[i] = 0), queue.push(i); });
  for (let k = 0; k < queue.length; k++) for (const [du, dv] of DIRS) {
    const u = (queue[k] % w) + du;
    const v = Math.floor(queue[k] / w) + dv;
    if (u >= 0 && v >= 0 && u < w && v < d && room[v * w + u] > room[queue[k]] + 1) (room[v * w + u] = room[queue[k]] + 1), queue.push(v * w + u);
  }
  const near = (p: [number, number] | null): number => {
    let best = -1;
    let least = Infinity;
    b.tiles.forEach((t, i) => {
      const far = p ? Math.hypot((i % w) - p[0], Math.floor(i / w) - p[1]) : Infinity;
      if (standable(t) && far < least) (least = far), (best = i);
    });
    return best;
  };
  const from = near(road.in);
  const to = near(road.out);
  if (from < 0 || to < 0) return out;
  const cost = new Float64Array(w * d).fill(Infinity);
  const prev = new Int32Array(w * d).fill(-1);
  const done = new Uint8Array(w * d);
  cost[from] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < w * d; k++) if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0 || i === to) break;
    done[i] = 1;
    for (const [du, dv] of DIRS) {
      const u = (i % w) + du;
      const v = Math.floor(i / w) + dv;
      if (u < 0 || v < 0 || u >= w || v >= d) continue;
      const j = v * w + u;
      if (canStep(b.tiles[i], b.tiles[j], RAMP) === null) continue;
      const c = cost[i] + 1 + 2.4 / Math.max(1, Math.min(4, room[j])) + (b.tiles[j].ground ? 3 : 0) + (b.tiles[j].perch || b.tiles[j].ramp ? 4 : 0);
      if (c < cost[j]) (cost[j] = c), (prev[j] = i);
    }
  }
  if (cost[to] === Infinity) return out;
  for (let i = to; i >= 0; i = prev[i]) {
    out.add(i);
    // (its other rut: the tile beside it, across the way the road runs)
    const k = prev[i];
    const across = k >= 0 && Math.abs(k - i) === 1 ? w : 1;
    const j = i + across;
    if (j < w * d && (across === w || Math.floor(j / w) === Math.floor(i / w)) && standable(b.tiles[j]) && !b.tiles[j].perch && !b.tiles[j].ramp && Math.abs(b.tiles[j].h - b.tiles[i].h) <= 1) out.add(j);
  }
  return out;
}

