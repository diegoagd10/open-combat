# Character prototypes

Four new characters, each made twice so that one version can be chosen: once generated in Tripo and once modeled in Blender from code. They are prototypes. The game does not load them, and the names are provisional.

| Files | Character | Team |
|---|---|---|
| `capitan` | El Capitán, a soldier | The Grid |
| `cuervo` | Cuervo, a masked operator | The Grid |
| `compa` | El Compa, a young man in 1990s street clothes with a bandana | The Serpent |
| `comandante` | El Comandante, a corrupt police commander | The Serpent |

All four are invented people. The uniforms, emblems and mask are original and belong to no real force.

- `videos/<name>-tripo-vs-blender.mp4` shows both versions side by side: a full turn, the face, the Colibrí, a jog and a sprint, the Jaguar with its reload, and the Garza.
- `<name>-tripo.glb` and `<name>-blender.glb` hold each body with its skeleton, without animations.
- `arte/` has the concept art and the prompt used for each character.
- `fuentes/` has the scripts, for reference. Running them needs the original files and adjusted paths.

Every body uses El Patrón's skeleton, so his 40 animations, holster and weapon grips work without changes. That is how the videos were made.

In the Tripo versions, the hands come from the Blender version of the same character, because the generated fingers were fused together and did not bend around the weapons.

## License and origin

All rights reserved, under the [3D model license](../modelos/LICENSE.md). The concept art was generated with artificial intelligence in ChatGPT. The Tripo versions were generated with artificial intelligence in Tripo from that art and then edited in Blender. The Blender versions were modeled in Blender from the same art.
