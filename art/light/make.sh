#!/bin/bash
set -eo pipefail
cd "$(dirname "$0")"
scan=source/textures/grey_plaster_02
mkdir -p "$scan"
for map in diff nor_gl; do
  file="$scan/${map%_gl}.jpg"
  [ -f "$file" ] || curl -fsSL -o "$file" "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/grey_plaster_02/grey_plaster_02_${map}_2k.jpg"
done
node export.mjs
blender -b --factory-startup --python-exit-code 1 --python bake.py | grep -E 'BAKED|Error|Traceback|File '
python3 pack.py
node pack.mjs
