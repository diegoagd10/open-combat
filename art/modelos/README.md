# Modelos 3D

Todos los derechos reservados. Lee la [licencia](LICENSE.md) antes de usarlos. Puedes verlos en movimiento en [el documento](../../docs/planos/index.html#modelos).

| Archivo | Contenido |
|---|---|
| `luz.blend` | Luz para el juego, con esqueleto, Colibrí en las manos y 17 animaciones. Editable en Blender 5.3. |
| `luz.glb` | Lo mismo, listo para Three.js. |
| `luz-detallada.glb` | Luz en alta resolución, sin esqueleto. |
| `patron.blend` | El Patrón para el juego, con esqueleto, Colibrí en las manos y las mismas 17 animaciones. |
| `patron.glb` | Lo mismo, listo para Three.js. |
| `patron-detallado.glb` | El Patrón en alta resolución, sin esqueleto. |
| `colibri.blend` | La Colibrí en alta resolución, con cuerpo, tambor, gatillo y boca separados. |
| `colibri.glb` | Lo mismo en versión ligera, de unos 21,000 triángulos, en metros y con los puntos de agarre, para Three.js. |
| `jaguar.blend`, `garza.blend` | La escopeta y el rifle en alta resolución, con las piezas móviles separadas y los puntos de agarre. |
| `jaguar.glb`, `garza.glb` | Lo mismo en versión ligera, de unos 21,000 triángulos, para Three.js. |
| `portaarmas.blend`, `portaarmas.glb` | El cinturón con riel y soporte para la segunda arma, uno para Luz y otro para El Patrón, con el recorrido de cada arma al guardarse. |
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
| `Apuntar`, `Disparar`, `Recargar`, `Agacharse`, `CambiarArma`, `RecibirDano`, `Morir` | No | En el lugar |

Las animaciones de movimiento avanzan por el eje X en Blender, los esquives y los pasos de lado van por el eje Y y el salto sube por el eje Z. Al integrarlas, quita ese desplazamiento de la cadera y mueve al personaje desde el juego.

El encendido y apagado del tambor y el fogonazo se ven en los videos, pero no van en estos archivos. `ArmaTemporal` es un bloque gris que ocupa el lugar de la segunda arma. Solo se ve en `CambiarArma`; la reemplazará el [portaarmas](#jaguar-garza-y-portaarmas).

## Jaguar, Garza y portaarmas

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

La luz de `Cartucho`, `Bateria` y `drum`, este último en `colibri.glb`, tiene su propio material, para bajarla sin apagar el resto del arma. El movimiento de las armas solo está en los videos.

En `portaarmas.glb`, agrega `PortaarmasLuz` o `PortaarmasPatron` como hijo del hueso `mixamorig:Spine` y conserva su posición, giro y escala. Así el cinturón sigue la inclinación de la cintura, y el arma guardada se inclina con la espalda.

Cada uno trae tres puntos vacíos, `GuardarJaguar`, `GuardarGarza` y `GuardarColibri`, con `Luz` o `Patron` al final del nombre. El arma se coloca haciendo coincidir su `Enganche` con ese punto. Su animación es el recorrido al guardarse y dura lo mismo que `CambiarArma`: la mano izquierda suelta el arma a los 0.53 s y el último cuadro es la posición guardada.

En los videos, los brazos de `CambiarArma` se ajustan para alcanzar cada arma. Esos ajustes no están en los archivos. Con la animación original, el brazo izquierdo de El Patrón entra unos 7 cm en la Jaguar y en la Garza al soltarlas.

## Origen

| Parte | De dónde sale |
|---|---|
| Mallas, texturas y esqueleto | Tripo, plan de pago |
| Batería, carrete, báscula y calavera cúbica | Modelados y pintados en Blender a partir del arte del proyecto |
| Piernas y cuerpo de `Caminar`, `Sigilo`, `Retroceder`, `CaminarIzquierda` y `CaminarDerecha` | Captura de movimiento de [100STYLE](https://zenodo.org/records/8127870), de Ian Mason, Sebastian Starke y Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Postura de pie y balanceo de `Apuntar`, `Disparar`, `Recargar`, `Agacharse` y `CambiarArma`, y postura inicial de `Morir` | Captura de movimiento de 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Postura de pie y torso de `Saltar`, `EsquivarIzquierda` y `EsquivarDerecha` | Captura de movimiento de 100STYLE, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Las piernas y la trayectoria se hicieron en Blender |
| Piernas y cuerpo de `Trotar` | Captura de movimiento de [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), de ACCAD, The Ohio State University, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Brazo derecho y torso de `CambiarArma` | Captura de movimiento de [CMU Graphics Lab](http://mocap.cs.cmu.edu/), Carnegie Mellon University. Se permite en juegos, también comerciales. No se permite revender los datos, ni convertidos. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| Cuerpo completo de `Morir`, con brazos y manos | Animación `Death01` de [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), de Quaternius, [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Pies y cadera de `Esprintar` | Animación prediseñada de Tripo, aplicada a Luz, corregida en Blender y adaptada a El Patrón |
| Gesto base de `RecibirDano` | Animación prediseñada de Tripo, aplicada a Luz, corregida en Blender y adaptada a El Patrón |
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
| `Apuntar`, `Disparar`, `Recargar`, `Agacharse`, `CambiarArma`, `Morir` | 100STYLE, `Swat_ID.bvh` | Desde el 700; en `Morir`, solo el inicio |
| `CambiarArma` | CMU, `139_05`, *Pulling a Gun* | 84 a 200, un poco más lento |
| `Morir` | Quaternius, `Death01` | Completa, con una patada más baja |
| `Saltar` | 100STYLE, `Swat_ID.bvh` y `TwoFootJump_SR.bvh` | Desde el 700 y 325 a 343 |
| `EsquivarIzquierda` | 100STYLE, `Swat_ID.bvh` y `TwoFootJump_SR.bvh` | Desde el 700 y 1657 a 1675 |
| `EsquivarDerecha` | 100STYLE, `Swat_ID.bvh` y `TwoFootJump_SR.bvh` | Desde el 700 y 387 a 405 |

Cambios sobre las capturas: se adaptaron a las proporciones de Luz y de El Patrón, se cerraron los ciclos y se ajustaron el apoyo de los pies, la altura de la cadera, el torso y la mirada. Salvo en `Morir` y en el brazo derecho de `CambiarArma`, los brazos, las manos y el arma se animaron aparte.
