# Diseño del juego

Este documento dice cómo se juega la primera versión y en qué orden se construye. El avance de los modelos está en el [plan de entregas](plan.md).

- **Decidido** es lo que Diego ya aprobó o pidió.
- **Propuesta** es una recomendación con valores iniciales. Se puede cambiar antes de construirla o al probarla.

Todo lo que no diga «decidido» es propuesta.

## Lo decidido

- Combate de equipo contra equipo en el Zócalo, con bots: los narcos de El Patrón contra los buenos de Luz. El multijugador queda para después.
- 4 contra 4. En la primera versión son tú y tres bots contra cuatro bots.
- Cada uno tiene dos vidas. Gana el equipo que sobreviva.
- Al morir ves a tus compañeros durante 30 s, y luego revives.
- La vida se recupera sola después de 30 s sin recibir daño.
- No hay límite de tiempo. La partida termina cuando un equipo queda eliminado.
- Las balas de tus compañeros no te hacen daño.
- Los bandos se distinguen por el personaje: los narcos son El Patrón y los buenos son Luz.
- Por ahora no hay objetos que recoger, ni botiquines.
- El cargador se vacía y hay que recargar, pero la reserva de munición no se acaba.
- Cuando te disparan, aparece un aro rojo en el borde de la pantalla.
- Tercera persona.
- Saltar y esquivar de lado con doble toque: 3 m, con 1 s de espera. No se rueda.
- Los dos personajes usan cualquier arma y llevan una en la mano y otra guardada.
- Daño, cadencia, munición y retroceso de la [Jaguar](planos/index.html#modelo-jaguar) y la [Garza](planos/index.html#modelo-garza). Los de la [Colibrí](planos/index.html#mecanicas) son valores iniciales. Los tres se ajustan al jugar.

## Partida

La historia ya está en el documento: tras el apagón, La Red de Luz y La Serpiente de El Patrón se disputan la luz del Centro.

| Regla | Valor |
|---|---|
| Equipos | La Red, con Luz, contra La Serpiente, con El Patrón. **Decidido** |
| Jugadores | 4 contra 4: tú y tres bots contra cuatro bots. **Decidido** |
| Vidas | 2 por persona. **Decidido** |
| Victoria | Gana el equipo que sobreviva: el otro ya no tiene a nadie en pie ni vidas por usar. **Decidido** |
| Espera para revivir | 30 s. **Decidido.** Se propone contarlos desde que caes |
| Si todo un equipo cae mientras alguien espera | La partida sigue. Quien tenga otra vida revive al terminar su cuenta. El equipo pierde solo cuando nadie está en pie ni puede revivir |
| Protección al revivir | 2 s, lo que dura `Aparecer`, o hasta tu primer disparo |
| Límite de tiempo | No hay. **Decidido** |
| Caen los dos últimos a la vez | Empate |
| Fuego amigo | No hace daño. **Decidido** |

- **Cómo se inicia:** en «Nueva partida» eliges bando, dos de las tres armas y dificultad. El recorrido libre se conserva como opción aparte.
- **Salidas:** hoy el mapa tiene un solo punto de inicio, en la avenida sur. Hay que crear los de cada equipo, a unos 120 m uno del otro, con estas [coordenadas](#puntos-de-salida-y-regreso).
- **Revivir:** se usa un punto a más de 30 m de cualquier rival y fuera de su vista, de preferencia cerca de un compañero. Si ninguno cumple, el más lejano a los rivales. Todavía no existen: hay que crear los 16 de la [lista](#puntos-de-salida-y-regreso).
- **Para que la partida no se detenga:** los bots siempre [salen a buscar](#bots) al otro equipo. Además, cuando a un equipo solo le queda una persona y ninguna vida por usar, la pantalla dice en qué zona está cada 15 s.
- **Al terminar:** quién ganó, derribos y vidas de cada uno, con «Jugar otra vez» y «Volver al menú».

### Puntos de salida y regreso

Son coordenadas del mapa en metros, `x, z`. Se comprobó que cada punto tiene espacio alrededor y que se llega a pie desde el inicio actual.

| Uso | Puntos |
|---|---|
| Salida de La Red, en el atrio | 92, 44 · 96, 44 · 99, 44 · 104, 44 |
| Salida de La Serpiente, en la avenida sur | 92, 164 · 95, 163 · 98, 163 · 101, 163 |
| Regreso, al norte | 44, 18 · 60, 42 · 128, 42 · 144, 20 · 167, 16 |
| Regreso, al oeste | 42, 65 · 33, 88 · 44, 108 · 44, 154 |
| Regreso, al sur | 71, 135 · 120, 135 · 139, 150 |
| Regreso, al este | 142, 65 · 142, 110 · 171, 63 · 171, 137 |

Los bandos cambian de lado en cada partida. Los puntos se revisan otra vez al poner los modelos en el mapa.

### Mientras esperas

1. Caes y la cámara se queda contigo hasta que termina `Morir`, 2.9 s.
2. Pasa a la espalda de un compañero en pie. Con clic izquierdo o derecho cambias a otro. Ves su nombre y su vida, pero no lo controlas.
3. Una cuenta regresiva dice cuánto falta para revivir y cuántas vidas te quedan.
4. Si no hay compañeros en pie, la cámara se queda donde caíste y muestra quién revive primero.
5. Sin vidas, sigues viendo a tus compañeros hasta el final. También puedes salir al menú.

### Aro rojo

Un resplandor rojo rodea el borde de la pantalla, sin tapar el centro. **Decidido**, como se ve en la [demostración](#cómo-se-hace-efectos-y-pantalla).

- Aparece en 0.1 s con cada disparo recibido y se apaga en 0.8 s.
- Brilla más del lado de donde vino el disparo y según el daño.
- Con menos de 30 de vida se queda encendido, tenue.
- Si el jugador pidió menos movimiento, no late: solo aparece y se apaga.

## Personaje

### Vida y daño

| Regla | Valor |
|---|---|
| Vida | 100 |
| Recuperación | Empieza después de 30 s sin daño. **Decidido.** Se propone que suba 25 por segundo |
| Cabeza | Usa el valor de cada arma |
| Cuerpo | Todo lo demás, con brazos y piernas |
| Entre dos distancias de la tabla | El daño baja de forma pareja |
| Caídas | No hacen daño |

`RecibirDano` dura 1.7 s y no puede repetirse con cada bala. En el juego se usa solo su inicio, en el torso, una vez por segundo como máximo, y nunca quita el control. En `Morir` el arma se suelta, y el cuerpo se queda hasta que esa persona revive o pasan 10 s.

### Zonas de impacto

Hoy el personaje es un solo cilindro de 0.35 m de radio y 1.8 m de alto. Ese se queda para chocar con los muros. Para los disparos se agregan dos zonas que siguen a los huesos, así que también bajan al agacharse y se inclinan al esquivar.

| Zona | De pie | Agachado |
|---|---|---|
| Cabeza | Esfera de 0.14 m de radio, unida al hueso de la cabeza | La misma |
| Cuerpo | Cápsula de 0.28 m de radio, de los pies al cuello | La misma, más corta: sigue la cadera y el cuello |

Las medidas se ajustan a Luz y a El Patrón. Las dos deben dar casi el mismo blanco, para que elegir bando no dé ventaja.

### Movimiento

Las velocidades son las de las animaciones, también en el recorrido libre.

| Acción | Velocidad |
|---|---|
| Avanzar | 4.3 m/s |
| Esprintar, solo hacia adelante | 7.5 m/s |
| Apuntar y avanzar | 1.7 m/s |
| Apuntar y moverse de lado o hacia atrás | 1.2 m/s |
| Agacharse y avanzar | 1 m/s |
| Recargar o cambiar de arma | 1.7 m/s, o 1 m/s agachado |

- Sin apuntar, el cuerpo gira hacia donde camina. Al apuntar o disparar, voltea hacia donde ve la cámara.
- Al disparar sin apuntar se usan las velocidades de apuntar, porque no hay animaciones para trotar de lado ni hacia atrás. Si se siente lento, hay que hacerlas.
- No se dispara al esprintar, esquivar ni cambiar de arma. Esprintar cancela la recarga si el cargador todavía no conecta.
- Agachado, la cabeza baja 0.35 m. No se puede levantar si hay un techo encima.

### Torso y piernas

- **Se mezclan por partes.** Las piernas y la cadera usan la animación de caminar, trotar o agacharse. Del torso hacia arriba se usa apuntar, disparar, recargar o cambiar de arma. El cambio tarda 0.15 s.
- **Agachado** se puede apuntar, disparar y recargar con la misma mezcla. Hay que revisar que las manos no se separen del arma.
- **Al saltar** se puede disparar. Al esquivar, esprintar o caer, todo el cuerpo usa su propia animación.
- **Apuntar arriba y abajo:** el torso se inclina en código hasta 50° hacia arriba y 40° hacia abajo, repartidos entre los tres huesos de la columna. El arma y las manos siguen el mismo giro. Hace falta porque se pelea entre la plaza y los segundos pisos.
- Si el rival está más arriba o más abajo de ese límite, la bala va a donde apunta la cámara y el torso se queda en su tope.

### Disparo

- La bala llega al instante. Primero se busca el punto al que apunta el centro de la pantalla. Después se traza el tiro desde `SalidaDisparo` hasta ese punto. Si algo estorba, pega ahí y la mira lo avisa.
- Esquivar sirve porque los bots calculan hacia dónde vas, pero notan tarde los cambios de dirección. Si trotas en línea recta te pueden dar. Si esquivas, siguen apuntando a donde ibas hasta que reaccionan.
- Las balas no atraviesan muros, vehículos ni puestos.
- Al cambiar de arma, la nueva dispara a los 1.5 s.
- La reserva no se acaba. **Decidido.** Si se acabara, los últimos en pie podrían quedarse sin balas y la partida no terminaría, porque no hay objetos que recoger ni límite de tiempo.
- Cada vida empieza con los cargadores llenos.

### Cámara

Va cerca del hombro derecho, como la de Leon en Resident Evil Requiem. **Pedido por Diego.** Las medidas son nuestras y se ajustan en `VIEW`, dentro de [`src/partida/datos.ts`](../src/partida/datos.ts).

| Vista | Distancia | Al lado del hombro | Campo de visión |
|---|---|---|---|
| Caminar o estar quieto | 1.75 m | 0.5 m | 60° |
| Correr | 2.1 m | 0.5 m | 64° |
| Apuntar con la Colibrí o la Jaguar | 1.15 m | 0.42 m | 45° |
| Apuntar con la Garza | Mira telescópica de 4 aumentos | | 20° |
| Ver a un compañero | 2.6 m | 0.5 m | 60° |

- Mira desde 1.62 m de alto, y baja 0.35 m al agacharse.
- Si hay un muro detrás, se acerca de inmediato y luego se aleja poco a poco. Si no queda espacio, el personaje deja de verse.
- Con un muro pegado a la derecha, pasa al hombro izquierdo para que la espalda no tape la mira. Regresa al derecho después de 1 s con espacio libre, para no brincar en cada columna.

## Controles

| Acción | Tecla | En el mapa de prueba |
|---|---|---|
| Moverse | WASD, ZQSD o flechas | Igual |
| Mirar | Ratón | Igual |
| Disparar | Clic izquierdo | No existe |
| Apuntar | Clic derecho, sostenido | No existe |
| Recargar | R | R regresa al inicio |
| Cambiar de arma | Rueda, 1 o 2 | No existe |
| Esprintar | Shift | Igual |
| Agacharse | C, alterna | No existe |
| Saltar | Espacio | Igual |
| Esquivar | Doble toque a un lado | Igual |
| Cambiar de compañero al esperar | Clic izquierdo o derecho | No existe |
| Marcador | Tab | No existe |
| Plano del mapa | M | Vista aérea sin techos |
| Pausa | Esc | Igual |

Ctrl no se usa porque Ctrl + W cierra la pestaña. La primera persona y la vista aérea se quedan solo en el recorrido libre, porque la partida es en tercera persona y desde arriba se verían los rivales. El plano de la partida muestra tu posición y la de tus compañeros.

## Bots

Los bots siguen las mismas reglas que tú: vida, velocidad, daño, munición y tiempo de recarga. Tampoco ven a través de los muros.

| Estado | Qué hace | Cuándo cambia |
|---|---|---|
| Patrullar | Va a una zona del mapa. Cada bot del equipo toma una distinta | Ve u oye a un rival |
| Buscar | Va al último lugar donde lo vio u oyó | Lo ve, o pasan 8 s |
| Atacar | Apunta, dispara y se mueve de lado o esquiva | Lo pierde de vista. También si baja de 40 de vida o vacía el cargador, cuando ya puede cubrirse otra vez |
| Cubrirse | Va a la cobertura más cercana y recarga | Tiene el cargador lleno, o pasan 6 s. Luego vuelve a buscar, aunque le falte vida |

- **Nunca se quedan escondidos.** La vida tarda 30 s en empezar a recuperarse, así que un bot herido no espera a sanar. Solo se cubre una vez cada 20 s. Entre una y otra, si vacía el cargador, recarga mientras se mueve de lado.
- **Siempre buscan pelea.** Si un equipo pasa 30 s sin ver ni oír a un rival, sus bots van hacia la zona donde hay uno. Con eso la partida no se detiene aunque no haya límite de tiempo.
- **Apuntar:** siguen tu velocidad y se adelantan. Un cambio de dirección lo notan después de su tiempo de reacción.
- **Ver:** hasta 60 m, en un ángulo de 120°, si no hay nada en medio.
- **Oír:** disparos hasta 40 m y carreras hasta 15 m. Agachado no te oyen.
- **Armas:** cada equipo lleva al menos una Colibrí, una Jaguar y una Garza. Cada bot busca la distancia de su arma: hasta 8 m con la Jaguar, de 10 a 25 m con la Colibrí y más de 30 m con la Garza.
- **Rutas:** se calculan con las colisiones del mapa, incluidas escaleras, puentes y túnel. Se guardan en un archivo y se vuelven a generar cuando cambia el mapa.
- **Atorados:** si no avanza en 2 s, calcula otra ruta. Si pasan 10 s, se mueve al punto libre más cercano fuera de la vista de todos, sin perder una vida.

| Dificultad | Reacción | Error al apuntar | Atacantes a la vez sobre ti |
|---|---|---|---|
| Fácil | 0.8 s | 5° | 1 |
| Normal | 0.5 s | 3° | 2 |
| Difícil | 0.3 s | 1.5° | Sin límite |

## Pantalla

- **Centro:** mira que se abre con la dispersión, marca al acertar, otra distinta al derribar y aviso de tiro tapado.
- **Borde:** el [aro rojo](#aro-rojo) al recibir disparos.
- **Abajo a la izquierda:** vida y vidas que te quedan.
- **Abajo a la derecha:** arma, balas en el cargador, sin número de reserva, y el arma guardada. Aviso para recargar con menos de una cuarta parte.
- **Arriba al centro:** los cuatro de cada equipo con sus vidas.
- **Arriba a la derecha:** últimos cuatro derribos.
- **Equipos:** los rivales se reconocen por el personaje. Tus compañeros llevan su nombre encima. La Red usa el cian y La Serpiente el magenta, como en el arte.

Usa el estilo de los [menús](menus). Pausar detiene la partida.

## Sonido

El [banco](planos/index.html#sonido) tiene la música, el ambiente, las armas, los personajes, los impactos y los avisos de la partida. La [guía de audio](../art/audio/README.md) dice cómo reproducir cada clip.

- La música pasa a combate con un disparo o un rival a la vista a menos de 30 m. Vuelve a exploración después de 8 s de calma.
- Disparos, pasos e impactos suenan desde su lugar. Los disparos se oyen hasta 80 m y los pasos hasta 20 m.
- Opciones separa el volumen en música y efectos.

## Lo que hay y lo que falta

Este es el recorrido completo de una partida. Después de la tabla se explica cómo se hace cada cosa. De la última columna, el aro rojo, las marcas de acierto y de derribo y las chispas en el cuerpo ya están hechos en la [demostración](#cómo-se-hace-efectos-y-pantalla), y solo falta llevarlos al juego. Lo demás está por hacer.

| Momento | Ya existe | Falta |
|---|---|---|
| Inicio | `Reposo`, 4 s que se repiten, música «Después del apagón», 9.8 s, y señal de inicio | **Pantalla:** los dos equipos y cuenta de 3 s |
| Te disparan | `GolpeEspalda`, `GolpeIzquierda` y `GolpeDerecha`, 0.4 s. De frente se usa el inicio de `RecibirDano`. Sonido de golpe, quejidos y latido con poca vida | **Efecto:** chispa en el cuerpo. **Pantalla:** aro rojo |
| Le das a un rival | Sonidos de golpe, de acierto y de derribo | **Pantalla:** marca de acierto y de derribo |
| Caes | `Morir`, 2.9 s, cayendo de espaldas, y `CaerAdelante`, 2.4 s, para disparos por la espalda. En las dos se suelta la Colibrí. Su sonido y el aviso para tus compañeros | **Efecto:** la Jaguar y la Garza también se sueltan. **Pantalla:** quién te derribó |
| Esperas y ves a tu equipo | Música de espera, 30 s, y pulso de los últimos 5 s | **Pantalla:** cámara de compañero, su nombre y vida, y cuenta de 30 s. **Sonido:** entorno apagado |
| Revives | `Aparecer`, 2 s, de una rodilla en el piso a la guardia, y sonido de regreso | **Efecto:** destello del color del bando y brillo mientras dura la protección |
| Última vida | Sonido de aviso | **Pantalla:** aviso al revivir y vida marcada en rojo |
| Queda uno en un equipo | Sonido de última vida | **Pantalla:** aviso y zona del último rival |
| Ganas | `Victoria`, 3.2 s, distinta para cada uno, y su música | **Pantalla:** victoria y resultados |
| Pierdes | `Derrota`, 3.2 s, distinta para cada uno, y su música | **Pantalla:** derrota y resultados |
| Empate | Música de derrota | **Pantalla:** empate y resultados. Se usa el reposo |

El empate solo pasa si caen a la vez los dos últimos.

### Sonido y música: ya están hechos

Los hizo Astra, en el [PR #21](https://github.com/diegoagd10/open-combat/pull/21). Se escuchan en el [banco de sonido](planos/index.html#sonido), y la [guía de audio](../art/audio/README.md#audio-de-partida) dice cuándo suena cada uno. Falta llevarlos al juego.

- El aviso de última vida también sirve cuando queda uno en un equipo.
- Mientras esperas, el sonido de la partida se oye apagado con un filtro en código.

### Cómo se hace: efectos y pantalla

Todo se hace en código, con Three.js para lo que está en el mapa y HTML y CSS para la pantalla.

Ya hay una demostración del aro rojo, las marcas de acierto y derribo, el fogonazo y el trazo de cada arma, las chispas, el polvo y las marcas en piedra, madera y metal. Diego aprobó cómo se ven. **Decidido.** Se abre con `npm run dev` en `/efectos.html`, y el código está en `src/efectos`, listo para usarse en el mapa. No forma parte del juego que se compila.

| Pieza | Cómo |
|---|---|
| Aro rojo | Un degradado sobre los bordes, en CSS |
| Marca de acierto y de derribo, avisos y cuentas | HTML y CSS, con el estilo del menú |
| Vidas, marcador, victoria, derrota y resultados | HTML y CSS, con el estilo del menú |
| Cámara de compañero | La cámara actual, que sigue a otro personaje |
| Fogonazo y trazo del disparo | Formas brillantes. Colibrí: turquesa, unos 0.06 s. Jaguar: magenta, 0.1 s. Garza: ámbar, 0.12 s el fogonazo y 0.28 s el trazo |
| Chispas, polvo y marcas en piedra, madera y metal | Partículas y calcas que se reutilizan |
| Destello y brillo al revivir | El material del personaje se enciende con el color del bando |
| El arma se suelta al caer | El modelo del arma, con la gravedad del mapa |

### Cómo se hace: animaciones

Las animaciones se hacen en Blender, con capturas de movimiento de licencia libre cuando ayudan. No gastan créditos. Las ocho de la partida ya están en los archivos de Luz y El Patrón, y se ven en [el documento](planos/index.html#animaciones). Diego ya las aprobó.

| Animación, para Luz y El Patrón | Cómo se hizo |
|---|---|
| Reposo con el arma | Captura de una persona de pie, con respiración. El final une con el inicio |
| Golpe por la espalda, por la izquierda y por la derecha | Blender, en 0.4 s. Se mueve sobre todo el torso. Empieza y termina en la postura de apuntar |
| Aparecer al revivir | Captura de una persona que se pone de pie. El destello lo dibuja el juego |
| Caída hacia adelante | Captura de una persona que se levanta, al revés: cae de rodillas y luego de frente. El arma se suelta a los 0.33 s |
| Victoria y derrota | Blender, con el balanceo de la captura de reposo. Luz alza el arma y el puño, y al perder baja la cabeza. El Patrón se echa el arma al hombro, llama con la mano y la lleva al pecho, y al perder se hinca apoyado en el arma |

Están hechas con la Colibrí. Con la Jaguar o la Garza, el juego conserva en los brazos la postura de esa arma en reposo y en los golpes. Aparecer, caer, ganar y perder con ellas se ajusta al integrarlas.

Trotar de lado y hacia atrás se hace solo si disparar sin apuntar se siente lento.

## Rendimiento

Meta: 60 cuadros por segundo a 1080p en calidad Media, en una computadora con tarjeta de video de gama media. En una laptop con gráficos integrados, 30 en Baja. Falta medir en equipos reales.

| Límite | Valor |
|---|---|
| Triángulos por cuadro, con sombras | 1.5 millones |
| Llamadas de dibujo, sin contar las sombras | 300 |
| Descarga para empezar a jugar | 60 MB |
| Tiempo para los bots | 2 ms por cuadro |

| Calidad | Escala máxima | Sombras | Cambio a versión de lejos |
|---|---|---|---|
| Baja | 0.75 | No | 15 m |
| Media | 1 | 2048 | 30 m |
| Alta | 2 | 4096 | 50 m |

La escala ya funciona así en el mapa de prueba. Ya se sabe que hace falta:

- **Aligerar a los personajes.** `luz.glb` y `patron.glb` pesan unos 21 y 19 MB. La meta es bajar a unos 5 MB cada uno, con texturas de 2048.
- **Hacer versiones de lejos** de los personajes, de unos 6,000 triángulos, y de las armas, de unos 3,000. Con las armas ligeras, ocho personajes con dos armas cada uno suman unos 520,000 triángulos.
- **Quitar el arma integrada.** `luz.glb` y `patron.glb` traen la Colibrí detallada y sus tambores de repuesto, unos 220,000 de los 257,000 y 256,000 triángulos de cada archivo. Con ocho personajes serían unos 2 millones. Hay que sustituirla por `colibri.glb`.
- **Repetir modelos con instancias**, sobre todo los 44 vehículos.
- **Cuidar las luces.** Una luz de luna con sombra y pocas luces cercanas sin sombra. Los faroles y neones brillan con su propio material.
- **Cargar por partes** los edificios y los sonidos, con una barra de avance.

## Bases técnicas

- El movimiento y las colisiones siguen con el código del mapa, en `src/physics.ts`. Al inicio se habló de usar Rapier, pero lo actual ya sube escaleras, salta y esquiva.
- El juego avanza en pasos fijos de 60 por segundo, separado del dibujo. Así se comporta igual en cualquier pantalla y facilita agregar multijugador después.
- Los valores de armas, vida, vidas, bots y partida van en archivos de datos, para ajustarlos sin tocar la lógica.
- Los modelos dan la imagen y las cajas del mapa siguen dando las colisiones, con los ajustes que pide el [plan](plan.md#7-poner-todo-en-el-mapa).
- Cada paso agrega una prueba automática en Chromium, como las de `scripts/`.

## Orden de trabajo

Los pasos 1 a 7 ya están construidos. Falta que Diego los pruebe y hacer el ajuste del paso 8. Lo que se decidió al construir está en [Cómo quedó](#cómo-quedó).

| Paso | Qué se construye | Está listo cuando |
|---|---|---|
| 1 | Poner en el mapa los modelos aprobados, con los [cuidados del plan](plan.md#7-poner-todo-en-el-mapa) | Se recorre todo sin atorarse y se cumplen los límites de rendimiento |
| 2 | Luz y El Patrón en lugar del personaje de cubos, con sus animaciones mezcladas por partes, el reposo, velocidades, agacharse y cámara al apuntar | Los pies no resbalan y se puede ir a cualquier parte del mapa |
| 3 | Colibrí: disparar, recargar, daño y blancos de prueba | Los tiempos y el daño coinciden con su tabla |
| 4 | Jaguar, Garza y cambio de arma | Las tres cumplen sus tablas, en la mano y guardadas |
| 5 | Puntos de salida y regreso, y un bot que camina, busca, ataca y se cubre | Llega a todas las zonas y pelea sin ver a través de muros |
| 6 | Partida de equipos: dos vidas, aro rojo, ver a tus compañeros, revivir, ganar o perder, pantalla y menú | Se juega una partida completa, de inicio a resultado |
| 7 | Animaciones, efectos y pantallas que faltan, todos los sonidos y luz de noche | Cada acción se ve y se oye |
| 8 | Ajuste de dificultad, armas y rendimiento | Diego la juega y la aprueba |

Los edificios que faltan entran al mapa conforme se aprueben. Mientras tanto se usan sus cajas, y eso no detiene los demás pasos.

## Cómo quedó

La partida vive en `src/partida` y se abre desde el menú, en «Nueva partida». Los valores de armas, vida, bots y partida están en `src/partida/datos.ts`.

- **Dispersión:** los grados de la tabla son el ancho total del cono. El retroceso vuelve a su lugar cuando dejas de disparar.
- **Golpes:** el torso se sacude en código hacia el lado contrario al disparo, con cualquier arma. `RecibirDano` y los tres golpes cortos no se usan todavía, porque se hicieron con la Colibrí en las manos.
- **Aparecer:** se ve completa si te quedas quieto con la Colibrí. Al moverte, apuntar o disparar se corta, para no quitarte el control.
- **Bots:** prefieren su arma principal y cambian cuando la distancia no le sirve. Si algo los detiene, siguen la ruta punto por punto.
- **Compañeros:** los bots te rodean a 1.2 m y nadie atraviesa a nadie. Si chocas con uno, se quita él. Si un compañero queda entre la cámara y tu personaje, no se dibuja en ese momento.
- **Música y efectos** tienen volúmenes separados en Opciones.
- **Triángulos:** con los ocho en la plaza, en Media, hay unos 880,000 a la vista en 248 llamadas de dibujo. Con la pasada de sombras son 1.33 millones y 363. Las sombras de personajes y armas salen de su versión ligera.
- **Texturas:** se reducen al cargar, a 1024 de ancho, o a 512 en Baja. Los personajes conservan 2048 en Alta y 1024 en lo demás. Ocupan cerca de 550 MB de memoria de video en Media.
- **Ratón:** la vista no se mueve hasta que el navegador lo captura. Si lo niega, el siguiente clic lo pide otra vez.
- **Celular:** la calidad inicial es Media y un aviso dice que faltan los controles táctiles.

| Si cambia | Corre |
|---|---|
| El mapa | `node scripts/rutas.mjs`, para que los bots lo conozcan |
| `luz.glb`, `patron.glb` o un arma | `node scripts/aligerar.mjs`, que rehace las copias ligeras de `art/modelos/juego` |
| Cualquier regla | `node scripts/check-partida.mjs`, que juega tres partidas sin pantalla y una en Chromium |

### Falta

- Medir los cuadros por segundo en una computadora con tarjeta de video.
- Ajustar la dificultad y las armas jugando.

## Ideas para después

- Ropa de otro color y un accesorio para cada compañero, hechos en Blender y sin modelos nuevos.

## Fuera de la primera versión

Multijugador, objetos que recoger, botiquines, granadas, golpes cuerpo a cuerpo, manejar vehículos, otros mapas, otros modos, celular y control.
