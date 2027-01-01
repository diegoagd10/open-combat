# Gameplay checks

Run `npm run check` before finishing a change. It runs `tsc --noEmit` and `npm test`. The fast suite runs the real match simulation through [one adapter](../../tests/game.mjs). It does not need Chromium. Keep the setup in that adapter when changing engine APIs. A normal `npm test` or `npm run test:browser` prints failures and a short summary.

| Command | Scope |
| --- | --- |
| `npm run check` | `tsc --noEmit` and `npm test` |
| `npm test` | Every `tests/*.test.mjs`: countdown, ammo, reload, cover, damage, respawn, victory, three seeded matches, 150 random action sequences, the map, the models and sounds, and the guard |
| `npm run test:browser` | The browser run below and every `tests/browser/*.test.mjs`, after `npm run build` |
| `npm run test:modes` | Rules of Capture the flag and Hotspot, and five bot matches of each |
| `npm run test:all` | Fast suite, both modes, production build, browser gameplay, menus and return from a match |
| `npm run test:stress` | 102 bot matches with repeatable seeds, and 2,000 action sequences that change every day |
| `npm run test:diagnostics` | Optional geometry, dodge, grenade, camera, movement and browser checks tied to engine details |
| `npm run test:match` | Existing detailed match checks in Chromium alone |
| `npm run benchmark` | Existing map benchmark after a production build |

Set `CHROMIUM` to your browser executable if it is outside `/usr/bin/chromium`. Use Node 24 to match CI.

## What a refactor can change

The [range scenarios](../../tests/gameplay.test.mjs) control the distance, cover and inputs. A one-second burst has a known cost. Shots may fall on different simulation steps. A single nearby body hit should leave 80 HP. A wall should protect the target. Review those expectations when intentionally rebalancing combat.

The [replays](../../tests/replays.test.mjs) vary starting side, loadout, difficulty, team size and lives. Either team can win. A draw requires both teams to be out. The suite checks health and position validity, counts lost lives against takedowns, and gives each match up to 15 simulated minutes to finish. It does not store routes, event order or exact frame numbers. To rerun a failed stress case, filter by the seed printed in its name. For example:

```sh
MATCHES=102 node --test-name-pattern='seed 11050' tests/replays.test.mjs
```

The [Capture the flag](../../scripts/check-bandera.mjs) and [Hotspot](../../scripts/check-punto.mjs) checks keep the numbers of their rules in `AGREED`, apart from the game's data. Shortening the two minutes, the time limit or a respawn breaks them. When a rule changes on purpose, change it there and in the [game design](../juego.md) too.

Add a gameplay scenario when fixing a bug. Reproduce the player's actions, check the visible outcome, and run the unchanged scenario after the fix. Keep algorithm-specific comparisons in diagnostics.

## Random action sequences

The [sequences](../../tests/sequences.mjs) press random keys for every player in the real match, in the three modes: shoot, aim, reload, switch, jump, hop, crouch, sprint, throw the Piñata and pause. They also move players next to a rival, a flag or the zone, so that something happens, and burst Piñatas beside players who have just returned. After every step they compare the match with the agreed rules. For example:

- A round is one shot, and only a full reload returns them.
- The dead do not shoot, throw or take damage. One death costs one life and returns once, after the agreed wait.
- A Piñata bursts once, 3 s after the throw.
- Nothing hurts a protected player, and the first shot or throw ends the protection.
- Only one flag is in play, and its two minutes start over when it gets home. A contested zone scores for nobody.
- A finished match keeps its result.

Each sequence comes from a seed, so it repeats exactly. When one breaks a rule or crashes the game, the test names the seed, shortens the sequence and prints a command that plays it again:

```sh
SEQUENCE='{"setup":…,"actions":[…]}' node tests/sequences.test.mjs
```

Pull requests always play the same 150. The nightly run plays 2,000 new ones and prints its first seed. To repeat them, use `SEQUENCES=2000 SEED=…`. The numbers of the rules are in `AGREED`, apart from the game's data. The players are moved without walking, and the bots do not think: the [replays](../../tests/replays.test.mjs) cover that. The real pause has its own [browser test](../../tests/browser/pause.test.mjs).

## Bullets and cover

[Shots](../../tests/shots.test.mjs) shoots from 6,000 places of the map, with the camera of the game, and compares each bullet with the models as they are drawn. It limits the share of bullets that stop more than a metre short of the crosshair, that stop with nothing drawn within 15 cm, and that leave from somebody who cannot be hit from the target. It also compares the shape that stops the bullets of each vehicle with its model.

[Bullets and cover](../../tests/browser/shots.test.mjs) plays six cases in Chromium with the mouse: beside a truck, over a crate and fully hidden. Both turn the spread off, so that each bullet has one place to go.

[Aim](../../tests/browser/aim.test.mjs) sweeps the mouse to the side and up, clicks between two frames and goes on sweeping. The shot has to go where the mouse pointed at the click, at 30, 60 and 144 frames per second. A click with the mouse still has to keep the aim of the last frame.

## Collisions

[Collisions](../../tests/collisions.test.mjs) runs and jumps from 4,000 places of the map. After every step it checks that nobody is thrown to another place, ends inside a wall or a ceiling, crosses a wall or falls out of the map. A small course checks the agreed measurements: the 45 cm step, the height of a jump, the narrowest door and the beam that only a crouched body goes under. It also compares shots with a search over every box, and rolls Piñatas against the walls. It computes the overlaps by itself, apart from the game's code. `SEED=…` tries other places.

## The six characters

[Characters](../../tests/browser/characters.test.mjs) plays the real match in Chromium as each of the six, with the keyboard and the mouse. All of them go through the same script and the same numbers: speed, rounds, reload, switch, Piñata, damage, respawn and protection. It also looks at what is drawn:

- Each one has its own height and stands on the ground.
- A shot at the middle of the drawn head counts as the head while standing, aiming, crouched, jogging and sprinting.
- The weapon stays in the hand, and the hands move to reload, switch and throw.
- Each one complains with its own voice.

It moves the clock by hand and puts the players in their places, so every run is the same. It does not say if an animation looks natural or if a sound is pleasant. Add new characters to its list.

`tests/roster.test.mjs` fails if a character of the game is missing from that test. `tests/browser/weapon.test.mjs` checks that each character holds each weapon with both hands and points it where it looks. `tests/browser/head.test.mjs` checks that each head is hit in the same place with and without a drawing, that it is on the drawn one, within 3 cm looking ahead, and that a shot at the head on the screen counts, also when the rival moves. If it fails after changing a character or an animation, run `npm run build` and `node scripts/heads.mjs`, and commit `heads.json`.

[Arms](../../tests/arms.test.mjs) runs without a browser. It plays the six weapon switches of each character and measures the drawn forearm between the elbow and the wrist. It has to keep at least 88% of its thickness in every frame: less means that the skin follows the wrong bone and wrings like a cloth. It also measures how long each forearm is turned more than 100 degrees on itself against the upper arm. A limit of 0.07 s lets it pass through that position, but not stay there. Luz has her own limit because her sleeve ends at the elbow and hides it.

If a new character fails the first check, run `node art/modelos/fuentes/personajes/brazos.mjs <name>`. If new animations fail the second one, run `node art/modelos/fuentes/personajes/giros.mjs <name>`. Then run `node scripts/aligerar.mjs <name>`.

## The flag on the back

[Flag](../../tests/browser/flag.test.mjs) takes the rival flag as each of the six characters and looks at how it is drawn while standing, aiming, crouched, jogging in the four directions, sprinting, hopping, reloading and switching weapon. The pole stays within 8 cm of the body and does not slide over it. It does not go through the weapon on the back, and the flag never covers the crosshair. Between them, the characters put the three weapons on the back.

## Architecture

[Architecture](../../tests/architecture.test.mjs) and [Drawing](../../tests/browser/drawing.test.mjs) check the [rules of the code](../architecture.md): what each file may know about the others, and that drawing never changes the match. [What checks them](../architecture.md#what-checks-them) lists the test of each rule.

## Map and assets

Many missing files do not stop the match: a building turns into gray blocks, and a sound is silent. These tests make it visible.

- [Map](../../tests/map.test.mjs): the bot routes in `routes.bin` are the ones that today's map and physics give. Every start, respawn point, flag base, hotspot and patrol point can be reached on foot and left again. Every zone can be entered.
- [Assets](../../tests/assets.test.mjs): every file that the code asks for exists, and every model opens. Each character has its bones and the whole list of animations, each weapon its muzzle and magazine, and everything placed on the map its near and far models. Each sound that the match plays is there and is audio.
- [Windows](../../tests/windows.test.mjs): a player jumps out of each of the 83 upper windows, jogging and sprinting, and lands unhurt. The near and far models leave the same hole. No wall stands within 1.2 m of a window, on the map or inside the models, and no model has a hole where the map has wall. The agreed number and size are in `AGREED`.
- [Jump out of a window](../../tests/browser/windows.test.mjs): the same with the real keys in Chromium, at one window of the Hotel.

If the routes fail after changing the map or the physics, run `node scripts/generate-routes.mjs` and commit the file. Making them again takes about 20 s, the longest part of `npm test`. These tests do not check how a model looks or how a sound is heard.

## Protecting main

Nothing merges into main until `rules`, `browser` and `guard` pass. The [guard](../../.github/workflows/guard.yml) runs its copy in main, so a pull request cannot change the rules that judge it. It reads the pull request as text and never runs it.

| Change | Needs Diego's approval |
| --- | --- |
| Game code, models, sounds and documents | No |
| A new test file | No |
| Existing code in `tests/`, in the guard or in the four `scripts/check-*.mjs` that GitHub runs: `bandera`, `punto`, `menu` and `return` | Yes |
| Removing any other `scripts/check-*.mjs`. Editing them is free, because GitHub does not run them | Yes |
| The `test` and `build` commands and the npm hooks in `package.json`, `.npmrc`, `tsconfig.json`, `vite.config.ts`, `.github/` and the ruleset | Yes |

Comments and formatting do not count. It cannot tell a stricter expectation from a looser one: both ask. A changed number in the game's data does not ask, but the tests that know the agreed value fail.

**Put each new scenario in its own file.** It then needs no approval and no list to edit: `npm test` runs every `tests/*.test.mjs` in its own process, and `npm run test:browser` every `tests/browser/*.test.mjs`. The [New match test](../../tests/browser/new-match.test.mjs) is an example with the browser.

To see the result before pushing, commit and run `node scripts/guard.mjs origin/main HEAD`.

When it needs approval, `guard` is red and its Details list the changes. To approve, Diego adds the label `guard-change-approved` to the pull request, and `guard` turns green within about a minute. Only their label counts, not one that a GitHub App adds with their account. The approval covers that commit only: after another push the guard takes the label off and asks again. Taking the label off withdraws the approval.

### Setup

Diego does this once in GitHub, with the guard already in main. Agents must not do it for them.

1. **Trial.** Before locking main, open a pull request that edits an existing test. Check that `guard` is red, add the label and check that it turns green. Nobody has tried it from the GitHub phone app: if the guard takes the label off, add it in a browser.
2. **Protection.** In [Rulesets](https://github.com/diegoagd10/open-combat/settings/rules), choose “New ruleset”, “Import a ruleset” and [main-ruleset.json](main-ruleset.json). Create it. It has no exceptions, not even for administrators. Merge commits still work.

Pull requests that were open before the guard reached main have no `guard` result. They stay blocked until their next push.

**To undo it,** open the ruleset in [Rulesets](https://github.com/diegoagd10/open-combat/settings/rules) and set its enforcement to “Disabled”. Everything can merge again at once.

### What it does not stop

This keeps an agent from loosening a check by accident or for convenience. It does not stop one that sets out to cheat.

- **An agent on Diego's computer can add the label.** `gh` is logged in there as Diego, and GitHub cannot tell them apart. The rule in [AGENTS.md](../../AGENTS.md) forbids it, and the pull request shows when the label was added. That login can also remove the ruleset. So can an agent that controls a browser where Diego is signed in.
  - Optional: replace that login with a [fine-grained token](https://github.com/settings/personal-access-tokens/new) without Administration access, and it can no longer change the ruleset. It can still add the label, because opening pull requests needs the same access as labels. The token replaces the login for every project on that computer, so include each repository that agents use there. It also expires: `gh` stops until there is a new one.
- **The game code runs inside the tests,** and so do new tests. Code written to fool them can do it without asking.
- **A false `guard` result.** A pull request that touches `.github/` could add a workflow that reports it. The real one still asks, but GitHub may accept the false one. Before merging a pull request that touches `.github/`, check that Diego added the label.
- **New tests can be useless.** The guard protects the ones that exist and does not judge the new ones.

Claude's cloud sessions act through the Claude GitHub App. Checked on 2026-12-26:

| Action | Result |
| --- | --- |
| Approve | Does not count. GitHub recorded the app in all three ways that a session can add a label over REST, also when it shows Diego's name. GraphQL is not available there |
| Change or disable the ruleset | Not allowed. The app has only read access to Administration, and changing it [requires](https://docs.github.com/en/rest/repos/rules) write access |

## Review the browser run

[GitHub Actions](../../.github/workflows/gameplay.yml) runs gameplay, mode and browser checks for pull requests and main. The nightly and manual runs also exercise the larger seed set. The browser uses the production build, Playwright input and the game's manual clock. The HUD must spend ammunition, regain it on reload and open and close the scoreboard.

Download the `gameplay-comparison` artifact for screenshots and `comparison.json`. On a PR the browser opens a separate build of the base commit first. Locally, set `BASE_DIST` to a previous build directory when running `npm run test:browser` after building the current version.

The comparison warns if the average absolute RGB change exceeds 12 levels out of 255 on either 48 × 27 thumbnail, or if the 95th percentile frame interval increases by more than 30%. These are review hints. Small local defects can escape the image average, and 30 samples on software rendering are sensitive to machine load. Confirm timing changes on the same device with the map benchmark. A missing base comparison is reported separately. Only the current build's functional checks determine success.

## Red and green demonstration

The screenshots below show reports rendered from two local `npm test` runs. Temporarily doubling Colibrí's firing interval and halving close body damage broke three scenarios. Restoring the original values passed all nine without changing the tests. A separate equivalent rewrite of the team elimination condition also passed. None of those game changes are included.

| Controlled faults | Restored gameplay |
| --- | --- |
| ![Three failing scenarios](red.png) | ![All nine scenarios passing](green.png) |
