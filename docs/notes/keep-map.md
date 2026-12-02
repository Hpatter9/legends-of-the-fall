# KEEP-MAP (design only, so far)

The owner asked for the Castle tab to become a castle town seen from above: tap a plot to build, the wall pushes out, and every
unlocked hero roams the streets. The design is `docs/design/keep-map.md`; the art prompts are `keep-map-art-prompts.md`; the
mock-up and the world frame's guide are `docs/samples/keep-map/` (drawn by `python3 tools/keep-map/mockup.py`). No game code has
changed yet; the build phases and the open questions for the owner are at the end of the design.

Later the owner asked for "a Blender-created detailed render with a living castle", so the main art approach is now a Blender
scene rendered at the map's camera (design, section 4); `tools/keep-map/blender/test_keep.py` is the first test render
(`docs/samples/keep-map/test-keep-day.png`, `test-keep-dusk.png`: 512x768 in about 12 s each, 1024x1536 at 128 samples in about
91 s each, Cycles on this container's 4 CPU cores after `pip install bpy`). The ChatGPT prompts stay as the fallback.
