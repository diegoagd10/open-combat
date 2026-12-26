# Bounced light of the Portales

A trial for the Ultra quality: the light of the lanterns, the neon tubes and the moon bounces between the walls, the floor and the ceiling of the Portales and their street. Low, Medium and High do not load anything from this folder.

## How it works

- `export.mjs` opens the game's own map in Chromium and saves its surfaces, colors and lamps.
- `bake.py` measures the light in Cycles at one point every half meter, in six directions. It also saves how much of the lamps' light reaches each point, so the arches and the walls cast soft shadows.
- `pack.py` balances the light for the game's look and `pack.mjs` writes `portales.webp`. It also writes `detail.webp`, the grain and stains of the plaster and stone.
- `src/bounce.ts` loads both files and `src/ultra.ts` uses the grain. `area.json` sets the area and the distance between points.

`make.sh` rebuilds both files in about two minutes. It needs Blender 5.3, an NVIDIA card with OptiX, NumPy and Chromium. Run it again when the Portales, their street or their lamps change.

## Credits and license

`portales.webp` comes from the game's own models, so it has [their license](../modelos/LICENSE.md).

`detail.webp` is made from [grey_plaster_02](https://polyhaven.com/a/grey_plaster_02) by Poly Haven, under the [CC0](https://polyhaven.com/license) license, which allows any use.
