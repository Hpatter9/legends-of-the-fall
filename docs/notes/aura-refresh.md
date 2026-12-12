# AURA-REFRESH: the buffs' auras started over

The owner: "the haste aura needs to change. i dont like that look. and it feels outdated. so any auras with that look need to change to
something more like our other auras and effects."

## What a hasted fighter wore

Two things, both looks only:

- **Wisps of smoke circling it over a pool** (ON-FIGHTER, `unitView.ts` `drawStatuses`, `onFighterRules.ts`). Five small streaks of the
  status's element (`aura-wisp-wind`, 31 x 16 px pixel strips with hard edges, from the BLENDER-FX battle clips) went round the fighter.
  For the near half of each turn they passed in front of its body, small and faint, and a pool (`aura-pool-wind`) lay at its feet.
- **Gold dust at its feet** (`fx.ts`, painted particles, `VFX.dustGold`), puffed out every other tick.

## Everything with that look

The same wisps and pools, drawn by the same code, were every buff a fighter wears:

| Status | Before (element of its wisps and pool) |
| --- | --- |
| haste | wind (pale cyan), and gold dust |
| shield (a boss's starting shield shows one all fight) | light, tinted blue |
| rally | fire |
| banner | light, tinted gold |
| frenzy (and a demon form) | blood |
| regen (a heal over time) | forest |

The slow had its counterpart of haste's dust: **ice puffs** (`VFX.puffIce`, painted particles) rising over the middle of the body. It is
counted with them.

Not that look, and left as they are: the **ailments** (burn, poison, freeze, bleed, chill, shock, stun, weak, curse, silence, fear,
blind). Each is a chip over the head, a tint on the body and small painted parts from the status atlas (STATUS-FX, `ailmentLayer.ts`),
not circling wisps. The slow keeps its chill chip and tint too; only its puffs are replaced. The before shots of all twelve are
`docs/samples/aura-refresh/before-ail-<kind>-393.webp`. `docs/notes/auras-blender.md` lists them under "Not yet started over".

## Now

Each status is a **small aura at the feet**, rendered in Blender with the class auras and packed into their atlas
(`tools/blender-fx/auras/build.py`, the `status-<status>` recipes; `src/art/fx/aura/`):

- **a ring on the ground**, smaller than a class aura's (1.08 of the fighter's height against the light aura's 1.15 and the strong one's
  1.35, `STATUS_GROUND`), so it sits inside a class aura's ring when both are on;
- **one rising piece behind the body**, wider than the body so it shows round it;
- **nothing in front of the body** (a test holds it). The wisps that crossed in front of the body are gone.

| Status | Colour | Ring | Behind the body |
| --- | --- | --- | --- |
| haste | cyan | one hoop with three beads, turning a third of a turn each loop, the fastest of all | three comet streaks of wind sweeping round the feet and up, and speed lines streaming back the way it faces (the forward lean) |
| shield | blue | two hoops round a six-sided ward | a dome of light, bright at its rim |
| rally | orange | a triangle in a hoop | low tongues of flame |
| banner | gold | a square seal with four beads | shafts of gold rising |
| frenzy | red | a jagged eight-pointed star | red mist lifting |
| regen | green | a hoop with six beads | green motes rising |
| slow | pale ice | two hoops and a dial of twelve beads, the slowest of all | frost lying low |

What is light (the sweep, the speed lines, the dome, the flames, the shafts, the mist, the motes) is added to what is behind it, as the
class auras' and the Eidolons' light is. The rings are laid over with their soft edges, so they read on pale ground and dark.

**Haste reads as speed** at a glance: its strips play the quickest (55 to 60 ms a frame, a loop in under half a second), its streaks
whirl round the feet and its speed lines stream back. The slow plays the slowest (260 to 280 ms a frame).

**With a class aura:** the status's ring is inside the class's ring and drawn over it, its rising piece over the class's. Two or three
statuses on one fighter nest, each 0.84 of the one before it (`STATUS_NEST`). There are at most three at once, as before (two on battery
saver).

## How it is drawn

`STATUS_AURAS` / `statusParts` in `src/render/auraStyles.ts` (pure) give each status's parts. `unitView.ts` draws each with the same
`AwakenAura` class as the class aura and the guard ring, in a layer behind the body (`statusLayer`). Each status's aura is made the first
time it shows on that fighter, then kept and shown or hidden. A fight makes nothing for it frame to frame.

- **Reduced motion:** only the ring, still, on its middle frame.
- **Battery saver (and the automatic cool mode):** without the extras (haste's speed lines), two statuses at most, as before; the
  loop's own frame rate is capped as every loop is.
- `fx.ts` no longer puffs gold dust at a hasted fighter or ice over a slowed one.
- The sim is untouched: the buffs' rules and timings are as they were.

## Cost

- **The atlas:** the 15 new strips (120 frames of 48 px) go into the class aura's atlas, which is handed to the graphics card while the
  heroes are placed and kept there all fight (`keepReady('aura-atlas')`). So there is **no new file, nothing new loaded by URL** (the
  service worker's list is unchanged) and no new upload mid-fight.
  `atlas.png` 226,998 → 256,714 bytes; 768 x 2688 → 768 x 3072, so 1,179,648 bytes more decoded.
  The other strips are the same renders packed again. With the new colours in the shared palette of 256, a pixel of the old strips
  moved by 17 of 255 on average (48 at most), which is not to be seen.
- **No masks, no filters,** nothing new each frame.
- **Sprites:** a fighter with haste and one other buff was a pool for each and five wisps shared between them: 7 sprites. It is now
  haste's 4 (its ring, its sweep and two speed lines) and the other's 2: 6 sprites. On battery saver it is 4 (was 5); for reduced
  motion it is the two rings.
- **Measured** (`node tools/aura-refresh/shots.mjs --perf`): a held fight at 393 x 852 with every fighter on the board (8) wearing haste
  and a second buff, against the same fight with none, the CPU slowed four times; each frame's work for 8 seconds, three pages each:

| | Fighters' updates a frame, none | with two statuses each | Drawing a frame, none | with |
| --- | --- | --- | --- | --- |
| main | 2.3 to 2.5 ms (p95 4.8 to 6.0) | 3.6 to 4.4 ms (p95 8.2 to 11.2) | 14.7 to 18.1 ms | 14.5 to 17.4 ms |
| this branch | 2.5 to 2.9 ms (p95 5.0 to 6.1) | 3.6 to 7.5 ms (p95 7.0 to 9.4) | 17.0 to 19.5 ms | 15.4 to 17.7 ms |

The 7.5 ms mean was one long frame (that page's p95 was the lowest of all). The two are the same within the machine's noise. The drawing
is in software here (no graphics card), so its numbers are only for comparing.

**The wave-delay tool** (`tools/wave-delay/delays.mjs`) was run before and after: on the real clock (`--real --cpu 4 --waves 4`, main
only, 27 minutes) and on its stepped clock with each frame's work timed (`--work --waves 3`, both). In this container it measures
nothing on either build: the battle's clock never moved (0 s of fight in every run, the same on main), so it drew no fight frames to
time. The targeted measure above stands in for it.

## Shots

`node tools/aura-refresh/shots.mjs [--sizes 393,360,412] [--tag before|after] [--strip] [--ailments] [--perf]` (after `npm run web`;
`ROOT=<a build>` photographs another: the before shots are main's build). A fight on the orcs' highlands where nobody acts and nobody
falls; the Knight in the middle of the board wears each status in turn.

`docs/samples/aura-refresh/`:

- `<before|after>-<status>-<w>.webp`: a close crop of the Knight with the status, at 393, 360 and 412;
- `<before|after>-board-<w>.webp`: the whole board, each hero with one buff and a foe slowed;
- `<before|after>-g3haste-<w>.webp`: a hasted Knight of grade 3 in its strong class aura;
- `<before|after>-strip-<status>-393.webp`: eight moments 100 ms apart (the motion);
- `before-ail-<kind>-393.webp`: the twelve ailments, which were left as they are.

## Checks run

- `npx tsc --noEmit`: clean.
- `npm run web`: builds.
- `npm test -- on-fighter awaken-auras area-auras combat-fx eidolon-smooth tex status cool`: 65 of 65 pass. `on-fighter` holds the
  new rule: every buff and the slow has a ring and a rising piece in the atlas, none in front of the body, rings smaller than a class
  aura's, each its own colour, haste the quickest and slow the slowest, saver drops the extras, reduced motion keeps only the ring,
  the unit view draws by it and the dust and puffs are gone. (Its three tests of the old wisps went with them.) `awaken-auras` now
  expects the status strips in the atlas.
- `node tools/aura-refresh/shots.mjs` at 393 x 852, 360 x 780 and 412 x 915, before (main's build) and after, with the strips and the
  ailments: no page errors.
- `node tools/aura-refresh/shots.mjs --perf` (three pages each build) and the wave-delay runs, as above.

## Left

- The ailments (above), and the rest of `auras-blender.md`'s "Not yet started over".
- The old wisp and pool clips (`aura-wisp-<el>`, `aura-pool-<el>`) are still packed in the effects atlas, unread: taking them out means
  packing that atlas again, for a few small cells.
- Not photographed: reduced motion and battery saver (their rules are tested), and a fighter with three statuses at once.
