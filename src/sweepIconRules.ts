// ART-SWEEP (docs/notes/art-sweep.md): the owner's painted small icons, by name, and the text glyphs that stood in for them. Pure: no
// DOM, so the tests read it. The files are `src/art/ui/sweep/<name>.webp` (cut by tools/art-sweep/cut.py), served as
// `ui/sweep/<name>.webp`; `sweepIcons.ts` draws them, and `iconRuns` is how a line of words written with a glyph (★★☆, "Inti ▲",
// "✓ Done") is drawn with the pictures in the glyphs' places, so the rules that write those words stay as they are.

export const SWEEP_ICONS = [
  // the coin (sheet A): the coin, a stack, a pile, a purse, and the four frames of a coin spinning
  'coin', 'coin-stack', 'coin-pile', 'coin-purse', 'spin-1', 'spin-2', 'spin-3', 'spin-4',
  // the arrows and badges (B): the army's weakness and resistance, an upgrade ready, a blow from higher ground, a stat up and down,
  // the picked hero, a merge ready
  'weak', 'resist', 'upgrade', 'high-ground', 'up', 'down', 'pick', 'merge',
  // the currencies (C)
  'crown', 'stone', 'shard', 'xp', 'star-army', 'trophy', 'gem', 'key',
  // the rank marks (D)
  'star', 'star-empty', 'awaken', 'awaken-empty', 'pip', 'pip-empty', 'mark', 'mvp',
  // the small marks (E)
  'lock', 'tick', 'skull', 'scar', 'swords', 'rested', 'cross', 'unlock',
  // the chests (F), shut and open
  'chest-bronze', 'chest-silver', 'chest-gold', 'chest-daily', 'chest-bronze-open', 'chest-silver-open', 'chest-gold-open', 'chest-daily-open',
  // the XP tomes (G)
  'tome-small', 'tome-medium', 'tome-large',
] as const;
export type SweepIcon = (typeof SWEEP_ICONS)[number];

/** A painted icon's address beside the page. */
export const sweepUrl = (name: SweepIcon): string => `ui/sweep/${name}.webp`;

/** The glyphs that stood in for an icon, and the picture each now is. (`◆` is left out: the stylesheets use it as an ornament on
 *  headings; where it meant a stone or an awakening, the caller names the picture.) */
export const GLYPH_ICONS: Readonly<Record<string, SweepIcon>> = {
  '★': 'star', '☆': 'star-empty', '◇': 'awaken-empty', '●': 'pip', '○': 'pip-empty', '▲': 'up', '▼': 'down', '✓': 'tick',
  '🔒': 'lock', '♛': 'mvp', '⚔': 'swords', '☠': 'skull', '✦': 'mark',
};

/** What a glyph's picture says, for a screen reader (the picture's `alt`). */
export const GLYPH_WORDS: Readonly<Record<SweepIcon, string>> = Object.fromEntries(SWEEP_ICONS.map((n) => [n, n.replace(/-/g, ' ')])) as Record<SweepIcon, string>;

export type IconRun = { text: string } | { icon: SweepIcon };

/** The currencies a sum is written in, and the picture each takes: "+53 gold" is the coin and "+53". */
// (OWNER-LIST D: the draw currency is ravens in the game's words (`ravenWords.ts`); its picture's file keeps the old name, `stone`.)
export const MONEY_ICONS: Readonly<Record<string, SweepIcon>> = { gold: 'coin', crown: 'crown', crowns: 'crown', stone: 'stone', stones: 'stone', raven: 'stone', ravens: 'stone', shard: 'shard', shards: 'shard', XP: 'xp' };
const MONEY = /([+\-−]?\d[\d,]*) (gold|crowns?|stones?|ravens?|shards?|XP)\b/g;

/** A line of words cut into its words and its glyphs' pictures, in order ("★★☆ · 3/5" is star, star, star-empty, " · 3/5"). `◆` is a
 *  glyph too when `gem` names the picture it stands for here (an awakening, a stone). Variation selectors after a glyph are dropped.
 *  With `money`, a sum in a currency ("+53 gold", "12 stones") is its currency's picture and its number ("+53"). */
export function iconRuns(line: string, gem?: SweepIcon, money = false): IconRun[] {
  if (money) {
    const out: IconRun[] = [];
    let at = 0;
    for (const m of line.matchAll(MONEY)) {
      out.push(...iconRuns(line.slice(at, m.index), gem), { icon: MONEY_ICONS[m[2]] }, { text: m[1] });
      at = m.index! + m[0].length;
    }
    out.push(...iconRuns(line.slice(at), gem));
    // (two runs of words side by side join, so a line is as few runs as it can be)
    return out.reduce<IconRun[]>((acc, r) => {
      const last = acc[acc.length - 1];
      if (last && 'text' in last && 'text' in r) acc[acc.length - 1] = { text: last.text + r.text };
      else acc.push(r);
      return acc;
    }, []);
  }
  const out: IconRun[] = [];
  let words = '';
  for (const ch of line.replace(/️/g, '')) {
    const icon = ch === '◆' && gem ? gem : GLYPH_ICONS[ch];
    if (icon) {
      if (words) out.push({ text: words });
      words = '';
      out.push({ icon });
    } else words += ch;
  }
  if (words) out.push({ text: words });
  return out;
}
