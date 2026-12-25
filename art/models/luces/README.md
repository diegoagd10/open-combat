# Lights after the blackout

[Concept and Blender](comparacion.jpg) · [Before and after](visibilidad.jpg) · [Near and far](distancias.jpg) · [Walkthrough](recorrido.jpg)

![A connection box, the wall lantern and the toll sign in the game](noche.jpg)

## Fixtures

| [Blender source](luces.blend) | Placements | [Near GLB](luces.glb) | [Far GLB](luces-lejos.glb) |
|---|---:|---:|---:|
| Connection box | 16 | 1,890 | 328 |
| Wall lantern | 30 | 1,658 | 176 |
| Cyan tube | 23 | 484 | 64 |
| Magenta tube | 20 | 484 | 64 |
| Serpent sign | 7 | 3,610 | 1,242 |
| Triangles across the five source meshes | 96 instances | 8,126 | 1,874 |
| File size | | 321,476 bytes | 65,944 bytes |

The [power study](../../concept/zocalo/noche/kit-energia.png) guided the shape of the copper cage, the chipped turquoise door and the bent glass. Each toll sign has a dark enamel backing that follows the serpent. The tubes keep their brackets at both distances. The game places the five meshes by their exported pivots and shares their geometry across the map.

The kit includes six review cameras, packed textures and the [panoramic sky](cielo.webp) in a separate Blender world. The two GLBs use Meshopt and WebP.

## Night pass

The moon casts shadows. A pool of five local lights follows the camera. Each light fades as its distance approaches that of the sixth source. The glass and the light it casts on nearby surfaces remain visible when the dynamic light fades.

At load time the game builds a 400 × 340 × 16 volume of colored light. It covers the map at 50 cm horizontally and 1 m vertically. The RGB channels store diffuse light, including the candles, column tubes and porch lights visible in the [Catedral study](../../concept/zocalo/noche/02-catedral.png). The alpha channel stores a tighter highlight for wet pavement. The pavement shader samples it along the reflected view direction. The parked vehicles mask these highlights. The effect approximates wet surfaces in the same draw pass.

## Visibility

The [comparison](visibilidad.jpg) uses the game camera at 1920 × 1080 on Medium. At 38 locations, each team faced an opponent with the same pose and camera before and after the night pass. The test covers the subway, the excavation at Ruinas, the upper bridge, the nave of the Catedral, Portales, the Tianguis, the tent and the south road.

For each of the 76 pairs the test isolated the visible opponent using a separate silhouette mask. It compared each pixel with the same view after hiding that opponent. The score is the median absolute difference in displayed luma, using 0.2126 R + 0.7152 G + 0.0722 B on a 0–255 scale. It measures contrast in these views. It cannot establish visibility from every possible angle.

| Per-view luma separation | [Before](https://github.com/diegoagd10/open-combat/pull/48) | [After](https://github.com/diegoagd10/open-combat/pull/49) |
|---|---:|---:|
| Median across 76 views | 40.1 | 48.7 |
| Lowest across 76 views | 12.9 | 20.9 |
| Nave, facing The Serpent | 15.9 | 54.6 |
| Nave, facing The Grid | 16.2 | 41.0 |
| Tunnel bend, facing The Serpent | 19.7 | 39.5 |
| Tunnel bend, facing The Grid | 15.7 | 29.8 |

## Verification

- The GLBs passed validation. The near and far versions each form five connected assemblies. The 361 anchor samples per version met their support within 1.4 mm.
- The map has the same 2,432 boxes, including 2,365 solids, in the same order. All ten electrical boxes at the bridges stay inside the pier footprints. The six wall boxes project at most 6.3 cm beyond the perimeter. Projecting lanterns and neon signs sit above head height.
- The character walked 1,055.72 m in 169 segments per version. Both sets cleared all 14,731 route samples at player height. Three seeded matches finished without a stuck bot.
- Visibility culling submitted fewer triangles in 258 of 312 camera views. All 312 paired images matched pixel for pixel.

## Scene check

The three settings each cover 20 positions, eight directions and two arrangements of eight characters. Peak triangle counts include shadows. Draw calls exclude shadows. The last column measures a separate cold start through the first spawn.

| Quality | Plaza | Catedral forecourt | Sagrario | All locations | Draw calls | Through spawn |
|---|---:|---:|---:|---:|---:|---:|
| Low | 626,042 | 792,511 | 839,264 | 942,610 | 216 | 49.94 MB |
| Medium | 1,022,962 | 1,192,553 | 1,229,556 | 1,229,556 | 275 | 49.94 MB |
| High | 1,028,274 | 1,214,613 | 1,266,146 | 1,318,856 | 281 | 52.85 MB |

## Origin

The meshes, marigold stencil and cloud panorama are original Open Combat work made in Blender with project materials. Tripo usage was 0 credits. See the [model license](../../modelos/LICENSE.md).
