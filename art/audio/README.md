# Audio de Open Combat

Abre [el banco de sonido](../../docs/planos/index.html#sonido) en el navegador. El [inventario](../assets.json) contiene 44 eventos de audio y 32 referencias visuales. [Guardia](../menu/README.md), el tema del menú, está en `art/menu/`. Todas las rutas del JSON parten de la raíz del repositorio.

## Integración con Three.js y Vite

- Para incluir las pistas en la compilación, usa `import.meta.glob('../art/audio/zocalo/*.wav', { query: '?url', import: 'default', eager: true })` desde un archivo en `src/`. Busca cada URL con la clave `'../' + evento.wav`. Carga los sonidos de uso frecuente antes de iniciar la partida y activa el audio al primer gesto del jugador.
- Reproduce los WAV a 48 kHz. Los MP3 contienen el mismo material para escucha y revisión. La propiedad `loop` indica si se recomienda repetir el archivo completo.
- Reproduce `music.intro` una vez. Alterna `music.explore` y `music.combat` con una transición de volumen. Mantén `ambience.plaza` en un canal independiente. Evita que la música enmascare los pasos.
- Usa `ui.move` al cambiar de opción, `ui.confirm` al aceptar y `ui.back` al regresar. Reproduce la interfaz sin posición espacial.
- Alterna `player.walk` y `player.run` al cambiar de velocidad. Son secuencias de ocho y doce pisadas. Detén la secuencia al perder contacto con el suelo, esquivar, morir o detenerse.
- Reproduce `player.death` al morir. Incluye caída y apagado sin voz.
- Reproduce `weapon.colibri`, `weapon.jaguar` o `weapon.garza` por cada disparo efectivo, también en ráfagas. Coloca `hit.*` en el punto de impacto según el material o el personaje alcanzado.

## Audio de partida

Los tiempos de recarga se cuentan desde el inicio de la animación. Reproduce un solo WAV completo por recarga y detén el sonido si se cancela.

| Evento | Cuándo se oye |
| --- | --- |
| `weapon.colibri.reload` | En 2.8 s, suelta el tambor a los 0.75 s, toma otro a los 1.1 s y lo conecta a los 1.7 s con encendido suave. |
| `weapon.jaguar.reload` | En 3 s, suelta el cartucho a los 1.1 s, conecta el nuevo a los 2 s y mueve la corredera hacia atrás a los 2.24 s. El primer golpe suena al llegar al fondo a los 2.36 s. La corredera vuelve desde los 2.41 s y cierra con el segundo golpe a los 2.54 s. |
| `weapon.garza.reload` | En 3.4 s, suelta la batería a los 1.1 s, conecta la nueva a los 2.4 s y sube la carga hasta los 3 s. |
| `weapon.holster` / `weapon.draw` | Desde el inicio de cualquier cambio de arma (`CambiarColibriPorJaguar` y las otras cinco), reproduce `guardar.wav` a los 0.28 s para que el golpe del archivo (0.25 s) coincida con la suelta del arma a los 0.53 s. Reproduce `sacar.wav` a los 0.60 s, cuando empieza a salir la siguiente arma. |
| `weapon.empty` | Un clic por intento de disparo sin munición. |
| `player.jump` / `player.land` | Al despegar y al volver a tocar el piso. |
| `player.dodge` | Al iniciar el esquive lateral de 0.6 s en cualquier dirección. La rodada original se conserva como `player.roll` en `rodar.wav` y `rodar.mp3`. |
| `player.hurt.female.1` a `.3` / `player.hurt.male.1` a `.3` | Al recibir daño, elige una de las tres variantes del personaje y evita repetir la anterior. |
| `player.heartbeat` | Con poca vida, repite el latido a bajo volumen. Retíralo al recuperarse o morir. |
| `match.start` | Al empezar la partida. |
| `match.hit` / `match.elimination` | Para quien dispara, usa el acierto al confirmar daño o la eliminación si fue el golpe final. Se oyen sin posición espacial. |
| `match.teammateDown` | Cuando cae otro integrante de tu equipo. |
| `music.spectate` | Al observar al equipo mientras esperas revivir. Sustituye la música de juego durante 30 s. Haz un fundido de salida si la partida acaba antes. |
| `match.respawnTick` | Una vez por segundo cuando faltan 5, 4, 3, 2 y 1 s para volver. |
| `match.respawn` / `match.lastLife` | Al recuperar el control, reproduce el regreso y después el aviso de última vida si ya no quedan reapariciones. |
| `match.victory` / `match.defeat` | Al terminar, detén la espera y los pulsos. Reproduce una sola vez la pieza correspondiente al resultado del equipo. |

## Origen y permisos

- Los 26 audios de partida de la tabla se generaron con Sound de ChatGPT, sin grabaciones externas ni imitaciones. Incluyen tres piezas instrumentales y seis quejidos sin palabras. Los efectos de riel, movimiento y recarga combinan fragmentos de las tomas de esta sesión. Se ajustaron los golpes, los niveles y los fundidos, con un cruce entre ciclos para el latido. Los MP3 se codificaron desde los WAV estéreo PCM de 16 bits a 48 kHz.
- Diego confirmó que las 18 pistas originales salieron de ChatGPT. Son música instrumental, ambiente y efectos.
- Guardia, el tema instrumental del menú, se generó con la misma herramienta de sonido, según [su ficha](../menu/README.md). Se le aplican los mismos términos.
- Los [términos de uso de OpenAI](https://openai.com/policies/row-terms-of-use/) (vigentes desde el 1 de enero de 2026) asignan al usuario los derechos sobre lo generado. No prohíben publicarlo.
- Los [términos por servicio](https://openai.com/policies/service-terms/) (14 de diciembre de 2026) prohíben distribuir como archivo la voz de las conversaciones habladas con ChatGPT. Estas pistas no vienen de ahí. No hay una regla específica para música o efectos.
- No presentes estas pistas como hechas por una persona ni las uses para entrenar modelos que compitan con OpenAI.

Términos consultados el 24 de diciembre de 2026.
