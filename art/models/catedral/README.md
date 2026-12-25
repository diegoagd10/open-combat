# Zócalo Catedral

Proposal for style review. The exterior takes [the plaza](../../concept/zocalo/noche/07-plaza.png) and [the Catedral kit](../../concept/zocalo/noche/kit-catedral.png) as references. The lighting of the columns, the tapestry and the altarpiece follow the [nave scene](../../concept/zocalo/noche/02-catedral.png).

![South facade with open bell towers and Talavera dome](portada.jpg)
![Central nave seen from the aisle](nave.jpg)
![Concept, previous version and corrected version](antes-y-despues.jpg)

| Stone, niches and rose window | Altarpiece and votive candles |
| --- | --- |
| ![Detail of the west portal](detalle.jpg) | ![View of the altar](retablo.jpg) |

[See the 360° turntable in Three.js](giro.mp4) · [See the roof from above](cenital.jpg) · [Open the Blender 5.3 original](catedral.blend)

## Models for the browser

| Use | Triangles | Materials | Bytes |
| --- | ---: | ---: | ---: |
| [Full building](catedral.glb) | 168,266 | 16 | 5,938,776 |
| [Distant exterior](catedral-lejos.glb) | 37,727 | 13 | 1,157,172 |

The distant model keeps the outline of the bell towers, the bells, the dome, the portals and the stained glass windows. It simplifies the carving, the finials and the vegetation. Getting close or walking the nave needs the full model. Both share origin and scale.

The source includes linked modules for pews, pillars and bell towers. The original textures are packed in Blender and in the GLBs. The stone and the paving of the full model have normal maps. The portal and the altarpiece use color at 2048 px and normals at 1024 px. The other images go up to 1024 px per side in the full version, and all are 256 px in the distant one. The images are WebP. Both versions use vertex colors, `KHR_mesh_quantization` and `EXT_meshopt_compression`. To load them, `GLTFLoader` needs `setMeshoptDecoder` with the `MeshoptDecoder` included in Three.js. The GLBs and the Blender file carry the note on origin and rights inside.

The still images were rendered in Cycles. The presentation collection holds the plinth, the lights and the cameras. The GLBs include emissive materials on stained glass, tubes, lanterns and flames. The lights for the surroundings and the plinth are added only in the review views. The video shows the full GLB in Three.js at 24 frames per second.

## Correction

- **Vault:** each bay between pillars now has a groin vault with ribs and a keystone. The loose spikes above the pillars and the hanging edge were removed.
- **Towers:** the bell tower is narrower from Y 16.2 up and has a second tier. The cross reaches Y 35.9. The shaft, the lookout and the entrance do not change.
- **Portal and altarpiece:** they were generated in Tripo (HD v3.5) from the [kit](../../concept/zocalo/noche/kit-catedral.png) and reduced in Blender from 379,986 to 18,500 triangles and from 392,538 to 16,500. The lost detail is kept in the normal maps. What was behind the wall was cut away so that it would not show through the arches. The side portals and the saints next to the rose windows reuse parts of those two pieces.

## Fit with the map

The GLB uses meters, vertical Y axis and the coordinates of the `cathedral` function in [zocalo.ts](../../../src/zocalo.ts). Add the whole scene with an identity transform. The facade faces +Z. Keep the graybox collisions. This pilot does not change the engine or replace the visible geometry.

| Element | Measurement in meters |
| --- | --- |
| Nave | X 66–112, Z 0–38 |
| Towers | X 65.2–73.2 and 104.8–112.8, Z 32–39.5 |
| South doors | X 76–79, 86.5–91.5 and 99–102. The central arch starts at Y 4.1 and the side ones at Y 2.8 |
| West and east entrances | Z 11–14 and 3–6 |
| Bridges toward Monte de Piedad and Sagrario | Z 20–23, Y 4.15, clear height 2.7 |
| Gallery stairs | Two of 14 steps from Y 0.15 to 4.15 |
| West lookout | Two flights of 10 steps up to Y 6.15 |

The bridges belong to the map and their openings are kept. The domes and the finials replace the reference volumes on the roofs. The ornamentation is not used for collisions.

The arches of the south doors come down lower at the corners than the map's rectangular opening, above the head of anyone passing. Above the roof, the towers are narrower than their collisions, so a shot there can hit without touching visible stone.

## Verification

Both models were loaded with `GLTFLoader` in Chromium. The map's collisions were used to compute the positions where a 1.8 m player fits, every 20 cm. From them, rays were cast at the full GLB to the sides, upward and toward the floor. No geometry intrudes on the way through the three south doors, the west and east entrances, the two bridges, the tower, the nave or the galleries. The floors match those of the previous version.

In the browser, the full model is drawn in 16 calls and the distant one in 13. On an RTX 4060 Ti, at 1152 × 768, each frame takes less than 4 ms. It has not been measured on modest machines. The walkthrough still has to be tested once the model is added to the map.

## License

All rights reserved, under the [same conditions as the other models](../../modelos/LICENSE.md): it may be used to play and develop open-combat, not in other projects or to train AI.
