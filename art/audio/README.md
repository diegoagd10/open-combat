# Audio de Open Combat

Abre [el banco de sonido](../../docs/planos/index.html#sonido) en el navegador. El [inventario](../assets.json) contiene 18 eventos de audio para la partida y 32 referencias visuales. [Guardia](../menu/README.md), el tema del menú, es el audio 19 y está en `art/menu/`. Todas las rutas del JSON parten de la raíz del repositorio.

## Integración con Three.js y Vite

- Para incluir las pistas en la compilación, usa `import.meta.glob('../art/audio/zocalo/*.wav', { query: '?url', import: 'default', eager: true })` desde un archivo en `src/`. Busca cada URL con la clave `'../' + evento.wav`. Carga los sonidos de uso frecuente antes de iniciar la partida y activa el audio al primer gesto del jugador.
- Reproduce los WAV a 48 kHz. Los MP3 contienen el mismo material para escucha y revisión. La propiedad `loop` indica si se recomienda repetir el archivo completo.
- Reproduce `music.intro` una vez. Alterna `music.explore` y `music.combat` con una transición de volumen. Mantén `ambience.plaza` en un canal independiente. Evita que la música enmascare los pasos.
- Usa `ui.move` al cambiar de opción, `ui.confirm` al aceptar y `ui.back` al regresar. Reproduce la interfaz sin posición espacial.
- Alterna `player.walk` y `player.run` al cambiar de velocidad. Son secuencias de ocho y doce pisadas. Detén la secuencia al perder contacto con el suelo, esquivar, morir o detenerse.
- Dispara `player.dodge` y `player.death` una vez al entrar en cada estado. La muerte incluye caída y apagado y no lleva voz. `player.dodge` usa `rodar.wav`, creado para una maniobra que ya no está en el juego. Su golpe cae al aterrizar si empieza al despegar.
- Cada evento `weapon.*` contiene un solo disparo. Reproduce uno por disparo efectivo, también en ráfagas. Coloca el sonido `hit.*` en el punto de impacto, según el material o el personaje alcanzado.

La música instrumental y los efectos se generaron con inteligencia artificial, con la generación de sonido de ChatGPT. Los archivos publicados tienen ajustes de nivel, recortes y fundidos. El plan permite escucharlos de forma independiente al motor del juego.

## Origen y permisos

- Diego confirmó que las 18 pistas salieron de ChatGPT. Son música instrumental, ambiente y efectos.
- Guardia, el tema instrumental del menú, se generó con la misma herramienta de sonido, según [su ficha](../menu/README.md). Se le aplican los mismos términos.
- Los [términos de uso de OpenAI](https://openai.com/policies/row-terms-of-use/) (vigentes desde el 1 de enero de 2026) asignan al usuario los derechos sobre lo generado. No prohíben publicarlo.
- Los [términos por servicio](https://openai.com/policies/service-terms/) (14 de diciembre de 2026) prohíben distribuir como archivo la voz de las conversaciones habladas con ChatGPT. Estas pistas no vienen de ahí. No hay una regla específica para música o efectos.
- No presentes estas pistas como hechas por una persona ni las uses para entrenar modelos que compitan con OpenAI.

Términos consultados el 24 de diciembre de 2026.
