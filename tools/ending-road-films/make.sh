#!/bin/sh
# ENDING-ROAD-FILMS (docs/notes/ending-road-films.md): renders the ending and the Long Road's films and finishes them into
# src/films/ (MP4, H.264 and AAC), with a contact sheet each in docs/samples/ending-road-films/.
#   sh tools/ending-road-films/make.sh [film ...]     (default both; RESUME=1 carries on a render cut short; RENDER=0 only finishes)
# Needs what tools/eidolon-film/make.sh needs: pip install bpy numpy pillow fonttools brotli; ffmpeg; lavapipe on a machine with no
# graphics card. Uses that kit's stage.py, props.py and sheet.py as they are.
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
WORK=out/ending-road-films
FRAMES_DIR=$WORK/frames
OUT=docs/samples/ending-road-films
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-the-ending the-long-road}"
for film in $FILMS; do
  start=$(date +%s)
  if [ "${RENDER:-1}" != 0 ]; then
    [ -n "$RESUME" ] || rm -rf "$FRAMES_DIR/$film"
    # (sixty frames a process, each carrying on from the last: the software driver gives way after a hundred or so in one process)
    tries=0
    while :; do
      set +e
      CHUNK=60 RESUME=1 python3 tools/ending-road-films/films.py "$film" "$FRAMES_DIR" > "$WORK/$film.log" 2>&1
      code=$?
      set -e
      [ $code -eq 0 ] && break
      tries=$((tries + 1))
      echo "$film: chunk $tries ($(ls "$FRAMES_DIR/$film" | wc -l) frames)"
      [ $tries -gt 60 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
    done
  fi
  rendered=$(date +%s)
  python3 tools/ending-road-films/post.py "$film" "$FRAMES_DIR" "$WORK"
  # (the films the game ships go in src/films/, which build.mjs copies and caches offline; the samples folder keeps the contact sheets)
  mkdir -p src/films
  cp "$WORK/$film.mp4" src/films/
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
python3 tools/eidolon-film/sheet.py "$WORK" "$OUT" $FILMS
