# Streets, bridges and subway

[Street comparison](comparacion.jpg) · [Subway comparison](metro.jpg) · [Details](detalles.jpg) · [Near and far](distancias.jpg) · [On foot](recorrido.jpg)

![Night view of an opening in the forecourt fence in the game](noche.jpg)

| File | Triangles across the 22 source meshes | Bytes |
|---|---:|---:|
| [Near GLB](calle.glb) | 49,566 | 2,080,164 |
| [Far GLB](calle-lejos.glb) | 11,228 | 515,740 |

The [Blender scene](calle.blend) contains 213 placements with linked geometry, packed textures, lights and 20 review cameras. The neighboring plaza floor is a reference for the two stair openings. The game loads that floor from the [plaza set](../plaza) and places the 22 street meshes using their exported pivots. Both GLBs use Meshopt and WebP.

## Street level

- The [street studies](../../concept/zocalo/noche/kit-calle.png) informed 25 concrete barriers, seven trees, 20 iron fence sections and 68 stone planters. Each of the 63 hedges and five flower beds fits 25 cm inside its rim. The tree grates sit at pavement level.
- [Roads and walls](../../concept/zocalo/noche/kit-muros.png) follow the holes in the ground and the footprints of the approved buildings. The perimeter and the two blind blocks close the same edges of the playable area.
- [Nine bridges](../../concept/zocalo/noche/kit-puentes.png) use six deck designs. Three share the 8 m span and two share the 16 m span. The 2 m connection between the Catedral and the Sagrario has a 3 m clear width. The east crossing includes the 70 cm extension at the Palacio Nacional doorway. The [tenth crossing](../ruinas) leads to Ruinas.

## Underground

Each [subway stairwell](../../concept/zocalo/noche/kit-metro.png) fits a 5 × 3 m opening. Thirteen 30 cm risers connect +0.15 m and −3.75 m. A yellow strip guides the player through two concourses and the 4.5 m diagonal passage. Three pillars and four cabinets alternate sides.

The renderer projects bounds onto the street slab. A view through either stairwell or the excavation keeps the object visible. Of 312 views checked against a version with occlusion disabled, 248 drew fewer triangles. All 312 pairs produced identical pixels.

## Verification

- All 2,432 boxes, including the 2,365 solids, have their original geometry and order. The navigation signature is unchanged.
- Both GLBs passed validation. Walkable surfaces matched the map within 8 mm at 6,500 samples across the bridges and within 5 mm at 1,092 samples across the stairs per file. Tests also checked 210 points on the seven obstacles per file.
- On foot the character covered 447.49 m in 75 segments with each level of detail. Both directions of the subway accounted for 231.05 m. The route also crossed the nine bridges, the forecourt and the streets without a jump. Both meshes left 6,244 samples clear at player height.
- Three seeded matches finished without a stuck bot.

## Scene check

For each quality setting, 20 camera positions, eight directions and two arrangements of eight characters cover 320 views. Peaks include shadows for triangles and exclude shadows for draw calls. The download column measures a separate cold start through the first spawn.

| Quality | Plaza | Catedral forecourt | Sagrario | All locations | Draw calls | Through spawn |
|---|---:|---:|---:|---:|---:|---:|
| Low | 618,390 | 782,049 | 829,090 | 932,564 | 211 | 49.45 MB |
| Medium | 1,015,310 | 1,182,091 | 1,219,382 | 1,219,382 | 270 | 49.45 MB |
| High | 1,020,622 | 1,204,151 | 1,255,972 | 1,303,928 | 276 | 52.36 MB |

## Origin

Modeled in Blender. New original textures include the asphalt, curb paint, drain covers, cracked plaster, foliage, electrical warning, barrier stripes, wall tiles and tactile paving. The other materials and the bridge hardware come from this project. No new third-party content. Tripo usage was 0 credits. See the [model license](../../modelos/LICENSE.md).
