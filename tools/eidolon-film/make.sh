#!/bin/sh
# EIDOLON-FILM (docs/notes/eidolon-film.md): renders Askel's three films and finishes them into docs/samples/eidolon-film/.
#   sh tools/eidolon-film/make.sh [film ...]        (default: all three)
# Needs: pip install bpy numpy pillow fonttools brotli; ffmpeg; on a machine with no graphics card, the software Vulkan driver lavapipe
# (VK_ICD_FILENAMES below) and libEGL (apt install libegl1). SAMPLES=4 by default (the grain hides the rest); W= H= for another size.
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
FRAMES_DIR=out/eidolon-film/frames
OUT=docs/samples/eidolon-film
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-askel-prologue askel-trial askel-binding}"
for film in $FILMS; do
  start=$(date +%s)
  rm -rf "$FRAMES_DIR/$film"
  python3 tools/eidolon-film/film.py "$film" "$FRAMES_DIR"
  rendered=$(date +%s)
  python3 tools/eidolon-film/post.py "$film" "$FRAMES_DIR" out/eidolon-film
  cp "out/eidolon-film/$film.webm" "out/eidolon-film/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
python3 tools/eidolon-film/sheet.py out/eidolon-film "$OUT" $FILMS
