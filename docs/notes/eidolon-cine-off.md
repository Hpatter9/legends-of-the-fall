# EIDOLON-CINE-OFF: the Eidolon chains' films are off

The owner: "remove the eidolon quest cinematics. They are terrible like the rest have been." CINE-OFF (`cine-off.md`) had turned the
story films off by default; the Eidolon chains' films still played. Now none of them plays, whatever the Cinematics setting says, and
what each told reaches the player as a plain card of the standard ornate menu.

## What changed

- `src/eidolonCineRules.ts` (pure): the switch `CHAIN_FILMS` (`on: false`) and the cards' words:
  - `prologueCard(chain)`: the chain's title, its giver ("The Summoner, Keeper of the old pacts"), the Eidolon to bind and every piece
    to find, and the trial to come for a chain that ends in one. Button "Begin".
  - `battleCard(battle)`: for a chain's battle only (a part's or its trial, `isChainBattle`): the chain, the battle, and its foe
    (`chainFoe`: the boss's own name and title, or the Eidolon in its trial). Button "To the field".
  - `bindingCard(chain)`: "<Eidolon> is bound", its title, its card art (`eidolons/<id>-card.webp`), the line it speaks as it is
    bound, and how to call it. Button "Continue".
- `src/eidolonCineCards.ts`: `showChainCard`, the card itself (`ornateMenu`, a well of lines, Close and the button), resolving as it
  goes so the page carries on as it did after the film. Styles: `.eccArt`, `.eccLines` in `eidolonChains.css`.
- Where the films were played:
  - the prologue, from the Summoner's plaque and from the quest log's "read it again" (`home.ts` `chainStory`);
  - a chain battle's story before its deploy (`main.ts` `tellQuestStory`, chain battles only) and after its win (`questEnd`: no film, the
    page goes on to the piece or the binding at once);
  - the binding at the Summoner (`home.ts` `bind`; the Eidolon's "Bound" end card is not shown again after it, the horn's gift card
    still is) and its replay from the Pact Gallery, whose button now reads "The binding".
  None of these reads the Cinematics setting: on or off, the card shows and no film plays.

## What did not

- The film scripts (each chain's `prologue` and `binding` beats in `eidolonChainData.ts`, the battles' `before`/`after` in
  `chainBattleData.ts`, the binding player `eidolonBinding.ts`, the preview key `chain:<id>`) stay: `CHAIN_FILMS.on = true` plays them
  again, for the builder redoing one chain's films.
- The Eidolon's call in battle (`eidolonCall.ts`, the War Horn, "Full Eidolon calls"), the quest board's battles' stories before their
  deploy, and the chains' rules and rewards.

## Checked

- `test/eidolon-cine-off.test.ts`: the switch is off and the scripts are kept; each written chain's prologue card names its giver, its
  Eidolon and every piece; every chain battle (parts and trials) has a card naming its foe, and no quest-board battle has one; each
  binding card says the Eidolon is bound, with card art that exists; the page shows the cards in the films' places and none of those
  paths reads the Cinematics setting; the cards are ornate menus.
- `npm run typecheck`; `npm test -- eidolon chain cine quest-battle ui-standard` (218 pass) and the new test (6 pass); `npm run web`.
- `node tools/eidolon-cine-off/shots.mjs` (after `npm run web`): with Cinematics ON, the prologue from the Summoner's plaque (the chain
  begins as it closes), The Kennel Fires' card over its deploy, and Askel's binding card from the Pact Gallery, each with no film's
  player on the page and no page error: `docs/samples/eidolon-cine-off/{prologue,part,binding}-393.png`.
