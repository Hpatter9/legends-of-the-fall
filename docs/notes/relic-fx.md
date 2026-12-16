# RELIC-FX: the kept relics' living frames and moments

The owner: "Make them visually interesting and animated wherever possible." The kept relics' design is
`docs/notes/kept-relics-design.md` on `claude/kept-relics` (sections 2, 4 and 8). KEPT-RELICS-2 builds the relics themselves and draws
each through `relicIcon` (`src/relicLookRules.ts`, `src/relicLook.ts`); RELIC-FX is the frames and moments it lays round them. It is in
files of its own: no sim, nothing of the other builder's.

## What is built

- **Five animated rarity frames, rendered in Blender** (`tools/blender-fx/relics/relics.py`). Each is one seamless loop of 16 pictures,
  144 px a cell, round a window of 90 px where the relic's own picture sits. The four square ones are ornate reliquary frames in the
  menus' brass (the director's second pass): a bevelled 20 px band between a beaded outer rim and a stepped inner lip, a plate and rivet at
  each corner, a pointed crest at the top's middle holding a set gem in the rarity's colour, and a shadow inside the window so the relic
  sits recessed. Each steps up in richness:
  - **Common:** plain worn bronze (a patina darkening its hollows) and an amber. A warm glint sweeps across it now and then, and the amber
    catches it. The loop rests 3.6 s on its first picture between glints.
  - **Rare:** silver and a sapphire, filigree scrolls curling out from its corners. Its inner rim breathes blue, with motes rising slowly
    round it.
  - **Epic:** dark iron and an amethyst, with the filigree. Runes carved in a groove round the band glow amethyst as they march round it,
    a wave of light running with them.
  - **Legendary:** gold and a ruby, with three small rubies at the other sides' middles, and the filigree. A ghostly gold-white flame
    licks up from the whole rim: one band of flame all round it, taller over the top, read on a circle so it has no seam, and climbing
    through two noises a whole climb apart so the loop has none either (WAR-TABLE-RANKS' way, `ranks/flame.py`).
  - **Unique:** a new frame, round, an eclipse. It is an obsidian ring with pale edges, the spectrum's corona turning behind it, and
    three sparks orbiting it on a tilted path (over the ring on the near side, behind it on the far).
- **Seven moment strips, rendered the same way, each played once:**
  - **pulse:** a ring of light swelling out from the square frames' rim.
  - **ring:** the same, round, for the Unique.
  - **burst:** a star of light and thrown sparks.
  - **crack:** glowing cracks running across the window, then a flood of light.
  - **ripple:** sand-gold rings drawing inward, as time running back.
  - **wisp:** a pale green shade rising and curling away.
  - **flare:** two crowns of gold light, one after the other.
- **The atlases.** `tools/blender-fx/relics/pack.py` packs the strips into `src/art/fx/relic/frames.webp` (352 KB),
  `moments.webp` (200 KB) and `relic.json`. They are imported by the code, so the build writes them beside game.js and the service worker
  lists them (PLAY-SIZE's `artFiles`). They play offline with nothing added to `build.mjs`.
- **The rules,** `src/relicFxRules.ts` (pure). They hold:
  - each loop's timing (`LOOP`, `loopOf`) and its still picture (`STILL`);
  - each rarity's tint (`TINT`);
  - each moment's plan (`momentPlan`: its layers, its reveal, its end);
  - the rank-up burst growing I to V (`rankLayers`);
  - the stylesheet the frames are stepped by (`relicCss`, `stripKeyframes`).
- **The API for the other builder,** `src/relicFx.ts`:
  - **`relicFrame(el, rarity, { still })`** lays the rarity's living frame over an element (a relic's picture, a socket, a
    medallion). The frame stands out by `FRAME_INSET` on every side, so its window lies over the element. A host on the page that is not
    positioned is made `position: relative`. The call returns `{ set(rarity), still(on), remove() }`. Framing a host again keeps one
    frame. Pass `still` for a long list where only the relic in focus should move.
  - **`relicMoment(kind, at, { rarity, rank, onReveal })`** plays a moment once over an element, or at `{ x, y, size }`, and returns
    `{ done, cancel }`:
    - `set`: a socket's set-flash;
    - `trigger`: a medallion's fight-trigger pulse, quick and its own size;
    - `rankUp`: the burst, larger by rank. From III on a pulse rings behind it; at V a second, larger star follows;
    - `unlock`: the crack, then a burst. `onReveal` fires as the light floods the window, the moment to swap the silhouette for the
      relic's colours;
    - `rewind`: the Hourglass's ripple;
    - `shade`: the Phylactery's wisp;
    - `decree`: the Crown's double flare and a pulse.

    Each layer is glowed in the relic's rarity colour. A Unique's pulse is the round one.

## Cost, caps, saver and reduced motion

- **No loop of its own.** The frames are page elements stepped by the stylesheet (`steps()` over a background position) at 7 to 11
  pictures a second, far under COOL-RUN's caps (60, 30 on the saver).
- **Saver.** On the battery saver, or in the automatic cool mode (`saverOn()`, kept on the page as `html.rfSaver` through
  `onSettings`), every picture is held twice as long.
- **Reduced motion.** Each frame shows its one still picture, and a moment shows its brightest picture faded in and out where it stands.
  An unlock still reveals, at once.
- **Measured** (`tools/relic-fx/shots.mjs`, `docs/samples/relic-fx/cost.json`). On a four-times-throttled CPU at 393x852 (device pixel
  ratio 2.75), over six seconds:

  | Case | Frames a second | Long tasks | Worst gap |
  | --- | --- | --- | --- |
  | Thirteen frames still | 59.8 | 0 | 33 ms |
  | All thirteen looping | 59.7 | 0 | 47 ms |
  | Looping, with a moment fired every 400 ms | 59.6 | 0 | 40 ms |

  The worst gaps are the headless runner's own; the still page has much the same. This is the headless browser's software drawing, not a
  phone's GPU, but the frames add no script work at all: their cost is a small repaint of each frame's box at each step.

## The preview and its shots

`node tools/relic-fx/shots.mjs` (`SIZES=393`, `NO_CLIPS=1` and `NO_COST=1` to narrow it) builds `tools/relic-fx/preview.ts` into
out/relic-fx. The preview has five medallions round a stand-in king's disc, a shelf of eight relics (the run relics' paintings standing in)
and a button for each moment. At 393x852, 360x780 and 412x915 it writes to `docs/samples/relic-fx/`:

- **Stills:** `frames-<w>` and `reduced-<w>`.
- **Clips of the frames' loop:** `loop-<w>`.
- **Clips of every moment:** at 393, plus Rank V at all three sizes.

The clips are stepped picture by picture: every animation is paused and moved on by hand, so a clip is the same on every run. The tool
checks:

- the windows lie over their pictures;
- no frame runs off the screen;
- nothing animates under reduced motion;
- every moment's layers are taken away when it ends.

## Stand-ins and art

- **Relic icons.** Until the 17 new relic icons land, a relic is its frame round a stand-in. The preview uses the run relics' paintings.
  The kept relics' own stand-ins are KEPT-RELICS-2's.
- **The prompts** are in `docs/notes/relic-fx-art-prompts.md` and in `docs/art-needed.md`:
  - **The 17 icons,** copied from KEPT-RELICS' prompts and asked for layerable: the object alone, with an optional `<id>-glow.png`
    layer of its glow apart.
  - **An optional painted base for the Unique's round frame.** The Blender frame stands as it is.
  - **The Reliquary's reference painting.** The Armoury's render stands in.
  - **The Relic Altar.** The heroes' altar stands in.
- **Re-rendering.** `python3 tools/blender-fx/relics/relics.py <dir> [names]` re-renders the strips (`SAMPLES=24`, about 30 s on the
  CPU). Then `python3 tools/blender-fx/relics/pack.py <dir>` packs them.

`test/relic-fx.test.ts` checks:

- the atlases match the manifest;
- the window's fit;
- the loops' rates and seams, the saver's and reduced motion's rules;
- every moment's plan;
- the rank-up's growth.
