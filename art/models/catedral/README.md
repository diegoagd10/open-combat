# Catedral del Zócalo

Propuesta para revisión de estilo. El exterior toma como referencia [la plaza](../../concept/zocalo/noche/07-plaza.png) y [el kit de la catedral](../../concept/zocalo/noche/kit-catedral.png). La iluminación de las columnas, el tapiz y el retablo siguen la [escena de la nave](../../concept/zocalo/noche/02-catedral.png).

![Fachada sur con campanarios abiertos y cúpula de talavera](portada.jpg)
![Nave central vista desde el pasillo](nave.jpg)
![Concepto, versión anterior y versión corregida](antes-y-despues.jpg)

| Cantera, nichos y rosetón | Retablo y veladoras |
| --- | --- |
| ![Detalle de la portada oeste](detalle.jpg) | ![Vista del altar](retablo.jpg) |

[Ver el giro de 360° en Three.js](giro.mp4) · [Ver la cubierta desde arriba](cenital.jpg) · [Abrir el original de Blender 5.3](catedral.blend)

## Modelos para navegador

| Uso | Triángulos | Materiales | Bytes |
| --- | ---: | ---: | ---: |
| [Edificio completo](catedral.glb) | 168,266 | 16 | 5,938,776 |
| [Exterior a distancia](catedral-lejos.glb) | 37,727 | 13 | 1,157,172 |

El modelo de distancia conserva el contorno de los campanarios, las campanas, la cúpula, las portadas y los vitrales. Simplifica la talla, los remates y la vegetación. Para acercarse o recorrer la nave se necesita el modelo completo. Ambos comparten origen y escala.

La fuente incluye módulos enlazados de bancas, pilares y campanarios. Las texturas originales están empaquetadas en Blender y en los GLB. La cantera y el pavimento del modelo completo tienen mapas de normales. La portada y el retablo usan color a 2048 px y normales a 1024 px. Las demás imágenes llegan a 1024 px por lado en la versión completa, y todas a 256 px en la lejana. Las imágenes son WebP. Ambas versiones usan colores de vértice, `KHR_mesh_quantization` y `EXT_meshopt_compression`. Para cargarlas, `GLTFLoader` necesita `setMeshoptDecoder` con el `MeshoptDecoder` que incluye Three.js. Los GLB y el archivo de Blender llevan dentro la nota de origen y derechos.

Las imágenes fijas se renderizaron en Cycles. La colección de presentación guarda la peana, las luces y las cámaras. Los GLB incluyen materiales emisivos en vitrales, tubos, faroles y llamas. Las luces que iluminan el entorno y la peana se añaden solo en las vistas de revisión. El vídeo muestra el GLB completo en Three.js a 24 fotogramas por segundo.

## Corrección

- **Bóveda:** cada tramo entre pilares tiene ahora una bóveda de arista con nervaduras y clave. Se quitaron los picos sueltos sobre los pilares y el borde que colgaba.
- **Torres:** el campanario es más angosto a partir de Y 16.2 y tiene un segundo cuerpo. La cruz llega a Y 35.9. El fuste, el mirador y la entrada no cambian.
- **Portada y retablo:** se generaron en Tripo (HD v3.5) a partir del [kit](../../concept/zocalo/noche/kit-catedral.png) y se redujeron en Blender de 379,986 a 18,500 triángulos y de 392,538 a 16,500. El detalle perdido se conserva en los mapas de normales. Lo que quedaba detrás del muro se recortó para que no asomara en los arcos. Las portadas laterales y los santos junto a los rosetones reutilizan partes de esas dos piezas.

## Encaje con el mapa

El GLB usa metros, eje Y vertical y las coordenadas de la función `cathedral` de [zocalo.ts](../../../src/zocalo.ts). Añadir la escena completa con transformación identidad. La fachada mira hacia +Z. Conservar las colisiones del graybox. Este piloto no modifica el motor ni sustituye la geometría visible.

| Elemento | Medida en metros |
| --- | --- |
| Nave | X 66–112, Z 0–38 |
| Torres | X 65.2–73.2 y 104.8–112.8, Z 32–39.5 |
| Puertas sur | X 76–79, 86.5–91.5 y 99–102. El arco central arranca a Y 4.1 y los laterales a Y 2.8 |
| Accesos oeste y este | Z 11–14 y 3–6 |
| Puentes hacia Monte de Piedad y Sagrario | Z 20–23, Y 4.15, altura libre 2.7 |
| Escaleras de las galerías | Dos de 14 peldaños desde Y 0.15 hasta 4.15 |
| Mirador oeste | Dos tramos de 10 peldaños hasta Y 6.15 |

Los puentes pertenecen al mapa y se mantienen sus huecos. Las cúpulas y los remates sustituyen los volúmenes de referencia sobre las cubiertas. La ornamentación no se usa para colisiones.

Los arcos de las puertas sur bajan en las esquinas más que el hueco rectangular del mapa, por encima de la cabeza de quien pasa. Sobre la cubierta, las torres son más angostas que sus colisiones, así que ahí un disparo puede chocar sin tocar piedra visible.

## Verificación

Se cargaron ambos modelos con `GLTFLoader` en Chromium. Se calcularon con las colisiones del mapa las posiciones donde cabe un jugador de 1.8 m, cada 20 cm. En ellas se lanzaron rayos sobre el GLB completo hacia los lados, hacia arriba y hacia el piso. No hay geometría que invada el paso en las tres puertas sur, los accesos oeste y este, los dos puentes, la torre, la nave ni las galerías. Los pisos coinciden con los de la versión anterior.

En el navegador, el modelo completo se dibuja en 16 llamadas y el lejano en 13. En una RTX 4060 Ti, a 1152 × 768, cada cuadro tarda menos de 4 ms. No se ha medido en equipos modestos. Falta probar el recorrido cuando el modelo se integre en el mapa.

## Licencia

Todos los derechos reservados, con las [mismas condiciones que los demás modelos](../../modelos/LICENSE.md): se puede usar para jugar y desarrollar open-combat, no en otros proyectos ni para entrenar IA.
