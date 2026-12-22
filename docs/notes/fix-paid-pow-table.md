# FIX-PAID 2: what each talent's skill power really gives

Measured for the owner; nothing was changed. A talent's `pow` is **added** to the strength a skill is cast at, not multiplied. A skill cast at
strength 0.05 with a talent of 0.40 is cast at 0.45: nine times as hard, 800% more. The same 0.40 on a skill of strength 1 is 40% more.

- 115 such talents, on 57 of the 70 heroes. The other 13 have none.
- **The words on the talents are true**: since FIX-RULES each is built from the code and says the real share for the skill it names, "(at skill
  level 1)". The table is about the size of the gift, not a false promise.
- The share falls as the skill is levelled, because the skill's own strength grows and the talent's does not. The words do not say by how much.
- The same talent also lifts the hero's other skills, each by its own share (last column), which no line says.
- The ultimates' talents (`ultPow`) are multiplied, so their "+25%" is 25% for everyone; they are not in the table.
- An Arcana rune was added the same way until FIX-PAID 2 (5% to 357% by hero for its "+15%"); it is a true 15% now.

Made by `node tools/fix-paid/pow.mjs`, furthest from the talent's own number first.

| Hero | Talent | Its number | The skill it names | Really gives (level 1) | At level 5 | The hero's other skills (level 1) |
| --- | --- | --- | --- | --- | --- | --- |
| Nenet | 2b | 40% | Rift Pounce | 800% | 615% | 61% to 124% |
| Nenet | 4a | 40% | Rift Pounce | 800% | 615% | 61% to 124% |
| Aisling | 2b | 40% | Falcon Stoop | 800% | 615% | 201% to 800% |
| Aisling | 4a | 40% | Falcon Stoop | 800% | 615% | 201% to 800% |
| Aisling | 7b | 45% | Falcon Stoop | 900% | 692% | 226% to 900% |
| Siku | 2b | 40% | Barbed Harpoon | 800% | 615% | 54% to 147% |
| Siku | 4a | 40% | Barbed Harpoon | 800% | 615% | 54% to 147% |
| Siku | 7b | 45% | Barbed Harpoon | 900% | 692% | 60% to 165% |
| Zahara | 2b | 40% | Whirling Veils | 800% | 615% | 48% to 268% |
| Nakoa | 2b | 40% | Breaker Rush | 800% | 615% | 85% to 111% |
| Gabriela | 2b | 40% | Halo Dive | 800% | 615% | 45% to 52% |
| Gabriela | 4a | 40% | Halo Dive | 800% | 615% | 45% to 52% |
| Adaeze | 5a | 25% | Slow | 463% | 356% | 12% to 287% |
| Adaeze | 7b | 35% | Slow | 648% | 499% | 17% to 402% |
| Skerry | 2b | 40% | Grasping Tentacles | 513% | 394% | 36% to 57% |
| Luana | 5a | 25% | Mirror Image | 260% | 200% | 7% to 342% |
| Luana | 7b | 35% | Mirror Image | 365% | 280% | 9% to 479% |
| Rhys | 2b | 50% | Healing Mist | 472% | 363% | 7% to 40% |
| Rhys | 4a | 40% | Healing Mist | 377% | 290% | 6% to 32% |
| Rhys | 7a | 40% | Healing Mist | 377% | 290% | 6% to 32% |
| Minjun | 2a | 40% | Thunder Step | 374% | 288% | 10% to 191% |
| Minjun | 4a | 40% | Thunder Step | 374% | 288% | 10% to 191% |
| Tariq | 2a | 50% | Boarding Swing | 420% | 304% | 106% to 262% |
| Tariq | 4a | 40% | Boarding Swing | 336% | 244% | 85% to 209% |
| Tariq | 7a | 40% | Boarding Swing | 336% | 244% | 85% to 209% |
| Inti | 7b | 30% | Snare | 217% | 167% | 29% to 577% |
| Vladislav | 2b | 40% | Crimson Lunge | 290% | 223% | 51% to 74% |
| Vladislav | 4a | 40% | Crimson Lunge | 290% | 223% | 51% to 74% |
| Bataar | 2b | 35% | Charge | 250% | 192% | 20% to 51% |
| Bataar | 4a | 40% | Charge | 286% | 220% | 23% to 58% |
| Itzel | 2b | 40% | Summon Beast | 211% | 173% | 14% to 345% |
| Itzel | 4a | 40% | Summon Beast | 211% | 173% | 14% to 345% |
| Soren | 2b | 40% | Concussion Mortar | 169% | 130% | 77% to 175% |
| Soren | 7b | 45% | Concussion Mortar | 191% | 147% | 86% to 197% |
| Corvus | 5a | 25% | Censer Swing | 93% | 71% | 55% to 56% |
| Corvus | 7b | 50% | Censer Swing | 185% | 142% | 110% to 112% |
| Ayame | 2b | 40% | Sneak Attack | 140% | 102% | 65% to 169% |
| Ravi | 5a | 25% | Fireball | 79% | 61% | 5% to 7% |
| Ravi | 7b | 35% | Fireball | 110% | 85% | 7% to 10% |
| Kurogane | 2a | 40% | Swoop | 111% | 85% | 24% to 40% |
| Kurogane | 4a | 40% | Swoop | 111% | 85% | 24% to 40% |
| Maeve | 7b | 30% | Piercing Shot | 82% | 63% | 12% to 34% |
| Maeve | 2b | 40% | Piercing Shot | 109% | 84% | 16% to 45% |
| Tenzin | 2b | 40% | Tectonic Shove | 15% | 11% | 47% to 70% |
| Tenzin | 4a | 40% | Tectonic Shove | 15% | 11% | 47% to 70% |
| Tenzin | 5a | 25% | Tectonic Shove | 9% | 7% | 29% to 44% |
| Tenzin | 7b | 50% | Tectonic Shove | 18% | 14% | 59% to 87% |
| Carmilla | 5a | 25% | Sanguine Lash | 66% | 51% | 80% to 92% |
| Carmilla | 7b | 50% | Sanguine Lash | 132% | 101% | 160% to 185% |
| Bastion | 7b | 30% | Bombard | 79% | 61% | 5% to 28% |
| Carmilla | 2b | 40% | Sanguine Lash | 105% | 81% | 128% to 148% |
| Kenji | 2b | 35% | Iaido | 87% | 67% | 12% to 13% |
| Kenji | 4a | 40% | Iaido | 100% | 77% | 14% to 15% |
| Kazan | 2b | 20% | Gust of Wind | 46% | 36% | 6% to 8% |
| Kazan | 4a | 40% | Gust of Wind | 93% | 71% | 11% to 15% |
| Eirik | 2a | 40% | Whirlwind | 86% | 66% | 21% to 412% |
| Eirik | 4a | 40% | Whirlwind | 86% | 66% | 21% to 412% |
| Vesper | 2b | 40% | Reap | 86% | 66% | 25% to 412% |
| Tiago | 2b | 40% | Grappling Hook | 82% | 63% | 22% to 40% |
| Tiago | 4a | 40% | Grappling Hook | 82% | 63% | 22% to 40% |
| Tiziri | 2b | 40% | Dragon Breath | 82% | 63% | 23% to 58% |
| Karim | 2b | 45% | Divine Smite | 90% | 69% | 21% to 143% |
| Karim | 4a | 40% | Divine Smite | 80% | 62% | 19% to 127% |
| Rook-7 | 2b | 35% | Rapid Shot | 70% | 54% | 28% to 280% |
| Rook-7 | 7b | 30% | Rapid Shot | 60% | 46% | 24% to 240% |
| Raiden | 2b | 40% | Thunder Beat | 77% | 59% | 34% to 72% |
| Harrow | 2b | 40% | Cannonade | 75% | 58% | 26% to 55% |
| Harrow | 4a | 40% | Cannonade | 75% | 58% | 26% to 55% |
| Xanthe | 5a | 25% | Petrifying Gaze | 45% | 35% | 8% to 10% |
| Xanthe | 7b | 35% | Petrifying Gaze | 64% | 49% | 11% to 15% |
| Zofia | 5a | 25% | Eldritch Blast | 45% | 35% | 8% to 284% |
| Zofia | 7b | 35% | Eldritch Blast | 63% | 49% | 12% to 398% |
| Klara | 7b | 45% | Silver Stake | 80% | 61% | 113% to 600% |
| Klara | 2b | 40% | Silver Stake | 71% | 54% | 100% to 533% |
| Klara | 4a | 40% | Silver Stake | 71% | 54% | 100% to 533% |
| Kohaku | 5a | 25% | Charm Monster | 43% | 33% | 17% to 481% |
| Kohaku | 7b | 35% | Charm Monster | 60% | 46% | 23% to 673% |
| Kian | 2a | 40% | Ambush | 67% | 49% | 39% to 58% |
| Sorin | 2b | 40% | Dusk Dive | 25% | 19% | 55% to 74% |
| Sorin | 4a | 40% | Dusk Dive | 25% | 19% | 55% to 74% |
| Aram | 2b | 40% | Cleave | 63% | 49% | 17% to 29% |
| Aram | 4a | 40% | Cleave | 63% | 49% | 17% to 29% |
| Vuk | 4a | 40% | Pounce | 62% | 45% | 43% to 45% |
| Vuk | 2a | 30% | Pounce | 46% | 33% | 32% to 34% |
| Malia | 2b | 35% | Chain Lightning | 48% | 37% | 14% to 372% |
| Malia | 5a | 25% | Chain Lightning | 34% | 26% | 10% to 266% |
| Malia | 7b | 35% | Chain Lightning | 48% | 37% | 14% to 372% |
| Natsu | 7b | 30% | Volley | 39% | 26% | 40% to 411% |
| Linnea | 2a | 50% | Cure Wounds | 63% | 49% | 9% to 820% |
| Linnea | 7a | 40% | Cure Wounds | 51% | 39% | 8% to 656% |
| Seydou | 2b | 40% | Magic Missile | 50% | 38% | 22% to 42% |
| Seydou | 5a | 25% | Magic Missile | 31% | 24% | 14% to 26% |
| Seydou | 7b | 35% | Magic Missile | 43% | 33% | 19% to 36% |
| Cyra | 2b | 40% | Gravity Well | 48% | 37% | 37% to 41% |
| Cyra | 4a | 40% | Gravity Well | 48% | 37% | 37% to 41% |
| Cyra | 5a | 25% | Gravity Well | 30% | 23% | 23% to 26% |
| Cyra | 7b | 50% | Gravity Well | 61% | 47% | 46% to 52% |
| Selam | 2b | 50% | Prayer of Healing | 60% | 46% | 9% to 18% |
| Selam | 7a | 40% | Prayer of Healing | 48% | 37% | 7% to 14% |
| Soraya | 2b | 40% | Chains of Judgement | 45% | 34% | 24% to 94% |
| Soraya | 5a | 25% | Chains of Judgement | 28% | 21% | 15% to 59% |
| Soraya | 7b | 50% | Chains of Judgement | 56% | 43% | 30% to 118% |
| Edmund | 2b | 30% | Judgement | 32% | 25% | 8% to 35% |
| Isla | 2a | 40% | Conjure Treant | 42% | 33% | 9% to 606% |
| Isla | 7a | 40% | Conjure Treant | 42% | 33% | 9% to 606% |
| Astrax | 2a | 30% | Starbreath | 30% | 22% | 30% |
| Astrax | 4a | 40% | Starbreath | 40% | 29% | 40% |
| Astrax | 5a | 25% | Starbreath | 25% | 18% | 25% |
| Astrax | 7b | 50% | Starbreath | 50% | 36% | 50% |
| Ilyra | 2a | 30% | Saint’s Spear | 30% | 22% | 30% |
| Ilyra | 7a | 40% | Saint’s Spear | 40% | 29% | 40% |
| Nyxara | 2a | 30% | Fate Shard | 30% | 22% | 30% |
| Orrun | 2a | 30% | Rootquake | 30% | 22% | 30% |
| Orrun | 4a | 40% | Rootquake | 40% | 29% | 40% |
| Vael | 2a | 30% | Eclipse Cleave | 30% | 22% | 30% |
