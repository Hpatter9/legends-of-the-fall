# The voice of the game

The owner's ask (December 2026): the game's words are all over the place. Rewrite the dialogue so that it makes sense and fits the feel of the
game, and **remove the humour**. This guide replaces every earlier ask for jokes (`docs/notes/humour.md`, `docs/notes/new-lines.md`).

## The feel

A dark gothic legend. Autumn is ending, armies march on the last keep, and a handful of people hold the wall. The touchstone is the shadow plays:

> The graves were opened. From the inside.
> Drums. Smoke on the horizon.
> The grass lies flat. It points at the keep.

Short. Plain. Concrete. Something seen or heard, then what it means. Grave, never pompous; hope is allowed, warmth is allowed, jokes are not.

## The rules

1. **No jokes.** No puns, wisecracks, irony at the hero's expense, comic complaints, bathos (a grand line let down by a small one), funny lists,
   comic brackets or winks at the player. If the only point of a line was the joke, write what that person would truly say in that moment.
2. **Nothing silly in the world.** Out: biscuits, tea, turnips, soup as a gag, trousers, paperwork, permits, forms, protests filed, queues,
   promotions, holidays, wages as a gag, bad knees and backs as gags, insulted cooks.
3. **It must make sense on its own.** A player who reads this one line, with no other, knows who speaks, what has happened and what they feel. No line
   that refers to something the player has never been shown.
4. **It must fit its moment.** *Hired*: why they came. *Placed*: readiness. *Won*: what it cost or what it bought. *Lost*: grief, anger or resolve.
   *Level up*: strength earned. *Ultimate*: a short cry. *Revived*: back from the dark. *Low health*: holding on.
5. **One voice for each person.** Use the hero's story, class and people (`src/sim/codexLore.ts`). Two heroes should never be able to swap lines.
   - Knights and guards: duty, plain speech, few words. Holy: calm, certain, tender. Undead and vampires: cold, patient, remembering.
   - Beasts: short, bodily, the pack and the hunt. Machines: CAPITALS, flat statements, no comedy in them. Ninja and samurai: restraint.
   - Mages: precise, awed by what they handle. Outlaws: hard, wary, loyal in the end. Peasants: tired, brave, thinking of home.
   - Rulers: they carry the keep. Never whimsical, never petty.
6. **Foes are a threat.** A foe's line is a threat, a creed or an oath. Never a grumble about its job.
7. **Duchess** is the keep's goat: a real animal, steady and brave, and loved for it. She only bleats ("Mehh."). No translations in brackets, no
   opinions, no vanity. Others speak of her with affection.
8. **Results and recaps** speak like a chronicle: "The wall held. Count the living." After a loss: honest, never mocking the player.
9. **Tips, tutorials, buttons and rules text**: clear and short, no asides. Their facts are already checked: do not change what they say, only how.
10. **Plain words.** British spelling, no "thee" and "thou", no modern words, no fantasy filler ("by the ancient ones"). No em dashes, no
    exclamation mark unless someone is shouting. Avoid the easy grand words (destiny, eternal, darkness itself): name a thing instead.
11. **No sameness.** Do not lean on one trick (the two-beat "X. Y." line is good; forty in a row are not). Read each hero's lines together, aloud.

## What must not change

Rules, numbers, goals, rewards, ids, unlocks, names of heroes, armies, spells and quests' order. A quest whose whole tale was a joke keeps its goal, giver
and reward and gets a serious tale (and title) that explains that goal. A hero's own he, she or it stays right (`test/fix-words-heroes.test.ts`).
Every length limit stays. No text may name a thing that is gone from the game.

## Before and after

| Moment | Was | Is |
|---|---|---|
| Knight, hired | Forty winters at the gate, and not once offered a folding chair. | Forty winters I have kept this gate. I will keep it one more. |
| Knight, lost | I am lying down for tactical reasons. Do not fuss. | The gate stands open. That is my shame, not yours. |
| Knight, ultimate | NONE SHALL PASS! Unless you have a valid permit! | NONE SHALL PASS! |
| A defeat | Duchess has witnessed more competent tactical displays from a herd of drunken sheep. | The field is theirs tonight. The keep still stands. |
| A victory | The enemy baggage train has been impounded for tea and biscuits. | Their banners burn on the ridge. Let the next army see the smoke. |
| A foe | I asked for a promotion to heavy brute. They gave me a taller plank and less soup. | We were promised your walls. We will have them. |
| The Border Survey | The map was drawn by a surveyor who has since been lost, along with most of the border. | The old border is ash. I mean to draw it again, one stone at a time. |
