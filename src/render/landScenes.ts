// MAP-SENSE (docs/notes/map-sense.md): what each land IS, and the few scenes that say so. Until now every column round a board drew one thing
// from its land's list by a hash, so a meadow was a shelf of haystacks, firs, wells and sheep side by side. Here each land is a PLACE a
// stranger could name, written out by hand as a few scenes, and the hash only picks which of them stand on this board. Pure: no Pixi, no DOM.
//
// A scene is a strip along one of the board's two far edges, drawn as a little map, as it is seen: three rows, the furthest first, the
// row beside the board last; the first letter of a row is by the far corner. Each letter is a line of the land's `key`; '.' is bare
// ground. The strips are eleven long (a board's longer side); the shorter side takes the first eight, so what matters stands there. The
// corner between the two edges is a map of its own, three by three. The land's track, if it has one, runs on out of the board through
// the scene on the foes' edge: nothing stands on it, and `gate` stands at its sides.
//
// The rules a scene keeps (`test/map-sense.test.ts`): like stands with like; tall at the back, low beside the board; a thing has a
// reason to be where it is; bare ground is good.

import { tileAt, type Area, type Board } from '../sim/board';
import type { Role } from './floorRules';
import type { RimPiece } from './landRimRules';
import { hash } from './tileNoise';

/** One letter of a land's map. */
export interface Mark {
  /** The piece (of the land's hold sheet, or `land:<name>`), or several to take in turn; none for ground alone. */
  name?: string | string[];
  scale?: number;
  dx?: number;
  dy?: number;
  sway?: boolean;
  drift?: boolean;
  light?: RimPiece['light'];
  /** A run (a fence, a wall): which way its picture runs, along u (down to the right on the screen) or along v (down to the left). It is
   *  mirrored on an edge that runs the other way, and `across` lays it across its edge (the side of a pen). `span` is how many tiles long
   *  it is drawn: it lies over its own and the ones after it. */
  runs?: 'u' | 'v';
  across?: boolean;
  span?: number;
  /** The ground under it. */
  role?: Role;
  /** Stands exactly where it is put (a row of graves); anything else is shifted a little, so nothing looks ruled. */
  still?: boolean;
}

export interface Strip {
  /** What the scene is, in a few words (the note's list is made from these). */
  is: string;
  rows: [string, string, string];
}

export interface LandPlan {
  /** The place, in one line. */
  place: string;
  key: Record<string, Mark>;
  strips: Strip[];
  corner: [string, string, string];
  /** How far each row stands over the board's edge, beside the board first (steps). */
  rise: [number, number, number];
  /** The rows that lie at the foot of the land (open water, a river of lava), whatever the board's edge is. */
  sunk?: [boolean, boolean, boolean];
  /** A walled land whose walls are bare rock: their tops are uneven. */
  rough?: boolean;
  /** What each row's ground is, where no letter says otherwise. */
  floor: [Role, Role, Role];
  /** The track runs on out of the board, and what stands at its two sides, beside the board; or it ends at a thing (`end`), in the row `ring`. */
  track?: { gate?: Mark; end?: Mark & { ring: number } };
}

const WARM = 0xffa040;
const COLD = 0x70e8c8;
const MOLTEN = 0xff7a30;
const fence = (across = false): Mark => ({ name: 'land:fenceFB', scale: across ? 0.36 : 0.62, dy: across ? 9 : 15, runs: 'v', across, span: across ? 1 : 2, still: true });
const iron = (across = false): Mark => ({ name: 'land:ironFenceFB', scale: across ? 0.36 : 0.6, dy: across ? 9 : 15, runs: 'v', across, span: across ? 1 : 2, still: true });

export const PLANS: Record<Area, LandPlan> = {
  plains: {
    place: 'The edge of a farm: hay, sheep and a mill, at the end of a cart track.',
    rise: [0, 0, 1],
    floor: ['ground', 'ground', 'ground'],
    key: {
      T: { name: ['land:youngOak', 'land:greatOak', 'land:youngOak'], scale: 0.95 },
      H: { name: 'land:haystack', scale: 0.62, role: 'second', still: true },
      F: fence(),
      f: fence(true),
      s: { name: 'land:sheep', scale: 0.36, role: 'second' },
      ',': { role: 'second' },
      ':': { role: 'path' },
      M: { name: 'land:windmill', scale: 1.25, role: 'path', still: true, dy: 8 },
      p: { name: 'woodpile', scale: 0.65, role: 'path' },
      w: { name: 'land:wildflowers', scale: 0.42 },
    },
    strips: [
      { is: 'a fenced hayfield, its stacks in a row', rows: ['T..T.T..T.T', 'H,H,H,H,.T.', 'F.F.F.F.w..'] },
      { is: 'a sheep pen under the trees', rows: ['.T.T..T.T..', 'f,s,s,f..T.', 'F.F.F....w.'] },
      { is: 'the mill, its yard and its wood stack', rows: ['T..:..T..T.', '.:M::p..T..', '..::...ww..'] },
    ],
    corner: ['.T.', 'T.T', '.T.'],
    track: { gate: { name: 'land:fenceFB', scale: 0.36, dy: 9, runs: 'v', still: true } },
  },
  autumn: {
    place: 'A woodcutter\'s clearing in the autumn wood.',
    rise: [0, 1, 2],
    floor: ['ground', 'second', 'second'],
    key: {
      T: { name: ['land:maple', 'land:maple', 'land:birch'], scale: 0.95 },
      B: { name: 'land:birch', scale: 0.85 },
      l: { name: 'land:leafPile', scale: 0.42 },
      b: { name: 'prop14', scale: 0.8 },
      o: { name: ['stump1', 'stump2'], scale: 0.9, role: 'path' },
      p: { name: 'hides', scale: 0.8, role: 'path', still: true },
      ':': { role: 'path' },
      m: { name: 'land:mossLog', scale: 0.55 },
      u: { name: 'land:mushroomLog', scale: 0.42 },
      d: { name: 'land:stag', scale: 0.5 },
    },
    strips: [
      { is: 'the wood, thick behind and thinning to leaves', rows: ['TTTTTTTTTTT', 'T.TT.T.TT.T', '..l...b..l.'] },
      { is: 'the cutting: stumps in a cleared strip, the logs stacked beside them', rows: ['TTTTTTTTTTT', 'T:o:o::T.T.', '.:pp:o:....'] },
      { is: 'a fallen trunk gone to moss and mushrooms, a stag beyond', rows: ['TTTT.T.TTTT', 'T.T..d..T.T', '..um....b..'] },
    ],
    corner: ['TTT', 'TBT', '.TT'],
    track: {},
  },
  graveyard: {
    place: 'An old churchyard: graves in their rows inside one iron fence, and a path to the crypt.',
    rise: [0, 0, 0],
    floor: ['ground', 'ground', 'ground'],
    key: {
      g: { name: 'prop1', scale: 0.85, still: true },
      c: { name: 'prop2', scale: 0.72, still: true },
      F: iron(),
      t: { name: ['gnarledTree', 'bareTree'], scale: 0.85 },
      a: { name: 'prop9', scale: 0.95, still: true },
      e: { name: 'prop5', scale: 0.8, role: 'path' },
    },
    strips: [
      { is: 'two rows of headstones before the fence', rows: ['F.F.F.F.F.F', 'g.g.g.g.g.g', '..g.g...g..'] },
      { is: 'the crosses of one family and its angel', rows: ['F.F.F.F.F.F', '.c.a.c..g.g', '........g..'] },
      { is: 'the newest grave, still open, under the old tree', rows: ['F.F.F.F.F.F', '.t..g.g.g.g', '..e...g.g..'] },
    ],
    corner: ['...', '.t.', '...'],
    track: { gate: { name: 'pier', scale: 0.62, still: true, light: { colour: COLD, up: 70, reach: 1.7 } }, end: { name: 'mausoleum', scale: 0.95, ring: 1, still: true, dy: 6 } },
  },
  forge: {
    place: 'A foundry floor: furnaces in a row at the wall\'s foot, and the runnel of metal they feed.',
    rise: [0, 8, 9],
    floor: ['ground', 'outcrop', 'high'],
    key: {
      f: { name: 'land:furnace', scale: 0.62, still: true, dy: -8, role: 'lava', light: { colour: WARM, up: 40, reach: 1.7 } },
      '~': { role: 'lava' },
      A: { name: 'land:anvil', scale: 0.45, still: true },
      i: { name: 'wallGoods', scale: 0.8, still: true },
      k: { name: 'meatPile', scale: 0.72, still: true },
      R: { name: 'prop2', scale: 0.8, still: true },
      G: { name: 'prop4', scale: 0.85 },
      C: { name: 'cauldron', scale: 0.85, still: true, light: { colour: MOLTEN, up: 34, reach: 1.4 } },
      Q: { name: 'land:steamPipe', scale: 0.5, still: true },
    },
    strips: [
      { is: 'the furnaces, a runnel of metal from each to the next', rows: ['...........', '...........', '.f~~f~~f~~.'] },
      { is: 'the smithy: an anvil, the racks of hot bar, the stacked ingots', rows: ['...........', '...........', '.C.A..R.ii.'] },
      { is: 'the coal store, and the crucible it feeds', rows: ['...........', '...........', '.kk.C...G.Q'] },
    ],
    corner: ['...', '...', '...'],
  },
  highlands: {
    place: 'A sheep pass under the crags, a cairn to mark the way.',
    rise: [0, 2, 4],
    floor: ['ground', 'outcrop', 'high'],
    key: {
      n: { name: 'land:windPine', scale: 0.85 },
      P: { name: 'pine1', scale: 0.95 },
      R: { name: 'land:mossBoulder', scale: 0.7 },
      r: { name: 'wetBoulders', scale: 0.9 },
      s: { name: 'land:sheep', scale: 0.36 },
    },
    strips: [
      { is: 'a boulder fall at the foot of its cliff', rows: ['n...n....n.', '.....n.....', '.RRr.r.....'] },
      { is: 'the flock, grazing under the rise', rows: ['.PP...P.PP.', '...........', '..s.s..s...'] },
      { is: 'pines on the ledges', rows: ['P.PP.P.PP.P', '.P..P....P.', '........r..'] },
    ],
    corner: ['PP.', 'P.n', '.n.'],
    track: { gate: { name: 'land:cairn', scale: 0.5, still: true } },
  },
  forest: {
    place: 'A glade in the deep wood, the great trees standing thick behind it.',
    rise: [0, 0, 1],
    floor: ['ground', 'second', 'second'],
    key: {
      T: { name: ['greatOak', 'greatOak', 'pine2'], scale: 0.85 },
      B: { name: 'pine2', scale: 0.85 },
      e: { name: 'land:ferns', scale: 0.42 },
      h: { name: 'land:hollowLog', scale: 0.62 },
      m: { name: 'land:toadstoolRing', scale: 0.5 },
      d: { name: 'land:doe', scale: 0.45 },
      b: { name: 'land:bluebells', scale: 0.4 },
    },
    strips: [
      { is: 'the wood\'s edge, ferns under it', rows: ['T.TT.T.TT.T', '.T..T.T..T.', 'e.ee......e'] },
      { is: 'a hollow trunk, toadstools round it', rows: ['T.TT.T.TT.T', 'T......B.T.', '..hm....e..'] },
      { is: 'a bank of bluebells, a doe beyond it', rows: ['T.TB.T.TT.T', '.B..d..B.T.', '.bb.....bb.'] },
    ],
    corner: ['T.T', '.T.', 'T.B'],
    track: {},
  },
  snow: {
    place: 'A trapper\'s halt on a frozen pass.',
    rise: [0, 1, 2],
    floor: ['ground', 'ground', 'ground'],
    key: {
      T: { name: 'snowyPine', scale: 0.95 },
      D: { name: 'land:snowDrift', scale: 0.55 },
      H: { name: 'hideHut', scale: 0.8, still: true },
      w: { name: 'woodpile', scale: 0.8, still: true },
      f: { name: 'wallBrazier', scale: 1, still: true, light: { colour: WARM, up: 26, reach: 1.7 } },
      I: { name: 'land:iceBoulder', scale: 0.62 },
      W: { name: 'landmarkD', scale: 0.85, still: true },
      z: { name: 'land:frozenTree', scale: 0.75 },
    },
    strips: [
      { is: 'the pines, drifts banked against them', rows: ['T.TT.T.TT.T', '.T..T..T..T', '..DD....D..'] },
      { is: 'the trapper\'s hut, its wood stack and its fire', rows: ['TT..T..T.TT', '..H...T..T.', 'w...f......'] },
      { is: 'a fall frozen where it came down, ice boulders under it', rows: ['T.....TT.TT', '..W...z.T..', '.I...I.....'] },
    ],
    corner: ['TT.', 'T.T', '.T.'],
    track: {},
  },
  desert: {
    place: 'A caravan road past a city the sand has taken.',
    rise: [0, 1, 1],
    floor: ['ground', 'ground', 'outcrop'],
    key: {
      R: { name: ['boulders', 'boulders'], scale: 0.95 },
      d: { name: 'land:duneCrest', scale: 0.75 },
      S: { name: 'land:statueHead', scale: 0.95, still: true },
      C: { name: 'land:marbleColumn', scale: 0.62, still: true },
      q: { name: 'land:columnDrum', scale: 0.55 },
      k: { name: 'land:saguaro', scale: 0.62 },
      c: { name: 'land:barrelCactus', scale: 0.42 },
      W: { name: 'granary', scale: 0.95, still: true },
      j: { name: 'chests', scale: 0.85, still: true },
      b: { name: 'land:ribcage', scale: 0.6 },
    },
    strips: [
      { is: 'the buried city: a king\'s head, a line of columns', rows: ['.d....R..R.', '.S..C.C.C..', '...q.......'] },
      { is: 'a caravan\'s halt: the wagon, its bales', rows: ['R..d...R..R', '..W........', '....jj...c.'] },
      { is: 'red rocks, and cactus in their shade', rows: ['RR.RR.d.RR.', '...R..k..k.', '..c.....b..'] },
    ],
    corner: ['.R.', 'R.R', '.R.'],
    track: { gate: { name: 'pier', scale: 0.8, still: true, light: { colour: WARM, up: 30, reach: 1.3 } } },
  },
  volcano: {
    place: 'The black shore of a river of fire.',
    rise: [0, 0, 0],
    sunk: [false, true, true],
    floor: ['outcrop', 'lava', 'lava'],
    key: {
      T: { name: 'burntTree', scale: 0.9 },
      p: { name: 'prop5', scale: 1, light: { colour: MOLTEN, up: 16, reach: 1.2 } },
      y: { name: 'prop11', scale: 0.85 },
      Y: { name: 'prop4', scale: 0.85 },
      a: { name: 'prop8', scale: 0.85, light: { colour: MOLTEN, up: 10, reach: 1.1 } },
      F: { name: 'landmarkD', scale: 1.05, role: 'outcrop', still: true, light: { colour: MOLTEN, up: 80, reach: 2.4 } },
      o: { role: 'outcrop' },
    },
    strips: [
      { is: 'a burnt wood on the shore', rows: ['...........', '...........', 'T.TT..T.T..'] },
      { is: 'the sulphur beds, yellow round their vents', rows: ['...........', '...........', '.yYy...yY..'] },
      { is: 'spires where the crust has broken', rows: ['...........', '....p......', '.p.pa...pp.'] },
    ],
    corner: ['.oo', 'oFo', 'oo.'],
    track: {},
  },
  dungeon: {
    place: 'A burial vault: the dead along the walls, candles by the door.',
    rise: [0, 7, 8],
    floor: ['ground', 'outcrop', 'high'],
    key: {
      c: { name: 'prop3', scale: 0.95, still: true },
      C: { name: 'hides', scale: 0.62, still: true, dy: -4 },
      i: { name: 'land:cobwebPillar', scale: 0.72, still: true, dy: -4 },
      k: { name: 'wallHorn', scale: 0.85, still: true, light: { colour: WARM, up: 20, reach: 1.2 } },
      s: { name: 'skullPile', scale: 0.75, still: true },
    },
    strips: [
      { is: 'stone tombs in a row at the wall\'s foot', rows: ['...........', '...........', '.c.c.c.c.c.'] },
      { is: 'the pillars, a candle between', rows: ['...........', '...........', 'i..i.k.i..i'] },
      { is: 'coffins stood against the wall, and the bones that were in them', rows: ['...........', '...........', '.CCC.ss.CC.'] },
    ],
    corner: ['...', '...', '...'],
    track: { gate: { name: 'wallHorn', scale: 0.85, still: true, light: { colour: WARM, up: 20, reach: 1.3 } }, end: { name: 'postern', scale: 0.8, ring: 0, still: true, dy: -6 } },
  },
  swamp: {
    place: 'A drowned wood: the last dry ground, the trees standing in the water round it.',
    rise: [0, 0, 0],
    sunk: [true, true, true],
    floor: ['water', 'water', 'water'],
    key: {
      T: { name: ['land:mangrove', 'land:mossCypress'], scale: 0.95 },
      r: { name: 'land:cattails', scale: 0.6, dy: 6 },
      R: { name: 'reeds2', scale: 0.8, dy: 6 },
      l: { name: 'waterFlowers', scale: 0.85 },
      g: { name: 'sunkenLog', scale: 0.85 },
      w: { name: 'waterProp14', scale: 0.8, dy: -10, drift: true, light: { colour: 0x9affd0, up: 8, reach: 1.2 } },
      m: { name: 'mist', scale: 1.6, drift: true },
    },
    strips: [
      { is: 'the drowned trees, wisps between them', rows: ['T.T.T.TT.T.', '.T.w..T..T.', '...........'] },
      { is: 'a bed of reeds along the bank', rows: ['T..T..T..T.', '..rr...T...', 'rRr.rr..rRr'] },
      { is: 'still water: lilies, a sunken log, mist', rows: ['T.T...T..TT', '....m....T.', '..ll.g..ll.'] },
    ],
    corner: ['T.T', '.T.', 'T.m'],
  },
  ruins: {
    place: 'A fallen hall, its columns still in line.',
    rise: [0, 0, 1],
    floor: ['ground', 'second', 'high'],
    key: {
      C: { name: 'land:marbleColumn', scale: 0.72, still: true },
      c: { name: 'land:columnStump', scale: 0.62, still: true },
      q: { name: 'land:columnDrum', scale: 0.58 },
      w: { name: ['mazeVine', 'mazeRun', 'mazeVine'], scale: 1, runs: 'u', still: true, dy: 6 },
      x: { name: 'mazeBroken', scale: 1, runs: 'u', still: true, dy: 6 },
      S: { name: 'land:headlessStatue', scale: 0.7, still: true },
      A: { name: 'ruinA', scale: 0.95, still: true },
      T: { name: 'prop2', scale: 0.9 },
    },
    strips: [
      { is: 'the colonnade, one column down', rows: ['wwx...wxwww', '...........', 'C.Cc.q..C..'] },
      { is: 'the hall\'s end, its broken wall and what is left of the dais', rows: ['.wx....xwww', '...A....T..', '.......c...'] },
      { is: 'a statue in its court, olives grown up round it', rows: ['www..xw.xww', '..TS....TT.', '...........'] },
    ],
    corner: ['...', '.T.', '...'],
    track: { gate: { name: 'land:marbleColumn', scale: 0.72, still: true } },
  },
  temple: {
    place: 'A temple court: the columns whole, fires lit between them, the altar at the end of the way.',
    rise: [1, 1, 2],
    floor: ['high', 'high', 'outcrop'],
    key: {
      C: { name: 'land:marbleColumn', scale: 0.78, still: true },
      f: { name: 'prop6', scale: 0.95, still: true, light: { colour: WARM, up: 24, reach: 1.6 } },
      y: { name: 'prop3', scale: 1, still: true },
      B: { name: 'land:templeBanner', scale: 0.58, still: true },
      b: { name: 'prop7', scale: 1, still: true },
    },
    strips: [
      { is: 'the colonnade and its fires', rows: ['yy...y..yy.', '...........', 'C.fC..C.fC.'] },
      { is: 'the bulls of the god between their banners', rows: ['..yy....y..', '..BbB...BbB', '...........'] },
      { is: 'a walk of cypress', rows: ['yy..y...yyy', '.y.....y.y.', '....f......'] },
    ],
    corner: ['yy.', 'y..', '...'],
    track: { gate: { name: 'prop6', scale: 0.95, still: true, light: { colour: WARM, up: 24, reach: 1.6 } }, end: { name: 'land:altar', scale: 0.95, ring: 1, still: true } },
  },
  crystal: {
    place: 'A crystal mine: the veins standing out of the rock, a cart left on its rails.',
    rise: [0, 8, 10],
    rough: true,
    floor: ['ground', 'outcrop', 'high'],
    key: {
      X: { name: 'darkRocksB', scale: 1.25, light: { colour: 0xb090ff, up: 34, reach: 1.7 } },
      x: { name: 'prop13', scale: 0.85, light: { colour: 0x70d8e8, up: 16, reach: 1.2 } },
      R: { name: 'boulders', scale: 0.85 },
      W: { name: 'warCart', scale: 0.95, still: true, role: 'path' },
      t: { name: 'prop16', scale: 0.9, role: 'path' },
      ':': { role: 'path' },
      L: { name: 'pier', scale: 0.75, still: true, light: { colour: WARM, up: 46, reach: 1.6 } },
    },
    strips: [
      { is: 'the great vein, crystal thick at the rock\'s foot', rows: ['...........', '...........', '.xXXx...xX.'] },
      { is: 'the working: a cart, the picks, a lamp', rows: ['...........', '...........', '.L:W:t.x...'] },
      { is: 'a rockfall, one crystal showing through it', rows: ['...........', '...........', '.RRxR...R..'] },
    ],
    corner: ['...', '...', '..X'],
  },
  shrine: {
    place: 'The way up to a shrine: lanterns two by two under the blossom.',
    rise: [0, 0, 1],
    floor: ['ground', 'ground', 'ground'],
    key: {
      B: { name: ['prop1', 'land:cherryTree', 'prop1'], scale: 0.95 },
      b: { name: 'prop3', scale: 0.95 },
      x: { name: 'prop6', scale: 0.8, still: true },
      W: { name: 'palisadeRun', scale: 1, runs: 'u', still: true, dy: 6 },
      i: { name: 'prop13', scale: 0.75 },
      w: { name: 'prop12', scale: 1, still: true },
    },
    strips: [
      { is: 'the garden wall, blossom behind it', rows: ['B.B.B.B.B.B', 'WWWWWWWWWWW', '...ii...i..'] },
      { is: 'a bamboo grove', rows: ['bbbbbbbbbbb', '.bb.bb.b.bb', '...........'] },
      { is: 'the wish tree between its two foxes', rows: ['B.B.B.B.B.B', '.x.w.x..B..', '........ii.'] },
    ],
    corner: ['BbB', 'b.B', 'BB.'],
    track: { gate: { name: 'prop4', scale: 0.8, still: true, light: { colour: 0xffd890, up: 50, reach: 1.5 } }, end: { name: 'landmarkA', scale: 1, ring: 2, still: true } },
  },
  warcamp: {
    place: 'A war camp inside its palisade, the tents round their fires.',
    rise: [0, 0, 0],
    floor: ['ground', 'ground', 'second'],
    key: {
      P: { name: 'kitSpikedWall', scale: 0.62, runs: 'u', span: 2, still: true, dy: 2 },
      t: { name: 'warTent', scale: 0.72, still: true },
      T: { name: 'conicalTent', scale: 0.95, still: true },
      F: { name: 'firepit', scale: 0.8, still: true, role: 'second', light: { colour: WARM, up: 18, reach: 1.8 } },
      ',': { role: 'second' },
      R: { name: 'weaponStall', scale: 0.75, still: true },
      h: { name: 'shieldStack', scale: 0.75, still: true },
      m: { name: 'meatRacks', scale: 0.7, still: true },
      W: { name: 'wargPen', scale: 0.85, still: true },
    },
    strips: [
      { is: 'tents round a fire', rows: ['P.P.P.P.P.P', '.t...t..T..', '..,F,....,.'] },
      { is: 'the armoury: a rack of spears, the shields stacked', rows: ['P.P.P.P.P.P', '.R...h.h...', '...........'] },
      { is: 'the wolves\' pen, their meat hung beside it', rows: ['P.P.P.P.P.P', '..W....m...', '...........'] },
    ],
    corner: ['...', '.T.', '...'],
    track: { gate: { name: 'smallBanner', scale: 0.8, still: true }, end: { name: 'southGate', scale: 0.85, ring: 2, still: true } },
  },
  oasis: {
    place: 'A pool in the sand, palms round it, a caravan resting in their shade.',
    rise: [0, 0, 1],
    floor: ['ground', 'ground', 'ground'],
    key: {
      P: { name: ['land:datePalm', 'land:datePalmLean'], scale: 0.9, role: 'shore' },
      p: { name: ['land:datePalm', 'land:datePalmLean'], scale: 0.9 },
      '~': { role: 'water' },
      r: { name: 'waterPlants', scale: 0.85, role: 'shore' },
      ',': { role: 'shore' },
      t: { name: 'land:caravanTent', scale: 0.8, still: true },
      j: { name: 'land:waterJars', scale: 0.42, still: true },
      c: { name: 'chests', scale: 0.8, still: true },
      R: { name: 'boulders', scale: 0.85 },
    },
    strips: [
      { is: 'the pool, palms and reeds on its bank', rows: ['PP,P,P,P...', ',~~~~~,P...', ',r,,,r,....'] },
      { is: 'the caravan\'s tents, its jars and bales', rows: ['.p..p..p.p.', '.t...t.....', '...j..cc...'] },
      { is: 'the sand beyond, red rock standing in it', rows: ['R..RR...R.R', '....p.p....', '...........'] },
    ],
    corner: [',P,', 'P,P', ',P,'],
    track: {},
  },
  // (THE FALL, docs/notes/the-fall.md: written so the gate stands at the runner's end, in the wall the foes come from)
  keep: {
    place: 'The upper ward of a keep by night: a curtain wall, its towers, and one gate.',
    rise: [0, 7, 7],
    floor: ['ground', 'high', 'high'],
    key: {
      B: { name: 'brazier', scale: 0.62, still: true, light: { colour: WARM, up: 40, reach: 2.4 } },
      n: { name: 'land:templeBanner', scale: 0.62, still: true },
      W: { name: 'watchtower', scale: 0.95, still: true, dy: 6 },
      p: { name: 'slitParapet', scale: 0.85, still: true, dy: 2 },
      r: { name: 'spearRack', scale: 0.7, still: true },
      b: { name: 'barrels', scale: 0.6, still: true },
    },
    strips: [
      { is: 'the gate wall, a tower at each side of it, banners hung by the braziers', rows: ['W.....W....', 'p.p.p.pp.p.', 'n....r.n...'] },
      { is: 'the flank wall: spears racked and stores under it, fire between', rows: ['...W...W...', 'p.p.p.p.p.p', '.n.B.r.n.Bb'] },
    ],
    corner: ['...', '.W.', '...'],
    track: { gate: { name: 'brazier', scale: 0.62, still: true, light: { colour: WARM, up: 40, reach: 2.6 } }, end: { name: 'postern', scale: 1.15, ring: 0, still: true, dy: -4 } },
  },
  keepAfire: {
    place: 'The same ward with the gate down and the fire in it.',
    rise: [0, 6, 6],
    rough: true,
    floor: ['second', 'high', 'high'],
    key: {
      F: { name: 'pavilionBurnt', scale: 0.62, still: true, light: { colour: 0xff7a30, up: 20, reach: 3 } },
      a: { name: 'land:ashHeap', scale: 0.55, light: { colour: 0xff6a20, up: 10, reach: 2.2 } },
      T: { name: 'wallBrazier', scale: 1, still: true, light: { colour: 0xff7a30, up: 24, reach: 2.2 } },
      h: { name: 'burntHeap', scale: 0.72, still: true, light: { colour: 0xff6a20, up: 10, reach: 2 } },
      s: { name: 'fallenStones', scale: 0.9 },
      R: { name: 'rubblePile', scale: 0.8 },
      W: { name: 'watchtower', scale: 0.95, still: true, dy: 6 },
      p: { name: 'slitParapet', scale: 0.85, still: true, dy: 2 },
      n: { name: 'land:warBanner', scale: 0.62, still: true },
    },
    strips: [
      { is: 'the gate wall: one tower left, the timbers burning at its foot', rows: ['W....T.....', 'p...p.p....', 'F....h.R...'] },
      { is: 'the flank wall broken through, and the stores alight', rows: ['..T....W...', 'p..p...pp..', 'aR.h.F.n.ah'] },
    ],
    corner: ['...', '.T.', '..R'],
    track: { gate: { name: 'fallenStones', scale: 0.95 }, end: { name: 'posternBroken', scale: 1.15, ring: 0, still: true, dy: -4 } },
  },
};

/** One column's scene: what stands on it and what its ground is. */
export interface SceneCell {
  pieces: RimPiece[];
  role?: Role;
}

/** Which strips a board has: the scene on the foes' edge (along u) and the one on its flank (along v), always two different ones. */
export function stripsFor(b: Board): [Strip, Strip] {
  const plan = PLANS[b.area];
  const n = plan.strips.length;
  // (a place with just the two, as a keep: the first is the foes' edge, the second the flank)
  if (n === 2) return [plan.strips[0], plan.strips[1]];
  const r = Math.floor(hash(3, 5, (b.seed & 0xffff) + 1501) * n * (n - 1));
  const i = Math.floor(r / (n - 1)) % n;
  const j = (i + 1 + (r % (n - 1))) % n;
  return [plan.strips[i], plan.strips[j]];
}

/** What stands on the column (u, v) outside the board, `ring` rows out, by the land's scenes. `track` is where the track leaves by the foes'
 *  edge (its u), or -1. */
export function sceneAt(b: Board, u: number, v: number, track = -1): SceneCell {
  const plan = PLANS[b.area];
  const strips = stripsFor(b);
  const ring = Math.max(-1 - u, -1 - v);
  if (ring < 0 || ring > 2) return { pieces: [] };
  const inCorner = u < 0 && v < 0;
  const edge: 'u' | 'v' = v < 0 ? 'u' : 'v';
  const at = edge === 'u' ? u : v;
  const ch = inCorner ? plan.corner[3 + v][3 + u] : strips[edge === 'u' ? 0 : 1].rows[2 - ring][at] ?? '.';
  if (!inCorner && edge === 'u' && track >= 0) {
    const t = plan.track ?? {};
    if (u === track) return (t.end && t.end.ring < ring) || plan.sunk?.[ring] ? { pieces: [], role: plan.floor[ring] } : { pieces: t.end?.ring === ring ? [stand(b, t.end, u, v, edge)] : [], role: 'path' };
    // (a thing at the track's end takes the room of a tile at each side)
    if (t.end && ring >= t.end.ring - 1 && ring <= t.end.ring && Math.abs(u - track) <= 1 && ring > 0) return { pieces: [] };
    if (ring === 0 && t.gate && Math.abs(u - track) === 1) return { pieces: [stand(b, t.gate, u, v, edge)] };
    // (and a run that would lie over the track stops short of it)
    const m = plan.key[ch];
    if (m?.span && u < track && u + m.span > track) return { pieces: [], role: m.role };
  }
  const m = plan.key[ch];
  if (!m) return { pieces: [] };
  // (a run that would lie past the end of its edge stops short too)
  const len = edge === 'u' ? b.w : b.d;
  if (!inCorner && m.span && at + m.span > len) return { pieces: [], role: m.role };
  return { pieces: m.name ? [stand(b, m, u, v, edge)] : [], role: m.role };
}

/** A letter's piece on its column. */
function stand(b: Board, m: Mark, u: number, v: number, edge: 'u' | 'v'): RimPiece {
  const salt = (b.seed & 0xffff) + 1601;
  const names = Array.isArray(m.name) ? m.name : [m.name!];
  const name = names[Math.floor(hash(u + 40, v + 40, salt) * names.length)];
  const jx = m.still ? 0 : Math.round((hash(u + 40, v + 40, salt + 9) - 0.5) * 12);
  const jy = m.still ? 0 : Math.round((hash(u + 40, v + 40, salt + 11) - 0.5) * 6);
  // (a run lies over its own tile and the ones after it: half its length on, along the edge)
  const along = ((m.span ?? 1) - 1) / 2;
  const lie = m.across ? (edge === 'u' ? 'v' : 'u') : edge;
  return {
    name,
    scale: m.scale ?? 1,
    dx: (m.dx ?? 0) + jx + (edge === 'u' ? 32 : -32) * along,
    dy: (m.dy ?? 3) + jy + 16 * along,
    ...(m.runs && m.runs !== lie ? { flip: true } : {}),
    ...(m.sway ? { sway: true } : {}),
    ...(m.drift ? { drift: true } : {}),
    ...(m.light ? { light: m.light } : {}),
  };
}

/** Every piece a land's scenes can stand (the tests check each against the land's sheet). */
export function sceneNames(area: Area): string[] {
  const plan = PLANS[area];
  const marks: Mark[] = [...Object.values(plan.key), ...(plan.track?.gate ? [plan.track.gate] : []), ...(plan.track?.end ? [plan.track.end] : [])];
  return [...new Set(marks.flatMap((m) => m.name ?? []))];
}

// ---- what stands on the board's own tiles -------------------------------------------------------------------------------------------

/** A land's own look for what the rules lay on its board: its ruined wall, its barrel, its totem and its tall growth, as pieces of its sheets
 *  (looks only: a wall is a wall and tall growth is cover, whatever they look like). What a land does not name keeps the shared picture. */
export interface BoardLook {
  wall?: { name: string; scale: number; dy: number; runs?: 'u' | 'v' };
  barrel?: { name: string; scale: number };
  totem?: { name: string; scale: number };
  shrine?: { name: string; scale: number };
  tall?: { names: string[]; scale: number; n: number; tint?: number };
}
export const LOOKS: Partial<Record<Area, BoardLook>> = {
  plains: { wall: { name: 'land:hedgeFB', scale: 0.5, dy: 10, runs: 'v' }, totem: { name: 'land:cairn', scale: 0.55 }, shrine: { name: 'well', scale: 0.8 }, tall: { names: ['tallGrass'], scale: 0.62, n: 3, tint: 0xd8dc90 } },
  autumn: { wall: { name: 'palisadeRun', scale: 0.95, dy: 4, runs: 'u' }, totem: { name: 'land:cairn', scale: 0.55 }, tall: { names: ['shrub1', 'prop14'], scale: 0.6, n: 2 } },
  graveyard: { totem: { name: 'land:celticCross', scale: 0.55 }, shrine: { name: 'landmarkB', scale: 0.55 }, tall: { names: ['tallGrass'], scale: 0.6, n: 3, tint: 0x8c7c90 } },
  forge: { wall: { name: 'crenel', scale: 0.95, dy: 4 }, totem: { name: 'greatBanner', scale: 0.42 }, tall: { names: ['waterPlants', 'thornBush'], scale: 0.7, n: 2 } },
  highlands: { totem: { name: 'land:cairn', scale: 0.55 }, tall: { names: ['tallGrass'], scale: 0.6, n: 3, tint: 0xc4b48c } },
  forest: { totem: { name: 'prop7', scale: 0.95 }, tall: { names: ['land:ferns'], scale: 0.46, n: 2 } },
  snow: { totem: { name: 'prop7', scale: 0.65 }, tall: { names: ['snowyBush'], scale: 0.62, n: 2 } },
  desert: { totem: { name: 'prop15', scale: 1 }, tall: { names: ['thornBush'], scale: 0.55, n: 2 } },
  volcano: { wall: { name: 'slitParapet', scale: 0.85, dy: 4 }, totem: { name: 'crenel', scale: 0.9 }, tall: { names: ['prop13', 'thornBush'], scale: 0.7, n: 2 } },
  dungeon: { totem: { name: 'land:candelabra', scale: 0.5 }, shrine: { name: 'prop11', scale: 1 }, tall: { names: ['prop13', 'thornBush'], scale: 0.65, n: 2 } },
  swamp: { wall: { name: 'palisadeRun', scale: 1, dy: 4, runs: 'u' }, totem: { name: 'prop7', scale: 0.95 }, tall: { names: ['land:cattails', 'waterPlants'], scale: 0.52, n: 2 } },
  ruins: { totem: { name: 'land:headlessStatue', scale: 0.55 }, shrine: { name: 'prop15', scale: 1 }, tall: { names: ['thornBush'], scale: 0.55, n: 2 } },
  temple: { totem: { name: 'prop7', scale: 1 }, shrine: { name: 'land:altar', scale: 0.5 }, tall: { names: ['shrub1'], scale: 0.85, n: 2 } },
  crystal: { wall: { name: 'boulders', scale: 0.8, dy: 4 }, totem: { name: 'darkRocksB', scale: 0.9 }, tall: { names: ['prop13'], scale: 0.75, n: 2 } },
  shrine: { wall: { name: 'palisadeRun', scale: 0.95, dy: 4, runs: 'u' }, totem: { name: 'prop6', scale: 0.8 }, tall: { names: ['prop13', 'waterPlants'], scale: 0.75, n: 2 } },
  warcamp: { wall: { name: 'kitSpikedWall', scale: 0.38, dy: 8, runs: 'u' }, tall: { names: ['tallGrass'], scale: 0.58, n: 3, tint: 0xb89c70 } },
  oasis: { totem: { name: 'prop15', scale: 1 }, tall: { names: ['waterPlants'], scale: 0.8, n: 2 } },
};

/** The lands under a roof: nothing grows on their floors. */
const ROOFED: readonly Area[] = ['forge', 'dungeon', 'crystal', 'keep', 'keepAfire'];
/** Whether a small growth the board marked (`Tile.bush`) shows where it is: only against something, at a rise's foot, by water, a wall or a
 *  boulder, or along the board's far edges. The open ground is left open. */
export function growsAt(b: Board, u: number, v: number): boolean {
  if (ROOFED.includes(b.area)) return false;
  if (u === 0 || v === 0) return true;
  const h = tileAt(b, u, v)!.h;
  return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([du, dv]) => {
    const t = tileAt(b, u + du, v + dv);
    return !!t && (t.h >= h + 2 || !!t.rock || !!t.wall || t.ground === 'water' || t.ground === 'deep' || t.ground === 'tall');
  });
}
