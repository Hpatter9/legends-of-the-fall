#!/bin/sh
# KEEP-GROWS-FILMS (docs/notes/keep-grows-films.md): renders the keep's five films and finishes them into docs/samples/keep-grows-films/.
#   sh tools/keep-grows-films/make.sh [1 2 3 4 5]          (default: all five; RESUME=1 carries on a render cut short)
# Needs what tools/eidolon-film/make.sh needs (pip install bpy numpy pillow fonttools brotli; ffmpeg; libegl1; lavapipe without a
# graphics card) and the map's geometry (node tools/keep-map/geometry.mjs, run here if it is missing).
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
PY="${PY:-python3}"
FRAMES_DIR=out/keep-grows-films/frames
OUT=docs/samples/keep-grows-films
mkdir -p "$FRAMES_DIR" "$OUT" out/keep-map
[ -f out/keep-map/geometry.json ] || node tools/keep-map/geometry.mjs
FILMS="${*:-1 2 3 4 5}"
NAMES=""
for n in $FILMS; do
  film="keep-grows-$n"
  NAMES="$NAMES $film"
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
  # (in chunks of seventy frames a process, each carrying on from the last: the software graphics driver gives way after a hundred or so)
  tries=0
  while :; do
    set +e
    CHUNK=70 RESUME=1 $PY tools/keep-grows-films/film.py "$n" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  $PY tools/keep-grows-films/post.py "$film" "$FRAMES_DIR" out/keep-grows-films
  cp "out/keep-grows-films/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
$PY tools/eidolon-film/sheet.py out/keep-grows-films "$OUT" $NAMES
