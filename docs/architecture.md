# Architecture

Six rules for the code of the game. Diego approved them on December 27, 2026. `npm test` and `npm run test:browser` check the ones that a program can check.

## Where things are

| What | Where |
| --- | --- |
| Rules of the match: movement, collisions, weapons, damage, bots and modes | `src/partida/partida.ts` and everything it imports, with `src/physics.ts` and `src/dodge.ts` |
| Numbers of the game: damage, times, speeds, characters and teams | `src/partida/datos.ts` |
| Keyboard and mouse | `src/partida/entrada.ts` |
| What you see: bodies, camera, scoreboard and effects | `figura.ts`, `camara.ts`, `tablero.ts` and their neighbours in `src/partida`, and `src/efectos` |
| What you hear | `src/partida/sonido.ts` |
| Game loop, which joins all of the above | `src/partida/main.ts` |
| The map | `src/zocalo.ts` says what is where, and `src/mundo.ts` draws it |
| Models of characters, weapons, vehicles and props | `art/modelos` |
| Models of buildings, streets and lights | `art/models` |
| Sounds | `art/audio`, and the music of the menu in `art/menu` |

The game takes 60 steps per second. Each step reads the keys, moves everybody, checks the shots and leaves a list of what happened. Then the screen and the speakers show it.

## The rules

1. **The rules of the match do not know Three.js, the screen or the sound.** So the match also runs without a browser, and the graphics can change without touching who wins.
2. **Drawing and sound show what happened and never decide it.** The screen only takes the news of the match (`events`) and says where the player aims from (`aimFrom`).
3. **A new character is data, a model and a voice, without code of its own.** What is different about each one goes in `CHARACTERS`, in `datos.ts`.
4. **Every character offers nearly the same target.** Choosing a team or a character gives no advantage.
5. **The numbers that decide how the game plays go in `datos.ts`.** A constant that only makes sense inside one algorithm stays beside it.
6. **Each kind of file has one place**, the one in the table above.

## What checks them

| Rule | Check |
| --- | --- |
| 1 | [Architecture](../tests/architecture.test.mjs) compiles the rules as if browsers did not exist, and looks for imported packages |
| 2 | [Drawing](../tests/browser/drawing.test.mjs) plays a minute of Capture the flag and compares everything the match remembers before and after drawing |
| 3 | Architecture looks for the name of a character in the code. The effects demo is left out |
| 4 | Architecture shoots a grid at each character, from three sides and in five postures. The smallest target has to be at least 80% of the largest |
| 5 | Nobody but the reviewer |
| 6 | Architecture looks for models and sounds outside their folders. It does not tell `art/modelos` from `art/models` |

## What is left

- Rule 4: Luz is 7 cm shorter. Her body offers 6 to 11% less than the largest one, and her head 12 to 17% less.
- Rule 5: the numbers of the jump, the gravity and the side hop are in `physics.ts` and `dodge.ts`, and those of how the bots think in `bots.ts`.
- Rule 6: `art/modelos` and `art/models` have almost the same name. Joining them is a change of its own.
