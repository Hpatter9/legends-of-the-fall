// HERO-HIRES: each hero's name, title, class and role, for `prompts.py` (docs/notes/hero-hires-art-prompts.md).
//   npx esbuild tools/hero-hires/names.ts --bundle --platform=node --loader:.png=empty --loader:.webp=empty | node | python3 tools/hero-hires/prompts.py
import { ALL_HEROES, UNITS } from '../../src/sim/units';
import { heroTitle } from '../../src/sim/heroNames';
console.log(JSON.stringify(Object.fromEntries(ALL_HEROES.map((k) => [k, { title: heroTitle(k), cls: UNITS[k].name, role: UNITS[k].role ?? '' }]))));
