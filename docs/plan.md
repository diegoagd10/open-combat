# Plan de entregas del Zócalo

[Ver el menú en los planos](planos/index.html#entregas) · [Ver la Catedral](planos/index.html#catedral)

## Cómo va

| Estado | Qué |
|---|---|
| Hecho | Menús e intro, esquive, Luz y El Patrón con sus 36 animaciones, las tres armas y el portaarmas, vehículos, seis objetos, [demostración de los efectos](juego.md#cómo-se-hace-efectos-y-pantalla), Catedral, Palacio Nacional, Ayuntamiento, Portales, Monte de Piedad, Hotel, Edificio gemelo y Sagrario |
| Awaiting Diego’s approval | [Ruinas and west bridge](../art/models/ruinas) · [Festival plaza](../art/models/plaza) · [Streets, bridges and subway](../art/models/calle) · [Fixtures and night lighting](../art/models/luces) |
| Ready for review | [Map performance](../art/models/rendimiento) |
| En curso | [Construir el juego](juego.md#orden-de-trabajo). La [partida de 4 contra 4](juego.md#cómo-quedó) ya se puede jugar. Falta que Diego la pruebe y ajustarla |

El [diseño del juego](juego.md) dice cómo se juega y en qué orden se construye. También cuenta [una partida de inicio a fin](juego.md#una-partida-de-inicio-a-fin). Los efectos, las pantallas, los [sonidos y la música](planos/index.html#sonido) ya están en el juego.

The night map uses the approved buildings, Ruinas and the new plaza and street models.

## 1. Menús · [PR #5](https://github.com/diegoagd10/open-combat/pull/5), [PR #10](https://github.com/diegoagd10/open-combat/pull/10) y [PR #11](https://github.com/diegoagd10/open-combat/pull/11)

- [x] Inicio, menú principal, opciones y nueva partida con ratón y teclado.
- [x] Guardar volumen, sensibilidad, calidad y controles en el navegador.
- [x] Abrir el recorrido actual con Jugar y conservar el acceso directo en `/mapa.html`.
- [x] Volver al menú principal desde el mapa.
- [x] Documentar las [pantallas](menus) y comprobar el flujo en Chromium.
- [x] Sustituir la plaza estática por una animación de Luz en reposo, con pausa y modo de movimiento reducido.
- [x] Mantener el tema instrumental Guardia en bucle al navegar entre pantallas.
- [x] Diego autorizó la integración del menú.
- [x] Rehacer el intro: vuelve la luz al Zócalo y Luz toma guardia frente a la Catedral. Diego aprobó la secuencia.
- [x] Empezar con «Presiona cualquier tecla», porque el navegador no deja sonar la música antes. Esa tecla arranca juntas la entrada y el tema Guardia, y otra la salta. The whole game lives at `/`, and `/partida.html` goes there.

## 2. Edificios

### Catedral · [PR #6](https://github.com/diegoagd10/open-combat/pull/6) y [PR #9](https://github.com/diegoagd10/open-combat/pull/9)

- [x] Modelar solo la Catedral con el kit nocturno y las cotas de `src/zocalo.ts`.
- [x] Verificar puertas, mirador, escaleras, galerías y conexiones de ambos puentes.
- [x] Presentar GLB, fuente de Blender, giro y triángulos en un PR separado. La versión de cerca tiene 140,909 triángulos y la de distancia tiene 33,642.
- [x] Diego autorizó la integración de la Catedral en el repositorio.
- [x] Corregir la bóveda y las torres en Blender, y rehacer la portada y el retablo con Tripo. La versión de cerca tiene ahora 168,266 triángulos y 5.94 MB, y la de distancia 37,727 y 1.16 MB.
- [x] Diego aprobó la corrección de la Catedral.

### Palacio Nacional · [PR #13](https://github.com/diegoagd10/open-combat/pull/13)

- [x] Modelar el Palacio según las cotas del mapa y preparar la [comparativa, el giro, la fuente de Blender y los dos GLB](../art/models/palacio-nacional). El modelo completo tiene 59,961 triángulos y 2.91 MB. El lejano tiene 19,936 y 0.52 MB. La campana se generó una vez en Tripo por 40 créditos según la tarifa confirmada.
- [x] Tallar el águila en Blender, corregir las tres portadas y los balcones y ajustar el bronce de la campana en ambos modelos. [Ver los acercamientos de frente y desde abajo](../art/models/palacio-nacional/README.md#portada-central).
- [x] Verificar puertas, balcones, escaleras, patios, coberturas y accesos a los dos puentes.
- [x] Diego aprobó el modelo.

### Ayuntamiento · [PR #17](https://github.com/diegoagd10/open-combat/pull/17)

- [x] Modelar el edificio de 36 × 24 m y el águila en relieve en Blender. Se reutilizó la campana del Palacio Nacional sin gastar créditos adicionales de Tripo.
- [x] Entregar la [comparativa, el giro, el archivo de Blender y los dos GLB](../art/models/ayuntamiento). El completo tiene 59,936 triángulos y pesa 2.90 MB. El lejano tiene 19,914 y pesa 0.56 MB.
- [x] Revisar [el relieve, los arcos y los marcos](../art/models/ayuntamiento/README.md#portada-y-balcones) de frente y desde abajo. Comprobar los 22 vanos y los 14 peldaños en ambos GLB.
- [x] Enderezar la campana, unificar el estuco de la planta baja y dar apoyo a las vigas en ambos modelos. [Ver los acercamientos y la comparativa](../art/models/ayuntamiento/README.md#correcciones-del-modelo).
- [x] [Recorrer el patio, la escalera y ambos puentes con el personaje](../art/models/ayuntamiento/recorrido.jpg) en una prueba local del modelo sobre las colisiones del mapa.
- [x] Diego aprobó el modelo.

### Portales norte y sur · [PR #23](https://github.com/diegoagd10/open-combat/pull/23)

- [x] Modelar en Blender los dos bloques de 36 × 38 m con sus 24 arcos, seis entradas comerciales y dos escaleras. Se usaron 0 créditos de Tripo.
- [x] Entregar la [comparativa, el giro, el archivo de Blender y ambos GLB](../art/models/portales). Los dos bloques juntos tienen 59,738 triángulos y pesan 2.87 MB. La versión lejana tiene 19,578 y pesa 0.54 MB.
- [x] Revisar [arcos, marcos, faroles, muros y apoyos de las vigas](../art/models/portales/README.md#revisión-de-cerca). Verificar en ambos GLB los pasos, los 28 peldaños y las 30 coberturas.
- [x] [Recorrer los 24 arcos, las tiendas, ambas escaleras y los tres puentes](../art/models/portales/recorrido.jpg) con el personaje y las colisiones del mapa en Chromium.
- [x] Obtener la aprobación de Diego antes de integrar los Portales y continuar con el Monte de Piedad.

### Monte de Piedad · [PR #29](https://github.com/diegoagd10/open-combat/pull/29)

- [x] Modelar en Blender las dos plantas de 36 × 38 m y el patio de 13 × 14 m con 28 arcos. Se usaron 0 créditos de Tripo.
- [x] Entregar la [comparativa, el giro, el archivo de Blender y ambos GLB](../art/models/monte-de-piedad). El completo tiene 59,953 triángulos y pesa 2.87 MB. El lejano tiene 19,751 y pesa 0.67 MB.
- [x] Revisar [el relieve, los arcos, los marcos, el estuco y las vigas](../art/models/monte-de-piedad/README.md#revisión-de-cerca). Comprobar los pasos, los 14 peldaños y las 11 coberturas en ambos GLB.
- [x] [Recorrer los 14 arcos de la planta baja, la escalera y los dos puentes](../art/models/monte-de-piedad/recorrido.jpg) con el personaje y las colisiones del mapa en Chromium.
- [x] Obtener la aprobación de Diego antes de integrar el Monte de Piedad y continuar con el Hotel.

### Hotel · [PR #36](https://github.com/diegoagd10/open-combat/pull/36)

- [x] Modelar en Blender las dos plantas de 36 × 32 m, el mirador de la esquina y la recepción. Se usaron 0 créditos de Tripo.
- [x] Entregar la [comparativa con el arte, el giro, el archivo de Blender y ambos GLB](../art/models/hotel). El completo tiene 58,445 triángulos y pesa 2.97 MB. El lejano tiene 19,971 y pesa 0.74 MB.
- [x] Revisar [los arcos, los balcones, el estuco y los apoyos de las vigas](../art/models/hotel/README.md#revisión-de-cerca). Comprobar las tres entradas, los seis pasos interiores, las diez ventanas abiertas, los 14 peldaños y las 11 coberturas en ambos GLB.
- [x] [Recorrer las dos plantas y los puentes a los Portales y al Ayuntamiento](../art/models/hotel/recorrido.jpg) con Luz y las colisiones del mapa en Chromium.
- [x] Obtener la aprobación de Diego antes de integrar el Hotel y continuar con el Edificio gemelo.

### Edificio gemelo · [PR #38](https://github.com/diegoagd10/open-combat/pull/38)

- [x] Modelar en Blender las dos plantas de 28 × 24 m, las torres con antenas y el patio de 12 × 9 m. Se usaron 0 créditos de Tripo.
- [x] Entregar la [comparativa con el arte, el giro, el archivo de Blender y ambos GLB](../art/models/edificio-gemelo). El completo tiene 59,470 triángulos y pesa 2.79 MB. El lejano tiene 19,870 y pesa 0.70 MB.
- [x] Revisar [los arcos, los marcos, el estuco y los apoyos de las vigas](../art/models/edificio-gemelo/README.md#revisión-de-cerca). Comprobar las tres entradas, los cuatro pasos interiores, las 11 ventanas abiertas, los 14 peldaños y las nueve coberturas en ambos GLB.
- [x] [Recorrer los diez arcos del patio en planta baja, la escalera y los puentes al Ayuntamiento y al Palacio Nacional](../art/models/edificio-gemelo/recorrido.jpg) con Luz y las colisiones del mapa en Chromium.
- [x] Obtener la aprobación de Diego antes de integrar el Edificio gemelo y continuar con el Sagrario.

### Sagrario · [PR #40](https://github.com/diegoagd10/open-combat/pull/40)

- [x] Modelar en Blender las dos plantas de 16 × 30 m, la cúpula de Talavera y los retablos. Se adaptó el relieve de la portada de la Catedral con 0 créditos de Tripo adicionales.
- [x] Entregar la [comparativa con el arte, el giro, el archivo de Blender y ambos GLB](../art/models/sagrario). El completo tiene 59,830 triángulos y pesa 2.82 MB. El lejano tiene 19,424 y pesa 0.67 MB.
- [x] Revisar [los arcos, los marcos, los muros y las bóvedas](../art/models/sagrario/README.md#revisión-de-cerca). Comprobar en ambos GLB las tres entradas, los dos pasos interiores, las ocho ventanas abiertas, los 14 peldaños, las seis coberturas y [la unión con la Catedral](../art/models/sagrario/catedral.jpg).
- [x] [Recorrer las dos plantas, el callejón y los dos puentes](../art/models/sagrario/recorrido.jpg) con Luz y las colisiones del mapa en Chromium.
- [x] Obtener la aprobación de Diego antes de integrar el Sagrario y continuar con las Ruinas.

### Ruinas · [PR #46](https://github.com/diegoagd10/open-combat/pull/46)

- [x] Build the excavation, three terraces, twin shrines and 41 m west bridge in Blender using project materials. No Tripo credits were spent.
- [x] Deliver [the Blender source, both pairs of GLBs, concept comparison and turntable](../art/models/ruinas). Ruinas and the bridge switch detail independently. They total 56,130 triangles and 2.65 MB up close, or 11,478 triangles and 0.42 MB at a distance.
- [x] [Walk both stairs, the pit, both gates and both upper connections](../art/models/ruinas/recorrido.jpg) with the original collisions. Check 2,969 floor and clearance samples in each of the four detail combinations.
- [ ] Get Diego’s approval.

## 3. Personajes · [PR #7](https://github.com/diegoagd10/open-combat/pull/7), [PR #8](https://github.com/diegoagd10/open-combat/pull/8), [PR #12](https://github.com/diegoagd10/open-combat/pull/12) y [PR #14](https://github.com/diegoagd10/open-combat/pull/14)

- [x] La cámara principal es en tercera persona.
- [x] Los personajes pueden saltar y esquivar con un brinco a la izquierda o a la derecha. No ruedan.
- [x] Animar a Luz con las 17 animaciones, incluidas caminar de lado y hacia atrás mientras apunta.
- [x] Diego aprobó las animaciones de Luz.
- [x] Esquivar con doble toque de la tecla de lado, con 1 s de espera entre esquives. Lo decidió Diego.
- [x] Agregar el esquive al mapa de prueba, con los 3 m y los tiempos de la animación. Los valores están juntos en `src/dodge.ts`.
- [x] Diego probó el esquive y se siente bien.
- [x] Modelar a El Patrón y mostrarlo a Diego antes de animarlo. Diego pidió el cuello un poco más delgado y ya está corregido.
- [x] Animar a El Patrón con las mismas 17 animaciones.
- [x] Diego aprobó a El Patrón.
- [x] Los dos personajes pueden usar cualquier arma. En los videos llevan la Colibrí.
- [x] Animar a Luz y a El Patrón apuntando, disparando y recargando con la Jaguar y la Garza.
- [x] Diego aprobó los videos con la [Jaguar](planos/index.html#arma-jaguar), la [Garza](planos/index.html#arma-garza) y los [cambios de arma](planos/index.html#portaarmas).
- [x] Hacer las [ocho animaciones que pide la partida](juego.md#cómo-se-hace-animaciones): reposo, aparecer al revivir, golpe por la espalda, por la izquierda y por la derecha, caída hacia adelante, victoria y derrota.
- [x] Diego aprobó los videos de las [ocho animaciones de la partida](planos/index.html#animaciones).
- [x] Aligerar los archivos de los dos y hacer su versión de lejos. Las copias están en `art/modelos/juego` y pesan 3.7 y 3.3 MB.

## 4. Armas · [PR #15](https://github.com/diegoagd10/open-combat/pull/15) y [PR #19](https://github.com/diegoagd10/open-combat/pull/19)

- [x] Modelar la Jaguar y la Garza, con sus piezas móviles separadas y una versión ligera.
- [x] Hacer la versión ligera de la Colibrí, con sus piezas móviles separadas y los puntos de agarre.
- [x] Mostrar en video cómo giran, disparan y recargan.
- [x] Diseñar el portaarmas y probar las tres armas, en la mano y guardadas, con Luz y con El Patrón.
- [x] Diego aprobó los modelos, los videos y el [portaarmas](planos/index.html#portaarmas).
- [x] Diego aprobó las mecánicas propuestas de la [Jaguar](planos/index.html#modelo-jaguar) y la [Garza](planos/index.html#modelo-garza).
- [x] Poner el portaarmas en los archivos de Luz y El Patrón, en lugar del bloque gris.
- [x] Hacer un cambio de arma para cada una de las seis combinaciones, con las manos sobre cada arma. Los videos anteriores tenían un error: el arma nueva cruzaba el torso. [Cómo colocarlas en el juego](../art/modelos/README.md#cómo-ponerle-las-armas-al-personaje).

## 5. Vehículos · [PR #16](https://github.com/diegoagd10/open-combat/pull/16) y [PR #19](https://github.com/diegoagd10/open-combat/pull/19)

- [x] Modelar el camión de caja, el camión de lona y el auto a partir del [arte](../art/concept/zocalo/noche/kit-vehiculos.png), con una versión de cerca, otra de lejos y otra detallada. Un intento por modelo en Tripo, unos 135 créditos en total según la tarifa publicada.
- [x] Diego aprobó los tres modelos. [Verlos junto al arte](planos/index.html#modelo-vehiculos).
- [x] Hacer la versión ligera y la de lejos del taxi, en Blender y sin créditos.

## 6. Objetos · [PR #18](https://github.com/diegoagd10/open-combat/pull/18)

- [x] Modelar la batería con la X, el carrete, la báscula y la calavera cúbica en Blender.
- [x] Generar el generador y la calavera en Tripo, un intento cada uno, unos 90 créditos en total según la tarifa publicada.
- [x] Diego aprobó los seis modelos. [Verlos junto al arte](planos/index.html#modelo-objetos).

### Festival plaza · [PR #47](https://github.com/diegoagd10/open-combat/pull/47)

- [x] Model the [Tianguis and plaza](../art/models/plaza/comparacion.jpg) in Blender. The ten source meshes cover 93 placements, including the newsstands, freight crates, tent, stage, flag, Ofrenda and paving.
- [x] Export [near and far versions](../art/models/plaza/distancias.jpg) with 39,656 and 6,636 triangles. The files weigh 1.49 MB and 0.37 MB. Tripo usage was 0 credits.
- [ ] Get Diego’s approval for the plaza.

### Streets, bridges and subway · [PR #48](https://github.com/diegoagd10/open-combat/pull/48)

- [x] Model the [streets, walls and nine remaining bridges](../art/models/calle/comparacion.jpg) and the [two stairways, concourses and tunnel](../art/models/calle/metro.jpg).
- [x] Export [near and far versions](../art/models/calle/distancias.jpg) with 49,566 and 11,228 triangles. The files weigh 2.08 MB and 0.52 MB. Tripo usage was 0 credits.
- [ ] Get Diego’s approval for the streets, bridges and subway.

### Fixtures and night lighting · [PR #49](https://github.com/diegoagd10/open-combat/pull/49)

- [x] Model the [connection box, caged lantern, neon tubes and serpent sign](../art/models/luces/comparacion.jpg) in Blender. Five meshes cover 96 placements.
- [x] Export [near and far versions](../art/models/luces/distancias.jpg) with 8,126 and 1,874 triangles. The files weigh 0.32 MB and 0.07 MB. Tripo usage was 0 credits.
- [ ] Get Diego’s approval for the fixtures and lighting.

## 7. Poner todo en el mapa

Los modelos aprobados sustituyen a las cajas del prototipo en lo que se ve. Las cajas siguen dando las colisiones. El código está en `src/mundo.ts` y `src/modelos.ts`.

- [x] **Edificios:** Catedral, Palacio Nacional, Ayuntamiento, Portales, Monte de Piedad, Hotel, Edificio gemelo y Sagrario.
  - Las colisiones de las torres de la Catedral se angostaron sobre la cubierta para seguir al modelo.
  - Las aceras ya no pasan por debajo de los edificios con modelo.
  - De lejos se usa la versión ligera de cada uno.
- [x] **Vehículos:** los 44.
  - Las colisiones no cuentan los espejos. El auto y los camiones tienen una caja para el cofre y otra para el resto.
  - Se movieron cinco que no cabían con sus medidas reales, un auto que estorbaba en una puerta del Monte de Piedad, un camión que tapaba la puerta de oriente del Hotel y un taxi que estorbaba en la de poniente del Edificio gemelo.
- [x] **Objetos:** generadores, baterías, carretes, básculas y calaveras en los puestos y la plaza. La calavera cúbica descansa sobre una base.
- [ ] Decidir si se cierran tres atajos. Desde el techo de los camiones en `15, 90`, `31, 134` y `165, 37` se puede saltar a un segundo piso o a un puente. Los bots no los usan.
- [x] Add [Ruinas at night](../art/models/ruinas/noche.jpg), including the west bridge. With eight characters and shadows, the [scene check](../art/models/ruinas/README.md#scene-check) peaked at 1,150,580 triangles on Medium.
- [x] Add the [plaza at night](../art/models/plaza/noche.jpg) and [walk the six routes](../art/models/plaza/recorrido.jpg). With eight characters and shadows, the [scene check](../art/models/plaza/README.md#scene-check) peaked at 1,181,130 triangles on Medium.
- [x] Add the [street set](../art/models/calle/noche.jpg) and [walk both subway directions and the nine bridges](../art/models/calle/recorrido.jpg). The [scene check](../art/models/calle/README.md#scene-check) peaked at 1,219,382 triangles on Medium with eight characters and shadows.
- [x] Add the [night lighting](../art/models/luces/noche.jpg), compare [opponent visibility](../art/models/luces/visibilidad.jpg) in 76 views and [walk the routes](../art/models/luces/recorrido.jpg) at both levels of detail. The [scene check](../art/models/luces/README.md#scene-check) peaked at 1,229,556 triangles on Medium with eight characters and shadows.
- [x] Measure [1080p frame rates](../art/models/rendimiento) on the RTX 4060 Ti with all eight characters in the plaza, at the Catedral and at the Sagrario. Medium reached 116.4, 112.0 and 116.2 FPS respectively. The [full map](../art/models/rendimiento/comparacion.jpg) stayed below 1.5 million triangles in the stress views. Medium peaked at 987,170 in the plaza, 1,113,039 across 20 locations and 1,184,120 in the [wide and scoped camera test](../art/models/rendimiento/camaras.csv).
- [x] [Walk 1,110.98 m at each detail level](../art/models/rendimiento/recorrido.jpg) and verify all 15,502 route samples. The navigation file rebuilt byte for byte.
- [x] Prepare the Catedral and Monte de Piedad during loading. Compile shaders and upload textures before switching each remaining building to full detail. [Check the first turn](../art/models/rendimiento/README.md#first-turn-at-each-spawn) at both spawns with seven active bots. The longest Medium frame at the north spawn fell from 88.82 ms to 19.86 ms.
- [x] Time the [first walk on High](../art/models/rendimiento/README.md#first-walk-on-high) at 1080p. The peak fell from 76.87 ms on [PR #49](https://github.com/diegoagd10/open-combat/pull/49) to 18.69 ms on the 1,040.43 m match route. Including free roam and the integration check with main, five fresh starts produced 162,795 frames with a maximum of 20.955 ms. None exceeded 25 ms.
- [ ] Review [pathfinding spikes above 2 ms](../art/models/rendimiento/README.md#bot-time) with Claude.
- [ ] Check Low on integrated laptop graphics and get Diego’s approval.
- [x] **Personajes:** el recorrido libre usa a Luz o a El Patrón, con las velocidades de sus animaciones.

## 8. Ultra quality

A fourth option in Graphics quality, above High. Diego saw the prototype and asked to start. The code is in `src/ultra.ts`, and `src/vista.ts` picks how each quality draws. Low, Medium and High draw the same as before.

- [x] Reflections of the map and the characters on wet floors.
- [x] Glow on lamps, neon lights and shots, and halos around the nearest lamps.
- [x] Low mist over the ground.
- [x] Finer shadows, and contact shadows where things meet.
- [x] Finer stone up close, sharper textures, and detailed models up to 90 m.
- [x] Keep 60 frames per second at 1080p on an RTX 4060 Ti. It draws about 100.
- [ ] Diego tries it and approves it.

Waiting for Astra's pull requests of the plaza, the streets and the lights, because it changes the same files (`src/mundo.ts`, `src/modelos.ts`, `src/geometry.ts` and `src/zocalo.ts`):

- [ ] More lamps that light the scene at once. Today there are five, as in the other qualities.
- [ ] Adjust brightness and reflections to the new floors and lights.
- [ ] Remove the reflections on the plain boxes once every floor has its model.

Las mecánicas de combate están en el [diseño del juego](juego.md).
