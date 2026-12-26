#!/bin/sh
cd /home/dagd/projects/open-combat-3d/personajes
V=/home/dagd/projects/open-combat-3d/personajes/cuadros
F=/usr/share/fonts/Adwaita/AdwaitaSans-Regular.ttf
nombre() { case $1 in capitan) echo "EL CAPITÁN";; cuervo) echo "CUERVO";; compa) echo "EL COMPA";; comandante) echo "EL COMANDANTE";; esac; }
for q in "$@"; do
  for f in tripo blender; do
    [ "$(find $V/$q-$f -name '*.png' -size +100k 2>/dev/null | wc -l)" = 808 ] || ./blender1.sh video.py -- $q $f 2>&1 | grep -E "Error|CUADROS"
  done
  nice -n 19 ffmpeg -v error -y -threads 4 -framerate 30 -i $V/$q-tripo/%04d.png -framerate 30 -i $V/$q-blender/%04d.png -filter_complex "[0][1]hstack,drawbox=x=958:y=0:w=4:h=ih:color=white@0.5:t=fill,drawtext=fontfile=$F:text='TRIPO':fontsize=52:fontcolor=white:x=480-tw/2:y=36:box=1:boxcolor=black@0.45:boxborderw=16,drawtext=fontfile=$F:text='BLENDER':fontsize=52:fontcolor=white:x=1440-tw/2:y=36:box=1:boxcolor=black@0.45:boxborderw=16,drawtext=fontfile=$F:text='$(nombre $q)':fontsize=40:fontcolor=white:x=(w-tw)/2:y=h-76:box=1:boxcolor=black@0.55:boxborderw=14,format=yuv420p" -c:v libx264 -preset medium -crf 17 -threads 4 -movflags +faststart videos/$q-tripo-vs-blender.mp4 && rm -f $V/$q-tripo/*.png $V/$q-blender/*.png
  ls -la videos/$q-tripo-vs-blender.mp4
done
