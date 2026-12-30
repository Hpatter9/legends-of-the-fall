// What a release writes, apart from doing it (pure: test/release-script.test.ts reads it).

/** The next minor version: 0.822.0 to 0.823.0. */
export function bumpMinor(version) {
  const m = /^(\d+)\.(\d+)\.\d+$/.exec(version);
  if (!m) throw new Error(`not a version: ${version}`);
  return `${m[1]}.${Number(m[2]) + 1}.0`;
}

/** What is wrong with a release's words, by the rules test/updates.test.ts holds them to. */
export function faultsOf({ title, notes } = {}) {
  const out = [];
  if (typeof title !== 'string' || !title.trim() || title.length > 50) out.push('the title: 1 to 50 letters');
  if (!Array.isArray(notes) || notes.length < 1 || notes.length > 5) out.push('the notes: one to five lines');
  else for (const n of notes) if (typeof n !== 'string' || !n.trim() || n.length > 160) out.push(`a note is 1 to 160 letters: ${n}`);
  return out;
}

const quoted = (s) => `'${s.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const HEAD = 'export const UPDATES: readonly Update[] = [\n';

/** src/updates.ts with the release's entry at the top. */
export function withEntry(source, { version, date, title, notes }) {
  const at = source.indexOf(HEAD);
  if (at < 0) throw new Error('src/updates.ts has no UPDATES list where it was');
  if (source.includes(`version: '${version}'`)) throw new Error(`src/updates.ts already has ${version}`);
  const entry = `  {\n    version: '${version}',\n    date: '${date}',\n    title: ${quoted(title)},\n    notes: [${notes.map(quoted).join(', ')}],\n  },\n`;
  return source.slice(0, at + HEAD.length) + entry + source.slice(at + HEAD.length);
}
