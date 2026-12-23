# ART-22: the Iron Stag, Raiden's hands, the raven packs and the Boon pick

The owner's paintings for four requests of `docs/art-needed.md`, wired in. Before and after at 360, 393 and 412 wide:
`docs/samples/art-22/` (on the branch only); `node tools/art-22/shots.mjs` and `node tools/long-road/boons.mjs` take them.

## The Iron Stag, one man

The owner chose the white-bearded king in red. The new story figure (`art-source/cine/ruler-iron_stag.png`) is `src/art/cine/ruler-iron_stag.webp`
(quality 85, as the other figures are). His face sits a little higher and further left than the old one's, so its middle was found again by eye in
`tools/king-first/ruler_heads.py` (the badge, the King page, the king's moment) and `tools/king-faces/cut.py` (the king's pick).

Every other picture of him was looked at, and is this man already: the ruler atlas (the shadow plays' stage figure and the throne), the Crown
Terrace, the six battlefield strips (idle from both sides, cast, kneel, revive, rise), the ending film. Two notes:

- **The intro film** was cut from the old figure's outline, but only the cloak is his: the head is drawn by hand, a pointed crown and a long
  beard, all in black paper. It reads as the new man, so it was not rendered again. (`tools/intro-shadow/prep.py` would take the new figure if it
  ever is; the arm's joint in `puppet.js` should be looked at then.)
- Nothing of his is left that only new art would mend.

**The other nine rulers** were set side by side too (`docs/samples/art-22/ten-rulers.jpg`: the story figure, the Terrace, the atlas, the field).
Seven are one person throughout. Two, both sold in the Shop, are not. The owner's word (2026-12-23): the Ember Sovereign is the **older, bearded** man, the Starlit
Empress's hair is **silver**. Their two paintings are asked for in `docs/art-needed.md` (TWO-RULERS); when his lands, his badge (`rulers/ember_sovereign-head.webp`) is cut
again and his ending film's silhouette is looked at for a beard:

- **The Ember Sovereign** is two men, as the Iron Stag was: young, dark-skinned and clean-shaven in the story scenes and on the badge; an old
  man with a grey beard on the Terrace, in the atlas and on the battlefield.
- **The Starlit Empress** has dark violet hair on the Terrace and silver hair everywhere else.

## Raiden's hands

`python3 tools/heritage/import-art.py --from=heroes-20 warDrummer` (the folder is a new option) writes his painting and his cut-out, which are
his card, his full artwork, his arrival, the banner of his ultimate, his face in the fight's rows and his cut in the shadow scenes; then
`python3 tools/owner-list-d/cut.py` his War Council tile. His face stands where it stood, so its box (`HUD_FACES`) is unchanged. That last tool cuts
every hero's tile: eighteen others came out a shade different, their paintings having been touched since they were last cut, and were left as they were.

## The Treasury's raven packs

`python3 tools/iap/art.py` cuts them over the old files (`src/art/treasury/shop_stones_1..4.webp`, the names the Shop knows). They are black birds
on a dark tile, so a lantern's light is laid behind them (`shop.css`). Shown only in the store builds (`?shop=fake` for tools).

## The Boon pick

`python3 tools/long-road/pack.py` cut the four; the build serves and lists them for offline play by itself. The frames could not be stretched whole
over a card twice as tall as it is wide: they are laid over the card's edge with their leafed corners and jewels in their own shape, and only the plain
side bars drawn out (`.rbPainted .rbCard::after`, `campPlaces.css`). Both frames being metal, the hoard's own colour (Askel's orange, Gorm's
green) is now the glow round and inside the card. The seal keeps its torn wax edge, and the well of words is a little darker over the painting. A build
without the paintings still draws its own. `tools/long-road/boons.mjs` had stopped working (the road's film plays first now); its save says the film is seen.

## Sizes

The fourteen files come to 1391 KB, where the ones they replace were 1294 KB; the four of the Boon pick are 117 KB of that, all new.
