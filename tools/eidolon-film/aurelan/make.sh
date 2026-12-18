#!/bin/sh
# EIDOLON-FILM, Aurelan (docs/notes/eidolon-film-aurelan.md): renders Aurelan's three films and finishes them into docs/samples/eidolon-film/.
#   sh tools/eidolon-film/aurelan/make.sh [film ...]     (default: all three; RESUME=1 carries on a render cut short)
# Needs what the shared make.sh does (pip install bpy numpy pillow fonttools brotli; ffmpeg; lavapipe and libEGL on a machine with no
# graphics card). SAMPLES=4 by default (the grain hides the rest); W= H= for another size.
set -e
cd "$(dirname "$0")/../../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
FRAMES_DIR=out/eidolon-film/frames
OUT=docs/samples/eidolon-film
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-aurelan-prologue aurelan-trial aurelan-binding}"
for film in $FILMS; do
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
  # (in chunks of sixty frames a process, each carrying on from the last; a chunk that falls over is run again, up to a point)
  tries=0
  while :; do
    set +e
    CHUNK=60 RESUME=1 python3 tools/eidolon-film/aurelan/film.py "$film" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  python3 tools/eidolon-film/aurelan/post.py "$film" "$FRAMES_DIR" out/eidolon-film
  cp "out/eidolon-film/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
python3 tools/eidolon-film/aurelan/sheet.py out/eidolon-film "$OUT" $FILMS
