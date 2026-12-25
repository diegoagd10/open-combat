# Ayuntamiento del Zócalo

[PR #17](https://github.com/diegoagd10/open-combat/pull/17) · [Antes y después](correcciones.jpg) · [Comparar con el arte](comparacion.jpg) · [Giro de 360°](giro.mp4) · [Recorrido con el personaje](recorrido.jpg) · [Abrir en Blender 5.3](ayuntamiento.blend)

![Fachada norte con sus nueve arcos, la espadaña y la bandera](frente.jpg)

| Modelo para Three.js | Triángulos | Tamaño | Materiales | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Recorrido](ayuntamiento.glb) | 59,936 | 2.90 MB | 19 | 2,903,280 |
| [A distancia](ayuntamiento-lejos.glb) | 19,914 | 0.56 MB | 17 | 559,700 |

Los dos modelos usan metros y las coordenadas del mapa. Se colocan en el origen sin rotar ni cambiar la escala, con Y hacia arriba y la fachada principal hacia el norte (−Z). La [comparativa en Three.js](distancias.jpg) muestra la misma vista de los dos GLB. El lejano conserva el patio, los accesos, el relieve, los balcones, la campana y las vigas de ambas plantas. Reduce el detalle de las molduras y prescinde de los tabiques, las cajas y parte de la iluminación. Hay que cambiar al completo antes de entrar.

## Correcciones del modelo

La comparación con los dos GLB anteriores confirma que se conservaron las medidas, los pasos, los peldaños, [los arcos, los marcos y el águila](#portada-y-balcones).

- La corona de la [campana](campana-detalle.jpg) encaja en el herraje negro y la boca queda horizontal. La lámina muestra el frente, la parte posterior, los perfiles y la unión vista desde abajo. Solo en las dos vistas de perfil se ocultó la piedra para mostrar la suspensión.
- El [estuco de la planta baja](muros.jpg) se aclara gradualmente desde el piso. La misma textura continúa sobre las ventanas pequeñas, en las esquinas de ambos costados y en los muros interiores.
- Las [vigas de las dos plantas](vigas.jpg) llegan a un muro, un pilar u otra viga. Se verificó el apoyo de los 192 extremos de vigas y travesaños del modelo completo y los 108 del lejano. El hueco de la escalera queda libre.

![Antes y después de enderezar la campana, unificar el estuco y apoyar las vigas](correcciones.jpg)

## Portada y balcones

La fachada tiene un águila de alas abiertas tallada en Blender directamente sobre la cantera. El relieve sobresale hasta 42 cm del muro. Las plumas, garras y ramas del laurel mantienen el relieve en la versión lejana. Cada arco recorre el vano de una pieza y los dinteles de los balcones comparten vértices con las jambas.

| De frente | Desde abajo |
| --- | --- |
| ![Águila y laurel de la portada](escudo-frente.jpg) | ![Volumen de las alas y el pecho](escudo-abajo.jpg) |
| ![Paso norte de cinco metros](arco-frente.jpg) | ![Intradós del arco continuo visto a pie de calle](arco-abajo.jpg) |
| ![Marco del balcón y barandilla](balcon-frente.jpg) | ![Unión del dintel con los lados del balcón](balcon-abajo.jpg) |

[Ver las puertas de cedro y los faroles](portales.jpg) · [Ver la campana](campana.jpg) · [Ver el paso lateral y la salida al puente](puerta-lateral.jpg)

## Del kit al mapa

![Arte conceptual y modelo del Ayuntamiento, con vistas exteriores y del patio](comparacion.jpg)

La fuente visual es el [kit de fachadas nocturnas](../../concept/zocalo/noche/kit-fachadas.png). Las medidas provienen de [ayuntamiento](../../../src/zocalo.ts) y [building](../../../src/builder.ts).

- En el arte, la arquería de la plaza parece abierta. El mapa solo permite cruzar por el centro. Los otros ocho arcos llevan portones de cedro rehundidos en el metro de espesor del muro. La entrada mide 5 m de ancho. El arco rebajado arranca a Y 3.65 para conservar toda la altura libre.
- Las ventanas iluminadas del kit se adaptaron a los siete vanos del frente y los tres de cada costado. El vidrio iluminado queda sobre los huecos y las barandillas terminan bajo el alféizar. Los balcones son ornamentales.
- Los puentes de 16 m pertenecen al mapa. En la planta alta, el cian indica la salida hacia el Hotel y el magenta, hacia el edificio gemelo. La espadaña, el pretil, las cornisas y el asta son remates decorativos.

| Elemento | Cotas en metros |
| --- | --- |
| Planta y niveles | X 52–88, Z 146–170. Planta baja en Y 0.15, planta alta en 4.15 y cubierta en 9.20 |
| Entrada norte | X 67.5–72.5, dintel en Y 3.65 |
| Puertas de planta baja | Al oeste por Z 151–154 y al este por Z 159–162. Dinteles en Y 3.05 |
| Puentes | Al oeste por Z 156–159 y al este por Z 152–155. Altura libre de 2.70 |
| Ventanas | 2 × 1.70, de Y 5.05 a 6.75 |
| Patio | X 64–76, Z 153–164. Dos galerías con doce pilares por nivel |
| Escalera sur | 14 peldaños de X 72 a 66 en Z 166.6–168.8 |
| Coberturas | Jardinera de 4 × 4 con base hasta Y 0.95 y seto hasta 2.65. Cuatro cajas de 1.40 por planta |

| [Patio central](patio.jpg) | [Galería de planta alta](galeria.jpg) |
| --- | --- |
| ![Jardinera y doble arquería](patio.jpg) | ![Galería y antepecho del patio](galeria.jpg) |
| [Escalera sur](escalera.jpg) | [Costado y fachada norte](costado.jpg) |
| ![Escalera y desembarco](escalera.jpg) | ![Vista del acceso lateral](costado.jpg) |

## Prueba en el mapa

![El personaje en la plaza, el patio, la escalera y las conexiones de los puentes](recorrido.jpg)

En Chromium se cargó el GLB completo en una compilación temporal del mapa. Solo se sustituyeron las cajas visibles del Ayuntamiento y la superficie de acera bajo su losa. Se conservaron los sólidos, la cámara y el personaje del juego. La prueba incluyó luces para ver el interior. El mapa del repositorio sigue usando la geometría del prototipo.

- Con la tecla de avance y la cámara en tercera persona se recorrieron 232 m en dos rutas. Se comprobó el desplazamiento, el movimiento de las piernas y el apoyo en el suelo. La primera ruta enlazó la plaza, el patio, los 14 peldaños, el Hotel y el edificio gemelo. La segunda cruzó la planta baja de oeste a este.
- La función de movimiento de [physics.ts](../../../src/physics.ts) completó 84 trayectos, incluidos los dos sentidos de cada acceso y los pasos alrededor de la jardinera.
- Se comparó el GLB completo descomprimido con las colisiones en una cuadrícula de 2 cm. Se revisaron 3,403,870 posiciones para un personaje de 1.80 m y radio de 0.35 m, con una tolerancia de 3 mm. No se encontraron huecos de suelo ni obstáculos adicionales en esas posiciones.
- Después de descomprimir el GLB completo, las cotas de las cajas, las huellas de escalera, las tapas de los pretiles y la jardinera difirieron menos de 0.3 mm de las del mapa.
- En ambos GLB se verificaron los 14 peldaños, las tres puertas exteriores, las dos salidas a los puentes, los 13 vanos de ventana y los cuatro pasos de tabique. En Blender se comprobó la continuidad de los 11 arcos exteriores, los 24 del patio y el de la espadaña, así como las uniones de los 13 marcos de balcón. Se revisaron el águila y los remates de piedra desde varios ángulos.

## Archivos y origen

El [archivo de Blender](ayuntamiento.blend) contiene 199 objetos de malla que comparten 40 mallas y 17 imágenes empaquetadas. Reutiliza módulos de arcos, pilares, ventanas, balcones y faroles. La cantera, el cedro, las losas y otros acabados proceden de la [Catedral](../catedral) y el [Palacio Nacional](../palacio-nacional). El estuco, la bandera y el damero se prepararon para el Ayuntamiento.

La única malla de Tripo es la campana del Palacio Nacional, generada allí con Tripo HD v3.5 a partir del arte del proyecto y reducida en Blender. Conserva 3,098 triángulos en el modelo completo y 308 en el lejano. Los archivos preservan sus identificadores de origen. El Ayuntamiento usó **0 créditos nuevos**. Los 40 de la campana ya se contabilizaron en el Palacio.

Las vistas de arquitectura se renderizaron en Cycles. La vista frontal y la comparativa añaden luz nocturna y una base de presentación. Las vistas de los dos GLB y del recorrido se capturaron en Three.js. El giro de 15 segundos muestra el GLB completo en Three.js a 24 fotogramas por segundo. Los GLB incluyen materiales emisivos y texturas WebP incrustadas. La iluminación del visor y la base del giro se añaden al presentar el modelo. Los dos usan `EXT_meshopt_compression`, `KHR_mesh_quantization` y `EXT_texture_webp`, como la Catedral. El validador de Khronos informó de cero errores y cero advertencias.

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
```

## Licencia

Copyright © 2026 diegoagd10. Todos los derechos reservados. Se aplica la [licencia de modelos de open-combat](../../modelos/LICENSE.md) a los modelos, las imágenes y el video.
