# Gameplay checks

Run `npm test` before and after a refactor. The fast suite runs the real match simulation through [one adapter](../../tests/game.mjs). It does not need Chromium. Keep the setup in that adapter when changing engine APIs.

| Command | Scope |
| --- | --- |
| `npm test` | Countdown, ammo, reload, cover, damage, respawn, victory and three seeded matches |
| `npm run test:modes` | Rules of Capture the flag and Hotspot, and five bot matches of each |
| `npm run test:all` | Fast suite, both modes, production build, browser gameplay, menus and return from a match |
| `npm run test:stress` | 102 bot matches with repeatable seeds |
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

## Protecting main

Nothing merges into main until `rules`, `browser` and `guard` pass. The [guard](../../.github/workflows/guard.yml) runs its copy in main, so a pull request cannot change the rules that judge it. It reads the pull request as text and never runs it.

| Change | Needs Diego's approval |
| --- | --- |
| Game code, models, sounds and documents | No |
| A new test file, a new `test(...)` or import in an existing one, or another step at the end of a command | No |
| Changing or removing existing code in `tests/` or `scripts/check-*.mjs`, including the adapter | Yes |
| The `test` and `build` commands in `package.json`, `tsconfig.json`, `.github/`, the guard or the ruleset | Yes |

It compares code, so comments and formatting do not count. It cannot tell a stricter expectation from a looser one: both ask. A changed number in the game's data does not ask, but the tests that know the agreed value fail.

To see the result before pushing, commit and run `node scripts/guard.mjs origin/main HEAD`.

When it needs approval, `guard` stays pending. Diego opens its Details, reads the list in the summary and presses “Review deployments”. The approval covers that commit only. After another push it asks again.

### Setup

Diego does this once in GitHub, in this order. Agents must not do it for them.

1. **Approval.** In [Environments](https://github.com/diegoagd10/open-combat/settings/environments), create `owner-approval`. Tick “Required reviewers” and add `diegoagd10`. Leave “Prevent self-review” off, because the pull requests are also from that account. Turn off “Allow administrators to bypass configured protection rules”. Save.
2. **Access for agents.** On each computer where agents work, replace the GitHub login with a [fine-grained token](https://github.com/settings/personal-access-tokens/new). Give it Contents, Pull requests and Issues with write access, Actions with read access, and nothing else. Without Deployments it cannot approve, and without Administration it cannot change the protection. Run `gh auth logout`, then `gh auth login --with-token`, and remove any other saved GitHub token.
3. **Protection.** In [Rulesets](https://github.com/diegoagd10/open-combat/settings/rules), choose “New ruleset”, “Import a ruleset” and [main-ruleset.json](main-ruleset.json). Create it. It has no exceptions, not even for administrators. Merge commits still work.

### What it does not stop

- An agent with a full token of Diego's account can approve or remove the protection. That is why step 2 matters. So can an agent that controls a browser where Diego is signed in.
- A pull request could add a workflow that reports a false `guard`. The real one still asks for approval, because `.github/` is protected, but GitHub may accept the false one. Do not merge a pull request that touches `.github/` without checking that Diego approved it in the guard run.
- A new test can be useless. The guard protects the tests that exist, and does not judge the new ones.

## Review the browser run

[GitHub Actions](../../.github/workflows/gameplay.yml) runs gameplay, mode and browser checks for pull requests and main. The nightly and manual runs also exercise the larger seed set. The browser uses the production build, Playwright input and the game's manual clock. The HUD must spend ammunition, regain it on reload and open and close the scoreboard.

Download the `gameplay-comparison` artifact for screenshots and `comparison.json`. On a PR the browser opens a separate build of the base commit first. Locally, set `BASE_DIST` to a previous build directory when running `npm run test:browser` after building the current version.

The comparison warns if the average absolute RGB change exceeds 12 levels out of 255 on either 48 × 27 thumbnail, or if the 95th percentile frame interval increases by more than 30%. These are review hints. Small local defects can escape the image average, and 30 samples on software rendering are sensitive to machine load. Confirm timing changes on the same device with the map benchmark. A missing base comparison is reported separately. Only the current build's functional checks determine success.

## Red and green demonstration

The screenshots below show reports rendered from two local `npm test` runs. Temporarily doubling Colibrí's firing interval and halving close body damage broke three scenarios. Restoring the original values passed all nine without changing the tests. A separate equivalent rewrite of the team elimination condition also passed. None of those game changes are included.

| Controlled faults | Restored gameplay |
| --- | --- |
| ![Three failing scenarios](red.png) | ![All nine scenarios passing](green.png) |
