# Legend of the Last Keep — agent instructions

Read [CLAUDE.md](CLAUDE.md) before starting work. It contains the shared project rules, commands, and safeguards for both Codex and Claude. The index of the game's systems is [docs/SYSTEMS.md](docs/SYSTEMS.md): search it, do not read it whole. Follow those rules alongside these coordination instructions. Read any more specific instructions in the directories you change.

## Owner's collaboration preferences

- At the start of each new task, ask concise questions to confirm the intended outcome and scope. Reuse answers already given for the current task.
- For visual work, show a visual proposal and confirm the direction before substantial implementation. Show real browser screenshots when available; distinguish concepts from the implemented game.
- Preserve a handoff when a worker finishes and leave it idle until needed. Flag completed app chats for the owner to archive; do not claim to archive or restore chats without that capability.

## Starting a task

- Read [docs/TASKS.md](docs/TASKS.md) and the notes relevant to the task.
- Check the current branch and uncommitted changes before editing. Preserve other people's work.
- Use a dedicated branch and, for concurrent local work, a separate Git worktree. Never push directly to main.
- Record a bounded task, its owner, branch/worktree, allowed scope, and completion criteria before implementation. Unknown information must stay marked unknown.
- An existing chat's uncommitted work is not visible through GitHub. Do not assume the task board reflects its latest edits.

## Manager and workers

The manager turns the owner's plain-language requests into specific tasks, tracks ownership, reviews changes, and reports results in plain language. The owner makes game design decisions and merges completed work.

Handle small tasks directly. When delegation is available and authorised, start with one worker at a time alongside the existing UI chat. Delegate only independent work whose benefit justifies the extra context and review. Give each worker the goal, relevant files, allowed scope, completion criteria, and required checks.

Choose a lower-cost option for bounded, straightforward work when the interface supports it; reserve stronger reasoning for difficult diagnosis, architecture, and integration. Do not claim to change model selection when that control is unavailable. Never put model names or IDs in repository files.

Workers must not delegate further without explicit authorisation. Return the changed files, branch/commit, validation results, limitations, and handoff note. The manager reviews the actual changes before marking work complete.

## Concurrent UI work

Use docs/TASKS.md as the source of current ownership and reserved scope. The earlier UI chat handed UI-001 to the manager and stopped; completed tasks do not retain a file reservation. Coordinate a handoff before touching files owned by an active task.

Separate worktrees prevent local overwrites, but do not prevent merge conflicts. Shared files and shared task-board edits should be coordinated through the manager. Do not reset, rebase, clean, or overwrite another chat's work.

## Rules that are easy to break

The full list is in [CLAUDE.md](CLAUDE.md) (the deterministic simulation, the asset packs, offline play, the ornate menu and the rest). The owner's standing rule on new art, the same in both files:

- **New art gets a ChatGPT prompt.** Whenever a change needs art that the packs and `src/art/` don't have, write a ChatGPT image
  prompt for it (in `docs/notes/<topic>-art-prompts.md`: one fenced prompt per image or sheet, naming the repo, an `art/<topic>`
  branch, the file under `art-source/`, the canvas size, a transparent background and the game's style), and tell the director,
  rather than spending time on code-drawn art. A plain stand-in until the art lands is fine.

## Validation and handoff

Follow CLAUDE.md: run type checks and the web build for implementation work, and select tests for the changed behaviour and affected callers. Full test suites and unrelated balance sweeps are not required. Add regression coverage for new simulation rules and inspect the affected screens at the specified portrait sizes for visual changes. Preserve deterministic simulation, existing save keys, offline caching, and asset credits.

Flashy effects, glows, pulses, flicker and flourishes are all allowed; there is no “no flashing” rule (the owner withdrew it, 2026-11-08). Preserve reduced-motion support.

For documentation-only changes, inspect the diff, links, and consistency; report runtime checks as not run because executable code is unchanged. Never imply checks passed unless they ran.

Write a short handoff in docs/notes/<topic>.md and update the task board with results and remaining blockers. Do not repeatedly scan the entire repository or run expensive balance sweeps without a task-specific reason.

Workers do not bump the version. The director handles the version at merge time as described in CLAUDE.md. Do not merge or deploy unless the owner requests it.

