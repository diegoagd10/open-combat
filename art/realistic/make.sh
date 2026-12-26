#!/bin/bash
set -e
cd "$(dirname "$0")"
run() { blender -b --factory-startup --python-exit-code 1 --python "$1" 2>&1 | grep -E 'BUILT|BAKED|TRIANGLES|Error|Traceback|File ' | grep -v 'HIP' ; }
node fetch.mjs
run build.py
run bake.py
run sky.py || true
run export.py
node pack.mjs
