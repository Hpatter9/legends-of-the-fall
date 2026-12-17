#!/bin/sh
# WARLORD-FILMS-1 (docs/notes/warlord-films-1.md): renders the three warlords' arrivals and finishes them into docs/samples/warlord-films-1/.
#   sh tools/warlord-films-1/make.sh [film ...]     (default: all three; RESUME=1 carries on a render cut short)
# Needs what the kit needs (tools/eidolon-film/make.sh): pip install bpy numpy pillow fonttools brotli; ffmpeg; on a machine with no
# graphics card the software Vulkan driver lavapipe and libEGL. SAMPLES=4; VTILE=4 (the volumes' grid at 4 px: at 8 its checker showed
# through the graveyard's mist and the stampede's dust, at no saving in time).
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}" VTILE="${VTILE:-4}"
FRAMES_DIR=out/warlord-films-1/frames
WORK=out/warlord-films-1
OUT=docs/samples/warlord-films-1
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-warlord-orcs warlord-undead warlord-beasts}"
for film in $FILMS; do
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
  # (in chunks of sixty frames a process, each carrying on from the last on disk; a chunk that falls over is run again, up to a point)
  tries=0
  while :; do
    set +e
    CHUNK=60 RESUME=1 python3 tools/warlord-films-1/film.py "$film" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  python3 tools/warlord-films-1/post.py "$film" "$FRAMES_DIR" "$WORK"
  cp "$WORK/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
python3 tools/eidolon-film/sheet.py "$WORK" "$OUT" $FILMS
