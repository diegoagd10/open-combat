# open-combat

Shooter en primera persona, de código abierto, que corre en el navegador.
Hecho con TypeScript, Three.js y Vite.

Por ahora se puede recorrer el primer mapa, el Zócalo, hecho con cajas en blanco y negro.
Todavía no hay disparos ni bots.

| Tecla | Acción |
| --- | --- |
| WASD o flechas | Caminar |
| Shift | Correr |
| Espacio | Saltar |
| V | Cambiar entre primera y tercera persona |
| M | Vista aérea, sin techos |
| R | Volver al inicio |

## Cómo correrlo

Necesitas Node.js 22.12 o más reciente.

```sh
npm install
npm run dev
```

Abre la dirección que aparece en la terminal, normalmente http://localhost:5173.

Para compilar la versión final: `npm run build`.

## Planos

En [docs/planos](docs/planos) están las plantas, el corte, el alzado del Palacio y un video del modelo 3D girando.
Para ver todo junto, abre `docs/planos/index.html` en el navegador.

Se generan con las mismas medidas del mapa. Si el mapa cambia, vuelve a generarlos:

```sh
npm run planos
npm run video
```

El video necesita `ffmpeg` y Chromium. Si Chromium no está en `/usr/bin/chromium`, indica su ruta en la variable `CHROMIUM`.

Los nombres de los planos, la tabla de superficies y la de puentes se cambian a mano.

## Licencia

[MIT](LICENSE). Los modelos, sonidos y mapas deben ser originales o de licencia libre.
