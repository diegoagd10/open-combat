# Hotel del Zócalo

[PR #36](https://github.com/diegoagd10/open-combat/pull/36) · [Comparar con el arte](comparacion.jpg) · [Giro de 360°](giro.mp4) · [Recorrido con Luz](paseo.mp4) · [Ver el trayecto completo](recorrido.jpg) · [Abrir en Blender 5.3](hotel.blend)

![Esquina noreste del Hotel con los balcones curvos, el toldo color vino y los faroles encendidos](esquina.jpg)

El Hotel ocupa la esquina suroeste del mapa. Tiene dos entradas al norte y una al oriente, junto a la recepción. Al fondo del salón sur, la escalera sube a la galería que comunica con los Portales y el Ayuntamiento. El modelo está **listo para que Diego lo revise**. La integración en el juego queda pendiente.

| Modelo para Three.js | Triángulos | Tamaño | Materiales | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Completo](hotel.glb) | 58,445 | 2.97 MB | 35 | 2,973,796 |
| [A distancia](hotel-lejos.glb) | 19,971 | 0.74 MB | 33 | 735,540 |

La [comparativa de ambos GLB](distancias.jpg) repite cinco vistas con la misma cámara y luz. La versión lejana conserva los accesos, las rejas, las jardineras, el tapiz de la escalera y las coberturas. Simplifica la forja, las molduras, los faroles y el mobiliario.

## Del arte al mapa

El [kit de fachadas](../../concept/zocalo/noche/kit-fachadas.png) muestra una entrada en la esquina, dos hileras de balcones y un toldo de gajos. Se hicieron tres ajustes para conservar las zonas transitables.

- La esquina redonda es un mirador acristalado sobre el zócalo cuadrado del mapa. Las puertas abiertas están en la [fachada norte](frente.jpg) y el [costado de oriente](costado.jpg). El toldo norte queda por debajo de la losa del puente de los Portales.
- La hilera más alta de ventanas es decorativa. Se mantiene el ritmo de tres niveles del dibujo dentro de las dos plantas del mapa. Los balcones de la galería dejan libres las diez ventanas abiertas.
- El tablero de llaves, el libro de visitas, la lámpara y el timbre del [kit de comercio](../../concept/zocalo/noche/kit-comercio.png) se empotran en el muro de oriente. Los dos mostradores que sirven de cobertura conservan sus medidas y posiciones. Las macetas del mirador se alojan en el zócalo para dejar libre la acera.

![La fachada y la recepción junto a las dos referencias del arte conceptual](comparacion.jpg)

## Medidas del mapa

Se tomaron las cotas de [la función del Hotel](../../../src/zocalo.ts#L149-L166), [los dos puentes](../../../src/zocalo.ts#L413-L418) y [el constructor del mapa](../../../src/builder.ts). Ambos GLB se cargan en el origen del mapa, en metros, con Y hacia arriba y sin rotación ni cambio de escala. Las coordenadas de Three.js (X, Y, Z) corresponden a (X, −Z, Y) en Blender.

| Elemento | Límites en el mapa, en metros | Medida |
| --- | --- | --- |
| Edificio | X 0–36, Z 138–170 | 36 × 32 m |
| Planta baja | Piso a 0.15, techo a 3.85 | 3.70 m libres entre losas |
| Planta alta | Piso a 4.15, techo a 8.80 | 4.65 m entre losas, azotea a 9.20 m |
| Dos entradas al norte | X 6–9 y 26–29 | 3 × 2.90 m cada una |
| Entrada de oriente | Z 149–152 | 3 × 2.90 m |
| Escalera de 14 peldaños | Sube de X 13 a 7 en Z 166.40–168.80 | 6 × 2.40 m |
| Hueco de la escalera | X 7–13.50, Z 166.40–168.80 | 6.50 × 2.40 m, barandal de 1 m |
| Puente de los Portales | Norte, X 24–27, Z 130–138 | Paso de 3 × 2.70 m, puente de 8 m |
| Puente del Ayuntamiento | Oriente, X 36–52, Z 156–159 | Paso de 3 × 2.70 m, puente de 16 m |
| Ventanas abiertas | Cinco al norte y cinco al oriente, de 5.05 a 6.75 de altura | 2 × 1.70 m cada una |

Los tabiques dejan tres pasos por planta, dos de 2.50 m y uno de 3 m de ancho, todos de 2.90 m de alto. En la planta baja hay dos mostradores de 5 × 1.10 × 1.10 m y cuatro cajas de cobertura. En la planta alta hay otras cinco. Las nueve cajas son cuatro baúles de viaje y cinco cajones, todos de 1.40 m por lado.

La [vista sin cubierta](sin-cubierta.jpg) muestra la distribución de la galería. Para esa vista se ocultaron la losa de la azotea, las vigas superiores y sus faroles. En las [dos plantas](plantas.jpg) se superponen las colisiones a cortes del GLB completo. El mapa aporta ambos puentes y la acera. Al sustituir la geometría visible hay que conservar la franja exterior de la acera y evitar que se duplique bajo el piso.

![Vestíbulo, mostrador, reloj y tablero de llaves junto a la salida de oriente](vestibulo.jpg)

## Revisión de cerca

[Arcos, toldos y balcones de frente y desde abajo](detalles.jpg) · [Muros y vigas](muros-y-vigas.jpg) · [Recepción, equipaje y salidas altas](interior.jpg) · [Escalera](escalera.jpg) · [Galería](galeria.jpg)

Las roscas de los arcos son continuas. Los marcos unen las jambas y el dintel en una sola pieza. Las hojas de cedro abiertas quedan recogidas en las jambas. Los faroles del vestíbulo cuelgan de las vigas y las cuatro llaves largas del tablero tienen volumen.

En Blender se revisaron las normales, la continuidad de las piezas y los dos apoyos de cada viga, 125 en el modelo completo y 47 en el lejano. No quedaron piezas sueltas. En ambos GLB se compararon las coordenadas de textura y el color en 2,646 puntos de unión del estuco.

## Pruebas de paso

- Se hicieron 53 comprobaciones por GLB después de descomprimirlo. Cubren las tres entradas, los seis pasos interiores, las diez ventanas abiertas, las dos salidas altas, las losas y barandales de ambos puentes, los 14 peldaños, el descanso y las 11 coberturas. La desviación máxima de los peldaños y las coberturas quedó por debajo de 0.30 mm.
- En una cuadrícula de 2 cm se compararon los suelos y las superficies del modelo con el espacio del personaje, de 0.35 m de radio y 1.80 m de alto. Se comprobaron 4,785,048 posiciones por GLB con una tolerancia de 3 mm. Se encontraron cero huecos y cero obstáculos añadidos.
- La [física del juego](../../../src/physics.ts) completó 200 pruebas con Luz. Incluyen recorridos en ambos sentidos por el centro y los laterales de cada acceso, la escalera y los puentes, además de vueltas a las 11 coberturas.
- En una compilación temporal de `mapa.html` solo se sustituyó la geometría visible del Hotel y de la acera que coincide con su piso. Con los controles, la cámara al hombro y las colisiones de `main`, Luz recorrió **416.31 m seguidos con cada GLB**. Subió y bajó la escalera y recorrió los dos puentes de ida y vuelta. Mantuvo contacto con el suelo durante los 5,809 pasos de simulación de cada prueba.

El [video de 24 segundos](paseo.mp4) reúne ocho tomas con luz de apoyo. La [lámina del recorrido](recorrido.jpg) muestra el trayecto continuo y las capturas. En la última fila se repite la entrada por oriente con la iluminación original del juego, primero con las cajas del mapa y luego con cada GLB.

![Ruta de Luz por el Hotel, el Ayuntamiento y los Portales con la cámara del juego](recorrido.jpg)

## Archivos y origen

El Hotel se modeló en Blender con **0 créditos de Tripo**. Se adaptaron arcos, ventanas, balcones y faroles de los Portales y del Monte de Piedad. La cantera, el damero, la madera y la forja proceden del proyecto. Los toldos, los rótulos, las alfombras y el tablero de llaves se prepararon para el Hotel.

El [archivo de Blender](hotel.blend) guarda 33 imágenes empaquetadas y 203 objetos que comparten 63 mallas. Los ocho apliques exteriores comparten una malla. La colección `Presentación · solo Blender` contiene las luces y las 56 cámaras de revisión.

Las vistas de arquitectura se renderizaron en Cycles. El [giro de 15 segundos](giro.mp4), las plantas y la comparativa de distancias muestran los GLB en Three.js. Los dos videos son H.264 de 1280 × 720 a 24 fotogramas por segundo.

Los dos GLB usan la misma compresión que la Catedral, con cuantización, Meshopt y texturas WebP incrustadas. Se cargan con `GLTFLoader` y `MeshoptDecoder`. Se exportaron sin cámaras, luces ni fondo de estudio. El validador de Khronos informó de cero errores y cero advertencias en ambos archivos.

## Licencia

Copyright © 2026 diegoagd10. Todos los derechos reservados. Se aplica la [licencia de modelos de open-combat](../../modelos/LICENSE.md) a los modelos, las imágenes y los videos.

El recorrido usa a Luz y las [animaciones del proyecto](../../modelos/README.md#origen). La animación `Trotar` adapta una captura de [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), de ACCAD, The Ohio State University, con licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Las capturas de movimiento mantienen [sus créditos y licencias](../../modelos/LICENSE.md#capturas-de-movimiento-de-terceros).
