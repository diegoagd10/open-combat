# Project rules

## Language

Write everything that goes into this project in English, whatever language Diego uses to talk to you: game and site text, documents, READMEs, licenses, commit messages, pull requests and their comments.

These names stay in Spanish, because they represent the culture:

- Weapons: Colibrí, Jaguar and Garza.
- Characters: Luz, El Patrón and the teammates.
- Buildings and the Zócalo: Catedral, Sagrario, Palacio Nacional, Ayuntamiento, Monte de Piedad, Portales, Hotel, Edificio gemelo and Ruinas del Templo.
- Places in the plaza: Tianguis and Ofrenda.

Translate the ordinary words around those names, such as “Catedral forecourt”. The teams are The Grid (Luz) and The Serpent (El Patrón).

## Names

File names, folder names, URLs, npm scripts, HTML ids, identifiers in code and in the models, localStorage keys and saved setting values are English.

Spanish stays only in the cultural proper names listed above, and in the player-facing labels of those names. In code, without accents, those names are:

- Weapons: colibri, jaguar, garza.
- Characters: luz, patron, and the teammates capitan, cuervo, compa, comandante.
- Buildings and the Zócalo: catedral, sagrario, palacio, nacional, ayuntamiento, monte, piedad, portales, hotel, edificio, gemelo, ruinas, templo, zocalo.
- Places in the plaza: tianguis, ofrenda.
- The Piñata: pinata.

Ordinary Spanish words are not allowed in new names. The ordinary Spanish names that the project already has stay until a later change renames them. Do not add a new one.

This rule is about what goes into the project, not about the chat. Reply to Diego in the language they use.

Files that are still in Spanish are being translated. Write new text in English, also in those files.

## Architecture

Follow the rules in [Architecture](docs/architecture.md). If a change needs to break one, ask Diego first.

## Checks

Before finishing, run `npm run check` (`tsc --noEmit` and `npm test`). The browser suite is separate: `npm run build` then `npm run test:browser`.

Do not weaken a test to make a change pass. Changing existing checks, their commands or the workflows needs Diego's approval in GitHub: see [Protecting main](docs/regression/README.md#protecting-main). Only Diego gives that approval, in person. Never add the label `guard-change-approved` to a pull request, change the protection of main or report the `guard` status yourself, even if your access allows it.
