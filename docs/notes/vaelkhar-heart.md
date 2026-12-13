# Vaelkhar's Heart, given back for a gift

The owner's answer on the Storied relic "Vaelkhar's Heart" ("He would like it back"): **"Give it back for a gift."** Rules in
`src/sim/vaelkharHeart.ts`, test `test/vaelkhar-heart.test.ts`.

**Since CALAMITY-GONE (`calamity-gone.md`) it can no longer happen:** the Heart was a Storied relic found only on the old map, and the
Heart was given back as Vaelkhar was bound, at the end of his chain, which opened with a Calamity cleared. Both are gone. What stays is
the gift itself, for a save that already gave the Heart back (`Meta.eidolons.heart` `'returned'`, read by `readEidolons`; `heartReturned`,
`heartGift`):

## The gift (modest, and the horn's)

When Vaelkhar answers the War Horn, his strike falls a tenth harder (`HEART_GIFT` 0.1: his strike's shares that share the larger, `mightOf`
in `eidolons.ts`; before EIDOLON-RIDERS his heroes drained a little more instead). Nothing else in the fight changes, and a save without the
gift fights as it did.

## Checks

`test/vaelkhar-heart.test.ts`: the save's record read and kept, junk dropped, and the gift only for a save that gave the Heart back.
