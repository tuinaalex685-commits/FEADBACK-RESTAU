# Scène 3D « ticket flottant au-dessus de l'assiette »

Rendus utilisés par l'animation Remotion (`src/remotion/ParcoursFlottant.tsx`) :
`public/demo/3d/assiette.webp`, `ticket.webp` (deux calques transparents, même caméra) et `hero.webp` (image composée, affichée avant le chargement du lecteur).

Pour refaire les rendus (Blender 5.x et ffmpeg installés), depuis `app/` :

```sh
node scripts/blender/texture.mjs
ffmpeg -y -i scripts/blender/ticket-recto.png -filter_complex "color=c=0xF8F6F2:s=1056x1410[bg];[bg][0:v]overlay=120:120,format=rgb24" -frames:v 1 scripts/blender/ticket-tex.png
blender -b -P scripts/blender/scene.py -- hero.png
blender -b -P scripts/blender/scene.py -- assiette.png calque=assiette
blender -b -P scripts/blender/scene.py -- ticket.png calque=ticket
for f in assiette ticket hero; do ffmpeg -y -i scripts/blender/$f.png -c:v libwebp -quality 82 public/demo/3d/$f.webp; done
```

Moteur EEVEE, fond transparent, 1200 × 1400. Les PNG intermédiaires ne sont pas versionnés.
