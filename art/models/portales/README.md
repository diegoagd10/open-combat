# Zócalo Portales norte and sur

[PR #23](https://github.com/diegoagd10/open-combat/pull/23) · [Compare with the art](comparacion.jpg) · [360° turntable](giro.mp4) · [Walk through the Portales](paseo.mp4) · [Walkthrough route](recorrido.jpg) · [Open in Blender 5.3](portales.blend)

![Gallery and upper floor of the north block, with the south block in the background](fachada-norte.jpg)

Each file contains **both blocks**. The two galleries face east, toward the plaza. The six shops open under the arcade. Diego approved the model and it is already on the playable map.

| Model for Three.js | Triangles | Size | Materials | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Full](portales.glb) | 60,533 | 2.88 MB | 22 | 2,880,468 |
| [Distant](portales-lejos.glb) | 20,123 | 0.55 MB | 22 | 546,136 |

The upper windows were enlarged later, from 2 × 1.70 m to 2.40 × 2.20 m, so that players can jump out. The upper inner walls that crossed a window were moved to the solid wall beside it. The Blender file has the same change. The images, videos and reviews on this page are from before it. The [window test](../../../tests/windows.test.mjs) checks the result.

The [comparison of the two GLBs](distancias.jpg) uses the same cameras in Three.js. The distant version keeps the silhouette, the two floors, the openings, the staircases, the counters and the crates. It reduces the segments of the arches and simplifies moldings, beams, lanterns and display cases. It is best to switch to the full model when approaching the shops.

![Facades of the two blocks seen from the plaza](frente.jpg)

## Map measurements

The coordinates follow [the function that generates the Portales](../../../src/zocalo.ts#L93-L132), [the position of each block](../../../src/zocalo.ts#L581-L582) and [the map builder](../../../src/builder.ts). The GLBs load at the origin, in meters, with Y up, without rotation or scale changes. In Blender, the map's axes (X, Y, Z) correspond to (X, −Z, Y).

| Element | North | South |
| --- | --- | --- |
| Footprint with gallery | X from 0 to 36, Z from 46 to 84 | X from 0 to 36, Z from 92 to 130 |
| East entrances, at Z | 50–52.5, 63–66 and 76–78.5 | 96–98.5, 109–112 and 122–124.5 |
| Staircase of 14 steps, at X from 1.2 to 3.4 | Rises from Z 68 to 62 | Rises from Z 114 to 108 |
| Upper access to the north | X 22–25 toward the Monte de Piedad | X 16–19 toward Portales norte |
| Upper access to the south | X 16–19 toward Portales sur | X 24–27 toward the Hotel |

- The ground floor is at 0.15 m and the upper floor at 4.15 m. The slab over the gallery rises to 4.20 m from X 30. The interior ceiling reaches 8.80 m and the roof 9.60 m. On both short sides there are 3 m doors at X 5–8 and 20–23.
- Each gallery is 6 m deep, from X 30 to 36. The 13 pillars per block form 12 arches. There are 2.083 m between shafts and 1.883 m between bases. The 12 counters are 1.10 m high and the 18 crates are 1.40 m cubes.
- The map provides the sidewalks and [the three 8 m bridges](../../../src/zocalo.ts#L395-L397). When replacing the visible geometry, keep the outer margin of the sidewalk and avoid duplicating the surface under the floors. All the game's collisions were kept during the tests.

The [view of both floors with the collisions overlaid](plantas.jpg) shows how the walls, the pillars, the furniture and the staircases match. The arrows mark the upper accesses.

## From the art to the map

The [shops kit](../../concept/zocalo/noche/kit-comercio.png) shows three arches and a shop. The facade repeats the module until it completes the two galleries of the plan. The upper floor follows the balconies of the [walls kit](../../concept/zocalo/noche/kit-muros.png). The checkerboard floor, the cedar and the light tubes also draw on the [shop interior reference](../../concept/zocalo/noche/04-monte-de-piedad.png).

- The top of the clear passage of each arch is stepped on the map. The stone curve keeps all that space. The capitals widen from 2.75 m up. The height at the center of the curve is 3.566 m and the central collision starts at 3.45 m.
- The display cases and the large Talavera planters are built into the walls, out of the corridor. The railings are below the 14 open windows and the glass fanlights above them. Each window leaves 2.40 × 2.20 m clear. The lit windows on the other sides are blind where the map has a wall.
- The shops kit has lanterns, without a bell or a coat of arms. The light fixtures hang from the beams and the ivy hangs from the cornices.

![Reference and model of the galleries, the shops and the whole](comparacion.jpg)

## Close review

[Arches and frames from the front and from below](detalles.jpg) · [Walls and beams of both floors](muros-y-vigas.jpg) · [North side](costado.jpg) · [Gallery](galeria.jpg) · [Entrance to a shop](tienda.jpg) · [Staircase](escalera.jpg)

Each stone arch ring forms a closed piece from springing to springing. The lintels of the frames share vertices with the jambs. In Blender, the normals, the joints, the lantern anchors and the continuity of the stucco were reviewed. Each block forms a connected whole, without loose pieces. In the full model, the support of the 320 ends of the 160 beams was checked, and in the distant one that of the 184 ends of its 92 beams.

![Joints of arches, frames and light fixtures](detalles.jpg)

## Passage tests

- In both decoded GLBs, the 24 arches were checked at four heights, along with the 14 ground floor doors, the 18 partition passages, the four accesses to bridges, the 14 windows, the 28 steps and the 30 pieces of cover. After compression, the maximum difference at the ends of the treads and the tops of crates and counters was 0.65 mm from the map's dimensions.
- The floor and the character's space were compared with the collisions on a 2 cm grid. The 11,986,887 positions checked per model were free of floor gaps and added obstacles. The character has a 0.35 m radius and is 1.80 m tall. The tolerance of the test was 3 mm.
- The [game's physics](../../../src/physics.ts) completed 390 walks in both directions. The center and two side paths were tested in each arch.
- In a temporary build of `mapa.html`, the visible volumes of both buildings were replaced with the full GLB. With the game's controls, the character walked **670.66 m in a row** through the arches, the shops, the two floors and the three bridges. The [gameplay video](paseo.mp4) gathers four short test shots. The route map shows the continuous walk. Supporting light was added to see the interior areas during the test. The neighboring buildings, the bridges and the character keep the prototype's look.
- The entrance from the street to the central shop was repeated with the forward key, the normal game loop and the original lighting. The last row compares the prototype with the two levels of detail when passing under the sixth arch.

![Route on both floors and captures of the test in Chromium](recorrido.jpg)

## Files and origin

The architecture, the arches, the balconies, the woodwork and the furniture were modeled in Blender. The project's stone, cedar, glass and ceramic materials were reused. The stucco, the checkerboard floor, the fabrics, the ironwork and the display case motifs were prepared for these Portales. **0 Tripo credits**.

The [Blender file](portales.blend) holds 19 packed images and 223 geometry objects that use 89 meshes. The 24 arches share the `03 · Arco corrido` mesh. Each of the 14 balconies has its own copy of `13 · Ventana al Zócalo`. The `Presentación · solo Blender` collection groups the lights and the 31 cameras, among them `Vista · arco-abajo`, `Vista · balcon-abajo` and `Vista · techo`.

Both GLBs use embedded WebP textures, quantization and Meshopt compression, like the Catedral. In Three.js they load with `GLTFLoader` and `MeshoptDecoder`. The Khronos validator reported zero errors and zero warnings in both files.

The architecture views were rendered in Cycles. The 15-second turntable, the floor plans and the distance comparison show the GLBs in Three.js. The GLBs were exported without cameras, presentation lights or studio bases. Both videos play at 24 frames per second.

## License

Copyright © 2026 diegoagd10. All rights reserved. The [open-combat model license](../../modelos/LICENSE.md) applies to the models, the images and the videos.
