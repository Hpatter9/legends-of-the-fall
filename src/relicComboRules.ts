// KEPT-RELICS (docs/notes/kept-relics-2.md): the picker's gold "combo" mark (pure). A relic "combos" when what it plays off is in the
// party now set, the army ahead, or the other relics set: the weakness relics with a hero of a class the army is weak to, the spell relics
// with Mystics, the summoners' bell with summoners, the lives relics with each other, the Decree's horn and crown together.

import { matchOf } from './sim/armyWeakness';
import { countTraits, traitsOf } from './sim/traits';
import type { KeptId } from './sim/keptRelics';

export interface ComboCtx {
  /** The heroes set in the party (their kinds). */
  kinds: readonly string[];
  /** The army ahead, if the War Council is for one. */
  army?: string;
  /** The relics set in the other sockets. */
  set: readonly KeptId[];
}

const has = (kinds: readonly string[], trait: string, n = 1): boolean => kinds.filter((k) => traitsOf(k).includes(trait)).length >= n;
const LIVES: readonly KeptId[] = ['mourningBell', 'lastLantern', 'marrowChalice', 'phoenixFeather'];
/** The traits whose heroes call things up (the bell's). */
const SUMMONERS = ['undead', 'beast', 'machine', 'wild'];

/** Whether a relic plays off the party, the army ahead or the other relics set. */
export function comboWith(id: KeptId, c: ComboCtx): boolean {
  const others = c.set.filter((x) => x !== id);
  switch (id) {
    case 'scoutLedger':
    case 'weakCodex':
      return !!c.army && c.kinds.some((k) => matchOf(c.army, k) === 'weak');
    case 'astroLens':
    case 'spellCrown':
    case 'scribeInkwell':
      return has(c.kinds, 'mystic', 2) || others.some((x) => x === 'astroLens' || x === 'spellCrown' || x === 'scribeInkwell');
    case 'graveBell':
      return SUMMONERS.some((t) => has(c.kinds, t, 2));
    case 'kinshipCord':
      return countTraits(c.kinds).some((t) => t.count >= 3);
    case 'lichPhylactery':
      return has(c.kinds, 'undead', 2);
    case 'greatEmber':
      return has(c.kinds, 'holy') || has(c.kinds, 'support');
    case 'bloodWhetstone':
    case 'gravesong':
      return has(c.kinds, 'assassin') || has(c.kinds, 'blade', 2);
    case 'heraldHorn':
    case 'firstCrown':
      return others.includes(id === 'heraldHorn' ? 'firstCrown' : 'heraldHorn');
    case 'mourningBell':
    case 'lastLantern':
    case 'marrowChalice':
    case 'phoenixFeather':
      return others.some((x) => LIVES.includes(x));
    default:
      return false;
  }
}
