# Zócalo Monte de Piedad

[PR #29](https://github.com/diegoagd10/open-combat/pull/29) · [Compare with the art](comparacion.jpg) · [360° turntable](giro.mp4) · [Walk with the character](paseo.mp4) · [Walkthrough route](recorrido.jpg) · [Open in Blender 5.3](monte-de-piedad.blend)

![Upper gallery of the Monte de Piedad, with the courtyard on the left and the display cases on the right](galeria.jpg)

The building occupies the northwest corner of the map. The plaza entrance leads to the courtyard, and the north staircase goes up to the galleries that connect with the Catedral and the Portales. Diego approved the model and it is already on the playable map.

| Model for Three.js | Triangles | Size | Materials | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Full](monte-de-piedad.glb) | 60,720 | 2.88 MB | 36 | 2,877,288 |
| [Distant](monte-de-piedad-lejos.glb) | 20,493 | 0.68 MB | 33 | 684,912 |

The upper windows were enlarged later, from 2 × 1.70 m to 2.40 × 2.20 m, so that players can jump out. The upper inner walls that crossed a window were moved to the solid wall beside it. The Blender file has the same change. The images, videos and reviews on this page are from before it. The [window test](../../../tests/windows.test.mjs) checks the result.

The [comparison of the two GLBs](distancias.jpg) shows the same four framings in Three.js. The distant one keeps both floors, the passages, the windows, the 14 steps and the 11 pieces of cover. It simplifies the moldings, the arches, the ironwork and the inside of the display cases.

![Entrance from the plaza. To the left of the rose window is the upper access to the Catedral bridge](frente.jpg)

## Map measurements

The dimensions come from [the function that generates the Monte de Piedad](../../../src/zocalo.ts#L75-L91), [the bridges](../../../src/zocalo.ts#L394-L406) and [the map builder](../../../src/builder.ts). Both GLBs load at the origin, in meters, with Y up, without rotating or changing the scale. In Blender, the map's axes (X, Y, Z) correspond to (X, −Z, Y).

| Element | Limits on the map, in meters | Measurement |
| --- | --- | --- |
| Building | X 0–36, Z 0–38 | 36 × 38 m |
| Courtyard and roof opening | X 12–25, Z 12–26 | 13 × 14 m |
| Plaza entrance | East, Z 15–19 | 4 × 3.50 m |
| Two south entrances | X 8–11 and 27–30 | 3 × 2.90 m each |
| Staircase of 14 steps | Rises from X 12 to 6, at Z 1.2–3.4 | 6 × 2.20 m |
| Stairwell | X 6–12.5, Z 1.2–3.4 | 6.50 × 2.20 m |
| Exit to the Catedral | East, Z 20–23 | 3 × 2.70 m, 30 m bridge |
| Exit to the Portales | South, X 22–25 | 3 × 2.70 m, 8 m bridge |

- The ground floor goes from 0.15 to 3.85 m, the upper floor from 4.15 to 8.80 m, and the rooftop is at 9.20 m. The railing around the courtyard is 1 m high.
- The 14 pillars on each floor have 0.80 × 0.80 m bases. The six arches to the north and south leave 3.533 m between bases. The eight to the east and west leave 2.70 m.
- On the upper floor there are six open windows to the south and six to the east. Each one leaves 2.40 × 2.20 m clear between heights 5.05 and 7.25 m. The interior partitions have three passages on the ground floor and two on the upper one.

The [view of both floors](plantas.jpg) overlays the game's collisions on the model. The bridges and the sidewalk belong to the map. When replacing the visible geometry, keep the outer edge of the sidewalk and avoid duplicating its surface under the floor.

## From the art to the map

The checkerboard floor, the green stucco and the cedar beams follow the [pawnshop gallery in the concept art](../../concept/zocalo/noche/04-monte-de-piedad.png). On the upper floor, the cyan light of the courtyard contrasts with the magenta of the display cases. The [facade](fachada.jpg) follows the stone, the red stucco and the ivy-covered cornices of the [facades kit](../../concept/zocalo/noche/kit-fachadas.png).

- The map leaves a courtyard that is smaller, in proportion to the building, than the kit's. The roof reaches the edge of the opening. In the [view without the roof](sin-cubierta.jpg) the rooftop slab, the upper beams and their lamps were hidden to show the layout. The wooden leaves fold back into the jambs to keep the three entrances clear. The grilles sit on blind panels.
- The display cases of the [shops kit](../../concept/zocalo/noche/kit-comercio.png) are built into the walls. The six pieces of cover downstairs are two safes, three crates and the fountain. The five upstairs are safes. All keep the limits of the cube of 1.40 m per side.
- The [courtyard fountain](patio.jpg) occupies the cover at X 17–18.4 and Z 18–19.4. The Talavera plinth marks the base, and the brass finial reaches the four corners at 1.55 m from the map's origin.

![Gallery, facade, courtyard and furniture next to the project's concept art](comparacion.jpg)

## Close review

[Portal, arches and balconies from the front and from below](detalles.jpg) · [Stucco and beam supports](muros-y-vigas.jpg) · [South side](costado.jpg) · [Staircase](escalera.jpg)

The rose window has twelve petals carved in relief. The arch rings are continuous between supports and the jambs join the lintels. In Blender, the normals, the continuity of the stucco and the joints of the whole were checked. No loose pieces were left. The two supports of each of the 136 beams in the full model and the 88 in the distant one were checked.

![Relief of the rose window, entrances, courtyard arch and facade balcony](detalles.jpg)

## Passage tests

- 62 checks were made per GLB after decompressing it. They cover the 14 arches downstairs, the three entrances, the five interior passages, the two upper exits, the 12 windows, the 14 steps, the landing and the 11 pieces of cover. The maximum deviation of the steps and the cover was under 0.30 mm after quantizing the geometry.
- The character's space was compared with the floors and obstacles on a 2 cm grid. In the 5,300,902 positions checked per GLB, zero gaps and zero added obstacles were found. The character's 0.35 m radius and 1.80 m height were used, with a 3 mm tolerance.
- The [game's physics](../../../src/physics.ts) completed 272 movement tests. Each arch was walked through the center and along four side paths in both directions.
- In a temporary build of `mapa.html`, the visible geometry of the Monte was replaced with the full GLB. With the game's controls and collisions, the character walked **514.17 m in a row**. It crossed the 14 ground floor arches, went up and down the staircase and crossed both bridges and back.
- The [18-second video](paseo.mp4) gathers six shots with supporting light. The character, the bridges and the neighboring buildings keep the prototype's look. The [walkthrough sheet](recorrido.jpg) shows the full route. The last row repeats the entrance from the street with the original game loop and lighting, first in the prototype and then with each GLB.

![Walkthrough of both floors, captures of the character and comparison on the test map](recorrido.jpg)

## Files and origin

The architecture, the reliefs, the fountain and the furniture were modeled in Blender. The windows, the arches and the balconies of the Portales were adapted and project materials were reused, among them the stone, the cedar, the checkerboard floor and the ironwork. The illustrations in the display cases, the gallery canvas and the sign were prepared for this building. **0 Tripo credits**.

The [Blender file](monte-de-piedad.blend) holds 31 packed images and 322 geometry objects that use 114 meshes. The 28 courtyard arches use four variants of the same piece and each of the 12 balconies has its own copy of one mesh. The `Presentación · solo Blender` collection contains the lights and the 43 review cameras.

Both GLBs have embedded WebP textures, quantization and Meshopt compression, like the Catedral. They load with `GLTFLoader` and `MeshoptDecoder`. The Khronos validator reported zero errors and zero warnings in both files.

The architecture views were rendered in Cycles. The [15-second turntable](giro.mp4), the floor plans and the distance comparison show the GLBs in Three.js. The models were exported without the cameras, the lights or the studio background. Both videos are 1280 × 720 at 24 frames per second.

## License

Copyright © 2026 diegoagd10. All rights reserved. The [open-combat model license](../../modelos/LICENSE.md) applies to the models, the images and the videos.
