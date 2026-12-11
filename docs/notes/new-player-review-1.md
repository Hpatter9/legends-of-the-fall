# NEW-PLAYER-REVIEW, part 1 of 3: the first hour

A brand-new save on 0.742.0 (main `fad602cfa`), played at 393x852 the way a new player plays. Every input was a real tap or a finger
drag on what the screen showed; nothing was set or skipped through the game's hooks. The only help was the game's own speed button,
used in fights. I chose the Ash Empress (Fire) and the Holy band (Karim, Soraya, Selam).

The shots are in `docs/samples/new-player-1/`, numbered in the order they happened (`NN-<what>.webp`). Below, a shot is named by its
number, so **#27** means `27-card-red-sky.webp`.

**How it was played.** `node tools/new-player/play.mjs` (after `npm run web`) plays the save by touch and photographs each new card,
coach mark, wave and result once. It does what a new player does:

- It answers every card with its first choice and does what each coach mark asks.
- It hires while the gold lasts, merges pairs on their rising star, and sets each spare hero on a free tile next to the party.
- It casts a king's spell from the fan every few seconds and taps a ready ultimate.

The only time it reads the game's state is to find where a lit tile, or the next army's camp, is drawn on the screen. Nothing is
changed through the hooks.

Four things to know about the method:

- Hires are random, so the exact order of the coach marks differs from save to save. I walked the opening five times and saw the
  same cards each time, in slightly different orders.
- The run in these shots is the last full walk. Two earlier walks lost the first run (at wave 12 and at the wave 8 boss), with the
  party stuck at one or two heroes.
- The walk paused once after run 1 and was resumed from the same save, so a few screens from the end of run 1 are missing. The
  victory recap is one of them: the shot that should be it, #46, shows the "Unlocked" card that came straight after it.
- The test browser draws with a software renderer. The "Your phone is working hard: running cooler" toast (#15) is almost certainly
  caused by that, not by a real phone.

## The diary

### The very first screen (#1, #2)

The game opens straight on "Choose your king". I am asked to pick a ruler before I know what the game is: no title moment, no line
of story, no hint that this is an auto-battler. The card itself is handsome:

- three painted rulers, each with a school, a "Decree" and two spells;
- "Every king is as strong as any other" is reassuring.

Behind the card, though, the backdrop is a pixel-art gate, which clashes with the painted card in front of it.

| # | Finding | Kind | Sev |
| --- | --- | --- | --- |
| 1 | Expected a title or one line of what the game is and why I am choosing a king. Got the king pick first, cold. | PACING | 2 |
| 1 | "Decree", "Steel", "Shield Bash", "school" are used before anything explains them. "Decree: Stand Fast, once a fight" means nothing yet. | CONFUSING | 2 |
| 1 | The heading says "Choose your king", but two of the three are queens (Ash Empress, Sun Viper). | CONFUSING | 1 |
| 1 | The pixel-art gate behind a painted ornate card: two styles on one screen. | ART | 2 |
| 2 | The button that was "Choose a king" turns gold and reads "Rule as the Ash Empress": clear. | GOOD | 1 |

### The starter pick (#3, #4)

"Who answers your call?" offers three bands of three heroes. The writing is good ("Faith under arms..."). But:

| # | Finding | Kind | Sev |
| --- | --- | --- | --- |
| 3 | The heading says "Three bands", the button says "Choose a pack" then "Start with this pack". Band or pack? | CONFUSING | 1 |
| 3 | Each band's chips (SHIELD, FIRE, PRAYER, then a green HOLY) are never explained. Why is one green? (It is the trait.) | CONFUSING | 2 |
| 3 | The heroes are tiny pixel sprites in small boxes, under painted portraits of kings. They look like stand-ins next to the king card. | ART | 2 |
| 3 | The roles read FRONT-LINER, CASTER, SUPPORT, STRIKER, SHOOTER. A minute later the army is "Weak to Guardian and Marksman" (#5). Those are different words, and nothing links Paladin to Guardian. | CONFUSING | 3 |

### The first run's opening (#5 to #20)

I am dropped onto a battlefield with ten hearts, 65 gold and "no heroes yet: hire two". There is no story beat and no sight of the
keep: the fight just begins.

The coach marks come in this order:

1. Hire a hero (#5)
2. Set them on the field (#6)
3. One more (#7)
4. Front and back (#8), or, when the second hire is the same hero, Merge a pair (#18)
5. To battle (#9)
6. Your king's magic (#11)
7. Spells by your hand (#12)
8. Your king's Decree (#13)
9. Your heroes' skills (#14)
10. Ten lives (#16)
11. Spend the spoils (#17)
12. Merge a pair (#18)
13. Traits (#19)
14. Again (#20)
15. The road ahead (#22)
16. the Royal Counsel tip on runes (#23)
17. A lone copy (#28)
18. the Talent points card (#33)

That is eighteen cards and marks in the first five waves, four of them inside the first fifteen seconds of the first fight.

| # | Finding | Kind | Sev |
| --- | --- | --- | --- |
| 5 | Ten hearts in the top bar with no word on what they are until "Ten lives" after the first wave. | CONFUSING | 2 |
| 5 | The battlefield is shown with a big empty brown void top-left, the lit tiles off to one side, and the "vs Orc Warband" row half under the coach card. | ART | 2 |
| 5–9 | On every mark the red "Skip tutorial" button is the brightest thing on the card, while "Next" is a dark, disabled slab. It reads as "this button is broken; skip is the way on". | CONFUSING | 2 |
| 7, 18 | The tutorial hires twice from a pool of three, so the second hire is often the same hero. When it is, the step is "Merge a pair", and the first wave is fought by **one** hero. In one walk that one hero fell in wave 1: "The whole party fell · 1 life spent, 9 left" twenty seconds into the game. | PACING | 3 |
| 9 | "+97 HP, +5 ATK, +5 pool" floats over a merged hero. "pool" is never explained. A "Grade 2" plate appears too, and grade is not explained until "A lone copy" in wave 4. | CONFUSING | 2 |
| 10 | When the fight starts the camera pulls far back: my one or two heroes are a few pixels tall. | ART | 2 |
| 11–14 | Four coach cards stack in the first 15 s of the first fight (magic, spells by hand, Decree, skills), each pausing the fight. | PACING | 3 |
| 12 | "Auto fires the heroes' ultimates, never a spell": no Auto button is visible in the fight, and ultimates have not been mentioned yet. "A Free spell" is jargon. | CONFUSING | 2 |
| 13, 27 | The Decree is explained twice: a short coach mark (#13), then a long five-paragraph "Your Decree is ready · Red Sky" card (#27) that pauses the fight again in wave 3. | PACING | 2 |
| 11, 15 | The spell fan itself is lovely: three medallions burst out, "Free" and "3" mana costs, a greyed crown for the Decree. Casting Ember and Hearthfire felt good. | GOOD | 1 |
| 16 | "Ten lives" is clear and well placed (after the first wave). | GOOD | 1 |
| 19 | "Traits" says the first chip marks with ▲ a hero this army is weak to. Fine, but the army's weakness is in class words (Guardian, Marksman) that no hero card shows. | CONFUSING | 2 |

### Deploying between waves (#17, #24, #25, #28 to #45)

| # | Finding | Kind | Sev |
| --- | --- | --- | --- |
| 17, 24, 30 | **The economy keeps the party tiny.** Hires cost 30, 35, 40 and climb by 5 each time, to 110 by the last wave. A won wave pays a few dozen gold (I had 41 to 48 to spend at waves 2 and 3). Because the pool is only three heroes, half the hires are copies that merge rather than add a body. In this walk the party was 3 of 5 from wave 3 to the end. In the two earlier walks it was 1 or 2 of 5 for most of the run. "1 of 5 placed" at wave 6 is not a choice a player makes: it is the game's arithmetic. | PACING | 3 |
| 25, 40 | Spare copies sit on the bench with an "On field" label because their twin is on the board. I read "On field" as "this one is placed" and could not work out why the count said 3 of 5 with four "On field" cards (#40). | CONFUSING | 2 |
| 23 | Runes: from wave 2, coloured flames float over the bench bar with no word on what they are. A Royal Counsel tip (#23) explains them at wave 3 ("drag it onto a hero to set it"), under an achievement toast. I never learned what a rune does, and by wave 15 six of them were still floating, never used (#44). | CONFUSING | 2 |
| 28 | "A lone copy" says to drag a copy "to Recycle for gold". There is no Recycle on the screen. | NO HOME | 2 |
| 33 | "Talent points: tap the hero on the Hero Field and spend them on its Progression page." This pauses wave 6 to tell me about a page I cannot reach until the run is over, and which has a name I have never seen. | NO HOME | 2 |
| 35 | The wave 8 boss arrives in a letterboxed walk-in. Speech bubbles ("Inquisitor: I have a signed warrant for every monster on this board") are charming, but they sit on top of the army row and the bench. | GOOD / ART | 1 |
| 40, 44 | Hero-rise plates ("Karim Level 5 +60 HP, +3 ATK") pop over the board between waves: a nice touch of progress. | GOOD | 1 |
| all | No Boon was offered in the whole 15-wave run, and no relic dropped. The Achievements page (#49) already lists "Boon Hoarder: collect five Boons in one run". (Run events are off, and Boons come from them and from elite waves. I met no elite.) | NO HOME | 2 |
| all | No ultimate was ever ready: every hero's ultimate unlocks at level 30 ("Ult at Lv 30"). The ultimate ring, the ULT tap and "Auto fires the heroes' ultimates" are all shown to a player who will not see one for hours. | CONFUSING | 2 |

### The end of run 1 (#45, #46)

The party beat the Orc Warlord at wave 15 and the game unlocked the Undead Legion (#46: a clear "Unlocked" card, "Where: On the
Battle tab: Armies"). That was satisfying. The victory screen before it is not in the shots (see the method).

In the earlier walks that lost, the Defeat recap was good:

- waves cleared, time, gold spent, lives spent;
- "How to come back stronger", with buttons (Talents, Party);
- the company with each hero's XP bar.

Two lines on it were confusing:

- "Inquisitor has 2 talent points unspent. Points in the pocket stop no axes." It is not clear where to spend them from there.
- "Nobody stood at the front" when the game had only given me a cleric and an inquisitor.

### Cards after the run and the first return to camp (#47 to #63)

The camp opens on the Battle Overlook. Its tour runs in this order:

1. Achievements (#47 to #49), a page with "Claim all · +55 crowns, +10 stones";
2. Your heroes (#50), then the Hero Field card (#51), and a Royal Counsel tip about chests on a cart (#52);
3. Summoning (#53, #54), then the Sanctum (#55);
4. a summon (#56 to #58);
5. the War Room (#59), Weaknesses (#60) and the war table (#61, #62);
6. the Daily (#63).

| # | Finding | Kind | Sev |
| --- | --- | --- | --- |
| 47 | After a win, the Overlook immediately shows "THE ENEMY BELOW · Undead Legion", "Next army · Lv 8". My heroes are level 5 to 8 (party average 5). The camp's main button leads straight to a fight I cannot win (see run 2). | PACING | 3 |
| 48, 49 | The achievement icons are blank grey medals until claimed. "Yokai Only" names a trait I have never met. | ART / CONFUSING | 1 |
| 52 | "Chests from army stars wait on the cart. Tap one to open it." This shows on the Hero Field, where there is no cart. | NO HOME | 2 |
| 54, 58 | "Each stone gives a shard of one hero; enough shards and a new hero joins." My one stone gave a whole new hero (Aisling) at once. Lovely, but not what the card said. | CONFUSING | 1 |
| 56–58 | The summon reveal is a full painting with the hero's tiny pixel sprite standing on a crude grey pixel ring in front of it. | ART | 2 |
| 55 | The Sanctum has "Shop", "Odds" and "Pacts". Pacts is never explained. | CONFUSING | 1 |
| 61, 62 | The war table is beautiful. It opens on the Undead Legion's camp; the beaten Orc camp is off-screen. A huge brass "?" in the foreground covers a third of the table. | GOOD / ART | 1 |
| 63, 72 | The Daily is explained twice: on the camp (#63) and again as a card inside run 2's first fight (#72), where it has nothing to do with the fight. | PACING | 2 |

### The second run (#64 to #77)

Following the nudge, I opened the Undead Legion (#64): "Party Strength 4,456 · Overmatched", Weak to Warden and Support, Resists
Assassin and Marksman. "Prepare Battle" leads to the War Council.

| # | Finding | Kind | Sev |
| --- | --- | --- | --- |
| 64 | The army page says "Overmatched" twice (and "Suggested challenge · Normal · Overmatched") but still offers Prepare Battle as the big gold button. Nothing tells me to go back and farm the Orcs first. | PACING | 2 |
| 65 | A "Relics" card on the War Council explains three relic sockets. They are already filled, and I have never seen a relic. | CONFUSING | 1 |
| 66 | Auto-pick picks three heroes and leaves "March to battle" shut: "1 more hero needed". It seems to skip Aisling because the Undead resist her (▼), but then the party is short and I have to add her by hand (#67). Auto-pick should either fill the party or say why it will not. | BROKEN | 2 |
| 68, 70 | **The War Council party is not the party.** I picked four heroes ("4 of 4 ready", Party Power 5,280), marched, and the run began with "no heroes yet: hire two" and 65 gold. The council's four are only the pool I hire from. Nothing on the council says so. | CONFUSING | 3 |
| 69 | A "Before the wave · Trait perks" card shows on the war table, before I have marched. | CONFUSING | 1 |
| 71, 72 | "Pause the fight" (1 of 2) and "The daily battle" (2 of 2) cards stop wave 1 of run 2. | PACING | 2 |
| 73–76 | With two heroes (Aisling Lv 1, whom the army resists, and Soraya Lv 8), wave 1 of the Undead Legion took all ten lives in 51 seconds: "Wave 1 of 15 lost · 10 lives spent · 0 left". The heroes revived and fell in a loop. | PACING | 3 |
| 76 | The recap's advice is right ("Train your heroes: the Undead Legion is meant for level 8, and your party averages level 5"; "Farm the Orc Warband (level 1) for XP and crowns, then come back with a grudge"), but it comes only after the loss. It mentions "1 unopened chest is on the cart". | GOOD / NO HOME | 2 |
| 77 | Back at camp, the Overlook still points at the Undead Legion ("stopped you at wave 1/15 · go again"). | PACING | 2 |

## Words used before they are explained

These appear on screen before anything explains them:

- **Decree** (#1), **school** (#1), **Steel/Fire/Sun** (#1)
- **band vs pack** (#3)
- the trait chips **Holy/Frontier/Knightly** (#3)
- **Guardian / Marksman / Warden / Support / Assassin**: the army-weakness classes, which never match the roles on hero cards (#5, #64)
- **pool** (#9)
- **grade** (#9, explained at #28)
- **Free** spell (#12)
- **Auto** (#12)
- **ultimate / ULT** (#12, level 30)
- **runes** (floating from wave 2, tip at #23)
- **Recycle** (#28, not on screen)
- **Hero Field / Progression page** (#33)
- **talent points** (#33)
- **pool / Lv / AC / To hit / Blows** in the hero's stat panel
- **the cart** (#52, #76)
- **Pacts** (#55)
- **Yokai** (#49)
- **Boons** (#49)
- **Duchess**: the goat and her "Mehh!" bubbles (#73, recap), never introduced.

## Cards that point at things a new player cannot have

None of the cards I met names the Nemesis War, run events or gear directly. Four come close:

- **"Boon Hoarder"** (#49) asks for five Boons in one run, but no Boon was offered in a 15-wave run with run events off.
- **The ultimate tutorial** ("Auto fires the heroes' ultimates", #12) and the ULT ring on every row describe ultimates that unlock
  at hero level 30.
- **"Chests on the cart"** (#52, #76) names a cart that is not on the screen where the card shows.
- **The Talent points card** (#33) sends me to a page I cannot reach mid-run.

## The ten changes that would most improve the first hour

1. **Let the first run's party grow.** Make the first few hires distinct heroes, not copies; hold the hire cost flat (or slower)
   for the first army; or start the first run with two heroes already on the field. A wave 1 fought by one hero, and a run spent at
   1–2 of 5, is the biggest problem I met.
2. **Say what the War Council's pick is.** Either the council's heroes start on the field, or the council says "these are the heroes
   you will hire from" and shows the starting gold.
3. **Do not point a new player at an army they cannot beat.** After a win, the Overlook and the army page should suggest replaying
   the beaten army (or show the level gap in red) when the party is well under the next army's level. "Overmatched" should change the
   main button.
4. **Spread the coach marks out.** No more than one card per fight in the first three waves. Fold the Decree's long card (#27) into
   its coach mark, and move "Talent points", "The daily battle" and "Pause the fight" out of fights, to the camp where they can be
   acted on.
5. **One vocabulary for classes.** Show the army-weakness class (Guardian, Marksman, Warden...) on every hero card and starter
   tile, or name the weaknesses by the roles already shown.
6. **Fix "Skip tutorial" vs "Next".** Make the shut "Next" read as waiting ("Do it to go on"), and make Skip quieter than the step,
   not louder.
7. **Explain runes when the first one drops** (wave 2), with one sentence on what a rune does, and keep the Recycle zone on screen
   whenever a card mentions it.
8. **Hide what a new player cannot use yet.** Hide the ULT ring and the ultimate text until a hero nears level 30, and hide
   "Boon Hoarder" while Boons cannot be won. Put the "chests on the cart" tip where the cart is.
9. **Give the opening a beat.** One title or story card before "Choose your king", saying what the game is (a besieged keep, five
   heroes, a king's magic), and let the camera start close on the party in the first fight.
10. **Match the art.** The starter band's tiny sprites, the summon reveal's pixel sprite on a grey pixel ring, the pixel gate behind
    the king pick, and the blank achievement medals sit beside painted art. These are the first screens a player sees.

## What was good

- The spell fan, and casting by hand.
- The ten lives card.
- The boss walk-in with its speech bubbles.
- The hero-rise plates.
- The Undead Legion's unlock card.
- The war table.
- The Hero Field's crowd of statues.
- The summon's painted reveal.
- The recap's "How to come back stronger".

The game looks rich and the systems are there. The first hour mostly needs fewer cards at once, and a party that can grow.
