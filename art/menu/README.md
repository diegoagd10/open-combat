# Entrada, guardia y música del menú

El fondo del menú son dos videos silenciosos de 1920 × 1200 a 30 fps, hechos en Blender:

| Archivo | Duración | Contenido |
| --- | --- | --- |
| `entrada.mp4` | 8 s, una vez por sesión del navegador | Luz camina por el Zócalo a oscuras. Vuelve la luz en la plaza y en la Catedral. Luz se da la vuelta y toma guardia. |
| `guardia.mp4` | 12 s, en bucle | Luz vigila, respira y mira a los lados. El primer cuadro continúa el último de la entrada. |

`entrada.webp` y `guardia.webp` son el primer cuadro de cada video. La segunda es el respaldo y la imagen que se ve al solicitar movimiento reducido.

La escena usa el [modelo de Luz](../modelos/README.md), la [Catedral](../models/catedral/README.md) y las posiciones del mapa en [zocalo.ts](../../src/zocalo.ts). El asta es más baja que en el mapa para que la bandera entre en cuadro. El escudo de la bandera sale del [arte conceptual](../concept/zocalo/noche/kit-bandera.png). Los puestos y los edificios de los lados son provisionales y solo existen en estos videos.

Las piernas, el giro y el torso de Luz parten de `Swat_ID.bvh`, cuadros 62 a 1320, de [100STYLE](https://zenodo.org/records/8127870), de Ian Mason, Sebastian Starke y Taku Komura, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Se adaptó a las proporciones de Luz, se ajustó el ritmo, se inclinó el torso y se cerró el ciclo. La cabeza, los brazos, las manos y el arma se animaron aparte. Los autores no avalan este proyecto.

Luz y su equipo son © 2026 diegoagd10, todos los derechos reservados. La malla, las texturas y el esqueleto proceden de Tripo y se editaron en Blender para Open Combat. Los videos y los fotogramas se distribuyen solo para este proyecto bajo las [condiciones de sus modelos](../modelos/LICENSE.md). Se permite usarlos para jugar o desarrollar Open Combat, incluidos los forks destinados a contribuir al juego. Se prohíbe su redistribución fuera del proyecto, su venta, su uso en otros proyectos y su uso para entrenamiento o evaluación de IA sin permiso escrito.

La pieza instrumental original **Guardia** se generó con Sound. El MP3 estéreo de 96 s lleva un fundido cruzado de 2 s entre el final y el inicio. Se reproduce en bucle desde la primera interacción y comparte el ajuste de volumen con los efectos del menú. Su origen y permisos son los [mismos que los del banco de sonido](../audio/README.md#origen-y-permisos).
