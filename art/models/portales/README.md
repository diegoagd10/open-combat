# Portales norte y sur del Zócalo

[PR #23](https://github.com/diegoagd10/open-combat/pull/23) · [Comparar con el arte](comparacion.jpg) · [Giro de 360°](giro.mp4) · [Caminar por los Portales](paseo.mp4) · [Trazado del recorrido](recorrido.jpg) · [Abrir en Blender 5.3](portales.blend)

![Galería y planta alta del bloque norte, con el bloque sur al fondo](fachada-norte.jpg)

Cada archivo contiene **los dos bloques**. Las dos galerías miran al oriente, hacia la plaza. Las seis tiendas abren bajo la arquería. El modelo está listo para revisar y la integración en el mapa queda pendiente.

| Modelo para Three.js | Triángulos | Tamaño | Materiales | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Completo](portales.glb) | 59,738 | 2.87 MB | 22 | 2,870,876 |
| [A distancia](portales-lejos.glb) | 19,578 | 0.54 MB | 22 | 538,572 |

La [comparativa de los dos GLB](distancias.jpg) usa las mismas cámaras en Three.js. La versión lejana conserva la silueta, los dos pisos, las aberturas, las escaleras, los mostradores y las cajas. Reduce los segmentos de los arcos y simplifica molduras, vigas, faroles y vitrinas. Conviene pasar al modelo completo al acercarse a las tiendas.

![Fachadas de los dos bloques vistas desde la plaza](frente.jpg)

## Medidas del mapa

Las coordenadas siguen [la función que genera los Portales](../../../src/zocalo.ts#L93-L132), [la posición de cada bloque](../../../src/zocalo.ts#L581-L582) y [el constructor del mapa](../../../src/builder.ts). Los GLB se cargan en el origen, en metros, con Y hacia arriba, sin rotación ni cambio de escala. En Blender, los ejes del mapa (X, Y, Z) corresponden a (X, −Z, Y).

| Elemento | Norte | Sur |
| --- | --- | --- |
| Huella con galería | X de 0 a 36, Z de 46 a 84 | X de 0 a 36, Z de 92 a 130 |
| Entradas por el oriente, en Z | 50–52.5, 63–66 y 76–78.5 | 96–98.5, 109–112 y 122–124.5 |
| Escalera de 14 peldaños, en X de 1.2 a 3.4 | Sube de Z 68 a 62 | Sube de Z 114 a 108 |
| Acceso alto al norte | X 22–25 hacia el Monte de Piedad | X 16–19 hacia Portales norte |
| Acceso alto al sur | X 16–19 hacia Portales sur | X 24–27 hacia el Hotel |

- La planta baja está a 0.15 m y la alta a 4.15 m. La losa sobre la galería sube a 4.20 m desde X 30. El techo interior llega a 8.80 m y la cubierta a 9.60 m. En ambos costados cortos se abren puertas de 3 m en X 5–8 y 20–23.
- Cada galería mide 6 m de fondo, de X 30 a 36. Los 13 pilares por bloque forman 12 arcos. Entre fustes quedan 2.083 m y entre basas 1.883 m. Los 12 mostradores miden 1.10 m de alto y las 18 cajas son cubos de 1.40 m.
- El mapa aporta las aceras y [los tres puentes de 8 m](../../../src/zocalo.ts#L395-L397). Al sustituir la geometría visible se debe conservar el margen de acera en el exterior y evitar duplicar la superficie bajo los pisos. Durante las pruebas se conservaron todas las colisiones del juego.

La [vista de ambas plantas con las colisiones superpuestas](plantas.jpg) muestra cómo coinciden los muros, los pilares, el mobiliario y las escaleras. Las flechas señalan los accesos altos.

## Del arte al mapa

El [kit de comercio](../../concept/zocalo/noche/kit-comercio.png) muestra tres arcos y una tienda. La fachada repite el módulo hasta completar las dos galerías del plano. La planta alta sigue los balcones del [kit de muros](../../concept/zocalo/noche/kit-muros.png). El damero, el cedro y los tubos de luz retoman también la [referencia del interior comercial](../../concept/zocalo/noche/04-monte-de-piedad.png).

- La parte superior del paso libre de cada arco está escalonada en el mapa. La curva de cantera conserva todo ese espacio. Los capiteles se ensanchan desde 2.75 m. La altura en el centro de la curva es 3.566 m y la colisión central empieza a 3.45 m.
- Las vitrinas y los macetones de Talavera quedan empotrados en las paredes, fuera del pasillo. Las barandillas quedan por debajo de las 14 ventanas abiertas y los abanicos de vidrio por encima. Cada ventana deja libres 2 × 1.70 m. Las ventanas iluminadas de los otros lados son ciegas donde el mapa tiene muro.
- El kit comercial lleva faroles, sin campana ni escudo. Las luminarias se suspenden de las vigas y la hiedra cuelga de las cornisas.

![Referencia y modelo de las galerías, los locales y el conjunto](comparacion.jpg)

## Revisión de cerca

[Arcos y marcos de frente y desde abajo](detalles.jpg) · [Muros y vigas de las dos plantas](muros-y-vigas.jpg) · [Costado norte](costado.jpg) · [Galería](galeria.jpg) · [Entrada de una tienda](tienda.jpg) · [Escalera](escalera.jpg)

Cada rosca de cantera forma una pieza cerrada de arranque a arranque. Los dinteles de los marcos comparten vértices con las jambas. En Blender se revisaron las normales, las uniones, el anclaje de los faroles y la continuidad del estuco. Cada bloque forma un conjunto conectado, sin piezas sueltas. En el completo se comprobó el apoyo de los 320 extremos de las 160 vigas y en el lejano el de los 184 extremos de sus 92 vigas.

![Encuentros de arcos, marcos y luminarias](detalles.jpg)

## Pruebas de paso

- En ambos GLB decodificados se verificaron los 24 arcos a cuatro alturas, las 14 puertas de planta baja, los 18 pasos de tabique, los cuatro accesos a puentes, las 14 ventanas, los 28 peldaños y las 30 coberturas. Tras la compresión, la diferencia máxima en los extremos de las huellas y de las cubiertas de cajas y mostradores fue de 0.65 mm respecto a las cotas del mapa.
- Se contrastaron el suelo y el espacio del personaje con las colisiones en una cuadrícula de 2 cm. Las 11,986,887 posiciones comprobadas por modelo quedaron libres de huecos de suelo y obstáculos añadidos. El personaje tiene 0.35 m de radio y 1.80 m de altura. La tolerancia de la prueba fue de 3 mm.
- La [física del juego](../../../src/physics.ts) completó 390 recorridos en los dos sentidos. Se probaron el centro y dos trazados laterales en cada arco.
- En una compilación temporal de `mapa.html` se sustituyeron los volúmenes visibles de ambos edificios por el GLB completo. Con los controles del juego, el personaje caminó **670.66 m seguidos** entre los arcos, las tiendas, las dos plantas y los tres puentes. El [video de juego](paseo.mp4) reúne cuatro tomas cortas de prueba. El trazado muestra el recorrido continuo. Se añadió luz de apoyo para ver las zonas interiores durante la prueba. Los edificios vecinos, los puentes y el personaje conservan el aspecto del prototipo.
- Se repitió la entrada desde la calle hasta la tienda central con la tecla de avance, el ciclo normal de juego y la iluminación original. La última fila compara el prototipo con los dos niveles de detalle al pasar bajo el sexto arco.

![Trazado en ambas plantas y capturas de la prueba en Chromium](recorrido.jpg)

## Archivos y origen

La arquitectura, los arcos, los balcones, la carpintería y el mobiliario se modelaron en Blender. Se reutilizaron materiales de cantera, cedro, vidrio y cerámica del proyecto. El estuco, el damero, las telas, la forja y los motivos de las vitrinas se prepararon para estos Portales. **0 créditos de Tripo**.

El [archivo de Blender](portales.blend) guarda 19 imágenes empaquetadas y 223 objetos de geometría que comparten 33 mallas. Los 24 arcos comparten la malla de `03 · Arco corrido`. Los 14 balcones usan `13 · Ventana al Zócalo`. La colección `Presentación · solo Blender` agrupa las luces y las 31 cámaras, entre ellas `Vista · arco-abajo`, `Vista · balcon-abajo` y `Vista · techo`.

Los dos GLB usan texturas WebP incrustadas, cuantización y compresión Meshopt como la Catedral. En Three.js se cargan con `GLTFLoader` y `MeshoptDecoder`. El validador de Khronos informó de cero errores y cero advertencias en ambos archivos.

Las vistas de arquitectura se renderizaron en Cycles. El giro de 15 segundos, las plantas y la comparativa de distancias muestran los GLB en Three.js. Los GLB se exportaron sin cámaras, luces de presentación ni bases de estudio. Los dos videos se reproducen a 24 fotogramas por segundo.

## Licencia

Copyright © 2026 diegoagd10. Todos los derechos reservados. Se aplica la [licencia de modelos de open-combat](../../modelos/LICENSE.md) a los modelos, las imágenes y los videos.
