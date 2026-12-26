# Open Combat audio

Open [the sound bank](../../docs/planos/index.html#sonido) in the browser. The [inventory](../assets.json) contains 60 audio events and 32 visual references. [On Guard](../menu/README.md), the menu theme, is in `art/menu/`. All paths in the JSON start from the repository root.

## Integration with Three.js and Vite

- To include the tracks in the build, use `import.meta.glob('../art/audio/zocalo/*.wav', { query: '?url', import: 'default', eager: true })` from a file in `src/`. Look up each URL with the key `'../' + event.wav`. Load the frequently used sounds before the match starts, and enable audio on the player's first gesture.
- Play the WAV files at 48 kHz. The MP3 files contain the same material for listening and review. The `loop` property says whether repeating the whole file is recommended.
- Play `music.intro` once. Alternate `music.explore` and `music.combat` with a volume transition. Keep `ambience.plaza` on an independent channel. Do not let the music mask the footsteps.
- Use `ui.move` when changing option, `ui.confirm` when accepting and `ui.back` when going back. Play the interface sounds without a spatial position.
- Alternate `player.walk` and `player.run` when the speed changes. They are sequences of eight and twelve footsteps. Stop the sequence when the character leaves the ground, dodges, dies or stops.
- Play `player.death` on death. It includes the fall and the shutdown, with no voice. For Capitán MMGA, Cuervo, El Compa and El Comandante, start their death voice at the same time.
- Play `weapon.colibri`, `weapon.jaguar` or `weapon.garza` for each shot actually fired, also in bursts. Place `hit.*` at the point of impact according to the material or character hit.

<a id="audio-de-partida"></a>

## Match audio

Reload times are counted from the start of the animation. Play a single full WAV per reload, and stop the sound if the reload is cancelled.

| Event | When it is heard |
| --- | --- |
| `weapon.colibri.reload` | Over 2.8 s: releases the drum at 0.75 s, takes another at 1.1 s and connects it at 1.7 s with a soft power-up. |
| `weapon.jaguar.reload` | Over 3 s: releases the cartridge at 1.1 s, connects the new one at 2 s and moves the slide back at 2.24 s. The first knock sounds when it reaches the end at 2.36 s. The slide returns from 2.41 s and closes with the second knock at 2.54 s. |
| `weapon.garza.reload` | Over 3.4 s: releases the battery at 1.1 s, connects the new one at 2.4 s and raises the charge until 3 s. |
| `weapon.holster` / `weapon.draw` | From the start of any weapon switch (`CambiarColibriPorJaguar` and the other five), play `guardar.wav` at 0.28 s so that the knock in the file (0.25 s) matches the release of the weapon at 0.53 s. Play `sacar.wav` at 0.60 s, when the next weapon starts to come out. |
| `weapon.empty` | One click per attempt to fire without ammo. |
| `player.jump` / `player.land` | On takeoff and on touching the ground again. |
| `player.dodge` | At the start of the 0.6 s side dodge, in any direction. The original roll is kept as `player.roll` in `rodar.wav` and `rodar.mp3`. |
| `player.hurt.female.1` to `.3` / `player.hurt.male.1` to `.3` | On taking damage, choose one of the character's three variants and avoid repeating the previous one. |
| `player.hurt.militar.1` to `.3` | The same, for Capitán MMGA. The files are about 5 dB louder than Luz's and El Patrón's, so the game plays them at 0.45 instead of 0.8. |
| `player.hurt.operador.1` to `.3` | The same, for Cuervo. The files are about 5 dB louder than Luz's and El Patrón's, so the game plays them at 0.45 instead of 0.8. |
| `player.hurt.barrio.1` to `.3` | The same, for El Compa. The files are about 5 dB louder than Luz's and El Patrón's, so the game plays them at 0.45 instead of 0.8. |
| `player.hurt.policia.1` to `.3` | The same, for El Comandante. The files are about 5 dB louder than Luz's and El Patrón's, so the game plays them at 0.45 instead of 0.8. |
| `player.death.militar` | When Capitán MMGA goes down, together with `player.death`, which has the fall. At 0.45, like the grunts. |
| `player.death.operador` | When Cuervo goes down, together with `player.death`, which has the fall. At 0.45, like the grunts. |
| `player.death.barrio` | When El Compa goes down, together with `player.death`, which has the fall. At 0.45, like the grunts. |
| `player.death.policia` | When El Comandante goes down, together with `player.death`, which has the fall. At 0.45, like the grunts. |
| `player.heartbeat` | At low health, repeat the heartbeat at low volume. Remove it on recovery or death. |
| `match.start` | At the start of the match. |
| `match.hit` / `match.elimination` | For the shooter: use the hit when damage is confirmed, or the elimination if it was the final blow. They are heard without a spatial position. |
| `match.teammateDown` | When another member of your team goes down. |
| `granadas/lanzar`, `rebote`, `mecha` | When the Piñata leaves the hand, on each bounce, and on each beep of the fuse. |
| `granadas/pinata`, `confeti` | Together when it bursts, from its position. |
| `granadas/zumbido` | Without a position, when the blast hits the player. |
| `music.spectate` | While watching the team as you wait to respawn. It replaces the game music for 30 s. Fade it out if the match ends earlier. |
| `match.respawnTick` | Once per second when 5, 4, 3, 2 and 1 s are left before returning. |
| `match.respawn` / `match.lastLife` | On regaining control, play the return and then the last life alert if there are no respawns left. |
| `match.victory` / `match.defeat` | At the end, stop the waiting music and the ticks. Play the piece for the team's result once. |

## Origin and permissions

- The files in `granadas` were synthesized for this project with [`sintetiza.py`](granadas/sintetiza.py), without recordings or samples.
- The three Militar grunts and the death reaction come from one original Sound take (A v5). The four mono WAV files preserve the 48 kHz samples without the pauses between cues. Each has an MP3 preview.
- The Operador clips use the same format. The B v2 death reaction combines two of the masked damage grunts with a lower pitch and a fading tail.
- Barrio and Policía each use take A from their respective Sound recordings. Each death reaction stretches the character’s third grunt and gradually lowers its pitch and volume.
- The 26 match audio files in the table were generated with ChatGPT's Sound, without external recordings or imitations. They include three instrumental pieces and six wordless grunts. The rail, movement and reload effects combine fragments of the takes from this session. Knocks, levels and fades were adjusted, with a crossfade between cycles for the heartbeat. The MP3 files were encoded from the stereo 16-bit, 48 kHz PCM WAV files.
- Diego confirmed that the 18 original tracks came from ChatGPT. They are instrumental music, ambience and effects.
- On Guard, the instrumental menu theme, was generated with the same sound tool, according to [its page](../menu/README.md). The same terms apply to it.
- The [OpenAI terms of use](https://openai.com/policies/row-terms-of-use/) (in force since January 1, 2026) assign the rights to the output to the user. They do not forbid publishing it.
- The [service terms](https://openai.com/policies/service-terms/) (December 14, 2026) forbid distributing the voice from spoken ChatGPT conversations as a file. These tracks do not come from there. There is no specific rule for music or effects.
- Do not present these tracks as made by a person, and do not use them to train models that compete with OpenAI.

Terms checked on December 24, 2026.
