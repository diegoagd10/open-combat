# Zócalo Palacio Nacional

[PR #13](https://github.com/diegoagd10/open-combat/pull/13) · [Before and after in Three.js](antes-y-despues.jpg) · [Close-ups](#central-portal) · [Compare with the art](comparacion.jpg) · [Portal](portada.jpg) · [Central courtyard](patio.jpg) · [Gallery](galeria.jpg) · [360° turntable in Three.js](giro.mp4) · [Open in Blender 5.3](palacio-nacional.blend)

![West facade of the Palacio, with three portals and two corner towers](frente.jpg)

| Model for Three.js | Triangles | Size | Materials | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Walkable](palacio-nacional.glb) | 61,029 | 2.93 MB | 18 | 2,925,320 |
| [Distant](palacio-nacional-lejos.glb) | 21,004 | 0.53 MB | 13 | 533,896 |

The upper windows were enlarged later, from 2 × 1.70 m to 2.40 × 2.20 m, so that players can jump out. The upper inner walls that crossed a window were moved to the solid wall beside it. The four openings that faced a corner tower were closed on the inside. The Blender file has the same change. The images, videos and reviews on this page are from before it. The [window test](../../../tests/windows.test.mjs) checks the result.

The full model includes the rooms, the courtyards, the three staircases and the cover. The distant one keeps the silhouette, the eagle relief, the entrance arches, the balconies and the courtyards. It simplifies the windows, the galleries and the bell, and leaves out the interior partitions, the crates and the trees. Switch to the full one before getting close or going in.

Both GLBs use meters, vertical Y axis, the map's origin and an identity transform. The facade faces west (−X). The WebP images are embedded. To read `KHR_mesh_quantization` and `EXT_meshopt_compression`, use the same loader as for the Catedral.

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
```

The Blender file contains the packed textures and linked modules for windows, arches, pillars, balconies and cover. The stone, floor slab, cedar and carving materials reuse textures from the [Catedral model](../catedral). The video shows the full GLB at 24 frames per second for 15 seconds. The presentation collection contains the cameras and lights of the images. The GLBs carry the emissive materials. The scene lights and the base in the video are added in the viewer.

## Central portal

The eagle, the serpent and the branches were carved in Blender directly on the stone. The [detail of the coat of arms](escudo.jpg) shows the volume of the feathers and the claws. The [two side portals](laterales.jpg) keep their circular medallions. The six stone spikes of each portal were removed.

| From the front | From below |
| --- | --- |
| ![Central portal with the flagpole and the bell gable](portada-frente.jpg) | ![Central portal seen from the plaza](portada-abajo.jpg) |
| ![Coat of arms of the portal on the stone](escudo-frente.jpg) | ![Eagle relief below the bell](escudo-abajo.jpg) |
| ![Central door and access to the courtyard](puerta-frente.jpg) | ![Continuous arch and inner faces of the door](puerta-abajo.jpg) |
| ![Central balcony with the complete frame](balcon-frente.jpg) | ![Joint of the lintel with the balcony jambs](balcon-abajo.jpg) |

Each of the three entrances has a continuous arch from jamb to jamb above the clear passage. The cedar lines the inside of the opening and the ironwork on the walls was removed. Each lintel covers both balcony jambs. The frame is 5.30 m wide in the center and 4.30 m on the sides. The ornaments of the bars were simplified to keep their silhouette within the triangle limit.

## Modeling decisions

![Kit, portal, balcony, side and courtyard of the model](comparacion.jpg)

The [Palacio kit](../../concept/zocalo/noche/kit-palacio.png), the [view from the balcony](../../concept/zocalo/noche/06-palacio-nacional.png), the [west elevation](../../../docs/planos/alzado.svg) and the measurements of [palace](../../../src/zocalo.ts) and [building](../../../src/builder.ts) were used.

- The kit shows a closed gate. The three portals were left open and the cornice was interrupted at the height of the entrances. The upper floor windows that the map allows are open. The third level of the elevation corresponds to the roof, with no other playable floor.
- The balcony keeps its 1.40 m overhang and the 1 m railing. The opening frames the plaza once the Palacio is placed on the map. The comparison shows the building on its own.
- The bell gable sits on the axis of the central door. The moldings and the upper finials are decorative.
- The fountain keeps the cover volume of the base and the pedestal. The water is represented with a static surface and geometry spouts. The planters follow the map's footprints.

| Element | Map dimensions in meters |
| --- | --- |
| Main body | X 150–200, Z 40–160. Ground floor at Y 0.15, upper floor at 4.15 and roof at 14 |
| Plaza doors | Z 65–69, 97–103 and 131–135. Lintel at Y 3.65 |
| North door | X 185–188. Lintel at Y 3.05 |
| Exits to balconies | Z 66–68, 98.5–101.5 and 132–134 |
| Bridges | Toward Ruinas at X 171.3–173.8 and toward the Edificio gemelo at Z 147.4–149.9. Clear height of 2.70 |
| Staircases | 14 steps from X 184 to 178 at Z 42–44.4, 79.4–81.8 and 155.6–158 |
| Patio Mariano, Patio central and Patio de Honor | 20 × 18, 26 × 32 and 20 × 18 |
| Fountain | X 173–181, Z 96–104. Base at Y 0.95 and pedestal at Y 3.15 |

The bridges and the stretch that reaches the west facade belong to the map. The ground floor of the GLB includes the slab at Y 0.15 under the building. When adding it, remove the coinciding visible surface of the sidewalk and keep the collisions. PR #13 left the playable map untouched, and the model was added later.

## Bell

| Bell gable | Central courtyard fountain |
| --- | --- |
| ![Detail of the bell in the gable](campana.jpg) | ![Fountain and arches of the two galleries](fuente.jpg) |

The bell is the only Tripo piece in the Palacio. It was generated once with Tripo HD v3.5 from a crop of the kit, without the wall. The rate confirmed by Diego adds up to 40 credits, 30 for turning the image into 3D and 10 for the 2K texture. The connector does not show the actual charge. The correction spent no additional credits.

The mesh went from 179,566 to 3,098 triangles in Blender and was reduced to 308 for the distant view. The color and the normals were transferred to 1,024 and 512 px maps. In both versions, the color and the shine of the metal were adjusted to bring them closer to the golden bronze of the kit. The bell sits inside the opening of the gable, without intruding on the pillars. Both GLBs and the Blender file keep the Tripo origin identification.

## Verification

- The Blender file was reopened with 18 packed images and no external libraries. The 352 instances use 25 meshes. The facade, both sides of the balcony, the bell gable, the roof, the galleries and the staircases were reviewed.
- Both GLBs were loaded in Chromium with Three.js. The Khronos validator reported zero errors and zero warnings. The decompression was checked with the Three.js decoder, and the coordinates and triangles of both meshes were verified.
- The uncompressed full GLB was compared with the map's solids on a 5 cm grid. For a body 1.80 m tall with a 0.35 m radius, 3,586,566 floor and stair positions were checked, with a 3 mm tolerance. No additional obstacles or missing floor were detected in the passages checked.
- The comparison with the previous version of the full GLB confirmed that the geometry changes are limited to the three portals. In both GLBs, the four ground floor entrances, the three balcony openings, the two connections to the bridges and the 1.80 m clear height above the 42 steps were checked.
- The game's movement function was used on the current map to cross 108 paths in both directions. All 216 passed. On the west edge of the central courtyard, near Z 90 and 110, you have to pass slightly north of the arch's axis because of the existing partitions. The model is now on the playable map.

| Staircase | View of the roof |
| --- | --- |
| ![Steps and opening of the upper floor](escalera.jpg) | ![The three courtyards from above](planta.jpg) |

## License

Copyright © 2026 diegoagd10. All rights reserved. The [open-combat model license](../../modelos/LICENSE.md) applies, also to the images and the video. Use to play and develop open-combat is allowed. Written permission is required for other projects, redistribution outside the project or AI training.
