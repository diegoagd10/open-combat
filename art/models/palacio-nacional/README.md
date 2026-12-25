# Palacio Nacional del Zócalo

[PR #13](https://github.com/diegoagd10/open-combat/pull/13) · [Antes y después en Three.js](antes-y-despues.jpg) · [Acercamientos](#portada-central) · [Comparar con el arte](comparacion.jpg) · [Portada](portada.jpg) · [Patio central](patio.jpg) · [Galería](galeria.jpg) · [Giro de 360° en Three.js](giro.mp4) · [Abrir en Blender 5.3](palacio-nacional.blend)

![Fachada poniente del Palacio, con tres portadas y dos torreones](frente.jpg)

| Modelo para Three.js | Triángulos | Tamaño | Materiales | Bytes |
| --- | ---: | ---: | ---: | ---: |
| [Recorrido](palacio-nacional.glb) | 59,961 | 2.91 MB | 18 | 2,909,804 |
| [A distancia](palacio-nacional-lejos.glb) | 19,936 | 0.52 MB | 13 | 518,736 |

El modelo completo incluye las salas, los patios, las tres escaleras y las coberturas. El lejano conserva la silueta, el relieve del águila, los arcos de entrada, los balcones y los patios. Simplifica las ventanas, las galerías y la campana y omite los tabiques interiores, las cajas y el arbolado. Cambiar al completo antes de acercarse o entrar.

Ambos GLB usan metros, eje Y vertical, origen del mapa y transformación identidad. La fachada mira al oeste (−X). Las imágenes WebP están incrustadas. Para leer `KHR_mesh_quantization` y `EXT_meshopt_compression`, usar el mismo cargador que para la Catedral.

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
```

El archivo de Blender contiene las texturas empaquetadas y módulos enlazados de ventanas, arcos, pilares, balcones y coberturas. Los materiales de cantera, losa, cedro y talla reutilizan texturas del [modelo de la Catedral](../catedral). El vídeo muestra el GLB completo a 24 fotogramas por segundo durante 15 segundos. La colección de presentación contiene las cámaras y las luces de las imágenes. Los GLB llevan los materiales emisivos. Las luces de la escena y la base del vídeo se añaden en el visor.

## Portada central

El águila, la serpiente y las ramas se tallaron en Blender directamente sobre la cantera. El [detalle del escudo](escudo.jpg) muestra el volumen de las plumas y las garras. Las [dos portadas laterales](laterales.jpg) conservan sus medallones circulares. Se retiraron los seis picos de piedra de cada portada.

| De frente | Desde abajo |
| --- | --- |
| ![Portada central con el asta y la espadaña](portada-frente.jpg) | ![Portada central vista desde la plaza](portada-abajo.jpg) |
| ![Escudo de la portada sobre la cantera](escudo-frente.jpg) | ![Relieve del águila bajo la campana](escudo-abajo.jpg) |
| ![Puerta central y acceso al patio](puerta-frente.jpg) | ![Arco continuo y caras interiores de la puerta](puerta-abajo.jpg) |
| ![Balcón central con el marco completo](balcon-frente.jpg) | ![Encuentro del dintel con las jambas del balcón](balcon-abajo.jpg) |

Cada una de las tres entradas tiene un arco continuo que va de jamba a jamba por encima del paso libre. El cedro reviste el interior del vano y se retiraron los herrajes de los muros. Cada dintel cubre las dos jambas del balcón. El marco mide 5.30 m de ancho en el centro y 4.30 m en los laterales. Se simplificaron los adornos de los barrotes para conservar su silueta dentro del límite de triángulos.

## Decisiones de modelado

![Kit, portada, balcón, costado y patio del modelo](comparacion.jpg)

Se usaron el [kit del Palacio](../../concept/zocalo/noche/kit-palacio.png), la [vista desde el balcón](../../concept/zocalo/noche/06-palacio-nacional.png), el [alzado poniente](../../../docs/planos/alzado.svg) y las medidas de [palace](../../../src/zocalo.ts) y [building](../../../src/builder.ts).

- El kit muestra un portón cerrado. Se dejaron abiertas las tres portadas y se interrumpió la cornisa a la altura de los accesos. Las ventanas de la planta alta que permite el mapa son vanos abiertos. El tercer nivel del alzado corresponde a la cubierta, sin otro piso jugable.
- El balcón mantiene los 1.40 m de vuelo y la barandilla de 1 m. El vano enmarca la plaza cuando se coloque el Palacio en el mapa. En la comparativa se ve el edificio aislado.
- La espadaña ocupa el eje de la puerta central. Las molduras y los remates superiores son decorativos.
- La fuente conserva el volumen de cobertura de la base y el pedestal. El agua se representa con una superficie estática y caños de geometría. Las jardineras siguen las huellas del mapa.

| Elemento | Cotas del mapa en metros |
| --- | --- |
| Cuerpo principal | X 150–200, Z 40–160. Planta baja a Y 0.15, alta a 4.15 y cubierta a 14 |
| Puertas de la plaza | Z 65–69, 97–103 y 131–135. Dintel a Y 3.65 |
| Puerta norte | X 185–188. Dintel a Y 3.05 |
| Salidas a balcones | Z 66–68, 98.5–101.5 y 132–134 |
| Puentes | Hacia las Ruinas por X 171.3–173.8 y hacia el Gemelo por Z 147.4–149.9. Altura libre de 2.70 |
| Escaleras | 14 peldaños de X 184 a 178 en Z 42–44.4, 79.4–81.8 y 155.6–158 |
| Patios Mariano, central y de Honor | 20 × 18, 26 × 32 y 20 × 18 |
| Fuente | X 173–181, Z 96–104. Base a Y 0.95 y pedestal a Y 3.15 |

Los puentes y el tramo que llega hasta la fachada oeste pertenecen al mapa. La planta baja del GLB incluye la losa a Y 0.15 bajo el edificio. Al integrar, retirar la superficie visible coincidente de la acera y conservar las colisiones. Este PR deja intacto el mapa jugable.

## Campana

| Espadaña | Fuente del patio central |
| --- | --- |
| ![Detalle de la campana en la espadaña](campana.jpg) | ![Fuente y arcos de las dos galerías](fuente.jpg) |

La campana es la única pieza de Tripo del Palacio. Se generó una vez con Tripo HD v3.5 a partir de un recorte del kit, sin el muro. La tarifa confirmada por Diego suma 40 créditos, 30 por pasar la imagen a 3D y 10 por la textura 2K. El conector no muestra el cargo real. La corrección no gastó créditos adicionales.

La malla pasó de 179,566 a 3,098 triángulos en Blender y se redujo a 308 para la vista lejana. El color y las normales se transfirieron a mapas de 1,024 y 512 px. En ambas versiones se ajustaron el color y el brillo del metal para acercarlos al bronce dorado del kit. La campana queda dentro del hueco de la espadaña, sin invadir los pilares. Los dos GLB y el archivo de Blender conservan la identificación de origen de Tripo.

## Verificación

- Se reabrió el archivo de Blender con 18 imágenes empaquetadas y sin bibliotecas externas. Las 352 instancias usan 25 mallas. Se revisaron la fachada, ambos lados del balcón, la espadaña, la cubierta, las galerías y las escaleras.
- Se cargaron los dos GLB en Chromium con Three.js. El validador de Khronos informó de cero errores y cero advertencias. Se comprobó la descompresión con el decodificador de Three.js y se verificaron las coordenadas y los triángulos de ambas mallas.
- Se comparó el GLB completo descomprimido con los sólidos del mapa en una cuadrícula de 5 cm. Para un cuerpo de 1.80 m de altura y 0.35 m de radio, se revisaron 3,586,566 posiciones de suelo y escalera, con una tolerancia de 3 mm. No se detectaron obstáculos adicionales ni faltas de suelo en los pasos comprobados.
- La comparación con la versión anterior del GLB completo confirmó que los cambios de geometría se limitan a las tres portadas. En ambos GLB se comprobaron los cuatro accesos de planta baja, los tres vanos de balcón, las dos conexiones a los puentes y la altura libre de 1.80 m sobre los 42 peldaños.
- Se usó la función de movimiento del juego sobre el mapa actual para cruzar 108 trayectos en ambos sentidos. Los 216 pasaron. En el borde oeste del patio central, junto a Z 90 y 110, hay que pasar ligeramente al norte del eje del arco por los tabiques existentes. Queda pendiente el recorrido visual una vez integrado el modelo.

| Escalera | Vista de la cubierta |
| --- | --- |
| ![Peldaños y hueco del piso superior](escalera.jpg) | ![Los tres patios desde arriba](planta.jpg) |

## Licencia

Copyright © 2026 diegoagd10. Todos los derechos reservados. Se aplica la [licencia de modelos de open-combat](../../modelos/LICENSE.md), también a las imágenes y al vídeo. Se permite su uso para jugar y desarrollar open-combat. Se requiere permiso escrito para otros proyectos, redistribución externa o entrenamiento de IA.
