# Architecture

Twelve rules for the code of the game. Diego approved the first six on December 27, 2026. `npm test` and `npm run test:browser` check the ones that a program can check.

## Where things are

| What | Where |
| --- | --- |
| Rules of the match: movement, collisions, weapons, damage, bots and modes | `src/partida/partida.ts` and everything it imports, with `src/physics.ts` and `src/dodge.ts` |
| Numbers of the game: damage, times, speeds, characters and teams | `src/partida/datos.ts` |
| The chance of each match, from its seed | `src/partida/chance.ts` |
| Keyboard and mouse | `src/partida/entrada.ts` |
| What you see: bodies, camera, scoreboard and effects | `figura.ts`, `camara.ts`, `tablero.ts` and their neighbours in `src/partida`, and `src/efectos` |
| What the screen says about the match | `src/partida/words.ts` |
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
7. **What a player decides enters the match in four ways, and no other:** the keys (`intent`) and where they look (`look`), once per step; where they aim from (`aimFrom`), once per frame and again at each click; and putting away a held Piñata (`lower()`), when the controls are released, as when they pause or lose the mouse. Nothing else outside the match changes it while it is played. So a match can be recorded, played again and, later, sent over a network.
8. **Time and chance come from outside.** The rules only advance with `step()`, always 1/60 s, and only take chance from `match.random`, which nothing else uses. They never read a clock. So the same seed with the same keys, look and aim gives the same match.
9. **A new weapon is data, a model, its animations and its sounds. A new mode is one class that follows `Objective`, chosen in one place.** The rules never ask for a weapon by its name: what is different about it goes in `WEAPONS`, in `datos.ts`.
10. **No file depends on itself through others when the game runs.** Imports of types alone do not count.
11. **The match gives facts, and the screen puts the words.** The rules say `taken` or `contested`, never a sentence. The names and the texts of the modes in `datos.ts` are data and stay there.
12. **What is made for a match is released before the next one:** geometries, materials, textures and skeletons that the next match does not reuse.

## What checks them

| Rule | Check |
| --- | --- |
| 1 | [Architecture](../tests/architecture.test.mjs) compiles the rules as if browsers did not exist, and looks for imported packages |
| 2 | [Drawing](../tests/browser/drawing.test.mjs) plays a minute of Capture the flag and compares everything the match remembers before and after drawing |
| 3 | Architecture looks for the name of a character in the code. The effects demo is left out |
| 4 | Architecture shoots a grid at each character, from three sides and in five postures. The smallest target has to be at least 80% of the largest |
| 5 | Nobody but the reviewer |
| 6 | Architecture looks for models and sounds outside their folders. It does not tell `art/modelos` from `art/models` |
| 7 | [Recording](../tests/browser/recording.test.mjs) records a player who moves, aims, shoots and loses the mouse with a Piñata in the hand, in each mode. It plays the recording again without drawing and compares every fighter at each second. [Aim](../tests/browser/aim.test.mjs) checks that a click shoots where the mouse pointed at that moment, at 30, 60 and 144 frames per second |
| 8 | [Chance](../tests/chance.test.mjs) looks for `Math.random`, `Date` and clocks in the rules. [Frame rate](../tests/browser/frame-rate.test.mjs) plays the same seed with the same keys, look and aim at 30, 60 and 144 frames per second |
| 9 | [New weapon](../tests/new-weapon.test.mjs) looks for the names of weapons and modes in the rules. It also copies each weapon under another name: the bots have to play the same match with the copy |
| 10 | [Imports](../tests/imports.test.mjs) follows the imports of every file in `src` |
| 11 | In part. [Wording](../tests/wording.test.mjs) looks for texts that start with a capital letter in the rules, except those of errors. The reviewer watches the rest |
| 12 | [Memory](../tests/browser/memory.test.mjs) plays five short matches in a row, in each mode. The geometries and textures must not grow after the second |

## What is left

- Rule 4: Luz is 7 cm shorter. Her body offers 6 to 11% less than the largest one, and her head 12 to 17% less.
- Rule 5: the numbers of the jump, the gravity and the side hop are in `physics.ts` and `dodge.ts`, and those of how the bots think in `bots.ts`.
- Rule 6: `art/modelos` and `art/models` have almost the same name. Joining them is a change of its own.
- Rule 8 does not cover this: a click shoots where the mouse pointed at that moment, but the shots with the button held still take the aim from the camera of the last frame.
- Rule 9: the drawing and the sound still ask for a weapon by its name, in `figura.ts`, `armas.ts`, `sonido.ts` and `estilos.ts`.
