// VAELKHAR-HEART (the owner's answer: "Give it back for a gift"): Vaelkhar's Heart is a Storied relic, and a relic lives only in a run
// (`run.relics`). A save kept one fact of it in `Meta.eidolons.heart`: 'held' once a run had held it, 'returned' once Vaelkhar had been
// bound with it held. At his binding he took the Heart back, and the War Horn kept a gift: when he answers it, his strike falls a tenth
// harder (`HEART_GIFT`; before EIDOLON-RIDERS his heroes drained a little more). CALAMITY-GONE: his chain opened with the old Calamity
// cleared and went with it, so no save can bind him now and the Heart is no longer noted; a save that returned it keeps the gift, and one
// that only held it loads as it was. Nothing about the Heart in a run changes: it is a relic like any other.
//
// Pure rules: no Pixi, no DOM, no randomness.

import type { HornMeta } from './warHorn';

/** EIDOLON-RIDERS: the gift makes his strike's shares this share the larger (`mightOf` in `eidolons.ts`). */
export const HEART_GIFT = 0.1;

export const heartReturned = (m: HornMeta): boolean => m.eidolons?.heart === 'returned';

/** The gift his answer carries once the Heart has been returned. */
export const heartGift = (m: HornMeta): number => (heartReturned(m) ? HEART_GIFT : 0);
