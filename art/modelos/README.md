# Modelos 3D

Todos los derechos reservados. Lee la [licencia](LICENSE.md) antes de usarlos. Puedes verlos en movimiento en [el documento](../../docs/planos/index.html#modelos).

| Archivo | Contenido |
|---|---|
| `luz.blend` | Luz para el juego, con esqueleto, portaarmas, Colibrí en las manos y 36 animaciones. Editable en Blender 5.3. |
| `luz.glb` | Lo mismo, listo para Three.js. |
| `luz-detallada.glb` | Luz en alta resolución, sin esqueleto. |
| `patron.blend` | El Patrón para el juego, con esqueleto, portaarmas, Colibrí en las manos y las mismas 36 animaciones. |
| `patron.glb` | Lo mismo, listo para Three.js. |
| `patron-detallado.glb` | El Patrón en alta resolución, sin esqueleto. |
| `fuentes/` | Los scripts de Blender con los que se hicieron las ocho animaciones de la partida. Son de referencia: para ejecutarlos hacen falta las capturas originales y ajustar las rutas. |
| `colibri.blend` | La Colibrí en alta resolución, con cuerpo, tambor, gatillo y boca separados. |
| `colibri.glb` | Lo mismo en versión ligera, de unos 21,000 triángulos, en metros y con los puntos de agarre, para Three.js. |
| `jaguar.blend`, `garza.blend` | La escopeta y el rifle en alta resolución, con las piezas móviles separadas y los puntos de agarre. |
| `jaguar.glb`, `garza.glb` | Lo mismo en versión ligera, de unos 21,000 triángulos, para Three.js. |
| `taxi.glb` | El taxi para el juego, en metros, con el origen en el piso y el frente hacia +X. |
| `taxi-lejos.glb`, `taxi-detallado.glb` | El taxi para verse a distancia, con 1,200 triángulos, y en alta resolución. |
| `camion-caja.glb`, `camion-lona.glb`, `auto.glb` | Vehículos para el juego, en metros, con el origen en el piso y el frente hacia +X. |
| `camion-caja-lejos.glb`, `camion-lona-lejos.glb`, `auto-lejos.glb` | Los mismos vehículos para verse a distancia: 4,000 triángulos cada camión y 1,200 el auto. |
| `camion-caja-detallado.glb`, `camion-lona-detallado.glb`, `auto-detallado.glb` | Los mismos vehículos en alta resolución. |
| `bateria.glb`, `carrete.glb`, `bascula.glb`, `calavera-cubica.glb` | Objetos para el juego hechos en Blender, en metros, con el origen en el piso y el frente hacia +X. |
| `bateria.blend`, `carrete.blend`, `bascula.blend` | Los originales editables, con las piezas separadas y los materiales de Blender. |
| `calavera-cubica.blend` | El original editable, en una sola malla y con la pintura incluida. |
| `generador.glb`, `calavera.glb` | Objetos para el juego generados en Tripo, también en metros y con el frente hacia +X. |
| `generador-detallado.glb`, `calavera-detallada.glb` | Los mismos dos objetos en alta resolución. |

## Animaciones de Luz y El Patrón

Los dos tienen las mismas, a 30 cuadros por segundo. Cada modelo mide casi 1 unidad de alto. Para obtener metros, escala a Luz por 1.73 y a El Patrón por 1.80.

| Nombre | Se repite | Velocidad |
|---|---|---|
| `Sigilo` | Sí | 1 m/s |
| `Caminar` | Sí | 1.7 m/s |
| `Retroceder` | Sí | 1.2 m/s, hacia atrás |
| `CaminarIzquierda` | Sí | 1.2 m/s, hacia la izquierda |
| `CaminarDerecha` | Sí | 1.2 m/s, hacia la derecha |
| `Trotar` | Sí | 4.3 m/s |
| `Esprintar` | Sí | 7.5 m/s |
| `Saltar` | No | Despega en 0.12 s y sube 1 m; 0.67 s en el aire |
| `EsquivarIzquierda`, `EsquivarDerecha` | No | 3 m hacia un lado en unos 0.6 s |
| `Apuntar`, `Disparar`, `Recargar`, `Agacharse`, `RecibirDano`, `Morir` | No | En el lugar, con la Colibrí |
| `ApuntarJaguar`, `ApuntarGarza` | No | En el lugar. Sube el arma, apunta de 0.5 a 1.8 s y la baja |
| `DispararJaguar`, `DispararGarza` | Sí | Un disparo por vuelta, a los 0.03 s: 1 s con la Jaguar y 1.9 s con la Garza |
| `RecargarJaguar`, `RecargarGarza` | No | 3 s y 3.4 s. La carga conecta a los 2 s y a los 2.4 s |
| `CambiarColibriPorJaguar`, `CambiarColibriPorGarza`, `CambiarJaguarPorColibri`, `CambiarJaguarPorGarza`, `CambiarGarzaPorColibri`, `CambiarGarzaPorJaguar` | No | 2.1 s. La izquierda suelta un arma a los 0.53 s y la derecha saca la otra desde los 0.6 s |
| `Reposo` | Sí | En el lugar, 4 s |
| `GolpeEspalda`, `GolpeIzquierda`, `GolpeDerecha` | No | 0.4 s, desde y hacia la postura de `Apuntar`. El nombre dice de dónde viene el disparo |
| `Aparecer` | No | 2 s. Empieza con una rodilla abajo y termina en el primer cuadro de `Reposo` |
| `CaerAdelante` | No | 2.4 s, desde la postura de `Apuntar`. Suelta la Colibrí a los 0.33 s |
| `Victoria`, `Derrota` | No | 3.2 s, desde el primer cuadro de `Reposo`. Quédate en el último cuadro. Cada personaje tiene su gesto |

Las animaciones de movimiento avanzan por el eje X en Blender, los esquives y los pasos de lado van por el eje Y y el salto sube por el eje Z. Al integrarlas, quita ese desplazamiento de la cadera y mueve al personaje desde el juego.

El encendido y apagado del tambor, el fogonazo y el destello de `Aparecer` se ven en los videos, pero no van en estos archivos.

## Copias para la partida

`juego/` tiene copias ligeras que hace `node scripts/aligerar.mjs`: `luz.glb` y `patron.glb` sin el arma integrada y con la malla `Lejos` de 6,000 triángulos, y las tres armas de lejos. No las edites. Cambia el original y vuelve a correr el comando.

## Armas y portaarmas

Las armas de esta sección y `colibri.glb` están en metros, con la punta hacia +X y la parte de arriba hacia +Z en Blender. Cada arma trae estos puntos vacíos:

| Punto | Para qué sirve |
|---|---|
| `ManoDerechaLuz`, `ManoIzquierdaLuz`, `ManoDerechaPatron`, `ManoIzquierdaPatron` | Posición y giro de los huesos `RightHand` y `LeftHand` al empuñarla |
| `Enganche` | Centro de la pieza redonda que encaja en el soporte del portaarmas. `colibri.blend` también lo trae, a la escala de ese archivo: multiplica por 0.5536 para obtener metros |
| `SalidaDisparo`, `Mira`, `Hombro` | Punta del cañón, ojo al apuntar y culata |

| Arma | Piezas móviles |
|---|---|
| Jaguar | `Corredera` retrocede 3 cm, `Cartucho` sale hacia abajo, `Gatillo` y `Boca` |
| Garza | `Boca` retrocede 3.2 cm, `PerillaIzquierda` y `PerillaDerecha` giran sobre Y, `Bateria` sale hacia abajo y `Gatillo` |
| Colibrí | `drum` sale hacia abajo, `trigger` y `muzzle`, con `body` como pieza principal |

La luz de `Cartucho`, `Bateria` y `drum`, este último en `colibri.glb`, tiene su propio material, para bajarla sin apagar el resto del arma.

`jaguar` y `garza` traen dos animaciones, `Disparar` y `Recargar`, que mueven la corredera, el gatillo, la boca y las perillas. Duran lo mismo que las del personaje: empiézalas juntas.

### Cómo ponerle las armas al personaje

Los archivos de Luz y El Patrón traen el portaarmas en la cintura, unido al hueso `mixamorig:Spine`, y la Colibrí con sus tambores. La Jaguar y la Garza se agregan en estos puntos vacíos, que ya están a escala. Coloca cada pieza en el origen del punto, sin moverla ni girarla:

| Punto | Qué va ahí | Cuándo se usa |
|---|---|---|
| `Arma` | El arma en la mano. En un cambio, la que entra | Animaciones con la Jaguar o la Garza |
| `ArmaGuardada` | El arma que se guarda | Cambios que empiezan con la Jaguar o la Garza |
| `Carga` | El `Cartucho` o la `Bateria` del arma. Durante la recarga sale, cae y entra la nueva | Animaciones de apuntar, disparar y recargar con esa arma |
| `CargaRepuesto1`, `CargaRepuesto2` | Copias de `Cartucho` o `Bateria` en la cadera | Las mismas, y los cambios |

- Fuera de esas animaciones, los puntos se encogen hasta desaparecer. La Colibrí y sus tambores hacen lo mismo cuando no se usan.
- La cadera lleva las cargas del arma que está en la mano. En un cambio se encogen de 0.47 a 0.6 s y crecen de 0.6 a 0.73 s. Cambia ahí `Cartucho` por `Bateria`.
- El arma guardada se coloca haciendo coincidir su `Enganche` con `GuardarJaguar`, `GuardarGarza` o `GuardarColibri`, con `Luz` o `Patron` al final del nombre. Los tres están en el portaarmas. Los cambios empiezan y terminan justo en esa posición.
- `Arma` pasa de un arma a otra al empezar un cambio. Mezcla los huesos entre animaciones, pero no este punto: si lo mezclas, el arma nueva cruza el cuerpo.

## Origen

| Parte | De dónde sale |
|---|---|
| Mallas, texturas y esqueleto | Tripo, plan de pago |
| Batería, carrete, báscula y calavera cúbica | Modelados y pintados en Blender a partir del arte del proyecto |
| Piernas y cuerpo de `Caminar`, `Sigilo`, `Retroceder`, `CaminarIzquierda` y `CaminarDerecha` | Captura de movimiento de [100STYLE](https://zenodo.org/records/8127870), de Ian Mason, Sebastian Starke y Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Postura de pie y balanceo de `Agacharse`, de los cambios de arma y de `Apuntar`, `Disparar` y `Recargar` con las tres armas, y postura inicial de `Morir` | Captura de movimiento de 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Postura de pie y torso de `Saltar`, `EsquivarIzquierda` y `EsquivarDerecha` | Captura de movimiento de 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Las piernas y la trayectoria se hicieron en Blender |
| Piernas y cuerpo de `Trotar` | Captura de movimiento de [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), de ACCAD, The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Torso de los cambios de arma | Captura de movimiento de [CMU Graphics Lab](http://mocap.cs.cmu.edu/), Carnegie Mellon University. Se permite en juegos, también comerciales. No se permite revender los datos, ni convertidos. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| Cuerpo completo de `Morir`, con brazos y manos | Animación `Death01` de [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), de Quaternius, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Pies y cadera de `Esprintar` | Animación prediseñada de Tripo, aplicada a Luz, corregida en Blender y adaptada a El Patrón |
| Gesto base de `RecibirDano` | Animación prediseñada de Tripo, aplicada a Luz, corregida en Blender y adaptada a El Patrón |
| Balanceo de `Reposo`, `Victoria` y `Derrota` | Captura de movimiento de 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Los gestos de `Victoria` y `Derrota` se hicieron en Blender |
| Piernas y torso de `Aparecer` y `CaerAdelante` | Captura de movimiento de CMU Graphics Lab, con las mismas condiciones que la anterior |
| Lo demás, incluidos los otros brazos, las manos y el arma | Hecho en Blender para este proyecto |

No hay material de Mixamo. Los huesos usan los nombres `mixamorig` por compatibilidad.

### Capturas usadas

| Animación | Archivo original | Cuadros |
|---|---|---|
| `Caminar` | 100STYLE, `Swat_FR.bvh` | 3699 a 3755 |
| `Sigilo` | 100STYLE, `Crouched_FR.bvh` | 3780 a 3832, más lento |
| `Trotar` | ACCAD, `Male1_C03_Run.bvh` | 13 a 32, un poco más lento |
| `Retroceder` | 100STYLE, `Swat_BW.bvh` | 1058 a 1122, más rápido y con zancada más larga |
| `CaminarIzquierda` | 100STYLE, `Swat_SW.bvh` | 3706 a 3768, más rápido y con zancada más larga |
| `CaminarDerecha` | 100STYLE, `Swat_SW.bvh` | 3420 a 3480, más rápido y con zancada más larga |
| `Agacharse`, `Morir`, los cambios de arma y `Apuntar`, `Disparar` y `Recargar` con las tres armas | 100STYLE, `Swat_ID.bvh` | Desde el 700; en `Morir`, solo el inicio |
| Cambios de arma | CMU, `139_05`, *Pulling a Gun* | 84 a 200, un poco más lento |
| `Morir` | Quaternius, `Death01` | Completa, con una patada más baja |
| `Saltar` | 100STYLE, `Swat_ID.bvh` y `TwoFootJump_SR.bvh` | Desde el 700 y 325 a 343 |
| `EsquivarIzquierda` | 100STYLE, `Swat_ID.bvh` y `TwoFootJump_SR.bvh` | Desde el 700 y 1657 a 1675 |
| `EsquivarDerecha` | 100STYLE, `Swat_ID.bvh` y `TwoFootJump_SR.bvh` | Desde el 700 y 387 a 405 |
| `Reposo`, `Victoria`, `Derrota` | 100STYLE, `Swat_ID.bvh` | 820 a 1060 |
| `Aparecer` | CMU, `140_01` | 425 a 560 |
| `CaerAdelante` | CMU, `139_16` | 452 a 110, al revés |

Cambios sobre las capturas: se adaptaron a las proporciones de Luz y de El Patrón, se cerraron los ciclos y se ajustaron el apoyo de los pies, la altura de la cadera, el torso y la mirada. Salvo en `Morir`, los brazos, las manos y el arma se animaron aparte.
