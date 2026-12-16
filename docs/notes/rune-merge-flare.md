# A merged rune flares (RUNE-MERGE-FLARE)

The owner: "when two runes merge, the new rune flares up to show it happened, then settles back to normal". This adds that to the runes'
row over the board ([rune-float-2.md](rune-float-2.md)).

## The flare

The rule is `flareOf` in `runeFloatRules.ts`; `runeFloat.ts` draws it.

1. **The burst, about 0.4 s** (`FLARE_PEAK_MS`). The new rune grows quickly to its peak, about a third bigger, and holds there. Its flame
   burns brighter: the glow rises to nearly twice its usual.
   - A burst of the rune's own colour round it, white at its heart.
   - A ring of light rolling outward and fading.
   - Six sparks thrown out and fading.
2. **The ease back, about 0.6 s** (to `FLARE_MS`, 1 s in all), to its usual float, turn and flicker.

A higher level flares a touch bigger: 0.04 more of its size for each level over the first.

- **Every merge flares:** a drag onto a match, and Auto merge.
- **The sound:** the merge's own cue (`runeMerge`) plays, and a short `sparkle` chime 0.11 s after it.
- **Reduced motion:** one brief brighten of the flame (0.3 s), with no growth, no ring and no sparks.

## Drawing it

- **The rune itself:** its stones and flame are drawn bigger and brighter by the row's own draw.
- **The rest:** the burst's glow, the ring and the sparks are drawn on the canvas the drips already use. That canvas now reaches 44 px over
  the row, so the ring is not cut off at its top.
- **What it costs:** nothing new on the page, and nothing at all once the rune has settled. Outside a merge's one second the row draws
  exactly as before, apart from one check per rune.
- The merge's old "evolve" flash on the rune's element is gone. The flare takes its place, and it no longer moves the rune's element.

## Checks

- `npm run typecheck`, `npm run web`.
- `npm test -- rune-float`: 38 pass. The three new tests hold:
  - the burst bigger and brighter through about 0.4 s, the ring growing, the sparks flying out, settled by 1 s;
  - a higher level a touch bigger;
  - reduced motion.
- `node tools/rune-float/shots.mjs` at 393, 360 and 412, and with reduced motion (`REDUCED=1 TAG=still-`). It now also checks the merged
  rune flares, and photographs it as `merge-flare`.
  - This container's browser draws only every 0.1 s or so, and its photographs can take seconds. So for that one photograph the tool holds
    the flare at a moment of it: 0.22 s in, near its peak, or 0.1 s in with reduced motion, its brief brighten.
  - The photographs are in [docs/samples/rune-merge-flare/](../samples/rune-merge-flare/): `merge-held`, `merge-flare` and `merge-done`
    at each size, and `still-*` for reduced motion.
- `node tools/rune-float/clip.mjs`: the owner's clip, its merge beat now "Onto a match: snap, preview, then it flares". The clip runs on its
  own clock, so the flare plays out frame by frame at its true speed.
