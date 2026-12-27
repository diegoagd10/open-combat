# Game design

This document describes how the first version is played and the order in which it is built. The progress of the models is in the [delivery plan](plan.md).

- **Decided** is what Diego has already approved or asked for.
- **Proposal** is a recommendation with initial values. It can change before it is built or when it is tested.

Everything that does not say “decided” is a proposal.

## What is decided

- Team versus team combat in the Zócalo, with bots: El Patrón's narcos against Luz's good guys. Multiplayer is left for later.
- Before playing you choose 1 vs 1, 2 vs 2, 4 vs 4 or 8 vs 8. It is you and bots against bots, and it starts at 4 vs 4.
- There are three modes: Team combat, [Capture the flag](#capture-the-flag) and [Hotspot](#hotspot). Diego played the last two as prototypes and approved them on 2026-12-26.
- In Team combat you also choose from one to five lives for everyone. It starts at two. The surviving team wins.
- When you die you watch your teammates, and then respawn: after 30 s in Team combat, 12 s in Capture the flag and 8 s in Hotspot.
- Health recovers on its own after 30 s without taking damage.
- Team combat has no time limit. The match ends when one team is eliminated.
- Your teammates' bullets do not hurt you.
- The teams are told apart by their characters: the narcos are El Patrón, El Compa and El Comandante, and the good guys are Luz, Capitán MMGA and Cuervo.
- For now there are no pickups or medkits.
- The magazine runs empty and you have to reload, but reserve ammo never runs out.
- When you are shot, a red ring appears at the edge of the screen.
- Third person.
- Jumping, and hopping sideways with A or D and Space: 3 m, as many times as you like, also while aiming. There is no roll.
- From the roofs of three trucks you can jump to an upper floor or a bridge. It stays that way.
- Out of any of the 83 upper windows, jogging or sprinting. Each one measures 2.40 × 2.20 m, with the sill at 0.90 m so that it still gives cover. No wall may cross a window.
- The only grenade is the [Piñata](#piñata), for you and for the bots.
- All six characters can use any weapon, and carry one in hand and another holstered.
- Damage, fire rate, ammo and recoil of the [Jaguar](planos/index.html#modelo-jaguar) and the [Garza](planos/index.html#modelo-garza). Those of the [Colibrí](planos/index.html#mecanicas) are initial values. All three are tuned by playing.

## Match

The story is already in the document: after the blackout, Luz's faction, The Grid, and El Patrón's, The Serpent, fight over the city center's power.

This table is for Team combat. The other two modes change only what their sections say.

| Rule | Value |
|---|---|
| Teams | The Grid, with Luz, Capitán MMGA and Cuervo, against The Serpent, with El Patrón, El Compa and El Comandante. You choose yours, and the bots of each team take turns with the three. **Decided** |
| Players | 1 vs 1, 2 vs 2, 4 vs 4 or 8 vs 8, always with you on one team and bots in the other places. It starts at 4 vs 4. **Decided** |
| Lives | From 1 to 5 per person, the same for everyone. It starts at 2. **Decided** |
| Victory | The surviving team wins: the other one has nobody standing and no lives left to use. **Decided** |
| Wait to respawn | 30 s. **Decided.** The proposal is to count them from the moment you go down |
| If a whole team goes down while someone is waiting | The match goes on. Whoever has another life respawns when their countdown ends. The team only loses when nobody is standing or able to respawn |
| Protection on respawning | **Decided.** 2 s, the length of `Aparecer`, or until your first shot or throw |
| Time limit | None. **Decided** |
| The last two go down at the same time | Draw |
| Friendly fire | Does no damage. **Decided** |

- **How it starts:** in “New match” you choose the mode, the players, the lives in Team combat, a team, one of its three characters, two of the three weapons and a difficulty. Free roam is kept as a separate option.
- **Starting points:** each team has its own, about 120 m from the other's, at these [coordinates](#start-and-respawn-points).
- **Respawning:** a point more than 30 m from any rival and out of their sight is used, preferably near a teammate. If none qualifies, the one farthest from the rivals. All 16 are in the [list](#start-and-respawn-points).
- **So Team combat does not stall:** the bots always [go looking](#bots) for the other team. Also, when a team has only one person left and no lives to use, the screen shows which zone they are in every 15 s.
- **At the end:** who won, and everyone's takedowns and lives, flags or time in the zone, with “Play again” and “Back to menu”.

### Capture the flag

Take the rival flag to your base and hold it there for two minutes. The rules are **decided**; the numbers are in `CAPTURE`, in `src/partida/datos.ts`.

| Rule | Value |
|---|---|
| Taking it | By touching it at the rival base. It is planted beside your own flag on arrival |
| Your flag is away | Your team can only recover it. The rival flag stays locked until yours is back, so only one flag is in play |
| Recovering it | Touch it and carry it home. It counts on arrival |
| The two minutes | They stop while the owners carry the flag, go on if it is planted again and start over once it gets home |
| The carrier goes down | The flag stays on the ground. Either team can pick it up, and it goes back by itself after 30 s |
| Carrying | The flag goes on your back, in a holder that moves with the body, so both hands stay free. You can shoot, and you sprint at 7 m/s instead of 7.5 |
| Lives and respawn | No limit. You respawn after 12 s, near your base |
| Time limit | 10 minutes. The team with the longest hold wins, and it is a draw if they are equal |

The bases are at `95, 42` and `95, 161`, and the teams switch sides every match.

### Hotspot

Hold the zone to score. The first team with two minutes wins. The numbers are in `HOTSPOT` and the zones in `HOTSPOTS`, in `src/partida/datos.ts`.

| Rule | Value |
|---|---|
| Scoring | One second for each second your team is alone in the zone. With rivals inside, nobody scores |
| The zone | A circle with a 6 m radius. It moves every minute, and the next one shows 10 s before |
| Order | Flagpole `82, 98` · Palacio `158, 100` · Ofrenda `119, 102` · West street `46, 98` · Portales `20, 97` |
| Lives and respawn | No limit. You respawn after 8 s, at a point chosen for each zone and side |
| Time limit | 10 minutes. The team with more time wins, and it is a draw if they are equal |

### Start and respawn points

They are map coordinates in meters, `x, z`. Each point was checked to have space around it and to be reachable on foot from South Avenue.

| Use | Points |
|---|---|
| The Grid's start, in the forecourt | 96, 44 · 92, 44 · 99, 44 · 104, 44. In 8 vs 8, also 92, 40 · 96, 40 · 100, 40 · 104, 40 |
| The Serpent's start, on South Avenue | 95, 163 · 92, 164 · 98, 163 · 101, 163. In 8 vs 8, also 93.5, 159 · 96.5, 159 · 99.5, 159 · 102.5, 159 |
| Respawn, north | 44, 18 · 60, 42 · 128, 42 · 144, 20 · 167, 16 |
| Respawn, west | 42, 65 · 33, 88 · 44, 108 · 44, 154 |
| Respawn, south | 71, 135 · 120, 135 · 139, 150 |
| Respawn, east | 142, 65 · 142, 110 · 171, 63 · 171, 137 |

The teams switch sides every match. The points are checked again when the models are placed in the map.

### While you wait

1. You go down and the camera stays with you until `Morir` ends, 2.9 s.
2. It moves behind a teammate who is standing. Left or right click switches to another one. You see their name and health, but you do not control them.
3. A countdown shows how long is left until you respawn and how many lives you have left.
4. If no teammates are standing, the camera stays where you went down and shows who respawns first.
5. With no lives left, you keep watching your teammates until the end. You can also leave for the menu.

### Red ring

A red glow surrounds the edge of the screen without covering the center. **Decided**, as seen in the [demo](#how-it-is-made-effects-and-screen).

- It appears in 0.1 s with each shot received and fades out in 0.8 s.
- It is brighter on the side the shot came from, and according to the damage.
- Below 30 health it stays on, faintly.
- If the player asked for reduced motion, it does not pulse: it only appears and fades out.

## Character

### Health and damage

| Rule | Value |
|---|---|
| Health | 100 |
| Recovery | Starts after 30 s without damage. **Decided.** The proposal is 25 per second |
| Head | Uses each weapon's value |
| Body | Everything else, including arms and legs |
| Between two distances in the table | Damage decreases evenly |
| Falls | Do no damage |

`RecibirDano` lasts 1.7 s and cannot repeat with every bullet. The game uses only its beginning, on the torso, once per second at most, and it never takes away control. In `Morir` the weapon drops, and the body stays until that person respawns or 10 s pass.

### Hit zones

Today the character is a single cylinder 0.35 m in radius and 1.8 m tall. That one stays, for colliding with walls. Two zones that follow the posture are added for shots, so they also go down when crouching and lean when dodging.

| Zone | Standing | Crouched |
|---|---|---|
| Head | Sphere 0.14 m in radius, where the posture, the step and the weapon put it, with or without a drawing | The same |
| Body | Capsule 0.28 m in radius, from the feet to the neck | The same, shorter: it ends lower, at the neck |

The sizes are adjusted to Luz, at 1.73 m, and El Patrón, at 1.80 m like the other four. All must offer nearly the same target, so that choosing a team or a character gives no advantage.

The rules place the head and the neck, and do not look at the drawing. `src/partida/heads.json` says where they are in each posture, measured on each character by `scripts/heads.mjs`. The player's shot is checked against what the last frame showed, because that is what they aimed at.

### Movement

The speeds are those of the animations, also in free roam.

| Action | Speed |
|---|---|
| Moving forward | 4.3 m/s |
| Sprinting, forward only | 7.5 m/s |
| Aiming and moving forward | 1.7 m/s |
| Aiming and moving sideways or backward | 1.2 m/s |
| Crouching and moving forward | 1 m/s |
| Reloading or switching weapons | 1.7 m/s, or 1 m/s crouched |

- When not aiming, the body turns toward where it is walking. When aiming or firing, it turns toward where the camera is looking.
- Firing without aiming uses the aiming speeds, because there are no animations for jogging sideways or backward. If it feels slow, they have to be made.
- You cannot fire while sprinting, hopping or switching weapons.
- If you press R while sprinting, you slow to a jog (4.3 m/s), reload, and sprint again if Shift is still held. Pressing Shift again cancels the reload if the magazine has not connected yet.
- If you run into a wall almost head-on, you stop in front of it and keep facing it. At an angle you run along it. Next to a corner or a door you still slide through.
- The hop leaves the ground at once and keeps the speed you had. With W held too, Space is a normal jump.
- A gap where you do not fit is a wall, also in the air. You stop in front of it and nothing throws you out.
- When crouched, the head goes down 0.35 m. You cannot stand up if there is a ceiling above.

### Torso and legs

- **They are blended by parts.** The legs and hips use the walking, jogging or crouching animation. From the torso up, aiming, firing, reloading or switching weapons is used. The change takes 0.15 s.
- **When crouched** you can aim, fire and reload with the same blend. The hands must be checked so they do not separate from the weapon.
- **When jumping** you can fire. When dodging, sprinting or falling, the whole body uses its own animation.
- **Aiming up and down:** the torso tilts in code up to 50° upward and 40° downward, spread over the three spine bones. The weapon and the hands follow the same rotation. This is needed because fights happen between the plaza and the second floors.
- If the rival is above or below that limit, the bullet goes where the camera points and the torso stays at its limit.

### Firing

- The bullet arrives instantly. First, the point under the center of the screen is found. Then the shot is traced from the barrel to that point.
- If cover blocks the barrel, the shot leaves from the eyes, the side of the head or the shoulder, whichever has a clear line. **Decided.** All of them can be hit, so nobody shoots from complete hiding. If none has a clear line, the shot hits the cover and the sight warns you.
- Dodging works because the bots predict where you are going, but notice changes of direction late. If you jog in a straight line they can hit you. If you dodge, they keep aiming where you were going until they react.
- Bullets do not go through walls, vehicles or stalls.
- In vehicles, bullets hit a shape close to the drawn one: they pass over a sloped hood and under the chassis. **Decided.** To walk and climb, the simpler boxes stay. After changing a vehicle model, run `node scripts/cover.mjs`.
- When switching weapons, the new one fires after 1.5 s.
- The reserve never runs out. **Decided.** If it did, the last ones standing could be left without bullets and the match would not end, because there are no pickups and no time limit.
- Each life starts with full magazines.

### Piñata

A piñata that bursts into confetti. Diego chose it among three prototypes. **Decided.** The key, the amount, the times and the damage are the prototype's, and are tuned by playing. They are in `PINATA`, `THROW` and `BLAST`, inside [`src/partida/datos.ts`](../src/partida/datos.ts).

| Rule | Value |
|---|---|
| Amount | 2 per life |
| Fuse | 3 s from the moment it leaves the hand |
| Damage | Takes down anyone within 1.5 m. From there it falls from 85 to 12 at 5.5 m, where it ends |
| Who it hurts | Rivals and whoever throws it. Not their teammates |
| Cover | A wall between the blast and the body protects |

- **Throwing:** hold G and the arm stays back while a dotted arc shows the path and where it lands. Release to throw. Right click cancels, and so does pausing or leaving the window. A quick tap throws as soon as the arm is back.
- It bounces on floors, walls and vehicles, and never goes through them.
- You cannot fire, reload or switch weapons while throwing.
- The hands do one thing at a time: reload, switch weapon or throw. Clicking with an empty weapon at the end of a switch ends the switch and starts the reload.
- **When it hits you,** the body reacts according to the side the blast came from, and the screen shakes. With reduced motion it does not shake.
- An own Piñata costs a life, but it is not a takedown for anyone.

### Camera

It stays close to the right shoulder, like Leon's in Resident Evil Requiem. **Requested by Diego.** The measurements are ours and are adjusted in `VIEW`, inside [`src/partida/datos.ts`](../src/partida/datos.ts).

| View | Distance | To the side of the shoulder | Field of view |
|---|---|---|---|
| Walking or standing still | 1.75 m | 0.5 m | 60° |
| Sprinting | 2.1 m | 0.5 m | 64° |
| Aiming with the Colibrí or the Jaguar | 1.15 m | 0.42 m | 45° |
| Aiming with the Garza | 4× telescopic sight | | 20° |
| Watching a teammate | 2.6 m | 0.5 m | 60° |

- It looks from 1.62 m high, and goes down 0.35 m when crouching.
- If there is a wall behind, it moves in immediately and then moves away little by little. If there is no space left, the character is hidden.
- With a wall right next to the right side, it moves to the left shoulder so that the back does not cover the sight. It returns to the right after 1 s with free space, so it does not jump at every column.

## Controls

| Action | Key | On the test map |
|---|---|---|
| Move | WASD, ZQSD or arrow keys | Same |
| Look | Mouse | Same |
| Fire | Left click | Not available |
| Aim | Right click, held | Not available |
| Reload | R | R goes back to the start |
| Switch weapons | Wheel, 1 or 2 | Wheel, 1 or 2 |
| Throw the Piñata | G: hold to aim, release to throw. Right click cancels | Not available |
| Sprint | Shift | Same |
| Crouch | Ctrl while held, or C, which toggles. Only C where Ctrl + W would close the game | Same |
| Jump | Space | Same |
| Hop to one side | A or D with Space | Same |
| Switch teammate while waiting | Left or right click | Not available |
| Scoreboard | Tab | Not available |
| Map | M | Aerial view without roofs |
| Pause | Esc | Same |

Ctrl + W closes the tab, so the game opens in full screen and locks the keyboard. Chrome, Edge and Opera allow it. The other browsers ask before closing, but Firefox closes anyway if W stays pressed. So there only C crouches, and the help does not mention Ctrl. On a Mac the shortcut is Cmd + W, so Ctrl still crouches. First person and the aerial view stay only in free roam, because the match is in third person and rivals would be visible from above. The match map shows your position and that of your teammates.

## Bots

The bots follow the same rules as you: health, speed, damage, ammo and reload time. They cannot see through walls either. Only the player stops at walls and reloads while jogging. The bots keep their 1 s wait between dodges.

| State | What it does | When it changes |
|---|---|---|
| Patrol | Goes to a zone of the map. Each bot on the team takes a different one | It sees or hears a rival |
| Search | Goes to the last place where it saw or heard them | It sees them, or 8 s pass |
| Attack | Aims, fires and moves sideways or dodges | It loses sight of them. Also if it drops below 40 health or empties the magazine, when it can take cover again |
| Take cover | Goes to the nearest cover and reloads | Its magazine is full, or 6 s pass. Then it goes back to searching, even if its health is low |
| Flee | Runs away from a Piñata that it sees less than 7 m away, after its reaction time plus 0.25 s | The Piñata bursts |

- **They never stay hidden.** Health takes 30 s to start recovering, so a wounded bot does not wait to heal. It only takes cover once every 20 s. In between, if it empties the magazine, it reloads while moving sideways.
- **They always look for a fight.** If a team goes 30 s without seeing or hearing a rival, its bots head to the zone where there is one. That way the match does not stall even without a time limit.
- **Aiming:** they track your speed and lead the shot. They notice a change of direction after their reaction time.
- **Seeing:** up to 60 m, within a 120° angle, if there is nothing in between.
- **Hearing:** shots up to 40 m, sprinting up to 15 m and a bursting Piñata up to 60 m. They go to where it burst, not to whoever threw it. They do not hear you when crouched.
- **Weapons:** from 4 vs 4 up, each team carries at least one Colibrí, one Jaguar and one Garza. Each bot looks for its weapon's distance: up to 8 m with the Jaguar, from 10 to 25 m with the Colibrí and more than 30 m with the Garza.
- **Piñata:** they throw it at a rival between 7 and 21 m away, above all when the rival has just taken cover. Each bot waits at least 11 s between throws.
- **Routes:** they are calculated with the map's collisions, including stairs, bridges and tunnel. They are saved in a file and generated again when the map changes.
- **Stuck:** if a bot does not advance in 2 s, it calculates another route. If 10 s pass, it moves to the nearest free point out of everyone's sight, without losing a life.

| Difficulty | Reaction | Aiming error | Attackers on you at once |
|---|---|---|---|
| Easy | 0.8 s | 5° | 1 |
| Normal | 0.5 s | 3° | 2 |
| Hard | 0.3 s | 1.5° | No limit |

## Screen

- **Center:** a crosshair that opens with the spread, a marker on a hit, a different one on a takedown, and a blocked shot warning.
- **Edge:** the [red ring](#red-ring) when you are shot.
- **Bottom left:** health and, in Team combat, the lives you have left.
- **Bottom right:** weapon, bullets in the magazine, with no reserve number, and the holstered weapon. A reload reminder below a quarter of the magazine. Next to them, the Piñatas left.
- **Around the center:** an arrow and the distance to a Piñata that can hurt you, less than 8 m away.
- **Top center:** in Team combat, everyone on each team with their lives. In the other modes, each team's clock, what it is doing, the time left and, in Hotspot, when the zone moves.
- **Objectives:** a marker with the distance to each flag or zone, also on the map. While your flag is away, the rival one says “Locked: recover yours first”, and a notice explains it when you get close.
- **Top right:** the last four takedowns.
- **Teams:** rivals are recognized by their character. Your teammates have their name above them. The Grid uses cyan and The Serpent magenta, as in the art.

It uses the style of the [menus](menus). Pausing stops the match.

## Sound

The [bank](planos/index.html#sonido) has the music, the ambience, the weapons, the characters, the impacts and the match alerts. The [audio guide](../art/audio/README.md) explains how to play each clip.

- The music changes to combat with a shot, or with a rival in sight less than 30 m away. It returns to exploration after 8 s of calm.
- Shots, footsteps and impacts sound from their location. Shots are heard up to 80 m away and footsteps up to 20 m.
- Options separates the volume into music and effects.

<a id="una-partida-de-inicio-a-fin"></a>

## A match from start to finish

This is the full course of a match. All of it is already in the game. How each part was made is explained after the table.

| Moment | Animations and sound | Effects and screen |
|---|---|---|
| Start | `Reposo`, a 4 s loop, the music “After the Blackout”, 9.8 s, and the start signal | **Screen:** both teams and a 3 s countdown |
| You are shot | The torso jolts in code, as explained in [How it turned out](#how-it-turned-out). Impact sound, grunts, and a heartbeat at low health | **Effect:** spark on the body. **Screen:** red ring |
| You hit a rival | Impact, hit and takedown sounds | **Screen:** hit and takedown markers |
| You throw a Piñata | `LanzarGranada`, 1.2 s, with the left hand. The throw, the bounces and the beep of the fuse | **Effect:** arc, landing ring and trail |
| A Piñata bursts near you | `ExplosionFrente` or `ExplosionEspalda`, 1.2 s. The explosion, the confetti and a ringing in the ears | **Effect:** flash, wave, sparks and confetti. **Screen:** shake and red ring |
| A Piñata takes you down | `MorirExplosion`, 1.8 s. The body is thrown | **Screen:** who took you down |
| You go down | `Morir`, 2.9 s, falling backward, and `CaerAdelante`, 2.4 s, for shots in the back. The Colibrí drops in both. Its sound, and the alert for your teammates | **Effect:** the Jaguar and the Garza drop too. **Screen:** who took you down |
| You wait and watch your team | Waiting music, 30 s, and a tick for the last 5 s | **Screen:** teammate camera, their name and health, and a 30 s countdown. **Sound:** muffled surroundings |
| You respawn | `Aparecer`, 2 s, from one knee on the ground to the guard stance, and the return sound | **Effect:** flash in the team color and a glow while the protection lasts |
| Last life | Alert sound | **Screen:** notice on respawning, and the life marked in red |
| One left on a team | Last life sound | **Screen:** notice and the last rival's zone |
| You win | `Victoria`, 3.2 s, different for each character, and its music | **Screen:** victory and results |
| You lose | `Derrota`, 3.2 s, different for each character, and its music | **Screen:** defeat and results |
| Draw | Defeat music | **Screen:** draw and results. The idle is used |

A draw only happens if the last two go down at the same time.

### Sound and music: already done

Astra made them, in [PR #21](https://github.com/diegoagd10/open-combat/pull/21). You can hear them in the [sound bank](planos/index.html#sonido), and the [audio guide](../art/audio/README.md#match-audio) says when each one plays. They already play in the game.

- The last life alert is also used when one person is left on a team.
- While you wait, the match sound is muffled with a filter in code.

<a id="cómo-se-hace-efectos-y-pantalla"></a>

### How it is made: effects and screen

Everything is done in code, with Three.js for what is in the map and HTML and CSS for the screen.

There is already a demo of the red ring, the hit and takedown markers, the muzzle flash and shot trail of each weapon, the sparks, the dust and the marks on stone, wood and metal. Diego approved how they look. **Decided.** It opens with `npm run dev` at `/efectos.html`, and the code is in `src/efectos`. The game uses that same code, but the demo page is not built with it.

| Piece | How |
|---|---|
| Red ring | A gradient over the edges, in CSS |
| Hit and takedown markers, notices and countdowns | HTML and CSS, in the menu's style |
| Lives, scoreboard, victory, defeat and results | HTML and CSS, in the menu's style |
| Teammate camera | The current camera, following another character |
| Muzzle flash and shot trail | Glowing shapes. Colibrí: turquoise, about 0.06 s. Jaguar: magenta, 0.1 s. Garza: amber, 0.12 s for the flash and 0.28 s for the trail |
| Sparks, dust and marks on stone, wood and metal | Particles and decals that are reused |
| Piñata: arc, trail, flash, wave and confetti | Glowing shapes, particles and one instanced mesh for all the confetti |
| Flash and glow on respawning | The character's material lights up in the team color |
| The weapon drops on going down | The weapon model, with the map's gravity |

<a id="cómo-se-hace-animaciones"></a>

### How it is made: animations

The animations are made in Blender, with freely licensed motion captures when they help. They use no credits. The eight match animations are already in the Luz and El Patrón files, and can be seen in [the document](planos/index.html#animaciones). Diego has already approved them.

| Animation, for Luz and El Patrón | How it was made |
|---|---|
| Idle with the weapon | Capture of a person standing, with breathing. The end joins the start |
| Hit from behind, from the left and from the right | Blender, in 0.4 s. Mostly the torso moves. It starts and ends in the aiming stance |
| Appearing on respawn | Capture of a person standing up. The game draws the flash |
| Forward fall | Capture of a person getting up, in reverse: falls to the knees and then face down. The weapon drops at 0.33 s |
| Throwing the Piñata, blast from the front and from behind | Blender, from the aiming stance |
| Thrown by a blast | Blender, over the fall in `Morir` |
| Victory and defeat | Blender, with the sway from the idle capture. Luz raises the weapon and her fist, and on losing lowers her head. El Patrón throws the weapon over his shoulder, beckons and brings his hand to his chest, and on losing kneels, leaning on the weapon |

They are made with the Colibrí. With the Jaguar or the Garza, the game keeps that weapon's stance in the arms during the idle and the hits. The respawn animation is only seen in full with the Colibrí.

Jogging sideways and backward will only be made if firing without aiming feels slow.

## Performance

Goal: 60 frames per second at 1080p in Medium quality, on a computer with a mid-range graphics card. On a laptop with integrated graphics, 30 in Low. The laptop still has to be measured.

| Limit | Value |
|---|---|
| Triangles per frame, with shadows | 1.5 million |
| Draw calls, not counting shadows | 300 |
| Download before you can play | 60 MB |
| Time for the bots | 2 ms per frame |

| Quality | Maximum scale | Shadows | Switch to the distant version |
|---|---|---|---|
| Low | 0.75 | No | 15 m |
| Medium | 1 | 2048 | 26 m |
| High | 2 | 4096 | 50 m |
| Ultra | 2 | 8192 | 90 m |

Ultra also adds wet floor reflections, contact shadows, glow, ground mist and finer stone. It is for computers with a good graphics card, so it does not follow the triangle limit: it draws the map a second time for the reflections. [What it has and what is missing](plan.md#8-ultra-quality).

To reach those limits, the game already does this:

- **Light characters.** `luz.glb` and `patron.glb` are about 21 and 20 MB. The match uses 2.9 and 2.5 MB copies, without the built-in weapon. The other four characters take El Patrón's animations from his copy, so theirs are about 1 MB each.
- **Distant versions** of characters, weapons, buildings and vehicles.
- **Instances** for repeated models, such as the 44 vehicles.
- **Few lights.** A moonlight with shadows and the five nearest lights, or twelve in Ultra, without shadows. The lamps and neon lights glow with their own material.
- **Progress bar** while the models and sounds load.

Measured at 1080p on an RTX 4060 Ti, in 44 seconds of a match between bots: about 320 frames per second in Medium and 280 in High. Walking 1,040 m through the finished map, where the frame rate includes the browser: 126 in High and 81 in Ultra, with no frame over 25 ms. A laptop with integrated graphics still has to be measured.

## Technical basis

- Movement and collisions still use the map code, in `src/physics.ts`. Rapier was considered at first, but what exists already climbs stairs, jumps and dodges.
- The game advances in fixed steps of 60 per second, separate from drawing. That way it behaves the same on any screen, and it makes adding multiplayer later easier.
- The values for weapons, health, lives, bots and match are in data files, so they can be tuned without touching the logic.
- The models provide the image, and the map boxes still provide the collisions, with the adjustments the [plan](plan.md#7-putting-everything-on-the-map) asks for.
- Each step adds an automatic test in Chromium, like those in `scripts/`.

<a id="orden-de-trabajo"></a>

## Work order

Steps 1 to 7 are already built. The tuning in step 8 remains. What was decided while building is in [How it turned out](#how-it-turned-out).

| Step | What is built | It is ready when |
|---|---|---|
| 1 | Place the approved models in the map, with the [precautions in the plan](plan.md#7-putting-everything-on-the-map) | Everything can be walked through without getting stuck, and the performance limits are met |
| 2 | Luz and El Patrón instead of the box character, with their animations blended by parts, the idle, speeds, crouching and the aiming camera | The feet do not slide and you can go anywhere on the map |
| 3 | Colibrí: firing, reloading, damage and test targets | The times and the damage match its table |
| 4 | Jaguar, Garza and weapon switching | All three match their tables, in hand and holstered |
| 5 | Start and respawn points, and a bot that walks, searches, attacks and takes cover | It reaches every zone and fights without seeing through walls |
| 6 | Team match: the size and the lives you choose, red ring, watching your teammates, respawning, winning or losing, screen and menu | A full match is played, from start to result |
| 7 | The remaining animations, effects and screens, all the sounds, and night lighting | Every action is seen and heard |
| 8 | Tuning of difficulty, weapons and performance | Diego plays it and approves it |

The [complete night map](../art/models/rendimiento/comparacion.jpg) uses the original collision boxes. A missing model falls back to its boxes.

<a id="cómo-quedó"></a>

## How it turned out

The match lives in `src/partida` and is opened from the menu, in “New match”. The values for weapons, health, bots and match are in `src/partida/datos.ts`.

- **Spread:** the degrees in the table are the full width of the cone. The recoil returns to its place when you stop firing.
- **Hits:** the torso jolts in code away from the shot, with any weapon. `RecibirDano` and the three short hits are not used yet, because they were made with the Colibrí in hand.
- **Appearing:** it is seen in full if you stand still with the Colibrí. It is cut short when you move, aim or fire, so it does not take away your control.
- **Bots:** they prefer their main weapon and switch when the distance does not suit it. If something stops them, they follow the route point by point.
- **Teammates:** the bots go around you at 1.2 m, and nobody passes through anyone. If you bump into one, it moves out of the way. If a teammate ends up between the camera and your character, it is not drawn at that moment.
- **8 vs 8** runs slower than 4 vs 4. With everyone on screen in the plaza, at 1080p on the RTX 4060 Ti, it goes from 115 to 91 FPS on Medium, from 106 to 92 on High and from 62 to 52 on Ultra. In bot-only matches with two lives on Normal, 1 vs 1 lasted from 1.5 to 3 minutes and 8 vs 8 from 4 to 7.
- **Capture the flag and Hotspot:** in 360 matches of Capture the flag between bots on Normal, half ended within about 7 minutes at 4 vs 4 and 5 and a half at 8 vs 8. Many reached the 10 minutes: about six in ten at 1 vs 1, half at 2 vs 2, a third at 4 vs 4 and a quarter at 8 vs 8. Half of those of Hotspot ended in about 5 minutes, and the team that starts in the south won slightly more.
- **Music and effects** have separate volumes in Options.
- The [night map benchmark](../scripts/medir-mapa.mjs) measures a different workload from the [44-second match](https://github.com/diegoagd10/open-combat/pull/50). It times close-range combat with all eight characters on screen across six runs per location. On Medium at 1080p, the RTX 4060 Ti reached 116.4 FPS in the plaza, 112.0 at the Catedral and 116.2 at the Sagrario. [Full results and bot timing](../art/models/rendimiento/README.md#combat-at-1080p).
- [Scene budget](../art/models/rendimiento/README.md#scene-check) with all eight characters on Medium. The plaza peaked at 987,170 triangles with shadows. Across 20 locations, the peaks were 1,113,039 triangles with shadows and 250 draw calls excluding shadows. A [separate search over 986 camera positions](../art/models/rendimiento/camaras.csv) found a peak of 1,184,120 triangles. Characters and weapons use their light models for shadows. The map casts shadows from solid volumes inside the moon’s view.
- **Textures** are resized on load. Scenery textures are limited to 1,024 pixels on the longest edge at Medium and High, or 512 on Low. Character textures keep up to 2,048 pixels on High and 1,024 on Medium and Low. On Medium, WebGL allocated about 651 MB for textures at the north spawn and 1.07 GB after visiting all buildings, including mipmaps and the shadow map.
- **First visits** use the distant model while the game prepares the detailed version. Two buildings load before play. The others share a queue that spreads decoding, mesh preparation and texture uploads over multiple frames. [Check the first walk on High](../art/models/rendimiento/README.md#first-walk-on-high).
- **Mouse:** the view does not move until the browser captures it. If it refuses, the next click asks again.
- **Phone:** the initial quality is Medium, and a notice says that touch controls are not available yet.

| If this changes | Run |
|---|---|
| The map | `node scripts/rutas.mjs`, so the bots know it |
| A character or a weapon | `node scripts/aligerar.mjs`, with its name to do only that one, which remakes the light copies in `art/modelos/juego` |
| A character or an animation | `npm run build` and `node scripts/heads.mjs`, so the rules know where each head is |
| Any rule | `node scripts/check-partida.mjs`, which plays six matches of all four sizes without a screen and one in Chromium |
| Capture the flag | `node scripts/check-bandera.mjs`, which checks its rules and plays five matches between bots |
| How the flag is carried | `node --test tests/browser/flag.test.mjs` after `npm run build`, which looks at it on the six characters |
| Hotspot | `node scripts/check-punto.mjs`, which does the same with its own |
| The Piñata or how the bots use it | `node scripts/check-granadas.mjs`, which checks 900 throws, the damage, the fleeing and five matches between bots |

### Still missing

- Checking the 30 FPS goal on a laptop with integrated graphics.
- Keeping bot time below 2 ms even when pathfinding peaks.
- Tuning the difficulty and the weapons by playing.

## Ideas for later

- Clothes in another color and an accessory for each teammate, made in Blender without new models.

## Outside the first version

Multiplayer, pickups, medkits, other grenades, melee, driving vehicles, other maps, phone and gamepad.
