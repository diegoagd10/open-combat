# Temple ruins and west bridge

[Concept comparison](comparacion.jpg) · [Near and far](distancias.jpg) · [Turntable](giro.mp4) · [Walkthrough](paseo.mp4) · [Route photos](recorrido.jpg)

![Night view from the excavation in the game](noche.jpg)

| File | Triangles | Bytes |
|---|---:|---:|
| [Near GLB](ruinas.glb) | 56,130 | 2,511,940 |
| [Far GLB](ruinas-lejos.glb) | 11,478 | 396,184 |

[Blender source](ruinas.blend) includes packed textures, labeled collections, studio lighting and eight cameras. Both GLBs use world coordinates in meters, Meshopt compression and WebP textures. The far mesh keeps the full stair runs and drops small fasteners, bevels, extra vegetation and normal maps.

## Where the plan sets the shape

The [temple study](../../concept/zocalo/noche/kit-ruinas.png) shows a freestanding pyramid. The playable site sits inside a 30 × 32 m enclosure. Five steps descend to −1.35 m from the south. Two flights of 18 steps each reach +4.15 m. Their landings follow the +0.15, +2.15 and +4.15 m terraces. The wall lights sit in the risers to leave the edges clear.

The [upper crossing](../../concept/zocalo/noche/kit-puentes.png) spans 41 m. Six piers support the deck. Nine screens and three crates alternate between sides. The two shrines are solid cover with a 2 m passage between them. The south connection uses the existing bridge, which belongs to the street set.

## Verification

- Compared all 2,432 map boxes with the baseline. The 2,365 solids, their order and the route signature are unchanged.
- Sampled 2,969 points per GLB along the steps, decks and approaches. The largest surface error was 1.06 cm. The headroom checks found no obstruction.
- Walked three routes totaling 207.98 m per model using the game controls in Chromium. The video follows the 133.30 m route from the south gate to the adjoining chapel. No jumps were needed.
- The three seeded bot matches finished without a path stall. The four project checks ran. The return test also reproduces a pointer lock race on the base branch. It passes with Playwright actions spaced 125 ms apart.

## Scene check

Peak triangles include shadows. The draw column is the highest number of non-shadow submissions. Counts come from 20 camera positions × eight headings × two distributions of eight characters per quality. One distribution deliberately clusters all eight near the camera. These are stress views with all detail files available. Download sizes cover the separate cold start through the first spawn, before visiting the other parts of the map.

| Quality | Plaza | Cathedral forecourt | Chapel | All locations | Draw calls | Through spawn |
|---|---:|---:|---:|---:|---:|---:|
| Low | 565,556 | 718,321 | 763,760 | 886,718 | 188 | 44.99 MB |
| Medium | 965,176 | 1,128,929 | 1,150,580 | 1,150,580 | 242 | 44.99 MB |
| High | 965,176 | 1,141,731 | 1,187,170 | 1,216,770 | 248 | 47.90 MB |

On Medium the same peak was 2,056,373 before the map changes. The renderer now checks sight lines against continuous walls and slabs, culls repeated objects individually, batches compatible static materials and casts moon shadows from simple volumes. Full models stream in while the distant versions remain visible.

## Origin

Original Blender work with the project’s stone, paving, crate, vine and flower materials and new textures for the relief, plaster and bridge. No new third-party assets. Tripo usage was 0 credits. See the [model license](../../modelos/LICENSE.md).
