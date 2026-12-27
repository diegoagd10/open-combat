# 3D models

All rights reserved. Read the [license](LICENSE.md) before using them. You can see them in motion in [the document](../../docs/planos/index.html#modelos).

| File | Contents |
|---|---|
| `luz.blend` | Luz for the game, with skeleton, weapon holster, Colibrí in hand and 40 animations. Editable in Blender 5.3. |
| `luz.glb` | The same, ready for Three.js. |
| `luz-detallada.glb` | Luz in high resolution, without a skeleton. |
| `patron.blend` | El Patrón for the game, with skeleton, weapon holster, Colibrí in hand and the same 40 animations. |
| `patron.glb` | The same, ready for Three.js. |
| `patron-detallado.glb` | El Patrón in high resolution, without a skeleton. |
| `capitan.glb`, `cuervo.glb` | Capitán MMGA and Cuervo, Luz's teammates, with El Patrón's skeleton, weapon holster and 40 animations. |
| `compa.glb`, `comandante.glb` | El Compa and El Comandante, El Patrón's teammates, with the same. |
| `fuentes/` | The Blender scripts used to make the eight match animations. They are for reference: running them needs the original captures and adjusted paths. `fuentes/pinata` has the ones for the Piñata and its four animations. `fuentes/personajes` has the ones that put El Patrón's skeleton, hands and holster on the four newest characters and export them. In order: `fija.py -- <name> <work folder>`, `monta.py -- <name> tripo <work folder>` and `exporta.py -- <name> <work folder>` in Blender, and `termina.mjs <exported file> <final file>` and `brazos.mjs <name>` in Node. The last one shares the skin of the arms between their bones the way El Patrón's does, so the forearms do not wring when the weapon changes. `giros.mjs patron` is only for El Patrón's animations, after exporting them from `patron.blend`: it spreads the roll of the right arm over the shoulder, the elbow and the wrist in the six weapon switches. The work folder holds the original meshes, which are not in the repository. |
| `colibri.blend` | The Colibrí in high resolution, with body, drum, trigger and muzzle separate. |
| `colibri.glb` | The same in a light version of about 21,000 triangles, in meters and with the grip points, for Three.js. |
| `jaguar.blend`, `garza.blend` | The shotgun and the rifle in high resolution, with the moving parts separate and the grip points. |
| `jaguar.glb`, `garza.glb` | The same in a light version of about 21,000 triangles, for Three.js. |
| `taxi.glb` | The taxi for the game, in meters, with the origin on the ground and the front toward +X. |
| `taxi-lejos.glb`, `taxi-detallado.glb` | The taxi for viewing at a distance, with 1,200 triangles, and in high resolution. |
| `camion-caja.glb`, `camion-lona.glb`, `auto.glb` | Vehicles for the game, in meters, with the origin on the ground and the front toward +X. |
| `camion-caja-lejos.glb`, `camion-lona-lejos.glb`, `auto-lejos.glb` | The same vehicles for viewing at a distance: 4,000 triangles for each truck and 1,200 for the car. |
| `camion-caja-detallado.glb`, `camion-lona-detallado.glb`, `auto-detallado.glb` | The same vehicles in high resolution. |
| `bateria.glb`, `carrete.glb`, `bascula.glb`, `calavera-cubica.glb` | Objects for the game made in Blender, in meters, with the origin on the ground and the front toward +X. |
| `bateria.blend`, `carrete.blend`, `bascula.blend` | The editable originals, with separate pieces and Blender materials. |
| `calavera-cubica.blend` | The editable original, in a single mesh and with the paint included. |
| `pinata.blend`, `pinata.glb` | The Piñata grenade, in meters, with the origin at its center. |
| `generador.glb`, `calavera.glb` | Objects for the game generated in Tripo, also in meters and with the front toward +X. |
| `generador-detallado.glb`, `calavera-detallada.glb` | The same two objects in high resolution. |

## Animations of the characters

All six have the same ones, at 30 frames per second. Each model is almost 1 unit tall. To get meters, scale Luz by 1.73 and the others by 1.80. Capitán MMGA, Cuervo, El Compa and El Comandante use El Patrón's.

| Name | Loops | Speed |
|---|---|---|
| `Sigilo` | Yes | 1 m/s |
| `Caminar` | Yes | 1.7 m/s |
| `Retroceder` | Yes | 1.2 m/s, backward |
| `CaminarIzquierda` | Yes | 1.2 m/s, to the left |
| `CaminarDerecha` | Yes | 1.2 m/s, to the right |
| `Trotar` | Yes | 4.3 m/s |
| `Esprintar` | Yes | 7.5 m/s |
| `Saltar` | No | Takes off at 0.12 s and rises 1 m; 0.67 s in the air |
| `EsquivarIzquierda`, `EsquivarDerecha` | No | 3 m to one side in about 0.6 s |
| `Apuntar`, `Disparar`, `Recargar`, `Agacharse`, `RecibirDano`, `Morir` | No | In place, with the Colibrí |
| `ApuntarJaguar`, `ApuntarGarza` | No | In place. Raises the weapon, aims from 0.5 to 1.8 s and lowers it |
| `DispararJaguar`, `DispararGarza` | Yes | One shot per loop, at 0.03 s: 1 s with the Jaguar and 1.9 s with the Garza |
| `RecargarJaguar`, `RecargarGarza` | No | 3 s and 3.4 s. The charge connects at 2 s and at 2.4 s |
| `CambiarColibriPorJaguar`, `CambiarColibriPorGarza`, `CambiarJaguarPorColibri`, `CambiarJaguarPorGarza`, `CambiarGarzaPorColibri`, `CambiarGarzaPorJaguar` | No | 2.1 s. The left hand releases one weapon at 0.53 s and the right hand draws the other from 0.6 s |
| `Reposo` | Yes | In place, 4 s |
| `GolpeEspalda`, `GolpeIzquierda`, `GolpeDerecha` | No | 0.4 s, from and back to the `Apuntar` stance. The name says where the shot comes from |
| `Aparecer` | No | 2 s. Starts with one knee down and ends on the first frame of `Reposo` |
| `CaerAdelante` | No | 2.4 s, from the `Apuntar` stance. Drops the Colibrí at 0.33 s |
| `LanzarGranada` | No | 1.2 s, from and back to the `Apuntar` stance, with the left hand. The arm is back at 0.47 s and the grenade leaves at 0.62 s |
| `ExplosionFrente`, `ExplosionEspalda` | No | 1.2 s, from and back to the `Apuntar` stance. The name says where the blast comes from |
| `MorirExplosion` | No | 1.8 s, from the `Apuntar` stance. The body is thrown backward |
| `Victoria`, `Derrota` | No | 3.2 s, from the first frame of `Reposo`. Hold the last frame. Each character has their own gesture |

The movement animations advance along the X axis in Blender, the dodges and side steps go along the Y axis and the jump rises along the Z axis. When you add them to the game, remove that displacement from the hips and move the character from the game.

The drum lighting up and going dark, the muzzle flash and the flash in `Aparecer` appear in the videos, but they are not in these files.

## Copies for the match

`juego/` has light copies made by `node scripts/aligerar.mjs`: the six characters without the built-in weapon, with up to 22,500 triangles and with the 6,000 triangle `Lejos` mesh, and the distant versions of the three weapons. The copies of Capitán MMGA, Cuervo, El Compa and El Comandante have no animations: the game gives them El Patrón's. Do not edit them. Change the original and run the command again.

## Weapons and weapon holster

The weapons in this section and `colibri.glb` are in meters, with the tip toward +X and the top toward +Z in Blender. Each weapon has these empty points:

| Point | What it is for |
|---|---|
| `ManoDerechaLuz`, `ManoIzquierdaLuz`, `ManoDerechaPatron`, `ManoIzquierdaPatron` | Position and rotation of the `RightHand` and `LeftHand` bones when gripping it |
| `Enganche` | Center of the round piece that fits into the holster mount. `colibri.blend` has it too, at that file's scale: multiply by 0.5536 to get meters |
| `SalidaDisparo`, `Mira`, `Hombro` | Tip of the barrel, eye when aiming, and stock |

| Weapon | Moving parts |
|---|---|
| Jaguar | `Corredera` slides back 3 cm, `Cartucho` comes out downward, `Gatillo` and `Boca` |
| Garza | `Boca` slides back 3.2 cm, `PerillaIzquierda` and `PerillaDerecha` turn on Y, `Bateria` comes out downward, and `Gatillo` |
| Colibrí | `drum` comes out downward, `trigger` and `muzzle`, with `body` as the main piece |

The light of `Cartucho`, `Bateria` and `drum`, the last one in `colibri.glb`, has its own material, so it can be dimmed without turning off the rest of the weapon.

`jaguar` and `garza` have two animations, `Disparar` and `Recargar`, which move the slide, the trigger, the muzzle and the knobs. They last as long as the character's: start them together.

### How to attach the weapons to the character

The character files have the weapon holster at the waist, attached to the `mixamorig:Spine` bone, and the Colibrí with its drums. In the four newest ones the Colibrí and its drums are empty points with the same names and animations. The Jaguar and the Garza are added at these empty points, which are already to scale. Place each piece at the point's origin, without moving or rotating it:

| Point | What goes there | When it is used |
|---|---|---|
| `Arma` | The weapon in hand. In a switch, the one coming in | Animations with the Jaguar or the Garza |
| `ArmaGuardada` | The weapon being holstered | Switches that start with the Jaguar or the Garza |
| `Carga` | The weapon's `Cartucho` or `Bateria`. During the reload it comes out, falls, and the new one goes in | Aiming, firing and reloading animations with that weapon |
| `CargaRepuesto1`, `CargaRepuesto2` | Copies of `Cartucho` or `Bateria` at the hip | The same ones, and the switches |

- Outside those animations, the points shrink until they disappear. The Colibrí and its drums do the same when they are not in use.
- The hip carries the charges of the weapon in hand. In a switch they shrink from 0.47 to 0.6 s and grow from 0.6 to 0.73 s. Swap `Cartucho` for `Bateria` there.
- The holstered weapon is placed by matching its `Enganche` with `GuardarJaguar`, `GuardarGarza` or `GuardarColibri`, with `Luz` or `Patron` at the end of the name. The four newest characters use the `Patron` ones. All three are in the weapon holster. The switches start and end exactly in that position.
- `Arma` goes from one weapon to the other when a switch starts. Blend the bones between animations, but not this point: if you blend it, the new weapon crosses the body.

<a id="origen"></a>

## Origin

| Part | Where it comes from |
|---|---|
| Meshes, textures and skeleton | Tripo, paid plan. Capitán MMGA, Cuervo, El Compa and El Comandante use El Patrón's skeleton, with the neck and head joints moved back to fit them |
| Hands of Capitán MMGA, Cuervo, El Compa and El Comandante | Modeled in Blender |
| Battery, cable reel, scale, cube skull and Piñata | Modeled and painted in Blender from the project's art |
| Legs and body of `Caminar`, `Sigilo`, `Retroceder`, `CaminarIzquierda` and `CaminarDerecha` | Motion capture from [100STYLE](https://zenodo.org/records/8127870), by Ian Mason, Sebastian Starke and Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Standing stance and sway of `Agacharse`, of the weapon switches and of `Apuntar`, `Disparar` and `Recargar` with the three weapons, and starting stance of `Morir` | Motion capture from 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Standing stance and torso of `Saltar`, `EsquivarIzquierda` and `EsquivarDerecha` | Motion capture from 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The legs and the trajectory were made in Blender |
| Legs and body of `Trotar` | Motion capture from the [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), by ACCAD, The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Torso of the weapon switches | Motion capture from [CMU Graphics Lab](http://mocap.cs.cmu.edu/), Carnegie Mellon University. Use in games is allowed, including commercial ones. Reselling the data is not allowed, even in converted form. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| Full body of `Morir`, with arms and hands, and the fall in `MorirExplosion` | `Death01` animation from the [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), by Quaternius, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Feet and hips of `Esprintar` | Tripo preset animation, applied to Luz, corrected in Blender and adapted to El Patrón |
| Base gesture of `RecibirDano` | Tripo preset animation, applied to Luz, corrected in Blender and adapted to El Patrón |
| Sway of `Reposo`, `Victoria` and `Derrota` | Motion capture from 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The gestures of `Victoria` and `Derrota` were made in Blender |
| Legs and torso of `Aparecer` and `CaerAdelante` | Motion capture from CMU Graphics Lab, under the same conditions as the one above |
| Everything else, including the other arms, the hands and the weapon | Made in Blender for this project |

There is no Mixamo material. The bones use the `mixamorig` names for compatibility.

<a id="capturas-usadas"></a>

### Captures used

| Animation | Original file | Frames |
|---|---|---|
| `Caminar` | 100STYLE, `Swat_FR.bvh` | 3699 to 3755 |
| `Sigilo` | 100STYLE, `Crouched_FR.bvh` | 3780 to 3832, slower |
| `Trotar` | ACCAD, `Male1_C03_Run.bvh` | 13 to 32, slightly slower |
| `Retroceder` | 100STYLE, `Swat_BW.bvh` | 1058 to 1122, faster and with a longer stride |
| `CaminarIzquierda` | 100STYLE, `Swat_SW.bvh` | 3706 to 3768, faster and with a longer stride |
| `CaminarDerecha` | 100STYLE, `Swat_SW.bvh` | 3420 to 3480, faster and with a longer stride |
| `Agacharse`, `Morir`, the weapon switches and `Apuntar`, `Disparar` and `Recargar` with the three weapons | 100STYLE, `Swat_ID.bvh` | From 700; in `Morir`, only the start |
| Weapon switches | CMU, `139_05`, *Pulling a Gun* | 84 to 200, slightly slower |
| `Morir` | Quaternius, `Death01` | Complete, with a lower kick |
| `Saltar` | 100STYLE, `Swat_ID.bvh` and `TwoFootJump_SR.bvh` | From 700 and 325 to 343 |
| `EsquivarIzquierda` | 100STYLE, `Swat_ID.bvh` and `TwoFootJump_SR.bvh` | From 700 and 1657 to 1675 |
| `EsquivarDerecha` | 100STYLE, `Swat_ID.bvh` and `TwoFootJump_SR.bvh` | From 700 and 387 to 405 |
| `Reposo`, `Victoria`, `Derrota` | 100STYLE, `Swat_ID.bvh` | 820 to 1060 |
| `Aparecer` | CMU, `140_01` | 425 to 560 |
| `CaerAdelante` | CMU, `139_16` | 452 to 110, in reverse |

Changes to the captures: they were adapted to the proportions of Luz and El Patrón, the loops were closed, and the foot contact, the hip height, the torso and the gaze were adjusted. Except in `Morir`, the arms, the hands and the weapon were animated separately.
