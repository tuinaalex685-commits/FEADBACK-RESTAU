#!/bin/sh
# Rend toute la série d'illustrations pour les deux restaurants, puis convertit en WebP.
# Usage (depuis app/) : sh scripts/blender/rendre-tout.sh "chemin/vers/blender"
B="${1:-blender}"
cd "$(dirname "$0")"
for theme in "verger F5B301" "terrasse 2F6B4F"; do
  set -- $theme
  for o in canari polaroids medaille epingle; do
    "$B" -b -P icones.py -- "$o" "$2" "rendus/$o-$1.png" 2>&1 | grep -E "RENDU|Error|Traceback"
    mkdir -p ../../public/demo/3d
    ffmpeg -loglevel error -y -i "rendus/$o-$1.png" -vf scale=720:-1 -c:v libwebp -quality 82 "../../public/demo/3d/$o-$1.webp"
  done
done
