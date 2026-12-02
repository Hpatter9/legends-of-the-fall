// NEMESIS-DEPTH, idea 3: the temperaments' icons; bundled for offline play, as the rest of the Council's art is.
// ART-WIRE-SMALL: the owner's painted sheet (art-source/nemesis-depth/temperaments.png, cut by tools/art-wire-small/cut.py) in place of
// the PixelLab eight (PIXELLAB-ART), which had stood in for the borrowed Council and trait symbols.
import type { Temper } from './sim/nemesisTemper';
import brute from './art/nemesis-temper/brute.png';
import schemer from './art/nemesis-temper/schemer.png';
import glory from './art/nemesis-temper/glory.png';
import coward from './art/nemesis-temper/coward.png';
import zealot from './art/nemesis-temper/zealot.png';
import oathbound from './art/nemesis-temper/oathbound.png';
import trickster from './art/nemesis-temper/trickster.png';
import veteran from './art/nemesis-temper/veteran.png';

export const TEMPER_ICON: Readonly<Record<Temper, string>> = { brute, schemer, glory, coward, zealot, oathbound, trickster, veteran };
