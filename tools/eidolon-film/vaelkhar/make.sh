#!/bin/sh
# EIDOLON-FILM-Vaelkhar (docs/notes/eidolon-film-vaelkhar.md): renders Vaelkhar's three films and finishes them into
# docs/samples/eidolon-film/vaelkhar/.   sh tools/eidolon-film/vaelkhar/make.sh [film ...]   (RESUME=1 carries on a render cut short)
# Needs what the kit's make.sh needs (pip install bpy numpy pillow fonttools brotli; ffmpeg; lavapipe and libegl1 without a graphics card).
set -e
cd "$(dirname "$0")/../../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
FRAMES_DIR=out/eidolon-film/frames
OUT=docs/samples/eidolon-film/vaelkhar
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-vaelkhar-prologue vaelkhar-guestwing vaelkhar-binding}"
for film in $FILMS; do
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
  tries=0
  while :; do
    set +e
    CHUNK=60 RESUME=1 python3 tools/eidolon-film/vaelkhar/films.py "$film" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  python3 tools/eidolon-film/vaelkhar/post.py "$film" "$FRAMES_DIR" out/eidolon-film
  cp "out/eidolon-film/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
python3 tools/eidolon-film/sheet.py out/eidolon-film "$OUT" $FILMS
