#!/bin/sh
# EIDOLON-FILM-Nivra (docs/notes/eidolon-film-nivra.md): renders Nivra's three films and finishes them into docs/samples/eidolon-film/.
#   sh tools/eidolon-film/nivra/make.sh [film ...]   (default: all three; RESUME=1 carries on a render cut short; POST_ONLY=1 only finishes)
# Needs what the shared make.sh needs (bpy, numpy, pillow, fonttools, brotli, ffmpeg, lavapipe on a machine with no graphics card).
set -e
cd "$(dirname "$0")/../../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
FRAMES_DIR=out/eidolon-film/frames
OUT=docs/samples/eidolon-film
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-nivra-prologue nivra-trial nivra-binding}"
for film in $FILMS; do
  start=$(date +%s)
  if [ -z "$POST_ONLY" ]; then
    [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
    # (in chunks of sixty frames a process, as the shared kit does: the software driver falls over after a hundred or so)
    tries=0
    while :; do
      set +e
      CHUNK=60 RESUME=1 python3 tools/eidolon-film/nivra/film.py "$film" "$FRAMES_DIR"
      code=$?
      set -e
      [ $code -eq 0 ] && break
      tries=$((tries + 1))
      [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
    done
  fi
  rendered=$(date +%s)
  python3 tools/eidolon-film/nivra/post.py "$film" "$FRAMES_DIR" out/eidolon-film
  cp "out/eidolon-film/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
python3 tools/eidolon-film/sheet.py out/eidolon-film "$OUT" $FILMS
