# Modelos 3D

Todos los derechos reservados. Lee la [licencia](LICENSE.md) antes de usarlos. Puedes verlos en movimiento en [el documento](../../docs/planos/index.html#modelos).

| Archivo | Contenido |
|---|---|
| `luz.blend` | Luz para el juego, con esqueleto, Colibrí en las manos y 11 animaciones. Editable en Blender 5.3. |
| `luz.glb` | Lo mismo, listo para Three.js. |
| `luz-detallada.glb` | Luz en alta resolución, sin esqueleto. |
| `colibri.blend` | La Colibrí con cuerpo, tambor, gatillo y boca separados. |
| `taxi.glb` | El taxi, sin animaciones. |

## Animaciones de Luz

Van a 30 cuadros por segundo. Luz mide casi 1 unidad de alto; escálala por 1.73 para obtener metros.

| Nombre | Se repite | Velocidad |
|---|---|---|
| `Sigilo` | Sí | 1 m/s |
| `Caminar` | Sí | 1.5 m/s |
| `Trotar` | Sí | 4.3 m/s |
| `Esprintar` | Sí | 7.5 m/s |
| `Apuntar`, `Disparar`, `Recargar`, `Agacharse`, `CambiarArma`, `RecibirDano`, `Morir` | No | En el lugar |

Las animaciones de movimiento avanzan por el eje X. Al integrarlas, quita ese avance de la cadera y mueve al personaje desde el juego.

El encendido y apagado del tambor y el fogonazo se ven en los videos, pero no van en estos archivos. `ArmaTemporal` es un bloque gris que ocupa el lugar de la segunda arma.

## Origen

| Parte | De dónde sale |
|---|---|
| Mallas, texturas y esqueleto | Tripo, plan de pago |
| Pies y cadera de `Sigilo`, `Caminar`, `Trotar` y `Esprintar` | Animaciones prediseñadas de Tripo, aplicadas a Luz y corregidas en Blender |
| Gesto base de `RecibirDano` y postura de pie | Animación prediseñada de Tripo, aplicada a Luz y corregida en Blender |
| Lo demás, incluidos brazos, manos y arma | Hecho en Blender para este proyecto |

Fuera de las tres animaciones prediseñadas de Tripo (caminar, correr y recibir golpe), no hay material de Mixamo ni de otras bibliotecas. Los huesos usan los nombres `mixamorig` por compatibilidad.
