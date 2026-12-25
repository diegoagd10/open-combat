# Sagrario del Zócalo

[PR #40](https://github.com/diegoagd10/open-combat/pull/40) · [Comparar con el arte](comparacion.jpg) · [Giro de 360°](giro.mp4) · [Recorrido con Luz](paseo.mp4) · [Ver el trayecto completo](recorrido.jpg) · [Abrir en Blender 5.3](sagrario.blend)

![El Sagrario desde el sureste, con la portada de cantera y la cúpula de Talavera](esquina.jpg)

La puerta sur da al atrio. Desde la nave se puede salir por el norte o por oriente y subir a la galería. Arriba, el puente corto lleva al coro de la Catedral y el largo cruza hacia las Ruinas. El modelo está listo para revisión. La integración en el mapa queda pendiente de aprobación.

| Modelo para Three.js | Triángulos | Tamaño | Materiales | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Completo](sagrario.glb) | 59,830 | 2.82 MB | 24 | 2,824,812 |
| [A distancia](sagrario-lejos.glb) | 19,424 | 0.67 MB | 22 | 674,420 |

La [comparativa de ambos GLB](distancias.jpg) muestra cinco pares de vistas con la misma cámara e iluminación. De lejos se simplifican las tallas, las molduras y los retablos. Se conservan la silueta, los doce vitrales de la cúpula y todos los pasos y apoyos del mapa.

## Del arte al mapa

El [kit de la Catedral y el Sagrario](../../concept/zocalo/noche/kit-catedral.png) sirvió de referencia para la portada tallada, la [cúpula de azulejos azules y dorados](cupula.jpg), los contrafuertes con neón y los retablos. La luz de los vitrales, la cantera y la alfombra siguen el [interior de la Catedral](../../concept/zocalo/noche/02-catedral.png).

- En la [fachada sur](frente.jpg) la puerta queda 50 cm al poniente del eje del ventanal. La talla se ajustó por tramos a los dos huecos. En el lugar del portón cerrado del kit se dejó libre el paso de 3 × 2.90 m del mapa.
- En el [costado de oriente](costado.jpg) hay una puerta a la calle, otra al puente y cinco ventanas abiertas. Los vitrales ocupan los muros ciegos y la parte superior de los arcos.
- En la [nave](nave.jpg) y en la [galería](galeria.jpg) las bóvedas se apoyan en los muros sin añadir columnas ni bancas en las rutas de juego. Cada retablo queda dentro de los 40 cm de su tabique. El de abajo tiene una custodia y el de arriba una paloma. Las seis arcas de sacristía sirven de cobertura.

![El arte junto a los alzados del Sagrario, la nave y los dos retablos](comparacion.jpg)

## Medidas del mapa

Las medidas proceden de [la función del Sagrario](../../../src/zocalo.ts#L268-L283), [los puentes](../../../src/zocalo.ts#L422-L423) y [el constructor del mapa](../../../src/builder.ts). Ambos GLB se cargan en el origen del mapa, en metros, con Y hacia arriba, sin rotación ni cambio de escala. Las coordenadas (X, Y, Z) de Three.js corresponden a (X, −Z, Y) en Blender.

| Elemento | Límites en el mapa, en metros | Medida |
| --- | --- | --- |
| Edificio | X 114–130, Z 8–38 | 16 × 30 m |
| Planta baja | Piso a 0.15, techo a 3.85 | 3.70 m entre losas |
| Planta alta | Piso a 4.15, techo a 8.80 | 4.65 m entre losas, azotea a 9.20 m |
| Puertas norte y sur | X 120–123, en Z 8–9 y 37–38 | 3 × 2.90 m cada una |
| Puerta de oriente | Z 28–31, en X 129–130 | 3 × 2.90 m |
| Tabique de la nave | Z 24.80–25.20, paso en X 125–127.50 | 2.50 × 2.90 m |
| Tabique de la galería | Z 26.80–27.20, paso en X 119–121.50 | 2.50 × 2.90 m |
| Escalera de 14 peldaños | Sube de Z 36 a 30, en X 115.20–117.40 | 6 × 2.20 m, desnivel de 4 m |
| Hueco de la escalera | Z 30–36.50, en X 115.20–117.40 | 6.50 × 2.20 m, tres barandales de 1 m de alto |
| Puente de la Catedral | Poniente, X 112–114, Z 20–23 | Paso de 3 × 2.70 m, puente de 2 m |
| Puente a las Ruinas | Oriente, X 130–171, Z 14.60–17.40 | Paso de 2.80 × 2.70 m, puente de 41 m |
| Ventanas abiertas | Tres al sur y cinco al oriente, de 5.05 a 6.75 de altura | 2 × 1.70 m cada una |
| Cúpula | Centrada en X 122, Z 23 | Volúmenes de 8 × 8 m hasta 12 m y de 5 × 5 m hasta 14 m |

El perfil redondo de la cúpula queda dentro de los dos volúmenes rectangulares del mapa. A 12 m de altura, las nervaduras caben en el cuadrado de 5 m de lado. La cruz llega a 14 m.

Las arcas miden 1.40 m por lado, incluidos los herrajes. Sus esquinas noroeste están en (118, 14), (125, 19) y (126, 33) en la planta baja y en (124, 21), (118, 12) y (125, 32) en la planta alta.

En la [vista sin cubierta](sin-cubierta.jpg) se ocultaron la azotea, la cúpula, las bóvedas superiores y sus lámparas. Las [plantas con las colisiones superpuestas](plantas.jpg) muestran los cortes del GLB completo. También se pueden consultar los [planos del Zócalo](../../../docs/planos/index.html).

## Unión con la Catedral

![La Catedral a la izquierda y el Sagrario a la derecha, vistos desde el atrio](conjunto.jpg)

El [puente y el callejón](catedral.jpg) se revisaron con las cuatro combinaciones de los modelos completos y lejanos de ambos edificios. Las mallas de los dos edificios no se cruzan. En 2,781 muestras por umbral y versión, la altura del piso difiere menos de 0.3 mm de los 4.15 m del puente.

Las bases de caliza de la Catedral cubren unos 36.5 cm de los extremos de los barandales y sobresalen hasta 5.3 mm por lado en la parte baja del paso. Luz cruzó en ambos sentidos. La Catedral y el puente se conservaron tal como están en el mapa.

## Integración en el mapa

- Sustituir la geometría visible de los 70 volúmenes del Sagrario y conservar las colisiones.
- Mantener los dos puentes del mapa, los barandales y las tres coberturas del puente de oriente. Los GLB incluyen los umbrales.
- El piso y la acera coinciden a 0.15 m de altura. En la prueba se recortó la acera visible dentro de la planta de 16 × 30 m para evitar superficies superpuestas. El recorte afecta a las losas de X 112–136, Z 0–32 y X 112.80–136, Z 32–38. Se conservaron las franjas exteriores, incluida la acera del callejón.

## Revisión de cerca

[Portada, arco, ventanal y cúpula](detalles.jpg) · [Muros, accesos y faroles](costados.jpg) · [Bóvedas, arcas y retablos](interior.jpg) · [Escalera](escalera.jpg)

Se revisaron de frente y desde abajo la continuidad de los arcos y el encuentro de las jambas con las molduras. En Blender se comprobaron los apoyos, las normales y las tres secciones del relieve. No quedaron piezas sueltas ni caras invertidas en la talla. Se comprobó la continuidad de la textura de cantera en 381 muestras del modelo completo y 361 del lejano, en los muros exteriores e interiores.

## Pruebas de paso

- Tras descomprimir cada GLB se hicieron 46 comprobaciones de huecos y superficies del edificio. La desviación máxima medida en los peldaños, barandales y coberturas fue menor de 0.25 mm.
- Se comparó el espacio que ocupa el personaje, de 0.35 m de radio y 1.80 m de alto, con las colisiones del mapa en una cuadrícula de 2 cm. En 2,121,379 posiciones por versión no aparecieron huecos ni obstáculos nuevos con una tolerancia de 3 mm.
- Con la [física del juego](../../../src/physics.ts) se completaron 132 pruebas con Luz. Incluyen los accesos, los tabiques, los 14 peldaños, los cuatro lados de las arcas, el callejón y los puentes.
- En una compilación temporal de `mapa.html` en Chromium, Luz recorrió **319.63 m seguidos con cada GLB**. Pasó por las tres entradas y por debajo del puente de la Catedral, subió y bajó la escalera y cruzó los dos puentes de ida y vuelta. Los 61 tramos coincidieron en las dos versiones y Luz mantuvo contacto con el suelo durante los 4,460 pasos de simulación.

El [video de 34 segundos](paseo.mp4) reúne 13 tomas con luz de apoyo. La [lámina del recorrido](recorrido.jpg) marca dónde se tomaron ocho capturas. Las dos últimas filas muestran la entrada y la nave con la iluminación original del juego, primero con las cajas del mapa y luego con cada GLB.

![Ruta de Luz por las dos plantas, el callejón y los puentes, con ocho vistas desde la cámara al hombro](recorrido.jpg)

## Archivos y origen

El Sagrario se modeló en Blender con **0 créditos de Tripo adicionales**. Se reutilizó el relieve de la portada de la [Catedral](../catedral), generado con inteligencia artificial en Tripo y editado en Blender. Se adaptó la malla a los vanos del Sagrario y se transfirió el detalle a las texturas. El origen consta en el archivo de Blender, en ambos GLB y en la licencia.

Se reutilizaron la cantera, los vitrales y la alfombra de la Catedral. Los marcos, los arcos, la forja, los faroles y las enredaderas se adaptaron de los edificios anteriores. La Talavera de la cúpula, las arcas y los dos retablos se prepararon para el Sagrario.

El [archivo de Blender](sagrario.blend) incluye 22 imágenes empaquetadas. Los 152 objetos del edificio se agrupan en nueve colecciones y comparten 53 mallas. La colección `Presentación · solo Blender` reúne las luces y 28 cámaras de revisión.

Las vistas de arquitectura se renderizaron en Cycles. El [giro de 15 segundos](giro.mp4), las plantas y la comparativa de distancias muestran los GLB en Three.js. Ambos videos son H.264 de 1280 × 720 a 24 fotogramas por segundo.

Los GLB usan la misma compresión que la Catedral, con cuantización, Meshopt y texturas WebP incrustadas. Se cargan con `GLTFLoader` y `MeshoptDecoder`. Se exportaron sin cámaras, luces ni fondo de estudio. El validador de Khronos informó de cero errores y cero advertencias en los dos archivos. Se volvió a abrir el archivo de Blender y se repitieron la exportación y la compresión. El resultado coincidió byte por byte con el GLB completo.

## Licencia

Copyright © 2026 diegoagd10. Todos los derechos reservados. Se aplica la [licencia de modelos de open-combat](../../modelos/LICENSE.md) a los modelos, las imágenes y los videos.

El recorrido usa a Luz y las [animaciones del proyecto](../../modelos/README.md#origen). La animación `Trotar` adapta una captura de [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), de ACCAD, The Ohio State University, con licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Las capturas de movimiento mantienen [sus créditos y licencias](../../modelos/LICENSE.md#capturas-de-movimiento-de-terceros).
