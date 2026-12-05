# CASTLE-SHOP: Hester's Stall from the Castle page

The owner asked: "Is the shop in the castle page now? It should be if it's gone."

## Before

Hester's Stall could be reached from:

- the tavern on the Heroes tab (CLIFF-ROAM moved it off the cliff);
- the camp's Chests shortcut;
- Hester's coin on the Heroes tab.

The Castle page had only the keep map and, in its header, the Codex and Trophies.

## What was built

- **A Shop plate in the Castle page's header**, beside the Codex and Trophies (`src/castle.ts`, `plateButton` with Hester's medal,
  `crShop`).
  - A tap opens Hester's Stall (`openStall`) on its first tab, Books (`Home.openShop`).
  - It wears the Heroes tab's mark (`setShopNews`, from `hesterNews`): her coin while the day's stock is unseen or a trader visits. The coin
    is tinted violet for the Gloaming Dealer. The words for a reader say which.
  - The coin goes once the stall has been opened that day, as the tab's does.
- **Before the castle opens** (the shut gate, before `MODE_NEED.castle` army stars), the gate's bar has a Shop chip beside the Codex. It has
  Hester's medal, "Hester's Stall" and her coin, and opens the same stall. The shop is never out of reach on the Castle tab.
- **The other ways in stay:** the tavern's corner, the camp's Chests shortcut, and Hester's coin on the Heroes tab.

### Why not a spot on the keep map

The map only draws its market stalls (`stall`, `stall3`) on its plain stand-in art, and only once the gate side is built. The rendered
castle has none, so a tap target there would be on nothing for most players. A plate in the header is always there and reads as a button.

### A tap anywhere on the plate

A touch on the middle of the Shop plate, between Hester's medal and the word, opened nothing in the tests: no click followed the touch. A
touch on the medal or the word did. The plate's parts now pass the touch to the plate (`pointer-events: none` on its children, and on the
chip's), so any tap on it is the button's. Its coin is set on its own corner (`position: relative`).

## The IAP build

The Treasury's coin-purse medallion (`#hmShop`, `?shop=fake` under the tools' automation) is untouched. On the Castle page it still shows and
a tap opens the Treasury (`docs/samples/castle-shop/iap-treasury-393.jpg`). The Shop plate stands beside it.

## Checks

- `test/castle-shop.test.ts` (new) checks:
  - the plate, its place and its way in;
  - Hester's news on it, cleared once the stall is opened that day;
  - the shut gate's chip;
  - the plate as one target;
  - the tavern's and the camp's ways in still there.
- `npm test -- castle-shop stall shop home keep-map ui-standard castle`: 91 pass. `npm run typecheck` and `npm run web` are clean.
- `node tools/castle-shop/shots.mjs` (new), at 393x852, 360x780 and 412x915, checks:
  - the Shop is on the screen, a finger's size, and clear of the Codex and Trophies;
  - it wears Hester's coin while her stock is new;
  - a tap on its middle opens the stall on Books;
  - the coin goes once she has been visited;
  - with the gate shut, the chip opens the stall too;
  - no sideways scroll and no page error.

  All pass. The shots are in `docs/samples/castle-shop/`: `castle-<w>.jpg`, `castle-stall-<w>.jpg`, `locked-<w>.jpg` and
  `locked-stall-<w>.jpg`.
