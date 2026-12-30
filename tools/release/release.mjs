// One release, from a finished branch to a merged pull request. It stops at the first thing that fails, and nothing is committed, pushed or
// merged before every check has passed (docs/notes/release-script.md).
//
//   node tools/release/release.mjs notes.json            the whole release
//   node tools/release/release.mjs notes.json --check    everything but the commit, the push and the pull request, then the files put back
//
// notes.json: { "title": "How They Fall", "notes": ["One to five short lines a player reads.", ...] }
//   --body <file>      the pull request's words (the notes, if left out)
//   --trailer <file>   lines to end the commit's message with
//
// GitHub is asked through `gh api`'s REST calls alone: its other commands need GraphQL, which is refused where this runs.
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { bumpMinor, faultsOf, withEntry } from './rules.mjs';

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const check = args.includes('--check');
const LOGS = 'out';

const stop = (why) => {
  throw new Error(why);
};
/** A command's words, or the release stops. */
const ask = (cmd, words, input) => {
  const r = spawnSync(cmd, words, { encoding: 'utf8', input, maxBuffer: 1 << 28 });
  if (r.status !== 0) stop(`${cmd} ${words.slice(0, 4).join(' ')}: ${(r.stderr || r.stdout || String(r.error)).trim()}`);
  return r.stdout.trim();
};
const git = (...words) => ask('git', words);
const api = (method, path, body) => {
  const said = ask('gh', ['api', '-X', method, path, ...(body ? ['--input', '-'] : [])], body && JSON.stringify(body));
  return said ? JSON.parse(said) : {};
};
/** A long command, its words kept in a file. */
const run = (name, words) =>
  new Promise((done, fail) => {
    const log = `${LOGS}/release-${name}.log`;
    const to = openSync(log, 'w');
    const from = Date.now();
    const p = spawn('npm', words, { stdio: ['ignore', to, to] });
    p.on('error', fail);
    p.on('close', (code) => {
      closeSync(to);
      if (code !== 0) return fail(new Error(`${name} failed: see ${log}`));
      console.log(`  ${name}: passed in ${Math.round((Date.now() - from) / 1000)} s`);
      done();
    });
  });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Whether the release's own edits are in the working tree, uncommitted (the tree was clean before them, so a reset takes back those alone). */
let edited = false;
const putBack = () => {
  if (edited) git('reset', '--hard', '-q', 'HEAD');
  edited = false;
};

async function release() {
  const file = args[0];
  if (!file || file.startsWith('--')) stop('which notes? node tools/release/release.mjs notes.json');
  const words = JSON.parse(readFileSync(file, 'utf8'));
  const faults = faultsOf(words);
  if (faults.length) stop(faults.join('\n'));
  const trailer = flag('--trailer') ? readFileSync(flag('--trailer'), 'utf8').trim() : '';
  const body = flag('--body') ? readFileSync(flag('--body'), 'utf8') : words.notes.map((n) => `- ${n}`).join('\n');

  // The branch: finished, clean, and holding all of main.
  const branch = git('branch', '--show-current');
  if (!branch || branch === 'main') stop('a release is made from a branch of its own, never main');
  if (git('status', '--porcelain', '--untracked-files=no')) stop('the branch has changes not committed');
  git('fetch', '-q', 'origin', 'main');
  const main = git('rev-parse', 'origin/main');
  if (spawnSync('git', ['merge-base', '--is-ancestor', main, 'HEAD']).status !== 0) stop('main has moved: merge it into the branch first');
  // (asked before the long checks, not after them: a branch used again after its release still holds that release's commits on GitHub)
  const push = spawnSync('git', ['push', '--dry-run', '-q', 'origin', branch], { encoding: 'utf8' });
  if (push.status !== 0) stop(`GitHub would refuse the push of ${branch}: ${push.stderr.trim().split('\n').slice(0, 3).join(' ')}`);
  const repo = git('remote', 'get-url', 'origin').replace(/\.git$/, '').split(/[/:]/).slice(-2).join('/');
  const mainVersion = JSON.parse(git('show', 'origin/main:package.json')).version;
  const pkg = readFileSync('package.json', 'utf8');
  if (JSON.parse(pkg).version !== mainVersion) stop(`the branch is at ${JSON.parse(pkg).version} and main at ${mainVersion}: a branch never changes the version`);
  const version = bumpMinor(mainVersion);
  const title = `${version}: ${words.title}`;
  console.log(`${title}, from ${branch}`);

  // The version, the entry in Updates and notes, and no samples.
  edited = true;
  const bumped = (text) => text.replaceAll(`"version": "${mainVersion}"`, `"version": "${version}"`);
  writeFileSync('package.json', bumped(pkg));
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  lock.version = version;
  lock.packages[''].version = version;
  writeFileSync('package-lock.json', `${JSON.stringify(lock, null, 2)}\n`);
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync('src/updates.ts', withEntry(readFileSync('src/updates.ts', 'utf8'), { version, date: today, ...words }));
  git('rm', '-r', '-q', '--ignore-unmatch', 'docs/samples');

  // Every check. The build first, as some tests read what it wrote; then the types and the tests side by side.
  spawnSync('mkdir', ['-p', LOGS]);
  await run('build', ['run', 'web']);
  const both = await Promise.allSettled([run('typecheck', ['run', 'typecheck']), run('tests', ['test'])]);
  const failed = both.filter((r) => r.status === 'rejected');
  if (failed.length) stop(failed.map((r) => r.reason.message).join('\n'));

  if (check) {
    putBack();
    console.log('Every check passed. Nothing was committed (--check).');
    return;
  }

  // Main must still be what was tested.
  git('fetch', '-q', 'origin', 'main');
  if (git('rev-parse', 'origin/main') !== main) stop('main moved while the tests ran: merge it and start again');
  git('add', '-u');
  git('commit', '-q', '-m', [title, trailer].filter(Boolean).join('\n\n'));
  edited = false;
  const head = git('rev-parse', 'HEAD');
  git('push', '-q', '-u', 'origin', branch);

  const pr = api('POST', `repos/${repo}/pulls`, { title, head: branch, base: 'main', body });
  console.log(`  pull request ${pr.number}: ${pr.html_url}`);
  // (GitHub works out whether a pull request can merge a moment after it is opened)
  let now = pr;
  for (let i = 0; i < 20 && now.mergeable == null; i++) {
    await wait(3000);
    now = api('GET', `repos/${repo}/pulls/${pr.number}`);
  }
  if (now.mergeable !== true) stop(`pull request ${pr.number} is open but cannot be merged (${now.mergeable_state})`);
  if (now.head.sha !== head) stop(`pull request ${pr.number} is not at the commit that was tested`);
  const merged = api('PUT', `repos/${repo}/pulls/${pr.number}/merge`, {
    merge_method: 'squash',
    sha: head,
    commit_title: `${title} (#${pr.number})`,
    commit_message: trailer,
  });
  if (!merged.merged) stop(`pull request ${pr.number} was not merged: ${merged.message}`);

  // What main holds must be, file for file, what was tested.
  git('fetch', '-q', 'origin', 'main');
  if (git('rev-parse', 'origin/main^{tree}') !== git('rev-parse', 'HEAD^{tree}')) stop('merged, but main is not the same as what was tested: look at it now');
  console.log(`Released ${title}: main is at ${merged.sha.slice(0, 8)}.`);
}

process.on('SIGINT', () => {
  putBack();
  process.exit(130);
});
release().catch((e) => {
  putBack();
  console.error(`\nSTOPPED: ${e.message}`);
  process.exit(1);
});
