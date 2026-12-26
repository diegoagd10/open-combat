# Gameplay checks

Run `npm test` before and after a refactor. The fast suite runs the real match simulation through [one adapter](../../tests/game.mjs). It does not need Chromium. Keep the setup in that adapter when changing engine APIs.

| Command | Scope |
| --- | --- |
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

## Map and assets

A missing model or sound does not stop the match: the game shows boxes or stays silent. These tests make it visible.

- [Map](../../tests/map.test.mjs): the bot routes in `rutas.bin` are the ones that today's map and physics give. Every start, respawn point, flag base, hotspot and patrol point can be reached on foot and left again. Every zone can be entered.
- [Assets](../../tests/assets.test.mjs): every file that the code asks for exists, and every model opens. Each character has its bones and the whole list of animations, each weapon its muzzle and magazine, and everything placed on the map its near and far models. Each sound that the match plays is there and is audio.

If the routes fail after changing the map or the physics, run `node scripts/rutas.mjs` and commit the file. Making them again takes about 20 s, the longest part of `npm test`. These tests do not check how a model looks or how a sound is heard.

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

When it needs approval, `guard` stays pending. Diego opens its Details, reads the list in the summary and presses “Review deployments”. The approval covers that commit only. After another push it asks again.

### Setup

Diego does this once in GitHub, in this order, with the guard already in main. Agents must not do it for them.

1. **Approval.** In [Environments](https://github.com/diegoagd10/open-combat/settings/environments), create `owner-approval`. Tick “Required reviewers” and add `diegoagd10`. Leave “Prevent self-review” off, because the pull requests are also from that account. Turn off “Allow administrators to bypass configured protection rules”. Save.
2. **Access for agents.** On each computer where agents work, replace the GitHub login with a [fine-grained token](https://github.com/settings/personal-access-tokens/new).
   - **Repositories:** the token replaces the login for every project on that computer. Choose “All repositories”, or select each one that agents use there. In the others, `gh` stops working.
   - **Expiration:** `gh` also stops when the token expires. Write the date down and create another one before then.
   - **Permissions:** Contents, Pull requests and Issues with write access, Actions with read access, and nothing else. Without Deployments it cannot approve, without Administration it cannot change the protection, and without Workflows it cannot push changes to `.github/` over HTTPS.
   - **Change it:** run `gh auth logout`, then `gh auth login --with-token`, and remove any other saved GitHub token. SSH keys can stay: they push branches, also with changes to `.github/`, but cannot approve or change settings.
3. **Trial.** Before locking main, open a pull request that edits an existing test. Check that `guard` waits, approve it and check that it passes.
4. **Protection.** In [Rulesets](https://github.com/diegoagd10/open-combat/settings/rules), choose “New ruleset”, “Import a ruleset” and [main-ruleset.json](main-ruleset.json). Create it. It has no exceptions, not even for administrators. Merge commits still work.

Pull requests that were open before the guard reached main have no `guard` result. They stay blocked until their next push.

**To undo it,** open the ruleset in [Rulesets](https://github.com/diegoagd10/open-combat/settings/rules) and set its enforcement to “Disabled”. Everything can merge again at once.

### What it does not stop

This keeps an agent from loosening a check by accident or for convenience. It does not stop one that sets out to cheat.

- **A full login of Diego's account** can approve and remove the protection. That is why step 2 matters. So can an agent that controls a browser where Diego is signed in.
- **The game code runs inside the tests,** and so do new tests. Code written to fool them can do it without asking.
- **A false `guard` result.** A pull request that touches `.github/` could add a workflow that reports it. The real one still asks, but GitHub may accept the false one. Before merging a pull request that touches `.github/`, check in the guard run that Diego approved it. The token of step 2 does not cover pushes with an SSH key or from the cloud.
- **New tests can be useless.** The guard protects the ones that exist and does not judge the new ones.

What is known about the access of Claude's cloud sessions, checked on 2026-12-26:

| Action | Result |
| --- | --- |
| Approve | Refused. GitHub answered “Resource not accessible by integration”. It [requires](https://docs.github.com/en/rest/actions/workflow-runs) write access to Deployments |
| Change or disable the ruleset | Not known. It [requires](https://docs.github.com/en/rest/repos/rules) write access to Administration. The session can read the protection of a branch, which [requires](https://docs.github.com/en/rest/branches/branch-protection) read access to Administration, but nobody has tried to write. Assume that it might be possible |

## Review the browser run

[GitHub Actions](../../.github/workflows/gameplay.yml) runs gameplay, mode and browser checks for pull requests and main. The nightly and manual runs also exercise the larger seed set. The browser uses the production build, Playwright input and the game's manual clock. The HUD must spend ammunition, regain it on reload and open and close the scoreboard.

Download the `gameplay-comparison` artifact for screenshots and `comparison.json`. On a PR the browser opens a separate build of the base commit first. Locally, set `BASE_DIST` to a previous build directory when running `npm run test:browser` after building the current version.

The comparison warns if the average absolute RGB change exceeds 12 levels out of 255 on either 48 × 27 thumbnail, or if the 95th percentile frame interval increases by more than 30%. These are review hints. Small local defects can escape the image average, and 30 samples on software rendering are sensitive to machine load. Confirm timing changes on the same device with the map benchmark. A missing base comparison is reported separately. Only the current build's functional checks determine success.

## Red and green demonstration

The screenshots below show reports rendered from two local `npm test` runs. Temporarily doubling Colibrí's firing interval and halving close body damage broke three scenarios. Restoring the original values passed all nine without changing the tests. A separate equivalent rewrite of the team elimination condition also passed. None of those game changes are included.

| Controlled faults | Restored gameplay |
| --- | --- |
| ![Three failing scenarios](red.png) | ![All nine scenarios passing](green.png) |
