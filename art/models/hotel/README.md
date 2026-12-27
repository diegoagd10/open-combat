# Zócalo Hotel

[PR #36](https://github.com/diegoagd10/open-combat/pull/36) · [Compare with the art](comparacion.jpg) · [360° turntable](giro.mp4) · [Walkthrough with Luz](paseo.mp4) · [See the full route](recorrido.jpg) · [Open in Blender 5.3](hotel.blend)

![Northeast corner of the Hotel with the curved balconies, the wine-colored awning and the lanterns lit](esquina.jpg)

The Hotel occupies the southwest corner of the map. It has two entrances to the north and one to the east, next to the reception. At the back of the south hall, the staircase goes up to the gallery that connects with the Portales and the Ayuntamiento. Diego approved the model and it is already on the playable map.

| Model for Three.js | Triangles | Size | Materials | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Full](hotel.glb) | 58,688 | 2.98 MB | 35 | 2,975,128 |
| [Distant](hotel-lejos.glb) | 20,206 | 0.74 MB | 33 | 739,368 |

The upper windows were enlarged later, from 2 × 1.70 m to 2.40 × 2.20 m, so that players can jump out. The upper inner walls that crossed a window were moved to the solid wall beside it. The Blender file has the same change. The images, videos and reviews on this page are from before it. The [window test](../../../tests/windows.test.mjs) checks the result.

The [comparison of both GLBs](distancias.jpg) repeats five views with the same camera and light. The distant version keeps the entrances, the grilles, the planters, the stair carpet and the cover. It simplifies the ironwork, the moldings, the lanterns and the furniture.

## From the art to the map

The [facades kit](../../concept/zocalo/noche/kit-fachadas.png) shows an entrance at the corner, two rows of balconies and a segmented awning. Three adjustments were made to keep the walkable areas.

- The round corner is a glazed bay on the map's square plinth. The open doors are on the [north facade](frente.jpg) and the [east side](costado.jpg). The north awning sits below the slab of the Portales bridge.
- The highest row of windows is decorative. The three-level rhythm of the drawing is kept within the map's two floors. The gallery balconies leave the ten open windows clear.
- The key board, the guest book, the lamp and the bell of the [shops kit](../../concept/zocalo/noche/kit-comercio.png) are built into the east wall. The two counters that serve as cover keep their measurements and positions. The flowerpots of the bay sit in the plinth to leave the sidewalk clear.

![The facade and the reception next to the two references from the concept art](comparacion.jpg)

## Map measurements

The dimensions were taken from [the Hotel function](../../../src/zocalo.ts#L149-L166), [the two bridges](../../../src/zocalo.ts#L413-L418) and [the map builder](../../../src/builder.ts). Both GLBs load at the map's origin, in meters, with Y up and without rotation or scale changes. The Three.js coordinates (X, Y, Z) correspond to (X, −Z, Y) in Blender.

| Element | Limits on the map, in meters | Measurement |
| --- | --- | --- |
| Building | X 0–36, Z 138–170 | 36 × 32 m |
| Ground floor | Floor at 0.15, ceiling at 3.85 | 3.70 m clear between slabs |
| Upper floor | Floor at 4.15, ceiling at 8.80 | 4.65 m between slabs, rooftop at 9.20 m |
| Two north entrances | X 6–9 and 26–29 | 3 × 2.90 m each |
| East entrance | Z 149–152 | 3 × 2.90 m |
| Staircase of 14 steps | Rises from X 13 to 7 at Z 166.40–168.80 | 6 × 2.40 m |
| Stairwell | X 7–13.50, Z 166.40–168.80 | 6.50 × 2.40 m, 1 m railing |
| Portales bridge | North, X 24–27, Z 130–138 | 3 × 2.70 m passage, 8 m bridge |
| Ayuntamiento bridge | East, X 36–52, Z 156–159 | 3 × 2.70 m passage, 16 m bridge |
| Open windows | Five to the north and five to the east, from 5.05 to 7.25 in height | 2.40 × 2.20 m each |

The partitions leave three passages per floor, two 2.50 m wide and one 3 m wide, all 2.90 m high. On the ground floor there are two 5 × 1.10 × 1.10 m counters and four cover crates. On the upper floor there are another five. The nine crates are four travel trunks and five boxes, all 1.40 m per side.

The [view without the roof](sin-cubierta.jpg) shows the layout of the gallery. For that view the rooftop slab, the upper beams and their lanterns were hidden. In the [two floors](plantas.jpg) the collisions are overlaid on sections of the full GLB. The map provides both bridges and the sidewalk. When replacing the visible geometry, keep the outer strip of the sidewalk and avoid duplicating it under the floor.

![Lobby, counter, clock and key board next to the east exit](vestibulo.jpg)

## Close review

[Arches, awnings and balconies from the front and from below](detalles.jpg) · [Walls and beams](muros-y-vigas.jpg) · [Reception, luggage and upper exits](interior.jpg) · [Staircase](escalera.jpg) · [Gallery](galeria.jpg)

The arch rings are continuous. The frames join the jambs and the lintel in a single piece. The open cedar leaves fold back into the jambs. The lobby lanterns hang from the beams and the four long keys on the board have volume.

In Blender, the normals, the continuity of the pieces and the two supports of each beam were reviewed, 125 in the full model and 47 in the distant one. No loose pieces were left. In both GLBs, the texture coordinates and the color were compared at 2,646 joining points of the stucco.

## Passage tests

- 53 checks were made per GLB after decompressing it. They cover the three entrances, the six interior passages, the ten open windows, the two upper exits, the slabs and railings of both bridges, the 14 steps, the landing and the 11 pieces of cover. The maximum deviation of the steps and the cover was below 0.30 mm.
- On a 2 cm grid, the floors and surfaces of the model were compared with the character's space, 0.35 m in radius and 1.80 m tall. 4,785,048 positions per GLB were checked with a 3 mm tolerance. Zero gaps and zero added obstacles were found.
- The [game's physics](../../../src/physics.ts) completed 200 tests with Luz. They include walks in both directions through the center and the sides of each entrance, the staircase and the bridges, as well as laps around the 11 pieces of cover.
- In a temporary build of `mapa.html`, only the visible geometry of the Hotel and of the sidewalk that coincides with its floor was replaced. With the controls, the shoulder camera and the collisions of `main`, Luz walked **416.31 m in a row with each GLB**. She went up and down the staircase and crossed both bridges and back. She kept contact with the ground during the 5,809 simulation steps of each test.

The [24-second video](paseo.mp4) gathers eight shots with supporting light. The [walkthrough sheet](recorrido.jpg) shows the continuous route and the captures. The last row repeats the east entrance with the game's original lighting, first with the map's boxes and then with each GLB.

![Luz's route through the Hotel, the Ayuntamiento and the Portales with the game's camera](recorrido.jpg)

## Files and origin

The Hotel was modeled in Blender with **0 Tripo credits**. Arches, windows, balconies and lanterns from the Portales and the Monte de Piedad were adapted. The stone, the checkerboard floor, the wood and the ironwork come from the project. The awnings, the signs, the carpets and the key board were prepared for the Hotel.

The [Blender file](hotel.blend) holds 33 packed images and 203 objects that use 100 meshes. The eight exterior wall lamps share a mesh. The `Presentación · solo Blender` collection contains the lights and the 56 review cameras.

The architecture views were rendered in Cycles. The [15-second turntable](giro.mp4), the floor plans and the distance comparison show the GLBs in Three.js. Both videos are 1280 × 720 H.264 at 24 frames per second.

Both GLBs use the same compression as the Catedral, with quantization, Meshopt and embedded WebP textures. They load with `GLTFLoader` and `MeshoptDecoder`. They were exported without cameras, lights or studio background. The Khronos validator reported zero errors and zero warnings in both files.

## License

Copyright © 2026 diegoagd10. All rights reserved. The [open-combat model license](../../modelos/LICENSE.md) applies to the models, the images and the videos.

The walkthrough uses Luz and the [project's animations](../../modelos/README.md#origin). The `Trotar` animation adapts a capture from the [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), by ACCAD, The Ohio State University, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The motion captures keep [their credits and licenses](../../modelos/LICENSE.md#third-party-motion-capture).
