# Menu intro, guard and music

The menu background is two silent 1920 × 1200 videos at 30 fps, made in Blender:

| File | Length | Content |
| --- | --- | --- |
| `entrada.mp4` | 8 s, on pressing the first key | Luz walks through the dark Zócalo. The lights come back on in the plaza and the Catedral. Luz turns around and takes up guard. |
| `guardia.mp4` | 12 s, looped | Luz keeps watch, breathes and looks around. The first frame continues from the last frame of the intro. |

`entrada.webp` and `guardia.webp` are the first frame of each video. The second is the fallback, and the image shown when reduced motion is requested.

The scene uses the [Luz model](../modelos/README.md), the [Catedral](../models/catedral/README.md) and the map positions in [zocalo.ts](../../src/zocalo.ts). The flagpole is shorter than on the map so that the flag fits in the frame. The coat of arms on the flag comes from the [concept art](../concept/zocalo/noche/kit-bandera.png). The stalls and the buildings on the sides are placeholders and only exist in these videos.

Luz's legs, turn and torso are based on `Swat_ID.bvh`, frames 62 to 1320, from [100STYLE](https://zenodo.org/records/8127870), by Ian Mason, Sebastian Starke and Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It was adapted to Luz's proportions, the pace was adjusted, the torso was tilted and the cycle was closed. The head, arms, hands and weapon were animated separately. The authors do not endorse this project.

Luz and her equipment are © 2026 diegoagd10, all rights reserved. The mesh, textures and skeleton come from Tripo and were edited in Blender for Open Combat. The videos and frames are distributed only for this project under the [terms of its models](../modelos/LICENSE.md). They may be used to play or develop Open Combat, including in forks meant to contribute to the game. Redistributing them outside the project, selling them, using them in other projects and using them to train or evaluate AI are forbidden without written permission.

The original instrumental piece **On Guard** was generated with Sound. The 96 s stereo MP3 has a 2 s crossfade between the end and the start. It plays in a loop from the start of the intro and has its own volume setting. Its origin and permissions are the [same as those of the sound bank](../audio/README.md#origin-and-permissions).
