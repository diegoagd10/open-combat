# Zócalo Ayuntamiento

[PR #17](https://github.com/diegoagd10/open-combat/pull/17) · [Before and after](correcciones.jpg) · [Compare with the art](comparacion.jpg) · [360° turntable](giro.mp4) · [Walkthrough with the character](recorrido.jpg) · [Open in Blender 5.3](ayuntamiento.blend)

![North facade with its nine arches, the bell gable and the flag](frente.jpg)

| Model for Three.js | Triangles | Size | Materials | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Walkable](ayuntamiento.glb) | 60,761 | 2.92 MB | 19 | 2,915,332 |
| [Distant](ayuntamiento-lejos.glb) | 20,725 | 0.57 MB | 17 | 571,440 |

The upper windows were enlarged later, from 2 × 1.70 m to 2.40 × 2.20 m, so that players can jump out. The upper inner walls that crossed a window were moved to the solid wall beside it. The Blender file has the same change. The images, videos and reviews on this page are from before it. The [window test](../../../tests/windows.test.mjs) checks the result.

Both models use meters and the map's coordinates. They are placed at the origin without rotating or changing the scale, with Y up and the main facade toward the north (−Z). The [comparison in Three.js](distancias.jpg) shows the same view of the two GLBs. The distant one keeps the courtyard, the entrances, the relief, the balconies, the bell and the beams of both floors. It reduces the detail of the moldings and leaves out the partitions, the crates and part of the lighting. Switch to the full one before going in.

## Model corrections

The comparison with the two previous GLBs confirms that the measurements, the passages, the steps, [the arches, the frames and the eagle](#portal-and-balconies) were kept.

- The crown of the [bell](campana-detalle.jpg) fits into the black ironwork and the mouth is horizontal. The sheet shows the front, the back, the profiles and the joint seen from below. The stone was hidden only in the two profile views, to show the suspension.
- The [ground floor stucco](muros.jpg) gets gradually lighter from the floor up. The same texture continues over the small windows, on the corners of both sides and on the interior walls.
- The [beams of both floors](vigas.jpg) reach a wall, a pillar or another beam. The support of the 192 ends of beams and crosspieces in the full model and the 108 in the distant one was checked. The stairwell stays clear.

![Before and after straightening the bell, evening out the stucco and supporting the beams](correcciones.jpg)

## Portal and balconies

The facade has an eagle with open wings carved in Blender directly on the stone. The relief stands out up to 42 cm from the wall. The feathers, claws and laurel branches keep their relief in the distant version. Each arch spans the opening in one piece, and the lintels of the balconies share vertices with the jambs.

| From the front | From below |
| --- | --- |
| ![Eagle and laurel of the portal](escudo-frente.jpg) | ![Volume of the wings and the chest](escudo-abajo.jpg) |
| ![Five-meter north passage](arco-frente.jpg) | ![Underside of the continuous arch seen from street level](arco-abajo.jpg) |
| ![Balcony frame and railing](balcon-frente.jpg) | ![Joint of the lintel with the sides of the balcony](balcon-abajo.jpg) |

[See the cedar doors and the lanterns](portales.jpg) · [See the bell](campana.jpg) · [See the side passage and the exit to the bridge](puerta-lateral.jpg)

## From the kit to the map

![Concept art and model of the Ayuntamiento, with exterior and courtyard views](comparacion.jpg)

The visual source is the [night facades kit](../../concept/zocalo/noche/kit-fachadas.png). The measurements come from [ayuntamiento](../../../src/zocalo.ts) and [building](../../../src/builder.ts).

- In the art, the arcade on the plaza looks open. The map only lets you cross through the center. The other eight arches have cedar doors recessed into the one-meter thickness of the wall. The entrance is 5 m wide. The segmental arch starts at Y 3.65 to keep the full clear height.
- The lit windows of the kit were adapted to the seven openings at the front and the three on each side. The lit glass sits above the openings and the railings end below the sill. The balconies are ornamental.
- The 16 m bridges belong to the map. On the upper floor, cyan marks the exit toward the Hotel and magenta the one toward the Edificio gemelo. The bell gable, the parapet, the cornices and the flagpole are decorative.

| Element | Dimensions in meters |
| --- | --- |
| Footprint and levels | X 52–88, Z 146–170. Ground floor at Y 0.15, upper floor at 4.15 and roof at 9.20 |
| North entrance | X 67.5–72.5, lintel at Y 3.65 |
| Ground floor doors | West at Z 151–154 and east at Z 159–162. Lintels at Y 3.05 |
| Bridges | West at Z 156–159 and east at Z 152–155. Clear height of 2.70 |
| Windows | 2.40 × 2.20, from Y 5.05 to 7.25 |
| Courtyard | X 64–76, Z 153–164. Two galleries with twelve pillars per level |
| South staircase | 14 steps from X 72 to 66 at Z 166.6–168.8 |
| Cover | 4 × 4 planter with its base up to Y 0.95 and hedge up to 2.65. Four 1.40 crates per floor |

| [Central courtyard](patio.jpg) | [Upper floor gallery](galeria.jpg) |
| --- | --- |
| ![Planter and double arcade](patio.jpg) | ![Gallery and courtyard parapet](galeria.jpg) |
| [South staircase](escalera.jpg) | [Side and north facade](costado.jpg) |
| ![Staircase and landing](escalera.jpg) | ![View of the side entrance](costado.jpg) |

## Test on the map

![The character in the plaza, the courtyard, the staircase and the bridge connections](recorrido.jpg)

The full GLB was loaded in Chromium in a temporary build of the map. Only the visible boxes of the Ayuntamiento and the sidewalk surface under its slab were replaced. The solids, the camera and the character of the game were kept. The test included lights to see the interior. The model is now on the playable map.

- With the forward key and the third-person camera, 232 m were walked on two routes. The displacement, the movement of the legs and the contact with the ground were checked. The first route linked the plaza, the courtyard, the 14 steps, the Hotel and the Edificio gemelo. The second crossed the ground floor from west to east.
- The movement function in [physics.ts](../../../src/physics.ts) completed 84 paths, including both directions of each entrance and the passages around the planter.
- The uncompressed full GLB was compared with the collisions on a 2 cm grid. 3,403,870 positions were checked for a character 1.80 m tall with a 0.35 m radius, with a 3 mm tolerance. No floor gaps or additional obstacles were found at those positions.
- After decompressing the full GLB, the heights of the crates, the stair treads, the tops of the parapets and the planter differed by less than 0.3 mm from the map's.
- In both GLBs, the 14 steps, the three exterior doors, the two exits to the bridges, the 13 window openings and the four partition passages were checked. In Blender, the continuity of the 11 exterior arches, the 24 in the courtyard and the one in the bell gable was checked, as well as the joints of the 13 balcony frames. The eagle and the stone finials were reviewed from several angles.

## Files and origin

The [Blender file](ayuntamiento.blend) contains 199 mesh objects that use 97 meshes, and 17 packed images. It reuses modules for arches, pillars, windows, balconies and lanterns. The stone, the cedar, the floor slabs and other finishes come from the [Catedral](../catedral) and [Palacio Nacional](../palacio-nacional). The stucco, the flag and the checkerboard floor were prepared for the Ayuntamiento.

The only Tripo mesh is the Palacio Nacional bell, generated there with Tripo HD v3.5 from the project's art and reduced in Blender. It keeps 3,098 triangles in the full model and 308 in the distant one. The files preserve its origin identifiers. The Ayuntamiento used **0 new credits**. The bell's 40 were already counted in the Palacio.

The architecture views were rendered in Cycles. The front view and the comparison add night lighting and a presentation base. The views of the two GLBs and of the walkthrough were captured in Three.js. The 15-second turntable shows the full GLB in Three.js at 24 frames per second. The GLBs include emissive materials and embedded WebP textures. The viewer's lighting and the turntable base are added when presenting the model. Both use `EXT_meshopt_compression`, `KHR_mesh_quantization` and `EXT_texture_webp`, like the Catedral. The Khronos validator reported zero errors and zero warnings.

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
```

## License

Copyright © 2026 diegoagd10. All rights reserved. The [open-combat model license](../../modelos/LICENSE.md) applies to the models, the images and the video.
