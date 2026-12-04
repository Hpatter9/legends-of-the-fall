// FOE-HIRES (docs/notes/foe-hires.md): every foe's battle sheet and how many device pixels each of its sheet pixels gets on a phone. The foes
// are every unit the heroes fight or a hero calls up that is not a hero: the army foes and bosses (`FOES`), the Calamity's elites
// (`ELITE_FOES`), the Eidolons' trial beings and their summons (`TRIALS`), and the heroes' summons (`SUMMON_LOOKS`). A nemesis is a foe
// of `FOES` with a name, so it shares its foe's sheet.
//
// device px per sheet px = scale (the unit's own) x size (a boss 1.5, a Calamity elite leader 1.3) x the layout's scale (the board fitted
// to the phone) x the camera's zoom x the stage's resolution (3 on a ratio-3 phone since HERO-HIRES). Below about 1.0 a sheet is shrunk and
// nearest sampling drops its pixels; far above 1.6 it is blown up in visible blocks.
//
//   npx esbuild tools/foe-hires/sizes.ts --bundle --platform=node --log-level=warning --outfile=/tmp/foe-sizes.cjs && node /tmp/foe-sizes.cjs [--json] [--zoom 1.36]
import { isBoss } from '../../src/sim/foes';
import { UNITS } from '../../src/sim/units';
import { ELITE_FOES } from '../../src/sim/eliteFoes';
import { TRIALS } from '../../src/sim/eidolonTrials';
import { SUMMON_LOOKS } from '../../src/render/summonArt';
import layout from '../../src/art/units/sheets.json';

type L = { w: number; h: number; figure?: number };
const LAYOUT = layout as unknown as Record<string, L>;
const args = process.argv.slice(2);
const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
/** The layout's scale on each phone (the board fitted to the room the bars and the bench leave), read from the page at each width. */
export const LAYOUT_SCALE: Record<number, number> = { 393: 0.5828, 360: 0.5313, 412: 0.6125 };
/** The camera's zoom the measure is taken at: HERO-HIRES's (the fight's view of a wave), so the two tables agree. */
const ZOOM = Number(opt('--zoom', '1.36'));
const RES = 3;

export interface FoeSize { id: string; name: string; kind: string; sheet: string; w: number; h: number; figure: number; scale: number; size: number; d393: number; d360: number; d412: number; figureCss393: number }
const rows: FoeSize[] = [];
const add = (id: string, name: string, kind: string, sheet: string, scale: number, size = 1) => {
  const l = LAYOUT[sheet];
  if (!l) return void rows.push({ id, name, kind, sheet, w: 0, h: 0, figure: 0, scale, size, d393: 0, d360: 0, d412: 0, figureCss393: 0 });
  const d = (w: number) => +(scale * size * LAYOUT_SCALE[w] * ZOOM * RES).toFixed(2);
  rows.push({ id, name, kind, sheet, w: l.w, h: l.h, figure: l.figure ?? l.h, scale, size, d393: d(393), d360: d(360), d412: d(412), figureCss393: Math.round((l.figure ?? l.h) * scale * size * LAYOUT_SCALE[393] * ZOOM) });
};
// (the army foes and bosses: `FOES`, and the few foes kept in `UNITS` itself, the skeletons among them; a trial being's summons are kinds of these)
for (const [id, f] of Object.entries(UNITS)) if (f.side === 'foe') add(id, f.name, isBoss(id) ? (id.startsWith('calBoss') ? 'calamity boss' : 'boss') : 'foe', f.sheet, f.scale, isBoss(id) ? 1.5 : 1);
for (const [id, f] of Object.entries(ELITE_FOES)) add(id, f.name, 'calamity elite', f.sheet, f.scale, 1.3);
for (const t of TRIALS) add(t.boss.id, t.boss.name, 'trial being', t.boss.sheet, t.boss.scale, 1.5);
for (const [id, s] of Object.entries(SUMMON_LOOKS)) for (const [g, sheet] of [...new Set(s.sheets)].entries()) add(`${id}${g ? `@${g + 1}` : ''}`, id, 'hero summon', sheet, s.scale);

if (args.includes('--json')) console.log(JSON.stringify(rows));
else {
  const flag = (r: FoeSize) => (!r.w ? 'no layout' : r.d393 < 1 ? 'SHRUNK' : r.d393 > 1.6 ? 'BLOWN UP' : '');
  console.log(`zoom ${ZOOM}, resolution ${RES}: device px per sheet px at 393 / 360 / 412`);
  for (const r of rows.sort((a, b) => a.d393 - b.d393)) console.log(`${r.d393.toFixed(2).padStart(5)} ${r.d360.toFixed(2).padStart(5)} ${r.d412.toFixed(2).padStart(5)}  ${r.kind.padEnd(15)} ${r.id.padEnd(18)} ${r.sheet.padEnd(24)} ${`${r.w}x${r.h}`.padEnd(8)} fig ${String(r.figure).padStart(3)} scale ${r.scale} size ${r.size}  ${flag(r)}`);
}
