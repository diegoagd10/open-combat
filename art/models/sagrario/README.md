# Zócalo Sagrario

[PR #40](https://github.com/diegoagd10/open-combat/pull/40) · [Compare with the art](comparacion.jpg) · [360° turntable](giro.mp4) · [Walkthrough with Luz](paseo.mp4) · [See the full route](recorrido.jpg) · [Open in Blender 5.3](sagrario.blend)

![The Sagrario from the southeast, with the stone portal and the Talavera dome](esquina.jpg)

The south door opens onto the forecourt. From the nave you can leave to the north or to the east and go up to the gallery. Upstairs, the short bridge leads to the choir of the Catedral and the long one crosses toward Ruinas. Diego approved the model and it is already on the playable map.

| Model for Three.js | Triangles | Size | Materials | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Full](sagrario.glb) | 60,074 | 2.83 MB | 24 | 2,825,776 |
| [Distant](sagrario-lejos.glb) | 19,696 | 0.68 MB | 22 | 678,712 |

The upper windows were enlarged later, from 2 × 1.70 m to 2.40 × 2.20 m, so that players can jump out. The Blender file has the same change. The images, videos and reviews on this page are from before it. The [window test](../../../tests/windows.test.mjs) checks the result.

The [comparison of both GLBs](distancias.jpg) shows five pairs of views with the same camera and lighting. From a distance, the carvings, the moldings and the altarpieces are simplified. The silhouette, the twelve stained glass windows of the dome and all the map's passages and supports are kept.

## From the art to the map

The [Catedral and Sagrario kit](../../concept/zocalo/noche/kit-catedral.png) was the reference for the carved portal, the [dome of blue and gold tiles](cupula.jpg), the buttresses with neon and the altarpieces. The light of the stained glass, the stone and the carpet follow the [interior of the Catedral](../../concept/zocalo/noche/02-catedral.png).

- On the [south facade](frente.jpg) the door is 50 cm west of the axis of the large window. The carving was adjusted in sections to the two openings. In place of the kit's closed door, the map's 3 × 2.90 m passage was left clear.
- On the [east side](costado.jpg) there is a door to the street, another to the bridge and five open windows. The stained glass occupies the blind walls and the upper part of the arches.
- In the [nave](nave.jpg) and in the [gallery](galeria.jpg) the vaults rest on the walls without adding columns or pews on the game routes. Each altarpiece fits within the 40 cm of its partition. The one downstairs has a monstrance and the one upstairs a dove. The six sacristy chests serve as cover.

![The art next to the elevations of the Sagrario, the nave and the two altarpieces](comparacion.jpg)

## Map measurements

The measurements come from [the Sagrario function](../../../src/zocalo.ts#L268-L283), [the bridges](../../../src/zocalo.ts#L422-L423) and [the map builder](../../../src/builder.ts). Both GLBs load at the map's origin, in meters, with Y up, without rotation or scale changes. The Three.js coordinates (X, Y, Z) correspond to (X, −Z, Y) in Blender.

| Element | Limits on the map, in meters | Measurement |
| --- | --- | --- |
| Building | X 114–130, Z 8–38 | 16 × 30 m |
| Ground floor | Floor at 0.15, ceiling at 3.85 | 3.70 m between slabs |
| Upper floor | Floor at 4.15, ceiling at 8.80 | 4.65 m between slabs, rooftop at 9.20 m |
| North and south doors | X 120–123, at Z 8–9 and 37–38 | 3 × 2.90 m each |
| East door | Z 28–31, at X 129–130 | 3 × 2.90 m |
| Nave partition | Z 24.80–25.20, passage at X 125–127.50 | 2.50 × 2.90 m |
| Gallery partition | Z 26.80–27.20, passage at X 119–121.50 | 2.50 × 2.90 m |
| Staircase of 14 steps | Rises from Z 36 to 30, at X 115.20–117.40 | 6 × 2.20 m, 4 m rise |
| Stairwell | Z 30–36.50, at X 115.20–117.40 | 6.50 × 2.20 m, three railings 1 m high |
| Catedral bridge | West, X 112–114, Z 20–23 | 3 × 2.70 m passage, 2 m bridge |
| Bridge to Ruinas | East, X 130–171, Z 14.60–17.40 | 2.80 × 2.70 m passage, 41 m bridge |
| Open windows | Three to the south and five to the east, from 5.05 to 7.25 in height | 2.40 × 2.20 m each |
| Dome | Centered at X 122, Z 23 | Volumes of 8 × 8 m up to 12 m and of 5 × 5 m up to 14 m |

The round profile of the dome fits within the map's two rectangular volumes. At a height of 12 m, the ribs fit within the square of 5 m per side. The cross reaches 14 m.

The chests measure 1.40 m per side, including the ironwork. Their northwest corners are at (118, 14), (125, 19) and (126, 33) on the ground floor and at (124, 21), (118, 12) and (125, 32) on the upper floor.

In the [view without the roof](sin-cubierta.jpg) the rooftop, the dome, the upper vaults and their lamps were hidden. The [floor plans with the collisions overlaid](plantas.jpg) show sections of the full GLB. You can also look at the [Zócalo plans](../../../docs/planos/index.html).

## Join with the Catedral

![The Catedral on the left and the Sagrario on the right, seen from the forecourt](conjunto.jpg)

The [bridge and the alley](catedral.jpg) were reviewed with the four combinations of the full and distant models of both buildings. The meshes of the two buildings do not intersect. In 2,781 samples per threshold and version, the floor height differs by less than 0.3 mm from the bridge's 4.15 m.

The limestone bases of the Catedral cover about 36.5 cm of the ends of the railings and stick out up to 5.3 mm per side at the bottom of the passage. Luz crossed in both directions. The Catedral and the bridge were kept as they are on the map.

## Adding it to the map

- Replace the visible geometry of the Sagrario's 70 volumes and keep the collisions.
- Keep the map's two bridges, the railings and the three pieces of cover on the east bridge. The GLBs include the thresholds.
- The floor and the sidewalk coincide at a height of 0.15 m. In the test, the visible sidewalk was cut out within the 16 × 30 m footprint to avoid overlapping surfaces. The cutout affects the slabs at X 112–136, Z 0–32 and X 112.80–136, Z 32–38. The outer strips were kept, including the alley's sidewalk.

## Close review

[Portal, arch, large window and dome](detalles.jpg) · [Walls, entrances and lanterns](costados.jpg) · [Vaults, chests and altarpieces](interior.jpg) · [Staircase](escalera.jpg)

The continuity of the arches and the joint of the jambs with the moldings were reviewed from the front and from below. In Blender, the supports, the normals and the three sections of the relief were checked. No loose pieces or flipped faces were left in the carving. The continuity of the stone texture was checked in 381 samples of the full model and 361 of the distant one, on the exterior and interior walls.

## Passage tests

- After decompressing each GLB, 46 checks were made of the building's openings and surfaces. The maximum deviation measured in the steps, railings and cover was less than 0.25 mm.
- The space the character takes up, 0.35 m in radius and 1.80 m tall, was compared with the map's collisions on a 2 cm grid. In 2,121,379 positions per version, no new gaps or obstacles appeared with a 3 mm tolerance.
- With the [game's physics](../../../src/physics.ts), 132 tests with Luz were completed. They include the entrances, the partitions, the 14 steps, the four sides of the chests, the alley and the bridges.
- In a temporary build of `mapa.html` in Chromium, Luz walked **319.63 m in a row with each GLB**. She went through the three entrances and under the Catedral bridge, up and down the staircase and across both bridges and back. The 61 segments matched in both versions and Luz kept contact with the ground during the 4,460 simulation steps.

The [34-second video](paseo.mp4) gathers 13 shots with supporting light. The [walkthrough sheet](recorrido.jpg) marks where eight captures were taken. The last two rows show the entrance and the nave with the game's original lighting, first with the map's boxes and then with each GLB.

![Luz's route through the two floors, the alley and the bridges, with eight views from the shoulder camera](recorrido.jpg)

## Files and origin

The Sagrario was modeled in Blender with **0 additional Tripo credits**. The relief of the [Catedral](../catedral) portal, generated with artificial intelligence in Tripo and edited in Blender, was reused. The mesh was adapted to the openings of the Sagrario and the detail was transferred to the textures. The origin is recorded in the Blender file, in both GLBs and in the license.

The stone, the stained glass and the carpet of the Catedral were reused. The frames, the arches, the ironwork, the lanterns and the vines were adapted from the earlier buildings. The Talavera of the dome, the chests and the two altarpieces were prepared for the Sagrario.

The [Blender file](sagrario.blend) includes 22 packed images. The building's 152 objects are grouped in nine collections and use 70 meshes. The `Presentación · solo Blender` collection holds the lights and 28 review cameras.

The architecture views were rendered in Cycles. The [15-second turntable](giro.mp4), the floor plans and the distance comparison show the GLBs in Three.js. Both videos are 1280 × 720 H.264 at 24 frames per second.

The GLBs use the same compression as the Catedral, with quantization, Meshopt and embedded WebP textures. They load with `GLTFLoader` and `MeshoptDecoder`. They were exported without cameras, lights or studio background. The Khronos validator reported zero errors and zero warnings in both files. The Blender file was opened again and the export and the compression were repeated. The result matched the full GLB byte for byte.

## License

Copyright © 2026 diegoagd10. All rights reserved. The [open-combat model license](../../modelos/LICENSE.md) applies to the models, the images and the videos.

The walkthrough uses Luz and the [project's animations](../../modelos/README.md#origin). The `Trotar` animation adapts a capture from the [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), by ACCAD, The Ohio State University, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The motion captures keep [their credits and licenses](../../modelos/LICENSE.md#third-party-motion-capture).
