#!/bin/sh
# EIDOLON-FILM-Gorm (docs/notes/eidolon-film-gorm.md): renders Gorm's three films and finishes them into docs/samples/eidolon-film/gorm-*.
#   sh tools/eidolon-film/gorm/make.sh [film ...]     (default: all three; RESUME=1 carries on a render cut short; POST=0 renders only)
# Needs what the shared kit needs (../make.sh): pip install bpy numpy pillow fonttools brotli; ffmpeg; lavapipe and libegl1 with no GPU.
set -e
cd "$(dirname "$0")/../../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
# (the fog worked in tiles of two pixels, not eight: at eight it shows blocky squares where a bright light meets it; about half as long again)
export VTILE="${VTILE:-2}"
FRAMES_DIR=out/eidolon-film/frames
OUT=docs/samples/eidolon-film
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-gorm-prologue gorm-trial gorm-binding}"
for film in $FILMS; do
  start=$(date +%s)
  [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
  # (sixty frames a process: the software graphics driver gives way after a hundred or so in one)
  tries=0
  while :; do
    set +e
    CHUNK=60 RESUME=1 python3 tools/eidolon-film/gorm/gfilm.py "$film" "$FRAMES_DIR"
    code=$?
    set -e
    [ $code -eq 0 ] && break
    tries=$((tries + 1))
    [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
  done
  rendered=$(date +%s)
  echo "$film: rendered in $((rendered - start)) s"
  [ "$POST" = "0" ] && continue
  python3 tools/eidolon-film/gorm/gpost.py "$film" "$FRAMES_DIR" out/eidolon-film
  cp "out/eidolon-film/$film.mp4" "$OUT/"
  echo "$film: finished in $(( $(date +%s) - rendered )) s"
done
[ "$POST" = "0" ] || python3 tools/eidolon-film/sheet.py out/eidolon-film "$OUT" $FILMS
