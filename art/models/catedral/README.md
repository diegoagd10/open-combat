# Catedral del Zócalo

Propuesta de estilo para revisión de Diego. Modelado original en Blender 5.3 a partir de la [nave](../../concept/zocalo/noche/02-catedral.png), el [kit](../../concept/zocalo/noche/kit-catedral.png) y la función cathedral de [zocalo.ts](../../../src/zocalo.ts).

![Portada](portada.jpg)
![Nave](nave.jpg)

- [Fuente modular](catedral.blend) con pilares, bancas y campanarios enlazados. La arquería, el retablo y las cubiertas son objetos independientes.
- [Modelo de navegador](catedral.glb) con 27 248 triángulos, 13 materiales y 1 385 732 bytes. Agrupado por material, sin imágenes externas ni texturas. Three.js dibuja el edificio en 13 llamadas sin sombras.
- [Giro de 360°](giro.mp4) renderizado con Three.js. La plataforma y las luces son de presentación. El suelo real pertenece al mapa.

## Encaje con el mapa

El GLB usa metros, eje Y vertical y coordenadas del mapa. Añadir la escena completa con transformación identidad. La fachada mira hacia +Z. Conservar las colisiones del graybox. Este piloto no modifica el motor ni sustituye la geometría visible.

| Elemento | Medida en metros |
| --- | --- |
| Nave | X 66–112, Z 0–38 |
| Torres | X 65,2–73,2 y 104,8–112,8, Z 32–39,5 |
| Puertas sur | X 76–79, 86,5–91,5 y 99–102 |
| Accesos oeste y este | Z 11–14 y 3–6 |
| Puentes hacia Monte de Piedad y Sagrario | Z 20–23, Y 4,15, altura libre 2,7 |
| Escaleras de las galerías | Dos de 14 peldaños desde Y 0,15 hasta 4,15 |
| Mirador oeste | Dos tramos de 10 peldaños hasta Y 6,15 |

Los puentes pertenecen al mapa y se mantienen sus huecos. Las cúpulas y los remates sustituyen los volúmenes de referencia sobre las cubiertas. La ornamentación no se usa para colisiones.

Se comprobó el GLB cargado con GLTFLoader mediante rayos a intervalos de 10 cm en los accesos desde 5 cm sobre el piso, incluidos los dos puentes, la torre y la ventana central. Se comprobó también la cota central de las tres plataformas y los peldaños. Falta probar el recorrido integrado cuando se apruebe el estilo.
