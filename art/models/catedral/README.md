# Catedral del Zócalo

Propuesta para revisión de estilo. El exterior toma como referencia [la plaza](../../concept/zocalo/noche/07-plaza.png) y [el kit de la catedral](../../concept/zocalo/noche/kit-catedral.png). La iluminación de las columnas, el tapiz y el retablo siguen la [escena de la nave](../../concept/zocalo/noche/02-catedral.png).

![Fachada sur con campanarios abiertos y cúpula de talavera](portada.jpg)
![Nave central vista desde el pasillo](nave.jpg)

| Cantera, nichos y rosetón | Retablo y veladoras |
| --- | --- |
| ![Detalle de la portada oeste](detalle.jpg) | ![Vista del altar](retablo.jpg) |

[Ver el giro de 360° en Three.js](giro.mp4) · [Ver la cubierta desde arriba](cenital.jpg) · [Abrir el original de Blender 5.3](catedral.blend)

## Modelos para navegador

| Uso | Triángulos | Materiales | Bytes |
| --- | ---: | ---: | ---: |
| [Edificio completo](catedral.glb) | 140,909 | 14 | 10,059,340 |
| [Exterior a distancia](catedral-lejos.glb) | 33,642 | 11 | 1,944,404 |

El modelo de distancia conserva el contorno de los campanarios, las campanas, la cúpula, las portadas y los vitrales. Simplifica la talla, los remates y la vegetación. Para acercarse o recorrer la nave se necesita el modelo completo. Ambos comparten origen y escala.

La fuente incluye módulos enlazados de bancas, pilares y campanarios. Las texturas originales están empaquetadas en Blender y en los GLB. La cantera y el pavimento del modelo completo tienen mapas de normales. Las imágenes llegan a 1024 px por lado en la versión completa y 256 px en la lejana. Ambas usan colores de vértice y `KHR_mesh_quantization`, compatible con `GLTFLoader`.

Las imágenes fijas se renderizaron en Cycles. La colección de presentación guarda la peana, las luces y las cámaras. Los GLB incluyen materiales emisivos en vitrales, tubos, faroles y llamas. Las luces que iluminan el entorno y la peana se añaden solo en las vistas de revisión. El vídeo muestra el GLB completo en Three.js a 24 fotogramas por segundo.

## Encaje con el mapa

El GLB usa metros, eje Y vertical y las coordenadas de la función `cathedral` de [zocalo.ts](../../../src/zocalo.ts). Añadir la escena completa con transformación identidad. La fachada mira hacia +Z. Conservar las colisiones del graybox. Este piloto no modifica el motor ni sustituye la geometría visible.

| Elemento | Medida en metros |
| --- | --- |
| Nave | X 66–112, Z 0–38 |
| Torres | X 65.2–73.2 y 104.8–112.8, Z 32–39.5 |
| Puertas sur | X 76–79, 86.5–91.5 y 99–102 |
| Accesos oeste y este | Z 11–14 y 3–6 |
| Puentes hacia Monte de Piedad y Sagrario | Z 20–23, Y 4.15, altura libre 2.7 |
| Escaleras de las galerías | Dos de 14 peldaños desde Y 0.15 hasta 4.15 |
| Mirador oeste | Dos tramos de 10 peldaños hasta Y 6.15 |

Los puentes pertenecen al mapa y se mantienen sus huecos. Las cúpulas y los remates sustituyen los volúmenes de referencia sobre las cubiertas. La ornamentación no se usa para colisiones.

## Verificación

Se cargaron ambos modelos con `GLTFLoader` en Chromium. Se comprobó el GLB completo mediante rayos a intervalos de 10 cm en los accesos desde 5 cm sobre el piso, incluidos los dos puentes, la entrada de la torre, las dos ventanas del mirador y la ventana central. Se comprobó también la cota central de las tres plataformas y los peldaños. Falta probar el recorrido cuando el modelo se integre en el mapa.

## Licencia

Todos los derechos reservados, con las [mismas condiciones que los demás modelos](../../modelos/LICENSE.md): se puede usar para jugar y desarrollar open-combat, no en otros proyectos ni para entrenar IA.
