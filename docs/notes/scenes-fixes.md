# Cinematic fixes (SCENES-002)

The owner's asks about the cinematics (`docs/notes/cinematics.md`), done on `claude/scenes-fixes`. Seen scenes are still kept in
`Meta.scenes`, and every scene id is unchanged, so a save's seen list
still matches. One optional field is new: `Meta.bossCards`.

## 1. The losing scene only on a real defeat

"The losing cinematic should only play if the team is defeated and has no hearts left." The first-loss scene (`firstLoss`, "A Matter of
Geometry") used to be queued as soon as a fight was lost, before a heart revived the party in the same fight (HEART-001).

- `lossMoments(outcome)` (`sim/sceneRules.ts`) gives the moments a fall brings: none when `fallOutcome(run)` is `'heart'`, the first-loss
  moment when it is `'end'` (no heart left).
- `main.ts` `refresh` asks it while no revive is under way, and only marks the loss as handled when the outcome is final. So a party that
  falls three times and burns two hearts sees the scene on the third fall, not the first.

## 2. Boss scenes once a save

"Boss cinematics only need to play once." Every boss scene already played once a save through `Meta.scenes`
(`dueScene`); two things still came back:

- **A boss changing form** (`form:<boss>`, 15 cut-ins) had `again: true` and played on every fight. It now plays once a save for each
  boss, like the rest. (This undoes the earlier "every time" choice in `cinematics.md`, decision 2: the owner's new word wins.) Only the
  short Last Oath (`oathcut:*`) still repeats.
- **A boss's card** (the dim, the portrait and the name on a ribbon slamming down as a boss or named elite's fight begins, `startIntro`
  in `main.ts`) was remembered only for the page's life and by run seed and stage, so it came back on every new run, every daily and
  after every reload. It now plays once a save for each boss: `cardKey(boss, elite?)` (`elite:<id>` for a named elite, else the boss's
  fighter id), `cardDue`, `markCard` and `readCards` in `sceneRules.ts`, kept in the optional `Meta.bossCards` (a save from before has
  none; junk is dropped). The boss bar still names the boss during the fight.

Scenes due only once: the daily's boss, the first elite, Mythic, the armies' last-stand scenes and the forms. The test walks every one of them.

## 3. The king is always the player

"Duchess isn't the king." The player is the king of the Last Keep. Duchess is the court goat, "Her Grace", and never the king. The scene
kit can show the king, so he stands in the scenes that talk about him.

| Where | Before | After |
| --- | --- | --- |
| The opening, "The Crown" shot | "The sovereign places the heroes. That is you." as Duchess walks in; she says "Mehh." in the same shot | The king walks in: "The king of the Last Keep places the heroes. That is you." Duchess has her own shot after it: "Duchess, the court goat: Her Grace, not the king. She disagrees." |
| The first loss | "Perhaps try the eastern flank tomorrow, majesty." said in a close shot on Duchess | The king walks in for that shot; Duchess comes on in the last, wide shot |
| Duchess in a fight | "Does she fight for the crown, or ..." | "Does she fight for your side, or ..." (the hero still answers "That is Her Grace the Duchess.") |
| A win's result line | "High praise indeed from a sovereign goat." | "High praise indeed from the court goat." |

The other words were checked (the quips, the tips, the results, the codex lore, the foes' lines): the rest call the
player the king (the heroes' "majesty") and Duchess a goat. `docs/lines/new-lines.json` was brought in step (`test/new-lines.test.ts`).

## 4. The opening's threat is the armies

The opening's threat is the armies, the game's first mode: "Every army in the land is marching on the Last Keep. Some brought packed
lunches." It ends on the first army's warlord in shadow: "The first army was on the road."

## Tests and checks

- `test/scene-fixes.test.ts`: the loss moments by outcome; every boss scene due once and still seen after a reload; the boss
  card once for each boss, kept and read back; no king line in a shot on the goat and nothing calling her a sovereign, and the opening's
  "That is you" shot on the king; the opening's threat the armies.
- `test/cinematics.test.ts`: the forms are once-a-save cut-ins; the opening casts the king and the warlord.
- `tools/cinematics/fixes.mjs` walks the checks in the real page at 393x852 (screenshots `docs/samples/scenes-fixes-*.png`).

Checks run: `npm run typecheck`; `npm test -- scene cinematic new-lines quips heart hero-shards achievements meta codex content save unlock
modes` (182 passed, none failed); `npm run web`; `node tools/cinematics/fixes.mjs` (all its checks passed, no page errors). Not run: the full
suite, and the 360x780 and 412x915 sizes.

