// FIX-EYES: the walks' measures put together: words under WCAG's ratio (4.5 to 1; 3 for large words), controls without a name, and what
// still moves under reduced motion, each place once with the pictures it was seen in.   node tools/fix-eyes/report.mjs [folder] [contrast|names|motion|said]
import { readFileSync, readdirSync } from 'node:fs';
const dir = process.argv[2] ?? 'out/fix-eyes', what = process.argv[3];
const recs = readdirSync(dir).filter((f) => f.startsWith('eyes-')).flatMap((f) => readFileSync(`${dir}/${f}`, 'utf8').trim().split('\n').map((l) => JSON.parse(l)));
const group = (rows, key) => { const m = new Map(); for (const r of rows) { const k = key(r); (m.get(k) ?? m.set(k, []).get(k)).push(r); } return [...m]; };
const hex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const words = recs.flatMap((r) => r.words.map((w) => ({ ...w, shot: r.shot })));
if (!what || what === 'contrast') {
  const low = words.filter((w) => !w.off && w.ratio < (w.px >= 24 || (w.bold && w.px >= 18.66) ? 3 : 4.5));
  console.log(`contrast: ${words.length} lines in ${recs.length} pictures, ${low.length} under`);
  for (const [k, g] of group(low, (w) => `${w.at}\t${hex(w.c)}`).sort((a, b) => Math.min(...a[1].map((w) => w.ratio)) - Math.min(...b[1].map((w) => w.ratio)))) {
    const w = g.reduce((a, b) => (a.ratio <= b.ratio ? a : b));
    console.log(`${w.ratio}\t${k}${w.alpha < 0.99 ? ` at ${w.alpha.toFixed(2)}` : ''} on ${hex(w.bg)}\t${w.px}px\t"${w.say}"\tx${g.length}\t${[...new Set(g.map((x) => x.shot))].slice(0, 3).join(' ')}`);
  }
}
if (!what || what === 'names') {
  const rows = recs.flatMap((r) => r.names.map((n) => ({ ...n, shot: r.shot })));
  console.log(`\nnames: ${rows.length} controls with nothing to say`);
  for (const [k, g] of group(rows, (n) => n.at)) console.log(`${k}\t"${g[0].name}"\tx${g.length}\t${[...new Set(g.map((x) => x.shot))].slice(0, 3).join(' ')}`);
}
// (every control's name, picture by picture, to be read as a listener would hear it: asked for by name)
if (what === 'said') for (const r of recs) {
  console.log(`\n${r.shot}\n  ${r.said.map((n) => n.name || `(${n.at})`).join(' · ')}`);
  if (r.unheard.length) console.log(`  NOT HEARD: ${[...new Set(r.unheard)].join(' · ')}`);
}
if (!what || what === 'motion') {
  const rows = recs.flatMap((r) => (r.moving ?? []).map((n) => ({ ...n, shot: r.shot })));
  console.log(`\nmotion under "Remove animations": ${rows.length}`);
  for (const [k, g] of group(rows, (n) => `${n.name}\t${n.props}\t${n.ms}ms${n.loop ? ' for ever' : ''}`)) console.log(`${k}\t${g[0].at}\tx${g.length}\t${[...new Set(g.map((x) => x.shot))].slice(0, 3).join(' ')}`);
}
