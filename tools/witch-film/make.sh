#!/bin/sh
# WITCH-FILM (docs/notes/witch-film.md): renders the Frost Witch's two films and finishes them into docs/samples/witch-film/.
#   sh tools/witch-film/make.sh [film ...]   (default: both; RESUME=1 carries on a render cut short; POST_ONLY=1 only finishes)
# Needs what the Eidolon films' make.sh needs (bpy, numpy, pillow, fonttools, brotli, ffmpeg, lavapipe on a machine with no graphics
# card). W= H= SAMPLES= for a quicker pass (W=360 H=640 SAMPLES=3 is the first cut's; the finish scales it to 720 x 1280); PAR=2 renders
# both films side by side.
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
FRAMES_DIR="${FRAMES_DIR:-out/witch-film/frames}"
OUT=docs/samples/witch-film
mkdir -p "$FRAMES_DIR" "$OUT"
FILMS="${*:-witch-winter witch-joins}"
one() {
  film=$1
  start=$(date +%s)
  if [ -z "$POST_ONLY" ]; then
    [ -n "$RESUME" ] || rm -rf "${FRAMES_DIR:?}/$film"
    # (in chunks of sixty frames a process: the software driver falls over after a hundred or so)
    tries=0
    while :; do
      set +e
      CHUNK=60 RESUME=1 python3 tools/witch-film/film.py "$film" "$FRAMES_DIR"
      code=$?
      set -e
      [ $code -eq 0 ] && break
      tries=$((tries + 1))
      [ $tries -gt 40 ] && { echo "$film: gave up after $tries chunks"; exit 1; }
    done
  fi
  rendered=$(date +%s)
  python3 tools/witch-film/post.py "$film" "$FRAMES_DIR" out/witch-film
  cp "out/witch-film/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
}
for film in $FILMS; do
  if [ "${PAR:-1}" -gt 1 ]; then one "$film" & else one "$film"; fi
done
wait
python3 tools/eidolon-film/sheet.py out/witch-film "$OUT" $FILMS
