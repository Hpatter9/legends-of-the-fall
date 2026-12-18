#!/bin/sh
# ENDING-ROAD-FILMS (docs/notes/ending-road-films.md): each ruler's cut of the ending, `the-ending-<ruler>.mp4`: the ending's frames
# shared (linked, not copied), only the king's shot (frames 504 to 647) rendered again with that ruler on the tower and graded again with
# the line in that ruler's name, encoded smaller (about 3.5 MB: they are fetched when due, not cached offline) into src/films/ending/.
# The Iron Stag's is the ending itself, src/films/the-ending.mp4. Run after make.sh has made the-ending.
#   sh tools/ending-road-films/rulers.sh [ruler ...]     (default: all ten; RENDER=0 only finishes)
set -e
cd "$(dirname "$0")/../.."
export VK_ICD_FILENAMES="${VK_ICD_FILENAMES:-/opt/lavapipe/lvp_icd.json}"
export SAMPLES="${SAMPLES:-4}"
WORK=out/ending-road-films
FR=$WORK/frames
OUT=src/films/ending
mkdir -p "$OUT"
KING_FROM=504
KING_TO=647
RULERS="${*:-iron_stag sun_viper frost_witch ash_empress rose_duchess moon_oracle storm_corsair gilded_necromancer ember_sovereign starlit_empress}"
for r in $RULERS; do
  film="the-ending-$r"
  start=$(date +%s)
  # (the Iron Stag's cut is the ending itself)
  [ "$r" = iron_stag ] && continue
  if [ "${RENDER:-1}" != 0 ]; then
    if [ ! -d "$FR/$film" ]; then
      cp -al "$FR/the-ending" "$FR/$film"
      for i in $(seq $KING_FROM $KING_TO); do rm -f "$FR/$film/f$(printf %04d "$i").png"; done
    fi
    tries=0
    while :; do
      set +e
      CHUNK=60 RESUME=1 python3 tools/ending-road-films/films.py "$film" "$FR" > "$WORK/$film.log" 2>&1
      code=$?
      set -e
      [ $code -eq 0 ] && break
      tries=$((tries + 1))
      [ $tries -gt 20 ] && { echo "$film: gave up"; exit 1; }
    done
  fi
  rendered=$(date +%s)
  # (the ending's graded frames linked in, the king's shot's taken out to be graded again)
  rm -rf "$WORK/$film-graded"
  cp -al "$WORK/the-ending-graded" "$WORK/$film-graded"
  for i in $(seq $KING_FROM $KING_TO); do rm -f "$WORK/$film-graded/f$(printf %04d "$i").png"; done
  KEEP=1 CRF="${CRF:-28}" RATE="${RATE:-850k}" python3 tools/ending-road-films/post.py "$film" "$FR" "$WORK"
  cp "$WORK/$film.mp4" "$OUT/"
  echo "$film: rendered in $((rendered - start)) s, finished in $(( $(date +%s) - rendered )) s"
done
