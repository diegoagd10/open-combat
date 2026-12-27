# Zócalo Edificio gemelo

[PR #38](https://github.com/diegoagd10/open-combat/pull/38) · [Compare with the art](comparacion.jpg) · [360° turntable](giro.mp4) · [Walkthrough with Luz](paseo.mp4) · [See the full route](recorrido.jpg) · [Open in Blender 5.3](edificio-gemelo.blend)

![The Edificio gemelo from the plaza, with two towers, red beacons and nine stone arches](esquina.jpg)

The central arch leads into a courtyard with galleries on two floors. The staircase at the back goes up to the bridges that lead to the Ayuntamiento and Palacio Nacional. Diego approved the model and it is already on the playable map.

| Model for Three.js | Triangles | Size | Materials | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Full](edificio-gemelo.glb) | 59,713 | 2.79 MB | 32 | 2,788,232 |
| [Distant](edificio-gemelo-lejos.glb) | 20,095 | 0.70 MB | 30 | 702,116 |

The upper windows were enlarged later, from 2 × 1.70 m to 2.40 × 2.20 m, so that players can jump out. The Blender file has the same change. The images, videos and reviews on this page are from before it. The [window test](../../../tests/windows.test.mjs) checks the result.

The [comparison of both GLBs](distancias.jpg) shows five views with the same camera and light. From a distance, the antennas, the arches, the openings, the staircase, the cover and the bridge signs are kept. The moldings, the ironwork, the lanterns and the furniture were simplified.

## From the art to the map

The [facades kit](../../concept/zocalo/noche/kit-fachadas.png) shows the Edificio gemelo to the right of the Ayuntamiento. The towers have antennas with red beacons, stone finials and neon strips. The model keeps the reddish stucco, the vines and the iron balconies with marigolds.

- On the [north facade](frente.jpg) the central arch was widened to leave the map's 5 m passage. The other eight arches have closed cedar doors. Above the entrance hall, a continuous balcony joins the open window in the center and two lit windows on solid wall.
- On the sides, the ground floor entrances and the exits to the bridges were left at the map's positions. On the [east side](costado.jpg) the way to the Palacio is next to the tower.
- The courtyard reference in the same kit has a fountain. In the [Edificio gemelo courtyard](patio.jpg) there is a 4 × 4 m planter with the hedge that serves as cover in the game.
- The interior was interpreted as an archive of plans. The bookcases, the armillary spheres and the vases sit in niches to leave the corridors clear. The plan hanging on the wall was drawn from the geometry of the Zócalo.

![The facade and the courtyard of the kit next to the views of the model, the entrance hall and the gallery](comparacion.jpg)

## Map measurements

The dimensions come from [the Edificio gemelo function](../../../src/zocalo.ts#L184-L198), [the two bridges](../../../src/zocalo.ts#L418-L420) and [the map builder](../../../src/builder.ts). To load either GLB, use the map's origin, in meters, with Y up, without rotation or scale changes. The Three.js coordinates (X, Y, Z) correspond to (X, −Z, Y) in Blender.

| Element | Limits on the map, in meters | Measurement |
| --- | --- | --- |
| Building | X 104–132, Z 146–170 | 28 × 24 m |
| Ground floor | Floor at 0.15, ceiling at 3.85 | 3.70 m between slabs |
| Upper floor | Floor at 4.15, ceiling at 8.80 | 4.65 m between slabs, rooftop at 9.20 m |
| North entrance | X 115.50–120.50 | 5 × 3.50 m |
| West and east entrances | Z 159–162 | 3 × 2.90 m each |
| Courtyard | X 112–124, Z 154–163 | 12 × 9 m, ten 0.80 × 0.80 m pillars per level |
| Staircase of 14 steps | Rises from X 121 to 115 at Z 166.60–168.80 | 6 × 2.20 m |
| Stairwell | X 115–121.50, Z 166.60–168.80 | 6.50 × 2.20 m, 1 m railing |
| Ayuntamiento bridge | West, X 88–104, Z 152–155 | 3 × 2.70 m passage, 16 m bridge |
| Palacio Nacional bridge | East, X 132–150, Z 147.40–149.90 | 2.50 × 2.70 m passage, 17.30 m span and 0.70 m link |
| Open windows | Five to the north and three per side, from 5.05 to 7.25 in height | 2.40 × 2.20 m each |

The ground floor partition is between X 126 and 126.40 and leaves passages at Z 153–155.50 and 164–166.50. The upper one is between X 108.60 and 109 and leaves passages at Z 148–150.50 and 163–166. All four are 2.90 m high.

Each floor has four cover crates of 1.40 m per side. In the center of the courtyard, the planter occupies X 116–120 and Z 156.50–160.50. The stone reaches 0.95 m in height and the 3.50 × 3.50 m hedge reaches 2.65 m.

In the [view without the roof](sin-cubierta.jpg) the rooftop slab, the upper beams and their lanterns were hidden. In the [two floors](plantas.jpg) the collisions are overlaid on sections of the full GLB. The map provides the bridges and the sidewalk. When adding the model, keep the outer strips of the sidewalk to the north, east and west, and avoid duplicating it under the floor.

![View from the courtyard toward the two galleries with tiled railings](patio.jpg)

## Close review

[Arches, doors, balconies and towers](detalles.jpg) · [Walls and beams](muros-y-vigas.jpg) · [Archive and exits to the bridges](interior.jpg) · [Staircase](escalera.jpg) · [Gallery](galeria.jpg)

The arches and balconies were reviewed from the front and from below, and the masts from the plaza and the rooftop. The stone arch rings are continuous. The jambs reach the lintel and the door ironwork sits on wood. The two antennas rest on their bases and struts.

In Blender, the normals, the joints between pieces and the supports of the beams and their moldings were checked. The 282 ends in the full model and the 114 in the distant one are supported. No loose pieces were left. In the two GLBs, the continuity of the color and the texture coordinates was checked at 3,795 and 1,866 joining points of the stucco, respectively.

## Passage tests

- After decompressing each GLB, 61 checks were made of the entrances, the partition passages, the open windows, the ten ground floor arches of the courtyard, the steps, the landing, the bridges and the cover. The maximum deviation measured in steps, railings and cover was below 0.23 mm.
- The floors and the character's space, 0.35 m in radius and 1.80 m tall, were compared with the map's geometry on a 2 cm grid. Of the 2,535,712 positions per GLB, none showed gaps or added obstacles with a 3 mm tolerance.
- With the [game's physics](../../../src/physics.ts), 258 tests with Luz were completed through the entrances, the arcade, the staircase, the bridges and the free sides of the cover.
- In a temporary build of `mapa.html`, the visible geometry of the building's 109 volumes and of the part of the sidewalk that coincides with the floor was replaced. The game's collisions were kept. With the shoulder camera and the map's controls, Luz walked **410.4 m in a row with each GLB**. She went through the ten courtyard arches, up and down the staircase and across both bridges and back. She kept contact with the ground during the 5,727 simulation steps of each test.

The [24-second video](paseo.mp4) gathers nine shots with supporting light. The [walkthrough sheet](recorrido.jpg) shows the continuous route with eight numbered captures. The last two rows repeat the east entrance and the view of the archive with the game's original lighting, first with the map's boxes and then with each GLB.

![Luz's route through the two floors and the bridges to the Ayuntamiento and Palacio Nacional](recorrido.jpg)

## Files and origin

The Edificio gemelo was modeled in Blender with **0 Tripo credits**. The doors and the arcade of the Ayuntamiento, the frames, lanterns and balconies of the Hotel, and the project's stone, wood, tile and ironwork materials were adapted. The plan, the book spines and the enameled plates were prepared for the archive.

The [Blender file](edificio-gemelo.blend) holds 29 packed images and 243 mesh objects that use 129 meshes. The `Presentación · solo Blender` collection contains the lights and 43 review cameras.

The architecture views were rendered in Cycles. The [15-second turntable](giro.mp4), the floor plans and the distance comparison show the GLBs in Three.js. Both videos are 1280 × 720 H.264 at 24 frames per second.

The GLBs use the same compression as the Catedral, with quantization, Meshopt and embedded WebP textures. They load with `GLTFLoader` and `MeshoptDecoder`. They were exported without cameras, lights or studio background. The Khronos validator reported zero errors and zero warnings in both files.

## License

Copyright © 2026 diegoagd10. All rights reserved. The [open-combat model license](../../modelos/LICENSE.md) applies to the models, the images and the videos.

The walkthrough uses Luz and the [project's animations](../../modelos/README.md#origin). The `Trotar` animation adapts a capture from the [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), by ACCAD, The Ohio State University, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The motion captures keep [their credits and licenses](../../modelos/LICENSE.md#third-party-motion-capture).
