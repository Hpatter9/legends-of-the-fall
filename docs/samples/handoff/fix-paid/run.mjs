// Bundles one of these scratch measures and runs it, from the repo's root:
//   node docs/samples/handoff/fix-paid/run.mjs relics2/gale
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
const [name, ...args] = process.argv.slice(2);
const outfile = `out/handoff/${name.replace(/\W/g, '-')}.cjs`;
await esbuild.build({ entryPoints: [new URL(`./${name}.ts`, import.meta.url).pathname], outfile, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
process.exit(spawnSync(process.execPath, [outfile, ...args], { stdio: 'inherit' }).status ?? 1);
