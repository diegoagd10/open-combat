# Edificio gemelo del Zócalo

[PR #38](https://github.com/diegoagd10/open-combat/pull/38) · [Comparar con el arte](comparacion.jpg) · [Giro de 360°](giro.mp4) · [Recorrido con Luz](paseo.mp4) · [Ver el trayecto completo](recorrido.jpg) · [Abrir en Blender 5.3](edificio-gemelo.blend)

![El Edificio gemelo desde la plaza, con dos torres, balizas rojas y nueve arcos de cantera](esquina.jpg)

El arco central da paso a un patio con galerías en dos plantas. La escalera del fondo sube a los puentes que llevan al Ayuntamiento y al Palacio Nacional. El modelo está listo para que Diego lo revise. La integración en el mapa queda para después de su aprobación.

| Modelo para Three.js | Triángulos | Tamaño | Materiales | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Completo](edificio-gemelo.glb) | 59,470 | 2.79 MB | 32 | 2,787,284 |
| [A distancia](edificio-gemelo-lejos.glb) | 19,870 | 0.70 MB | 30 | 699,040 |

La [comparativa de ambos GLB](distancias.jpg) muestra cinco vistas con la misma cámara y luz. De lejos se conservan las antenas, los arcos, las aberturas, la escalera, las coberturas y los rótulos de los puentes. Se simplificaron las molduras, la forja, los faroles y el mobiliario.

## Del arte al mapa

El [kit de fachadas](../../concept/zocalo/noche/kit-fachadas.png) muestra el Edificio gemelo a la derecha del Ayuntamiento. Las torres tienen antenas con balizas rojas, remates de cantera y franjas de neón. El modelo conserva el estuco rojizo, las enredaderas y los balcones de hierro con cempasúchil.

- En la [fachada norte](frente.jpg) se ensanchó el arco central para dejar el paso de 5 m del mapa. En los otros ocho arcos hay portones de cedro cerrados. Sobre el zaguán, un balcón corrido reúne la ventana abierta del centro y dos ventanas iluminadas sobre muro macizo.
- En los costados se dejaron los accesos de la planta baja y las salidas a los puentes en las posiciones del mapa. En el [costado de oriente](costado.jpg) el paso hacia el Palacio queda junto a la torre.
- La referencia de patio del mismo kit tiene una fuente. En el [patio del Edificio gemelo](patio.jpg) hay una jardinera de 4 × 4 m con el seto que sirve de cobertura en el juego.
- El interior se interpretó como un archivo de planos. Los libreros, las esferas armilares y los jarrones quedan en nichos para dejar libres los corredores. El plano que cuelga en la pared se dibujó a partir de la geometría del Zócalo.

![La fachada y el patio del kit junto a las vistas del modelo, el zaguán y la galería](comparacion.jpg)

## Medidas del mapa

Las cotas proceden de [la función del Edificio gemelo](../../../src/zocalo.ts#L184-L198), [los dos puentes](../../../src/zocalo.ts#L418-L420) y [el constructor del mapa](../../../src/builder.ts). Para cargar cualquiera de los dos GLB se usa el origen del mapa, en metros, con Y hacia arriba, sin rotación ni cambio de escala. Las coordenadas de Three.js (X, Y, Z) corresponden a (X, −Z, Y) en Blender.

| Elemento | Límites en el mapa, en metros | Medida |
| --- | --- | --- |
| Edificio | X 104–132, Z 146–170 | 28 × 24 m |
| Planta baja | Piso a 0.15, techo a 3.85 | 3.70 m entre losas |
| Planta alta | Piso a 4.15, techo a 8.80 | 4.65 m entre losas, azotea a 9.20 m |
| Entrada norte | X 115.50–120.50 | 5 × 3.50 m |
| Entradas de poniente y oriente | Z 159–162 | 3 × 2.90 m cada una |
| Patio | X 112–124, Z 154–163 | 12 × 9 m, diez pilares de 0.80 × 0.80 m por nivel |
| Escalera de 14 peldaños | Sube de X 121 a 115 en Z 166.60–168.80 | 6 × 2.20 m |
| Hueco de la escalera | X 115–121.50, Z 166.60–168.80 | 6.50 × 2.20 m, barandal de 1 m |
| Puente del Ayuntamiento | Poniente, X 88–104, Z 152–155 | Paso de 3 × 2.70 m, puente de 16 m |
| Puente del Palacio Nacional | Oriente, X 132–150, Z 147.40–149.90 | Paso de 2.50 × 2.70 m, tramo de 17.30 m y enlace de 0.70 m |
| Ventanas abiertas | Cinco al norte y tres por costado, de 5.05 a 6.75 de altura | 2 × 1.70 m cada una |

El tabique de la planta baja está entre X 126 y 126.40 y deja pasos en Z 153–155.50 y 164–166.50. El de arriba está entre X 108.60 y 109 y deja pasos en Z 148–150.50 y 163–166. Los cuatro miden 2.90 m de alto.

Cada planta tiene cuatro cajas de cobertura de 1.40 m por lado. En el centro del patio, la jardinera ocupa X 116–120 y Z 156.50–160.50. La piedra llega a 0.95 m de altura y el seto de 3.50 × 3.50 m llega a 2.65 m.

En la [vista sin cubierta](sin-cubierta.jpg) se ocultaron la losa de la azotea, las vigas superiores y sus faroles. En las [dos plantas](plantas.jpg) se superponen las colisiones a cortes del GLB completo. El mapa aporta los puentes y la acera. Al integrar el modelo hay que conservar las franjas exteriores de la acera al norte, oriente y poniente y evitar que se duplique bajo el piso.

![Vista desde el patio hacia las dos galerías con barandales de azulejos](patio.jpg)

## Revisión de cerca

[Arcos, portones, balcones y torres](detalles.jpg) · [Muros y vigas](muros-y-vigas.jpg) · [Archivo y salidas a los puentes](interior.jpg) · [Escalera](escalera.jpg) · [Galería](galeria.jpg)

Se revisaron los arcos y balcones de frente y desde abajo, y los mástiles desde la plaza y la azotea. Las roscas de cantera son continuas. Las jambas llegan al dintel y los herrajes de los portones van sobre madera. Las dos antenas se apoyan en sus bases y puntales.

En Blender se comprobaron las normales, la unión de las piezas y los apoyos de las vigas y sus molduras. Los 282 extremos del modelo completo y los 114 del lejano tienen apoyo. No quedaron piezas sueltas. En los dos GLB se comprobó la continuidad del color y las coordenadas de textura en 3,795 y 1,866 puntos de unión del estuco, respectivamente.

## Pruebas de paso

- Después de descomprimir cada GLB se hicieron 61 comprobaciones de las entradas, los pasos de los tabiques, las ventanas abiertas, los diez arcos de la planta baja del patio, los peldaños, el descanso, los puentes y las coberturas. La desviación máxima medida en peldaños, barandales y coberturas quedó por debajo de 0.23 mm.
- Se compararon los pisos y el espacio del personaje, de 0.35 m de radio y 1.80 m de alto, con la geometría del mapa en una cuadrícula de 2 cm. De las 2,535,712 posiciones por GLB, ninguna presentó huecos ni obstáculos añadidos con una tolerancia de 3 mm.
- Con la [física del juego](../../../src/physics.ts) se completaron 258 pruebas con Luz por los accesos, la arquería, la escalera, los puentes y los lados libres de las coberturas.
- En una compilación temporal de `mapa.html` se sustituyó la geometría visible de los 109 volúmenes del edificio y de la parte de la acera que coincide con el piso. Se mantuvieron las colisiones del juego. Con la cámara al hombro y los controles del mapa, Luz recorrió **410.4 m seguidos con cada GLB**. Pasó por los diez arcos del patio, subió y bajó la escalera y cruzó los dos puentes de ida y vuelta. Mantuvo contacto con el suelo durante los 5,727 pasos de simulación de cada prueba.

El [video de 24 segundos](paseo.mp4) reúne nueve tomas con luz de apoyo. La [lámina del recorrido](recorrido.jpg) muestra el trayecto continuo con ocho capturas numeradas. Las dos últimas filas repiten la entrada de oriente y la vista del archivo con la iluminación original del juego, primero con las cajas del mapa y luego con cada GLB.

![Trayecto de Luz por las dos plantas y los puentes al Ayuntamiento y al Palacio Nacional](recorrido.jpg)

## Archivos y origen

El Edificio gemelo se modeló en Blender con **0 créditos de Tripo**. Se adaptaron los portones y la arquería del Ayuntamiento, los marcos, faroles y balcones del Hotel y los materiales de cantera, madera, azulejo y forja del proyecto. El plano, los lomos de los libros y las placas esmaltadas se prepararon para el archivo.

El [archivo de Blender](edificio-gemelo.blend) guarda 29 imágenes empaquetadas y 243 objetos de malla que comparten 73 mallas. La colección `Presentación · solo Blender` contiene las luces y 43 cámaras de revisión.

Las vistas de arquitectura se renderizaron en Cycles. El [giro de 15 segundos](giro.mp4), las plantas y la comparativa de distancias muestran los GLB en Three.js. Los dos videos son H.264 de 1280 × 720 a 24 fotogramas por segundo.

Los GLB usan la misma compresión que la Catedral, con cuantización, Meshopt y texturas WebP incrustadas. Se cargan con `GLTFLoader` y `MeshoptDecoder`. Se exportaron sin cámaras, luces ni fondo de estudio. El validador de Khronos informó de cero errores y cero advertencias en ambos archivos.

## Licencia

Copyright © 2026 diegoagd10. Todos los derechos reservados. Se aplica la [licencia de modelos de open-combat](../../modelos/LICENSE.md) a los modelos, las imágenes y los videos.

El recorrido usa a Luz y las [animaciones del proyecto](../../modelos/README.md#origen). La animación `Trotar` adapta una captura de [Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), de ACCAD, The Ohio State University, con licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Las capturas de movimiento mantienen [sus créditos y licencias](../../modelos/LICENSE.md#capturas-de-movimiento-de-terceros).
