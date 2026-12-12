# HORN-QUIET: the War Horn shows only when it can be blown

The owner: "The horn doesnt need to be visible all the time, even on the main menus".

## What was found

The War Horn was drawn in two places:

1. **The camp's horn** (`EidolonCall.camp`, `.ehCamp`). Since HORN-SPOT it was a small horn hung over the top-left corner of the home
   screen's pages, on every tab (Recruit, Heroes, Battle, Castle, Spells), once the horn was held. Every tab's heading was moved aside for
   it (`hornSpot.css`, `body.hornSpot`). A tap opened its card (`openCamp`):
   - the horn's fill;
   - how it fills;
   - the bound Eidolons, a tap choosing which answers it;
   - a way to the Pact Gallery.
   The page put it in through a home-screen hook (`onTopBar`), and a fight's gain streamed motes into it.
2. **The fight's horn** (`EidolonCall.horn`, `#panel > .ehFight`): on the panel's top edge at the left, shown from the first binding
   (HORN-GIFT) in every fight, filling, full or spent. The Last Stand's horn is the same element, placed in its row.

Everything the camp's card did is still reachable. The Pact Gallery already chose which Eidolon answers ("Answer the horn" on a bound
Eidolon's panel, "Answers the War Horn" on the chosen one's). Now:

- **The gallery shows the horn's state** (`hornLine`, words from `hornStateLine`): its painting lit to its fill, and either "The War Horn
  is 400/1000." or "The War Horn is full: it rises in your next fight, ready to blow.", with how it fills. This shows once the horn is held.
- **The gallery is the Eidolon Shrine's page.** Its eyebrow says "The Eidolon Shrine". The Shrine's page (`openGate('eidolons')`, used by
  the gate's opened card) opens it. Its building card on the Castle map has "Open the Pact Gallery", as the Reliquary's has "Open the
  Reliquary": every standing gate building's card now opens its page (`gateOpenButton`).
- **It is still reached as before**: from the Hall in the Summoning Sanctum, and after a binding.

## What changed

**Menus: no horn anywhere.** These are removed:

- the camp horn, its card (`openCamp`) and `refreshCamp`;
- the `onTopBar` hook and the `gallery` option that only the card used;
- the motes into it;
- `src/hornSpot.css` and its build line, the `.ehCamp` styles, and `tools/horn-spot/` (HORN-SPOT, the camp horn's corner, is retired).

**In a fight, the horn shows only while it can be blown** (`hornShown` in `eidolonRules.ts`). That means:

- held (HORN-GIFT);
- full, with an Eidolon chosen to answer;
- this fight armed with it (a horn filled after the fight began waits for the next, as before);
- not yet called.

It is hidden while it fills, and after it is spent.

- **It appears** as a fight that can blow it begins. It rises in with a short flourish (`ehRise`: up from below with a little
  overshoot, its aura flaring) and its chime (`holyChime`).
- **It goes** once blown. It fades where it stood (`ehGone`), so the call that starts from it starts from its place, then hides.
- **With reduced motion**, both are a plain fade.
- **Advance and the Auto ultimates switch** keep the "no horn" layout while it is hidden. As it rises they are laid over it again
  (`hornLaid` → `placeTopHud`) and glide up rather than jump (`transition: bottom`, none for reduced motion); they glide back down as it
  goes.

**Words:**

- **HORN-GIFT's card** (`sceneReveal.ts`) now says where it lives: "In battle, it rises low on the left once it is full; choose who answers
  it in the Pact Gallery, in the Eidolon Shrine." Its handing-over beat in the binding is unchanged.
- **The War Horn tutorial** (`warHorn`, at a fight) now waits for the first fight the horn shows (`hornHeld && hornReady`). It says the
  horn shows only when it can be blown, and where its choice lives.
- **No coach step points at the horn**, so none needed changing.

**Looks only.** The horn's fill, its rules, arming and calling are untouched; no sim file changed.

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- horn eidolon vaelkhar pause-tips remove-dynasty hall-plaque castle-gates tutorial combat-king ult-move kept-relics-ui castle`:
  all passed.
- `test/horn-quiet.test.ts` (new) covers:
  - the show rule;
  - no horn or horn card on any menu, and the old corner gone;
  - the rise, the fade and their reduced-motion fades, and the dock's glide;
  - the gallery as the horn's home (the Shrine, the horn's line, the choice);
  - the tutorial waiting for the horn to show.
- Coverage updated:
  - `horn-gift.test.ts`: the card's "where" line;
  - `kept-relics-ui.test.ts`: the Reliquary building's open button, now one of the gate buildings'.
- The older shot tools that tapped the camp horn (`eidolons`, `eidolon-chains`, `remove-dynasty`, `horn-gift`) now open the Pact Gallery,
  or check that there is no horn at the camp.
- `node tools/horn-quiet/shots.mjs` runs real taps and real fights at 393x852, 360x780 and 412x915. Every check passed, with no page
  error. Shots in `docs/samples/horn-quiet/`:
  - `camp-<w>.jpg`: the camp (every tab checked), the horn full and held: no horn;
  - `filling-<w>.jpg`: a fight with the horn filling: no horn, Advance and the Auto switch in its place;
  - `ready-<w>.jpg`: a fight that starts with the horn full: it has risen in, Advance above it and clear of it;
  - `called-<w>.jpg`: after the call, the fight going on: the horn gone, Advance back down;
  - `gallery-<w>.jpg`: the Eidolon Shrine tapped on the Castle map, then "Open the Pact Gallery": the horn's line ("The War Horn is
    full …") and who answers it.
