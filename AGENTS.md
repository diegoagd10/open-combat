# Project rules

## Language

Write everything that goes into this project in English, whatever language Diego uses to talk to you. This covers:

- Text in the game and on the site.
- Documents, READMEs and licenses.
- Commit messages, pull requests and their comments.

These names stay in Spanish, because they represent the culture:

- Weapons: Colibrí, Jaguar and Garza.
- Characters: Luz, El Patrón and the teammates.
- Buildings and the Zócalo: Catedral, Sagrario, Palacio Nacional, Ayuntamiento, Monte de Piedad, Portales, Hotel, Edificio gemelo and Ruinas del Templo.
- Places in the plaza: Tianguis and Ofrenda.

Translate the ordinary words around those names, such as “Catedral forecourt”. The teams are The Grid (Luz) and The Serpent (El Patrón).

File names, URLs, identifiers in code and in the models, and saved settings keep the names they have.

This rule is about what goes into the project, not about the chat. Reply to Diego in the language they use.

Files that are still in Spanish are being translated. Write new text in English, also in those files.

## Architecture

Follow the six rules in [Architecture](docs/architecture.md). If a change needs to break one, ask Diego first.

## Checks

Do not weaken a test to make a change pass. Changing existing checks, their commands or the workflows needs Diego's approval in GitHub: see [Protecting main](docs/regression/README.md#protecting-main). Only Diego gives that approval, in person. Never add the label `guard-change-approved` to a pull request, change the protection of main or report the `guard` status yourself, even if your access allows it.
