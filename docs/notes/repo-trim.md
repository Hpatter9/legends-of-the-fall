## REPO-TRIM: the repository slimmed (December 2026)

The repository had grown to about 10 GB on GitHub, six of them review samples (`docs/samples/`: screenshots, contact sheets and
test clips made for the director's reviews) kept in every commit that ever held them.

- `docs/samples/` was removed from the whole history, with every old version of a file over 1 MB that no kept branch or tag
  still holds (old renders and repaints). Every file in main, every kept branch's and every tag's latest version are unchanged;
  an old commit checked out may miss an old binary.
- Branches: `main`, every non-`claude/` branch (art, design, feature and the rest), and the `claude/` branches touched in the
  week before, all rewritten; the older `claude/` builder branches (about a thousand, their work released) were deleted.
- The history was rewritten, so every clone made before it must be cloned again (or `git fetch` and `git reset --hard origin/<branch>`);
  a branch made from the old history will not merge cleanly.
- From now on: `docs/samples/` is in `.gitignore`. A builder asked to show samples pushes them to their own branch with
  `git add -f`; the release strips the folder, so samples never reach main.
- The old history is still reachable through the merged pull requests' refs on GitHub if anything is ever needed from it.
