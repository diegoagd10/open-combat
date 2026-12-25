# Monte de Piedad del Zócalo

[PR #29](https://github.com/diegoagd10/open-combat/pull/29) · [Comparar con el arte](comparacion.jpg) · [Giro de 360°](giro.mp4) · [Caminar con el personaje](paseo.mp4) · [Trazado del recorrido](recorrido.jpg) · [Abrir en Blender 5.3](monte-de-piedad.blend)

![Galería alta del Monte de Piedad, con el patio a la izquierda y las vitrinas a la derecha](galeria.jpg)

El edificio ocupa la esquina noroeste del mapa. La entrada de la plaza conduce al patio y la escalera del norte sube a las galerías que conectan con la Catedral y los Portales. El modelo está listo para que Diego lo revise. La integración en el mapa queda pendiente.

| Modelo para Three.js | Triángulos | Tamaño | Materiales | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Completo](monte-de-piedad.glb) | 59,953 | 2.87 MB | 36 | 2,866,824 |
| [A distancia](monte-de-piedad-lejos.glb) | 19,751 | 0.67 MB | 33 | 672,920 |

La [comparativa de los dos GLB](distancias.jpg) muestra los mismos cuatro encuadres en Three.js. El lejano conserva las dos plantas, los pasos, las ventanas, los 14 peldaños y las 11 coberturas. Simplifica las molduras, los arcos, la forja y el interior de las vitrinas.

![Entrada desde la plaza. A la izquierda del rosetón se ve el acceso alto al puente de la Catedral](frente.jpg)

## Medidas del mapa

Las cotas proceden de [la función que genera el Monte de Piedad](../../../src/zocalo.ts#L75-L91), [los puentes](../../../src/zocalo.ts#L394-L406) y [el constructor del mapa](../../../src/builder.ts). Ambos GLB se cargan en el origen, en metros, con Y hacia arriba, sin rotar ni cambiar de escala. En Blender los ejes (X, Y, Z) del mapa corresponden a (X, −Z, Y).

| Elemento | Límites en el mapa, en metros | Medida |
| --- | --- | --- |
| Edificio | X 0–36, Z 0–38 | 36 × 38 m |
| Patio y hueco de la cubierta | X 12–25, Z 12–26 | 13 × 14 m |
| Entrada de la plaza | Oriente, Z 15–19 | 4 × 3.50 m |
| Dos entradas al sur | X 8–11 y 27–30 | 3 × 2.90 m cada una |
| Escalera de 14 peldaños | Sube de X 12 a 6, en Z 1.2–3.4 | 6 × 2.20 m |
| Hueco de la escalera | X 6–12.5, Z 1.2–3.4 | 6.50 × 2.20 m |
| Salida a la Catedral | Oriente, Z 20–23 | 3 × 2.70 m, puente de 30 m |
| Salida a los Portales | Sur, X 22–25 | 3 × 2.70 m, puente de 8 m |

- La planta baja va de 0.15 a 3.85 m, la alta de 4.15 a 8.80 m y la azotea queda a 9.20 m. La barandilla que rodea el patio mide 1 m de alto.
- Los 14 pilares de cada planta tienen basas de 0.80 × 0.80 m. Los seis arcos del norte y del sur dejan 3.533 m entre basas. Los ocho del oriente y del poniente dejan 2.70 m.
- En la planta alta hay seis ventanas abiertas al sur y seis al oriente. Cada una deja libres 2 × 1.70 m entre las cotas 5.05 y 6.75 m. Los tabiques interiores tienen tres pasos en la planta baja y dos en la alta.

La [vista de las dos plantas](plantas.jpg) superpone al modelo las colisiones del juego. Los puentes y la acera pertenecen al mapa. Al sustituir la geometría visible hay que conservar el borde exterior de la acera y evitar duplicar su superficie bajo el piso.

## Del arte al mapa

El damero, el estuco verde y las vigas de cedro siguen la [galería de empeños del arte conceptual](../../concept/zocalo/noche/04-monte-de-piedad.png). En la planta alta, la luz cian del patio contrasta con la magenta de las vitrinas. La [fachada](fachada.jpg) sigue la cantera, el estuco rojo y las cornisas con hiedra del [kit de fachadas](../../concept/zocalo/noche/kit-fachadas.png).

- El mapa deja un patio más pequeño en proporción al edificio que el del kit. La cubierta llega hasta el límite del hueco. En la [vista sin cubierta](sin-cubierta.jpg) se ocultaron la losa de la azotea, las vigas altas y sus lámparas para mostrar la distribución. Las hojas de madera quedan recogidas en las jambas para mantener libres las tres entradas. Las rejas van sobre paños ciegos.
- Las vitrinas del [kit de comercio](../../concept/zocalo/noche/kit-comercio.png) se empotran en los muros. Las seis coberturas de abajo son dos cajas fuertes, tres cajones y la fuente. Las cinco de arriba son cajas fuertes. Todas conservan los límites del cubo de 1.40 m por lado.
- La [fuente del patio](patio.jpg) ocupa la cobertura en X 17–18.4 y Z 18–19.4. El zócalo de Talavera marca la base y el remate de latón alcanza las cuatro esquinas a 1.55 m del origen del mapa.

![Galería, fachada, patio y mobiliario frente al arte conceptual del proyecto](comparacion.jpg)

## Revisión de cerca

[Portada, arcos y balcones de frente y desde abajo](detalles.jpg) · [Estuco y apoyos de las vigas](muros-y-vigas.jpg) · [Costado sur](costado.jpg) · [Escalera](escalera.jpg)

El rosetón tiene doce pétalos tallados en relieve. Las roscas de los arcos son continuas entre apoyos y las jambas se unen a los dinteles. En Blender se comprobaron las normales, la continuidad del estuco y las uniones del conjunto. No quedaron piezas sueltas. Se verificaron los dos apoyos de cada una de las 136 vigas del modelo completo y las 88 del lejano.

![Relieve del rosetón, entradas, arco del patio y balcón de la fachada](detalles.jpg)

## Pruebas de paso

- Se hicieron 62 comprobaciones por GLB después de descomprimirlo. Cubren los 14 arcos de abajo, las tres entradas, los cinco pasos interiores, las dos salidas altas, las 12 ventanas, los 14 peldaños, el descanso y las 11 coberturas. La desviación máxima de los peldaños y las coberturas fue inferior a 0.30 mm tras cuantizar la geometría.
- Se comparó el espacio del personaje con los suelos y obstáculos en una cuadrícula de 2 cm. En las 5,300,902 posiciones comprobadas por GLB se encontraron cero huecos y cero obstáculos añadidos. Se usaron el radio de 0.35 m y la altura de 1.80 m del personaje, con 3 mm de tolerancia.
- La [física del juego](../../../src/physics.ts) completó 272 pruebas de movimiento. Se recorrió cada arco por el centro y por cuatro trazados laterales en ambos sentidos.
- En una compilación temporal de `mapa.html` se sustituyó la geometría visible del Monte por el GLB completo. Con los controles y las colisiones del juego, el personaje caminó **514.17 m seguidos**. Cruzó los 14 arcos de la planta baja, subió y bajó la escalera y recorrió ambos puentes de ida y vuelta.
- El [video de 18 segundos](paseo.mp4) reúne seis tomas con luz de apoyo. El personaje, los puentes y los edificios vecinos conservan el aspecto del prototipo. La [lámina del recorrido](recorrido.jpg) muestra el trayecto completo. En la última fila se repite la entrada desde la calle con el ciclo de juego y la iluminación originales, primero en el prototipo y luego con cada GLB.

![Recorrido de las dos plantas, capturas del personaje y comparación en el mapa de prueba](recorrido.jpg)

## Archivos y origen

La arquitectura, los relieves, la fuente y el mobiliario se modelaron en Blender. Se adaptaron las ventanas, los arcos y los balcones de los Portales y se reutilizaron materiales del proyecto, entre ellos la cantera, el cedro, el damero y la forja. Las ilustraciones de las vitrinas, el lienzo de la galería y el rótulo se prepararon para este edificio. **0 créditos de Tripo**.

El [archivo de Blender](monte-de-piedad.blend) guarda 31 imágenes empaquetadas y 322 objetos de geometría que comparten 64 mallas. Los 28 arcos del patio utilizan cuatro variantes de la misma pieza y los 12 balcones comparten una malla. La colección `Presentación · solo Blender` contiene las luces y las 43 cámaras de revisión.

Los dos GLB llevan texturas WebP incrustadas, cuantización y compresión Meshopt como la Catedral. Se cargan con `GLTFLoader` y `MeshoptDecoder`. El validador de Khronos informó de cero errores y cero advertencias en los dos archivos.

Las vistas de arquitectura se renderizaron en Cycles. El [giro de 15 segundos](giro.mp4), las plantas y la comparativa de distancias muestran los GLB en Three.js. Los modelos se exportaron sin las cámaras, las luces ni el fondo de estudio. Los dos videos son de 1280 × 720 a 24 fotogramas por segundo.

## Licencia

Copyright © 2026 diegoagd10. Todos los derechos reservados. Se aplica la [licencia de modelos de open-combat](../../modelos/LICENSE.md) a los modelos, las imágenes y los videos.
