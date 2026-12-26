# Zócalo delivery plan

[See the menu in the plans](planos/index.html#entregas) · [See the Catedral](planos/index.html#catedral)

## Status

| Status | What |
|---|---|
| Done | Menus and intro, dodge, Luz and El Patrón with their 40 animations, four more characters, the three weapons and the weapon holster, vehicles, six objects, [effects demo](juego.md#how-it-is-made-effects-and-screen), Catedral, Palacio Nacional, Ayuntamiento, Portales, Monte de Piedad, Hotel, Edificio gemelo and Sagrario |
| In the map | [Ruinas and west bridge](../art/models/ruinas) · [Festival plaza](../art/models/plaza) · [Streets, bridges and subway](../art/models/calle) · [Fixtures and night lighting](../art/models/luces) · [Map performance](../art/models/rendimiento). Diego approved merging them on 2026-12-25 |
| In progress | [Building the game](juego.md#work-order). The [match](juego.md#how-it-turned-out) can already be played in three modes and four sizes. The tuning remains |

The [game design](juego.md) says how the game is played and in what order it is built. It also describes [a match from start to finish](juego.md#a-match-from-start-to-finish). The effects, the screens, the [sounds and the music](planos/index.html#sonido) are already in the game.

The night map uses the approved buildings, Ruinas and the new plaza and street models.

## 1. Menus · [PR #5](https://github.com/diegoagd10/open-combat/pull/5), [PR #10](https://github.com/diegoagd10/open-combat/pull/10) and [PR #11](https://github.com/diegoagd10/open-combat/pull/11)

- [x] Start, main menu, options and new match, with mouse and keyboard.
- [x] Save volume, sensitivity, quality and controls in the browser.
- [x] Open the current walkthrough with Play and keep the direct address `/mapa.html`.
- [x] Go back to the main menu from the map.
- [x] Document the [screens](menus) and check the flow in Chromium.
- [x] Replace the static plaza with an animation of Luz standing idle, with a pause button and a reduced motion mode.
- [x] Keep the instrumental theme On Guard looping while moving between screens.
- [x] Diego authorized merging the menu.
- [x] Remake the intro: the light comes back to the Zócalo and Luz takes up guard in front of the Catedral. Diego approved the sequence.
- [x] Begin with “Press any key”, because the browser does not let music play before that. That key starts the intro and the On Guard theme together, and another key skips it. The whole game lives at `/`, and `/partida.html` goes there.

## 2. Buildings

### Catedral · [PR #6](https://github.com/diegoagd10/open-combat/pull/6) and [PR #9](https://github.com/diegoagd10/open-combat/pull/9)

- [x] Model only the Catedral, with the night kit and the dimensions in `src/zocalo.ts`.
- [x] Check doors, lookout, stairs, galleries and the connections of both bridges.
- [x] Present the GLB, Blender source, turntable and triangle counts in a separate PR. The near version has 140,909 triangles and the distant one has 33,642.
- [x] Diego authorized merging the Catedral into the repository.
- [x] Correct the vault and the towers in Blender, and remake the portal and the altarpiece with Tripo. The near version now has 168,266 triangles and 5.94 MB, and the distant one 37,727 and 1.16 MB.
- [x] Diego approved the corrected Catedral.

### Palacio Nacional · [PR #13](https://github.com/diegoagd10/open-combat/pull/13)

- [x] Model the Palacio to the map's dimensions and prepare the [comparison, the turntable, the Blender source and both GLBs](../art/models/palacio-nacional). The full model has 59,961 triangles and 2.91 MB. The distant one has 19,936 and 0.52 MB. The bell was generated once in Tripo for 40 credits, at the confirmed rate.
- [x] Carve the eagle in Blender, correct the three portals and the balconies, and adjust the bronze of the bell in both models. [See the close-ups from the front and from below](../art/models/palacio-nacional/README.md#central-portal).
- [x] Check doors, balconies, stairs, courtyards, cover and access to both bridges.
- [x] Diego approved the model.

### Ayuntamiento · [PR #17](https://github.com/diegoagd10/open-combat/pull/17)

- [x] Model the 36 × 24 m building and the eagle relief in Blender. The bell from Palacio Nacional was reused without spending more Tripo credits.
- [x] Deliver the [comparison, the turntable, the Blender file and both GLBs](../art/models/ayuntamiento). The full one has 59,936 triangles and weighs 2.90 MB. The distant one has 19,914 and weighs 0.56 MB.
- [x] Review [the relief, the arches and the frames](../art/models/ayuntamiento/README.md#portal-and-balconies) from the front and from below. Check the 22 openings and the 14 steps in both GLBs.
- [x] Straighten the bell, even out the ground floor stucco and support the beams in both models. [See the close-ups and the comparison](../art/models/ayuntamiento/README.md#model-corrections).
- [x] [Walk the courtyard, the staircase and both bridges with the character](../art/models/ayuntamiento/recorrido.jpg) in a local test of the model over the map's collisions.
- [x] Diego approved the model.

### Portales norte and sur · [PR #23](https://github.com/diegoagd10/open-combat/pull/23)

- [x] Model in Blender the two 36 × 38 m blocks with their 24 arches, six shop entrances and two staircases. 0 Tripo credits were used.
- [x] Deliver the [comparison, the turntable, the Blender file and both GLBs](../art/models/portales). The two blocks together have 59,738 triangles and weigh 2.87 MB. The distant version has 19,578 and weighs 0.54 MB.
- [x] Review [arches, frames, lanterns, walls and beam supports](../art/models/portales/README.md#close-review). Check the passages, the 28 steps and the 30 pieces of cover in both GLBs.
- [x] [Walk the 24 arches, the shops, both staircases and the three bridges](../art/models/portales/recorrido.jpg) with the character and the map's collisions in Chromium.
- [x] Get Diego's approval before merging the Portales and moving on to the Monte de Piedad.

### Monte de Piedad · [PR #29](https://github.com/diegoagd10/open-combat/pull/29)

- [x] Model in Blender the two 36 × 38 m floors and the 13 × 14 m courtyard with 28 arches. 0 Tripo credits were used.
- [x] Deliver the [comparison, the turntable, the Blender file and both GLBs](../art/models/monte-de-piedad). The full one has 59,953 triangles and weighs 2.87 MB. The distant one has 19,751 and weighs 0.67 MB.
- [x] Review [the relief, the arches, the frames, the stucco and the beams](../art/models/monte-de-piedad/README.md#close-review). Check the passages, the 14 steps and the 11 pieces of cover in both GLBs.
- [x] [Walk the 14 ground floor arches, the staircase and both bridges](../art/models/monte-de-piedad/recorrido.jpg) with the character and the map's collisions in Chromium.
- [x] Get Diego's approval before merging the Monte de Piedad and moving on to the Hotel.

### Hotel · [PR #36](https://github.com/diegoagd10/open-combat/pull/36)

- [x] Model in Blender the two 36 × 32 m floors, the corner bay and the reception. 0 Tripo credits were used.
- [x] Deliver the [comparison with the art, the turntable, the Blender file and both GLBs](../art/models/hotel). The full one has 58,445 triangles and weighs 2.97 MB. The distant one has 19,971 and weighs 0.74 MB.
- [x] Review [the arches, the balconies, the stucco and the beam supports](../art/models/hotel/README.md#close-review). Check the three entrances, the six interior passages, the ten open windows, the 14 steps and the 11 pieces of cover in both GLBs.
- [x] [Walk both floors and the bridges to the Portales and the Ayuntamiento](../art/models/hotel/recorrido.jpg) with Luz and the map's collisions in Chromium.
- [x] Get Diego's approval before merging the Hotel and moving on to the Edificio gemelo.

### Edificio gemelo · [PR #38](https://github.com/diegoagd10/open-combat/pull/38)

- [x] Model in Blender the two 28 × 24 m floors, the towers with antennas and the 12 × 9 m courtyard. 0 Tripo credits were used.
- [x] Deliver the [comparison with the art, the turntable, the Blender file and both GLBs](../art/models/edificio-gemelo). The full one has 59,470 triangles and weighs 2.79 MB. The distant one has 19,870 and weighs 0.70 MB.
- [x] Review [the arches, the frames, the stucco and the beam supports](../art/models/edificio-gemelo/README.md#close-review). Check the three entrances, the four interior passages, the 11 open windows, the 14 steps and the nine pieces of cover in both GLBs.
- [x] [Walk the ten ground floor arches of the courtyard, the staircase and the bridges to the Ayuntamiento and Palacio Nacional](../art/models/edificio-gemelo/recorrido.jpg) with Luz and the map's collisions in Chromium.
- [x] Get Diego's approval before merging the Edificio gemelo and moving on to the Sagrario.

### Sagrario · [PR #40](https://github.com/diegoagd10/open-combat/pull/40)

- [x] Model in Blender the two 16 × 30 m floors, the Talavera dome and the altarpieces. The relief of the Catedral portal was adapted with 0 additional Tripo credits.
- [x] Deliver the [comparison with the art, the turntable, the Blender file and both GLBs](../art/models/sagrario). The full one has 59,830 triangles and weighs 2.82 MB. The distant one has 19,424 and weighs 0.67 MB.
- [x] Review [the arches, the frames, the walls and the vaults](../art/models/sagrario/README.md#close-review). Check in both GLBs the three entrances, the two interior passages, the eight open windows, the 14 steps, the six pieces of cover and [the join with the Catedral](../art/models/sagrario/catedral.jpg).
- [x] [Walk both floors, the alley and both bridges](../art/models/sagrario/recorrido.jpg) with Luz and the map's collisions in Chromium.
- [x] Get Diego's approval before merging the Sagrario and moving on to Ruinas.

### Ruinas · [PR #46](https://github.com/diegoagd10/open-combat/pull/46)

- [x] Build the excavation, three terraces, twin shrines and 41 m west bridge in Blender using project materials. No Tripo credits were spent.
- [x] Deliver [the Blender source, both pairs of GLBs, concept comparison and turntable](../art/models/ruinas). Ruinas and the bridge switch detail independently. They total 56,130 triangles and 2.65 MB up close, or 11,478 triangles and 0.42 MB at a distance.
- [x] [Walk both stairs, the pit, both gates and both upper connections](../art/models/ruinas/recorrido.jpg) with the original collisions. Check 2,969 floor and clearance samples in each of the four detail combinations.
- [x] Diego approved merging it on 2026-12-25.

## 3. Characters · [PR #7](https://github.com/diegoagd10/open-combat/pull/7), [PR #8](https://github.com/diegoagd10/open-combat/pull/8), [PR #12](https://github.com/diegoagd10/open-combat/pull/12) and [PR #14](https://github.com/diegoagd10/open-combat/pull/14)

- [x] The main camera is third person.
- [x] The characters can jump, and dodge with a hop to the left or to the right. They do not roll.
- [x] Animate Luz with the 17 animations, including walking sideways and backward while aiming.
- [x] Diego approved Luz's animations.
- [x] Dodge with a double tap of the side key, with a 1 s wait between dodges. Diego decided this, and changed it on 2026-12-26 after playing.
- [x] Add the dodge to the test map, with the 3 m and the timing of the animation. The values are together in `src/dodge.ts`.
- [x] Diego tried the dodge and it feels good.
- [x] Hop to one side with A or D and Space, crouch while Ctrl is held, stop at walls and reload in the middle of a sprint. Diego tried them in a prototype and approved them on 2026-12-26.
- [x] Open the game in full screen, so that Ctrl + W does not close it. Diego decided this.
- [x] Model El Patrón and show him to Diego before animating him. Diego asked for a slightly thinner neck, and it is already corrected.
- [x] Animate El Patrón with the same 17 animations.
- [x] Diego approved El Patrón.
- [x] Both characters can use any weapon. In the videos they carry the Colibrí.
- [x] Animate Luz and El Patrón aiming, firing and reloading with the Jaguar and the Garza.
- [x] Diego approved the videos with the [Jaguar](planos/index.html#arma-jaguar), the [Garza](planos/index.html#arma-garza) and the [weapon switches](planos/index.html#portaarmas).
- [x] Make the [eight animations the match needs](juego.md#how-it-is-made-animations): idle, respawn, hits from behind, from the left and from the right, forward fall, victory and defeat.
- [x] Diego approved the videos of the [eight match animations](planos/index.html#animaciones).
- [x] Lighten the files of both characters and make their distant version. The copies are in `art/modelos/juego` and weigh 2.9 and 2.5 MB.

### More characters · [PR #70](https://github.com/diegoagd10/open-combat/pull/70)

- [x] Make a prototype of Capitán MMGA, Cuervo, El Compa and El Comandante in Tripo and another in Blender. On 2026-12-26 Diego chose the Tripo version of the four.
- [x] Correct the neck in Blender, because the skin stretched when the head turned. Diego approved it.
- [x] Bring them into the match: three characters per team, a choice in New match, mixed bots, and their own grunts and death voices.
- [ ] Diego plays with them and approves how they look and sound.

## 4. Weapons · [PR #15](https://github.com/diegoagd10/open-combat/pull/15) and [PR #19](https://github.com/diegoagd10/open-combat/pull/19)

- [x] Model the Jaguar and the Garza, with their moving parts separate and a light version.
- [x] Make the light version of the Colibrí, with its moving parts separate and the grip points.
- [x] Show on video how they turn, fire and reload.
- [x] Design the weapon holster and test the three weapons, in hand and holstered, with Luz and with El Patrón.
- [x] Diego approved the models, the videos and the [weapon holster](planos/index.html#portaarmas).
- [x] Diego approved the proposed mechanics of the [Jaguar](planos/index.html#modelo-jaguar) and the [Garza](planos/index.html#modelo-garza).
- [x] Put the weapon holster in the Luz and El Patrón files, in place of the gray block.
- [x] Make a weapon switch for each of the six combinations, with the hands on each weapon. The earlier videos had a mistake: the new weapon crossed the torso. [How to place them in the game](../art/modelos/README.md#how-to-attach-the-weapons-to-the-character).

### Piñata · [PR #60](https://github.com/diegoagd10/open-combat/pull/60)

- [x] Make three playable grenade prototypes. On 2026-12-26 Diego chose only the Piñata.
- [x] Model it in Blender and add the throw, the two blast reactions and the thrown fall to Luz and El Patrón. No credits were used.
- [x] Bring it into the match for the player and the bots, with its [rules](juego.md#piñata), effects, sounds and screen.
- [ ] Diego plays it and approves its values.

### Match modes · [PR #66](https://github.com/diegoagd10/open-combat/pull/66)

- [x] Choose from 1 vs 1 to 8 vs 8 and from one to five lives, in [PR #61](https://github.com/diegoagd10/open-combat/pull/61).
- [x] Make playable prototypes of [Capture the flag](juego.md#capture-the-flag) and [Hotspot](juego.md#hotspot).
- [x] Lock the rival flag while your own is away. Diego asked for this rule after seeing the first prototype.
- [x] Diego approved both modes on 2026-12-26.
- [x] Bring them into the game, with their bots, markers, scoreboard and menu.

## 5. Vehicles · [PR #16](https://github.com/diegoagd10/open-combat/pull/16) and [PR #19](https://github.com/diegoagd10/open-combat/pull/19)

- [x] Model the box truck, the canvas truck and the car from the [art](../art/concept/zocalo/noche/kit-vehiculos.png), each with a near, a distant and a detailed version. One attempt per model in Tripo, about 135 credits in total at the published rate.
- [x] Diego approved the three models. [See them next to the art](planos/index.html#modelo-vehiculos).
- [x] Make the light and distant versions of the taxi, in Blender and without credits.

## 6. Objects · [PR #18](https://github.com/diegoagd10/open-combat/pull/18)

- [x] Model the battery with the X, the cable reel, the scale and the cube skull in Blender.
- [x] Generate the generator and the skull in Tripo, one attempt each, about 90 credits in total at the published rate.
- [x] Diego approved the six models. [See them next to the art](planos/index.html#modelo-objetos).

### Festival plaza · [PR #47](https://github.com/diegoagd10/open-combat/pull/47)

- [x] Model the [Tianguis and plaza](../art/models/plaza/comparacion.jpg) in Blender. The ten source meshes cover 93 placements, including the newsstands, freight crates, tent, stage, flag, Ofrenda and paving.
- [x] Export [near and far versions](../art/models/plaza/distancias.jpg) with 39,656 and 6,636 triangles. The files weigh 1.49 MB and 0.37 MB. Tripo usage was 0 credits.
- [x] Diego approved merging it on 2026-12-25.

### Streets, bridges and subway · [PR #48](https://github.com/diegoagd10/open-combat/pull/48)

- [x] Model the [streets, walls and nine remaining bridges](../art/models/calle/comparacion.jpg) and the [two stairways, concourses and tunnel](../art/models/calle/metro.jpg).
- [x] Export [near and far versions](../art/models/calle/distancias.jpg) with 49,566 and 11,228 triangles. The files weigh 2.08 MB and 0.52 MB. Tripo usage was 0 credits.
- [x] Diego approved merging it on 2026-12-25.

### Fixtures and night lighting · [PR #49](https://github.com/diegoagd10/open-combat/pull/49)

- [x] Model the [connection box, caged lantern, neon tubes and serpent sign](../art/models/luces/comparacion.jpg) in Blender. Five meshes cover 96 placements.
- [x] Export [near and far versions](../art/models/luces/distancias.jpg) with 8,126 and 1,874 triangles. The files weigh 0.32 MB and 0.07 MB. Tripo usage was 0 credits.
- [x] Diego approved merging it on 2026-12-25.

<a id="7-poner-todo-en-el-mapa"></a>

## 7. Putting everything on the map

The approved models replace the prototype's boxes in what is seen. The boxes still provide the collisions. The code is in `src/mundo.ts` and `src/modelos.ts`.

- [x] **Buildings:** Catedral, Palacio Nacional, Ayuntamiento, Portales, Monte de Piedad, Hotel, Edificio gemelo and Sagrario.
  - The collisions of the Catedral towers were narrowed above the roof to follow the model.
  - The sidewalks no longer run under the buildings that have a model.
  - From a distance, the light version of each one is used.
- [x] **Vehicles:** all 44.
  - The collisions do not include the mirrors. The car and the trucks have one box for the hood and another for the rest.
  - Several were moved: five that did not fit at their real size, a car in the way of a Monte de Piedad door, a truck covering the east door of the Hotel and a taxi in the way of the west door of the Edificio gemelo.
- [x] **Objects:** generators, batteries, cable reels, scales and skulls in the stalls and the plaza. The cube skull rests on a base.
- [x] Keep three shortcuts, as Diego decided on 2026-12-26. From the roofs of the trucks at `15, 90`, `31, 134` and `165, 37` you can jump to an upper floor or a bridge. The bots do not use them.
- [x] Add [Ruinas at night](../art/models/ruinas/noche.jpg), including the west bridge. With eight characters and shadows, the [scene check](../art/models/ruinas/README.md#scene-check) peaked at 1,150,580 triangles on Medium.
- [x] Add the [plaza at night](../art/models/plaza/noche.jpg) and [walk the six routes](../art/models/plaza/recorrido.jpg). With eight characters and shadows, the [scene check](../art/models/plaza/README.md#scene-check) peaked at 1,181,130 triangles on Medium.
- [x] Add the [street set](../art/models/calle/noche.jpg) and [walk both subway directions and the nine bridges](../art/models/calle/recorrido.jpg). The [scene check](../art/models/calle/README.md#scene-check) peaked at 1,219,382 triangles on Medium with eight characters and shadows.
- [x] Add the [night lighting](../art/models/luces/noche.jpg), compare [opponent visibility](../art/models/luces/visibilidad.jpg) in 76 views and [walk the routes](../art/models/luces/recorrido.jpg) at both levels of detail. The [scene check](../art/models/luces/README.md#scene-check) peaked at 1,229,556 triangles on Medium with eight characters and shadows.
- [x] Measure [1080p frame rates](../art/models/rendimiento) on the RTX 4060 Ti with all eight characters in the plaza, at the Catedral and at the Sagrario. Medium reached 116.4, 112.0 and 116.2 FPS respectively. The [full map](../art/models/rendimiento/comparacion.jpg) stayed below 1.5 million triangles in the stress views. Medium peaked at 987,170 in the plaza, 1,113,039 across 20 locations and 1,184,120 in the [wide and scoped camera test](../art/models/rendimiento/camaras.csv).
- [x] [Walk 1,110.98 m at each detail level](../art/models/rendimiento/recorrido.jpg) and verify all 15,502 route samples. The navigation file rebuilt byte for byte.
- [x] Prepare the Catedral and Monte de Piedad during loading. Compile shaders and upload textures before switching each remaining building to full detail. [Check the first turn](../art/models/rendimiento/README.md#first-turn-at-each-spawn) at both spawns with seven active bots. The longest Medium frame at the north spawn fell from 88.82 ms to 19.86 ms.
- [x] Time the [first walk on High](../art/models/rendimiento/README.md#first-walk-on-high) at 1080p. The peak fell from 76.87 ms on [PR #49](https://github.com/diegoagd10/open-combat/pull/49) to 18.69 ms on the 1,040.43 m match route. Including free roam and the integration check with main, five fresh starts produced 162,795 frames with a maximum of 20.955 ms. None exceeded 25 ms.
- [ ] Review [pathfinding spikes above 2 ms](../art/models/rendimiento/README.md#bot-time) with Claude.
- [x] Diego approved merging the [performance work](https://github.com/diegoagd10/open-combat/pull/53) on 2026-12-25.
- [ ] Check Low on integrated laptop graphics.
- [x] **Characters:** free roam uses Luz or El Patrón, at the speeds of their animations.

## 8. Ultra quality

A fourth option in Graphics quality, above High. Diego saw the prototype and asked to start. The code is in `src/ultra.ts`, and `src/vista.ts` picks how each quality draws. Low, Medium and High draw the same as before.

- [x] Reflections of the map and the characters on wet floors.
- [x] Glow on lamps, neon lights and shots, and halos around the nearest lamps.
- [x] Low mist over the ground.
- [x] Finer shadows, and contact shadows where things meet.
- [x] Finer stone up close, sharper textures, and detailed models up to 90 m.
- [x] Keep 60 frames per second at 1080p on an RTX 4060 Ti. [Measurements](juego.md#performance).
- [x] Light the scene with the twelve nearest lamps instead of five.
- [x] Carry the finer stone and the floor reflections to joined building materials, and to buildings that load during the match.
- [x] Let neon lights glow, with a ceiling so that they do not cover the characters.
- [x] Remove the reflections on the plain boxes, since every floor has its model.
- [x] Prepare the visible parts of each building once per frame for the reflection and the main view.
- [ ] Diego tries it and approves it.

The combat mechanics are in the [game design](juego.md).
