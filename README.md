# open-combat

Shooter en tercera persona, de código abierto, que corre en el navegador.
Hecho con TypeScript, Three.js y Vite.

Ya se puede jugar una partida de 4 contra 4 con bots en el Zócalo, de noche, o recorrer el mapa sin rivales. Los edificios, vehículos y objetos terminados ya tienen su modelo, y lo demás sigue en cajas.
Cada persona tiene dos vidas y gana el equipo que sobreviva.

| Tecla | Acción |
| --- | --- |
| WASD o flechas | Moverse |
| Ratón | Mirar |
| Clic izquierdo | Disparar |
| Clic derecho | Apuntar |
| R | Recargar |
| Rueda, 1 o 2 | Cambiar de arma |
| Shift | Correr |
| C | Agacharse |
| Espacio | Saltar |
| Doble toque a la izquierda o a la derecha | Esquivar hacia ese lado |
| Tab | Marcador |
| M | Plano |
| Esc | Pausa |

En el recorrido libre, V cambia entre primera y tercera persona, M muestra la vista aérea y R vuelve al inicio.

## Cómo correrlo

Necesitas Node.js 22.12 o más reciente.

```sh
npm install
npm run dev
```

Consulta el [plan de entregas](docs/plan.md) y el [diseño del juego](docs/juego.md). Para abrir la partida directamente usa `/partida.html`, y para el recorrido libre `/mapa.html`.

Abre la dirección que aparece en la terminal, normalmente http://localhost:5173.

Para compilar la versión final: `npm run build`.

## Planos y arte conceptual

En [docs/planos](docs/planos) están las plantas, el corte, el alzado del Palacio y un video del modelo 3D girando.
Abre [el documento completo](docs/planos/index.html) en el navegador para ver también las escenas nocturnas, las poses en T, las armas y los objetos del mapa.
Los [PNG originales](art/concept/zocalo/noche) sirven de referencia para modelado 3D.
Los [primeros modelos 3D](docs/planos/index.html#modelos) son Luz, El Patrón, las armas, los vehículos y los objetos. Incluyen videos de sus animaciones y las mecánicas propuestas de las armas. Los archivos editables están en [art/modelos](art/modelos).
En el mismo documento puedes [probar el audio y el menú](docs/planos/index.html#sonido).
El [inventario de assets](art/assets.json) reúne las rutas de las imágenes y los sonidos. La [guía de audio](art/audio/README.md) describe cuándo reproducir cada clip.

Los planos y el video se generan con las medidas del mapa. Si el mapa cambia, vuelve a generarlos con estos comandos.

```sh
npm run planos
npm run video
```

El video necesita `ffmpeg` y Chromium. Si Chromium no está en `/usr/bin/chromium`, indica su ruta en la variable `CHROMIUM`.

Los nombres de los planos, la tabla de superficies y la de puentes se cambian a mano.

## Licencia

El código usa la licencia [MIT](LICENSE).

Los modelos 3D, incluida la Catedral, y sus videos, incluidos los de Luz en el menú, tienen [todos los derechos reservados](art/modelos/LICENSE.md). Puedes verlos y usarlos para jugar y desarrollar open-combat. No puedes usarlos en otros proyectos ni para entrenar inteligencia artificial. Las animaciones y capturas de movimiento de otros autores que usa Luz (100STYLE, ACCAD, CMU y Quaternius) conservan su [propia licencia](art/modelos/LICENSE.md#capturas-de-movimiento-de-terceros).

La música y los efectos, incluido Guardia, el tema del menú, se generaron con ChatGPT. Su [origen y permisos](art/audio/README.md#origen-y-permisos) están documentados.

Los modelos, sonidos y mapas que aportes deben ser originales o de licencia libre.
