# COUNCIL-SORT: a "Sort by" button for the War Council

The owner: "there needs to be a sort by button for the war council".

## What it does

- **One button** in the Council's tools row, between the role chips and the search: a thumb's height, its word "SORT" over the sort in
  use ("Power", "Level", "Rank", "Class", "Name", "Vs army").
- **A tap opens a standard card** (`ornateMenu`, `menuPick`, "Close"): "Sort by", the sorts two across, each with its line. A pick closes
  the card and lays the list again from its first page. Nothing scrolls.
- **The sorts** (`src/councilSortRules.ts`, pure). Filter first (the role chips and the search, HEROES-FILTER's `passes`), then sort.

  | Sort | Order |
  |---|---|
  | Power (the default) | Strongest first. This is what the Council has always done (`viewRows` with `sort: 'power'`). |
  | Level | HEROES-FILTER's own sort. |
  | Rank | HEROES-FILTER's own sort: the merge rank, then the shards toward the next. |
  | Class | Grouped in the hero cards' class order (`CLASS_ORDER`: Guardian, Fighter, Shooter, Mage, Support), strongest first within each. |
  | Name | A to Z. |
  | Best against this army | The heroes the army ahead is weak to first, those it resists last, strongest first within. It uses ARMY-WEAKNESS's own `matchScore`, the rule behind the list's ▲/▼ and the suggester. It is offered only when the Council knows the army ahead (a march, or the company's page facing an army) and that army has weaknesses. |

  Ties fall to the game's own order (`base`), so the list never shuffles between visits. Class and the army sort are a stable sort of the
  Power order by the group.
- **Kept across visits:** the setting `councilSort` (in `legends.settings`). A choice that is missing, unknown, or not offered now (the
  army sort with no army ahead, a quest) reads as Power (`sortOf`).
- **Unchanged:** the heroes in the warband keep their marking. The sort orders the list and nothing else.

There was a hero sort already: HEROES-FILTER's rules (`heroFilterRules.ts`), kept from the old roster for the Council's list. Level, Rank,
Name and Power are its own sorts, and Class uses its class order. Only "strongest within a class" and the army sort are new, made from its
pieces and ARMY-WEAKNESS's.

## Fitting the row at 360

With the button at its first size (54 px) beside the five chips and the 88 px search, the chips' words were cut: "Support" at 393, and
"Striker" and "Support" at 360. So:

- the button is 48 px;
- on a phone 400 px wide or less, the search rests as its magnifier (40 px, no placeholder shown). Tapped, or holding a word, it widens to
  120 px; the chips give way while it does;
- below 370 px, the chips' words are 11 px.

At 412 the search keeps its 88 px. `tools/council-sort/shots.mjs` checks that the row's pieces sit side by side inside it and that no chip
word is cut, at all three sizes.

## Checks

- `test/council-sort.test.ts` covers:
  - each sort's order;
  - ties kept in the game's order;
  - class with power within;
  - the army sort, and its absence with no army ahead;
  - filter, then sort;
  - the kept choice (`parseSettings`), a missing or odd one being Power;
  - the Council's wiring.
- `test/heroes-filter.test.ts`: its line that pinned the Council's list to `viewRows` now reads `councilRows`, which filters with
  `viewRows` and sorts with `sortRows`.
- Shots: `node tools/council-sort/shots.mjs` (`docs/samples/council-sort/`, at 393x852, 360x780 and 412x915):
  - `head-power`: the row with the button;
  - `menu`: the card open;
  - `grid-level`: the grid under Level;
  - `grid-army`: the army sort, the Orc Warband ahead, the ▲ heroes first;
  - `search`: the search holding a word.
