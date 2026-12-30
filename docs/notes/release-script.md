# RELEASE-SCRIPT: one script for a release, and a shorter guide

## The release

`node tools/release/release.mjs notes.json`, from a finished branch with main merged into it. `notes.json` holds the title and one to five lines
for the player: `{ "title": "...", "notes": ["...", "..."] }`. `--trailer <file>` ends the commit's message, `--body <file>` is the pull request's words.

1. Looks before it touches: the words' lengths, a clean branch that isn't main, all of main in it, the same version as main, a push
   GitHub would take.
2. Raises the minor version (`package.json`, `package-lock.json`), adds the entry to `src/updates.ts`, takes out `docs/samples`.
3. Builds, then runs the types and the whole test suite side by side. Their words are in `out/release-*.log`.
4. Checks main has not moved, commits, pushes, opens the pull request, waits until it can be merged and squash-merges it, only at the tested commit.
5. Checks that main is now, file for file, what was tested.

Anything that fails stops it there. Before the commit, its own edits are put back and the branch is as it was. After it, the message says what was left
(a pull request open but not merged, say). `--check` does steps 1 to 3 and puts the files back.

It asks GitHub through `gh api`'s REST calls only: `gh pr` needs GraphQL, which is refused in the cloud. What it writes is in `tools/release/rules.mjs`,
held by `test/release-script.test.ts`.

After a release, start the next branch from main; if it keeps the old one's name, push it with `--force-with-lease` first (it held only what was released). The squash gives main a new commit, so a branch still under way merges main in as usual.

## The guide

`CLAUDE.md` was 85 KB, read into every session. It keeps how to work, the rules and the commands (8 KB); its index of systems is in `docs/SYSTEMS.md`,
every entry word for word, to be searched. The rules that lay hidden in the index (what a new sheet, skill, mode, key or asset must be told to) are
brought out in the guide too.

## The daily phone version

It had failed since 24 December: `test/one-figure.test.ts` runs `tools/one-figure/mend.py`, which needs Pillow, and numpy through the packer it reads. The
runner had neither. `pages.yml` installs both, at the versions the sheets were checked with.
