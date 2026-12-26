# Festival plaza

[Concept comparison](comparacion.jpg) · [Construction details](detalles.jpg) · [Near and far](distancias.jpg) · [On foot](recorrido.jpg)

![Night view along a Tianguis aisle in the game](noche.jpg)

| File | Triangles across the ten source meshes | Bytes |
|---|---:|---:|
| [Near GLB](plaza.glb) | 39,656 | 1,491,696 |
| [Far GLB](plaza-lejos.glb) | 6,636 | 368,436 |

The [Blender file](plaza.blend) has seven collections of models, packed textures, lights and 12 review cameras. The game reads each named node and its origin in meters, then draws repeated objects as instances. The two GLBs use Meshopt and WebP.

| Object | Placements | Near per mesh | Far per mesh |
|---|---:|---:|---:|
| Tianguis stall, three fabric variants | 34 | 2,240 | 278 |
| Newsstand | 38 | 1,088 | 228 |
| Freight crate | 16 | 568 | 12 |
| Service tent | 1 | 9,806 | 2,518 |
| Stage | 1 | 7,364 | 1,366 |
| Flag and plinth | 1 | 4,222 | 962 |
| Ofrenda | 1 | 9,804 | 632 |
| Paving | 1 | 84 | 84 |

## How the map sets the shape

- [Stalls and newsstands](../../concept/zocalo/noche/kit-puestos.png) keep the existing counter, post and roof footprints. The goods sit on 1.25 m counters. The [shop interiors](../../concept/zocalo/noche/kit-comercio.png) already belong to the approved [Portales](../portales), [Hotel](../hotel) and [Monte de Piedad](../monte-de-piedad) models. The new 1.4 m shipping crates use their cedar and ironwork.
- The [service tent](../../concept/zocalo/noche/kit-carpa.png) encloses the playable 15 × 11 m footprint. Four doorways and the gaps between three tables and a tall case follow the map. The stage uses one central 5 m staircase with four risers to reach +1.35 m.
- The [flagpole](../../concept/zocalo/noche/kit-bandera.png) reaches 30 m. The cloth in the GLB is still: the game takes its fabric and moves it in the wind with [src/flag](../../../src/flag). The base has steps on the east and west, with the upper landing at +1.95 m. The [Ofrenda](../../concept/zocalo/noche/kit-ofrenda.png) supports the existing cube skull at +4.75 m. The game places it once, along with the other approved goods.
- Paving covers 82 × 74 m at +0.15 m, with two 5 × 3 m openings for the subway.

## Verification

All 2,432 boxes retain their dimensions and order. The 2,365 solids have the same route signature. Both GLBs passed validation. Downward rays across all 12 treads found a maximum height error below 0.2 mm over 504 samples per model. The player paths had clear headroom at 4,346 samples per model.

Six routes covered 311.46 m in 43 movement segments with each level of detail. The character crossed both sections of the Tianguis, used all four tent entrances, climbed and descended the stage, passed the pole on both sides and walked around the Ofrenda without jumping. Three bot matches finished without a path stall.

## Scene check

The table shows peak triangles with shadows and peak draw calls excluding shadows. Each quality setting covers 20 positions, eight directions and two arrangements of all eight characters. One clusters the cast next to the camera. All detailed buildings were available. The download column measures a separate cold start through the first spawn.

| Quality | Plaza | Catedral forecourt | Sagrario | All locations | Draw calls | Through spawn |
|---|---:|---:|---:|---:|---:|---:|
| Low | 586,958 | 756,757 | 801,236 | 908,208 | 197 | 46.86 MB |
| Medium | 984,406 | 1,154,441 | 1,181,130 | 1,181,130 | 251 | 46.86 MB |
| High | 989,718 | 1,176,501 | 1,217,720 | 1,267,198 | 258 | 49.77 MB |

## Origin

Original Blender models with project stone, wood, vines and flowers. The stitched fabrics, cut paper, illustrated flag, stage curtain and fictional newspaper were made for Open Combat. No new third-party content. Tripo usage was 0 credits. See the [model license](../../modelos/LICENSE.md).
