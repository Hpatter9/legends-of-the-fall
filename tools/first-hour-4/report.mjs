// FIRST-HOUR-4: the logs of the plays added up: what each ten minutes was spent on, how many things came up, and one line for each.
//   node tools/first-hour-4/report.mjs [folder]          (out/first-hour-4)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const DIR = process.argv[2] ?? 'out/first-hour-4';
const KINDS = [
  [/^filmHost|^cutscene/, 'film'], [/^titleBeat|^kingPick|^starter/, 'opening choice'], [/^coachCard/, 'tour step'], [/^tutorialCard/, 'tutorial card'], [/^decreeCard/, 'Decree card'], [/^tip/, 'counsel bubble'], [/^toast/, 'toast'],
  [/^quip/, 'speech bubble'], [/^resultCard|^result|^recap/, 'result'], [/^unlock/, 'unlock card'], [/^beLayer|^bossCard/, 'boss entrance'], [/^bmLayer|^phaseBanner|^tcLayer|^taunt/, 'boss cut-in'], [/^kingMoment/, 'king level banner'],
  [/^gacha|^earnedArrival|^revealHost/, 'raven reveal'], [/^gateOpened|^noticeCard|^spellTier|^built/, 'notice'], [/^traitHint|^hireHint|^spellHint|^twistBanner/, 'line in place'],
];
// (part of the fight's own picture, a page or a card the player opened: listed apart, never counted)
const PICTURE = /^(fhFx|rsLayer|DIV|bossBar|sfNodes|efStill|ulLayer|omFloat|mergeLine|reviveLine|comboBar)/;
const kindOf = (x) => KINDS.find(([re]) => re.test(x.el))?.[1] ?? (PICTURE.test(x.el) ? 'picture' : 'page or card opened');
const COUNTED = new Set(['film', 'tour step', 'tutorial card', 'Decree card', 'counsel bubble', 'toast', 'speech bubble', 'result', 'unlock card', 'boss entrance', 'boss cut-in', 'king level banner', 'raven reveal', 'notice', 'line in place', 'opening choice']);
const mm = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms / 1000) % 60)).padStart(2, '0')}`;
const all = new Map();
for (const m of ['careful', 'hasty', 'loser', 'wanderer']) {
  const f = `${DIR}/${m}/log.json`;
  if (!existsSync(f)) continue;
  const r = JSON.parse(readFileSync(f, 'utf8'));
  console.log(`\n${m}: ${r.min.toFixed(0)} minutes, ${r.taps} taps, ${r.errors.length} errors, ${r.fps.toFixed(0)} frames a second at the last look, the battle clock ran ${((r.battleMs ?? 0) / 1000).toFixed(0)} s`);
  const xs = r.log.map((x) => ({ ...x, kind: kindOf(x) }));
  r.track.forEach((s, k) => {
    const n = {};
    for (const x of xs) if (Math.floor(x.at / 600000) === k && COUNTED.has(x.kind)) n[x.kind] = (n[x.kind] ?? 0) + 1;
    const t = (q) => Math.round((s[q] ?? 0) / 1000);
    const stops = xs.filter((x) => Math.floor(x.at / 600000) === k && COUNTED.has(x.kind) && (x.veil || x.kind === 'counsel bubble' || x.film)).length;
    console.log(`  ${k * 10}-${k * 10 + 10} min: ${Object.values(n).reduce((a, b) => a + b, 0)} came up, ${stops} of them stopped the player | fight ${t('fight')} s, held ${t('held')}, reading ${t('reading')}, wave card ${t('waveCard')}, film ${t('film')}, deploy ${t('deploy')}, camp ${t('camp')}, waiting ${t('wait')} | ${JSON.stringify(n)}`);
  });
  for (const x of xs) {
    const key = `${x.kind}|${x.title || x.words.replace(/\d+/g, '#').slice(0, 60)}`;
    const e = all.get(key) ?? all.set(key, { kind: x.kind, title: x.title || x.words.slice(0, 60), words: x.words.slice(0, 160), n: 0, up: 0, taps: 0, veil: false, cover: 0, held: 0, first: {}, phases: new Set() }).get(key);
    e.n++; e.up += x.up; e.taps += x.taps; e.veil ||= x.veil; e.cover = Math.max(e.cover, x.cover); e.held += x.held; e.first[m] ??= mm(x.at); e.phases.add(x.home ? 'camp' : x.phase || 'start');
  }
}
const rows = [...all.values()].sort((a, b) => a.kind.localeCompare(b.kind) || b.n - a.n);
writeFileSync(`${DIR}/table.json`, JSON.stringify(rows.map((r) => ({ ...r, phases: [...r.phases] })), null, 1));
let kind = '';
for (const r of rows) {
  if (r.kind !== kind) console.log(`\n## ${(kind = r.kind)}`);
  console.log(`${String(r.n).padStart(3)}x ${r.title.slice(0, 60).padEnd(60)} ${(r.up / r.n / 1000).toFixed(0)}s each, ${Math.round(r.cover * 100)}% of the screen, ${r.veil ? 'STOPS' : 'over'}, ${(r.taps / r.n).toFixed(1)} taps, ${[...r.phases].join('/')} | ${Object.entries(r.first).map(([m, t]) => `${m[0]} ${t}`).join(', ')}`);
}
