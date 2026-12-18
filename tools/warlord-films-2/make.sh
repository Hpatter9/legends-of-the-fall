#!/bin/sh
# WARLORD-FILMS-2 (docs/notes/warlord-films-2.md): renders the three warlords' films and finishes them into docs/samples/warlord-films-2/.
#   sh tools/warlord-films-2/make.sh [film ...]     (default: all three; RESUME=1 carries on a render cut short)
# As EIDOLON-FILM's make.sh: pip install bpy numpy pillow fonttools brotli; ffmpeg; the software Vulkan driver lavapipe and libEGL on a
# machine with no graphics card. SAMPLES=4 by default; W= H= for another size.
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
WORK=out/warlord-films-2
FRAMES_DIR=$WORK/frames
OUT=docs/samples/warlord-films-2
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-wildwood-warlord labyrinth-warlord ogres-warlord}"
for film in $FILMS; do
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
  # (in chunks of sixty frames a process, each carrying on from the last: the software driver gives way after a hundred or so)
  tries=0
  while :; do
    set +e
    CHUNK=60 RESUME=1 python3 tools/warlord-films-2/films.py "$film" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  python3 tools/warlord-films-2/post.py "$film" "$FRAMES_DIR" "$WORK"
  cp "$WORK/$film.mp4" "$OUT/"
  python3 tools/eidolon-film/sheet.py "$WORK" "$OUT" "$film"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
