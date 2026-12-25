# Night map performance

[Concept and game](comparacion.jpg) · [Character route](recorrido.jpg) · [Before and after](prueba.jpg) · [All measurements](mediciones.csv) · [Benchmark](../../../scripts/medir-mapa.mjs)

![Catedral entrance in the game at night](noche.jpg)

## First walk on High

**No frame exceeded 25 ms across five first walks at 1920 × 1080.** The same 1,040.43 m match route hit 76.87 ms on [PR #49](https://github.com/diegoagd10/open-combat/pull/49) and 18.69 ms on this branch. The five new runs covered 162,795 frames. The slowest took 20.955 ms in the integration test with [main at 5ff5647](https://github.com/diegoagd10/open-combat/tree/5ff5647).

| Build | Run | Meters | Frames | p95 (ms) | Peak (ms) | Over 25 ms | Peak triangles | Through spawn (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| PR 49 | 1 | 1,040.43 | 30,550 | 9.540 | 76.870 | 13 | 963,834 | 52.60 |
| Match | 1 | 1,040.43 | 30,297 | 9.660 | 18.690 | 0 | 797,489 | 58.55 |
| Match | 2 | 1,040.43 | 30,486 | 9.600 | 18.065 | 0 | 798,257 | 58.55 |
| Free roam | 1 | 1,039.50 | 36,119 | 8.325 | 18.550 | 0 | 525,908 | 45.47 |
| Free roam via menu | 1 | 1,039.50 | 35,648 | 8.380 | 20.440 | 0 | 525,332 | 45.47 |
| Match with 5ff5647 | 1 | 1,040.43 | 30,245 | 9.700 | 20.955 | 0 | 797,489 | 58.57 |

[Timings for all 18 legs](recorrido.csv) · [Repeat the match walk](../../../scripts/recorrer-mapa.mjs)

Each run starts in a new browser context with an empty cache. The route visits the Edificio gemelo, Ayuntamiento, Hotel, Portales, Monte de Piedad, Catedral, Sagrario, west bridge, Ruinas and Palacio Nacional. The return goes past the Ofrenda, flagpole, Tianguis and tent, through the subway and up the stage before reaching the south spawn again. All ten detailed groups appeared. The #49 model combines Ruinas and the bridge.

The script holds the forward key and steers through 122 waypoints. It uses the normal camera, movement, collisions and animation loop. It measures elapsed time between successive renders with `performance.now()` from the end of the countdown to the last waypoint. There is no warm-up lap. The seven other figures stay in the match with decisions paused to avoid a knockout. The separate free-roam checks follow the same waypoints with a single character from a spawn one meter to the east. One opens free roam directly and the other enters and leaves through the [menu from #45](https://github.com/diegoagd10/open-combat/pull/45) in an isolated copy. The tests below measure active bots.

Preparing all detailed models up front would download 72.77 MB, above the 60 MB limit. The loading screen prepares the Catedral and Monte de Piedad, including its glass. The match downloaded 52.86 MB before showing Start. A single queue can start work on the other close-ups up to 4 m before the detail threshold. Meshopt decodes geometry in two workers. On the main thread, the game opens up to three WebP textures at a time and checks a 2 ms budget while packing texture atlases, transforming vertices and computing bounds. Large atlases upload in strips of up to 524,288 pixels.

The distant model stays visible until shader compilation, texture uploads and mipmap generation finish. The detail thresholds are unchanged. A separate WebGL check verified the programs and texture versions before the first draw of all ten detailed groups at each quality. No building drew both versions together. In a delayed download test the distant Hotel stayed visible for 40 renders. A corrupt file left the distant Hotel in place and the queue continued with Palacio Nacional.

At 960 × 540 on High, all 52 views submitted the same triangle counts as before the loading change. Of these, 48 were pixel-identical. In the other four views, 18 individual color channels differed in total.

## Combat at 1080p

**Medium reached 116.4 FPS in the plaza, 112.0 at the Catedral and 116.2 at the Sagrario.** All three medians clear the [60 FPS target](../../../docs/juego.md#performance) on this desktop. All 2,331 measured Medium frames in these combat samples finished within 16.67 ms. Integrated laptop graphics remain untested.

The comparison uses the [common base](https://github.com/diegoagd10/open-combat/tree/31c36cd), the [fully lit map before the last optimizations](https://github.com/diegoagd10/open-combat/pull/49) and this build. FPS is the median of six runs. The final three columns show the worst 95th-percentile frame time, the most triangles including shadows and the most draw calls excluding shadows in the final build.

| Quality | Area | Base FPS | After #49 | Final FPS | Final p95 | Triangles | Draws |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | Plaza | 195.9 | 181.2 | 187.6 | 7.48 ms | 615,574 | 161 |
| Low | Catedral forecourt | 181.5 | 181.2 | 182.1 | 7.30 ms | 584,346 | 176 |
| Low | Sagrario entrance | 178.3 | 184.7 | 183.9 | 7.07 ms | 619,917 | 199 |
| Medium | Plaza | 106.8 | 111.5 | 116.4 | 11.60 ms | 857,632 | 205 |
| Medium | Catedral forecourt | 106.4 | 113.3 | 112.0 | 11.22 ms | 767,288 | 209 |
| Medium | Sagrario entrance | 108.7 | 112.5 | 116.2 | 10.57 ms | 763,371 | 222 |
| High | Plaza | 101.0 | 110.7 | 109.2 | 14.84 ms | 1,010,602 | 255 |
| High | Catedral forecourt | 102.8 | 109.9 | 112.8 | 11.16 ms | 932,643 | 266 |
| High | Sagrario entrance | 102.6 | 113.5 | 110.3 | 11.57 ms | 932,605 | 277 |

Compared with #49, peak triangle counts fell in all nine combinations of quality and location. Median FPS rose in five and fell in four. The largest gain was 6.4 FPS in the plaza on Low. The largest drop was 3.2 FPS at the Sagrario on High.

The display area is 1920 × 1080 at a device pixel ratio of 1. Medium and High render at that resolution. Low uses the game’s 0.75 scale, or 1440 × 810 internally. For comparison, the next test forces the Low drawing buffer to **1920 × 1080** and leaves all other settings alone.

| Area | Base FPS | After #49 | Final FPS | Final p95 |
| --- | ---: | ---: | ---: | ---: |
| Plaza | 117.5 | 131.2 | 135.9 | 9.95 ms |
| Catedral forecourt | 121.7 | 128.3 | 129.2 | 11.92 ms |
| Sagrario entrance | 130.1 | 129.2 | 124.8 | 10.28 ms |

## Scene check

Each build used the same 20 viewpoints, eight headings and two arrangements of all eight characters per quality. One arrangement groups the characters close to the camera to force detailed meshes. The regular camera still hides the local character or a teammate when they would block the view. These 960 separate stress frames include the shadow pass in triangles and exclude it from draw calls. The last column counts response bodies through the first north spawn on a separate cold start. The camera sweep starts after streaming the detail files. A second sweep using the included script reproduced all six peaks and the three download sizes. The same sweep with main at `5ff5647` matched all six peaks and downloaded 55.71 MB at each quality.

| Quality | Plaza | Catedral forecourt | Sagrario | All locations | Draw calls | Through spawn |
|---|---:|---:|---:|---:|---:|---:|
| Low | 610,446 | 622,389 | 732,823 | 801,689 | 193 | 55.68 MB |
| Medium | 987,170 | 1,003,123 | 1,035,859 | 1,113,039 | 250 | 55.68 MB |
| High | 992,542 | 1,025,147 | 1,065,322 | 1,244,955 | 257 | 55.68 MB |

Across the same views, the Medium peak went from 2,056,373 triangles on the common base to 1,229,556 after the lighting change and 1,113,039 here. The draw call peaks were 457, 275 and 250.

On Medium, WebGL texture storage totaled about 651 MB at the north spawn and 1.07 GB after all ten groups loaded. This estimate counts the formats, dimensions and mip levels allocated through `texStorage2D` and `texStorage3D`, including the shadow map. It excludes GPU buffers and driver overhead.

A second test compared #49 and this build at 986 camera positions and 16 headings per position with both the wide 64° lens and the 20° scope. For each lens and quality, the test rendered the six views with the highest estimated triangle counts and the one with the most map draws at 1920 × 1080. It grouped eight characters together and hid the local character in scope as in the game. The [camera data](camaras.csv) records all 56 renders, including the camera position, angles and shadow pass.

| Lens | Medium before | Medium after | High before | High after |
| --- | ---: | ---: | ---: | ---: |
| Wide | 1,304,310 | 1,184,120 | 1,421,413 | 1,331,184 |
| Scope | 1,262,786 | 1,081,567 | 1,487,602 | 1,257,395 |

### Map changes in review order

Peak triangles in each setting include the shadow pass. Before the first model was added, an [early pass](vistas.csv) reduced the plaza peak on Medium from 1,667,894 to 954,730 with all eight characters. The [view data](vistas.csv) lists the peak of the 16 frames at each location per quality and build.

| Map change | Low | Medium | High | High draws | High download |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base | 1,082,019 | 2,056,373 | 2,411,309 | 462 | 64.67 MB |
| [PR #46](https://github.com/diegoagd10/open-combat/pull/46) · Ruinas | 886,718 | 1,150,580 | 1,216,770 | 248 | 47.90 MB |
| [PR #47](https://github.com/diegoagd10/open-combat/pull/47) · Plaza | 908,208 | 1,181,130 | 1,267,198 | 258 | 49.77 MB |
| [PR #48](https://github.com/diegoagd10/open-combat/pull/48) · Streets | 932,564 | 1,219,382 | 1,303,928 | 276 | 52.36 MB |
| [PR #49](https://github.com/diegoagd10/open-combat/pull/49) · Lighting | 942,610 | 1,229,556 | 1,318,856 | 281 | 52.85 MB |
| Final | 801,689 | 1,113,039 | 1,244,955 | 257 | 55.68 MB |

### First turn at each spawn

The automatic game loop ran for 20 seconds from each spawn at each quality with seven active bots. The camera made two complete turns after the countdown. All eight characters stayed alive. The [raw results](inicios.csv) include the number of frames over 16.67 ms. Both versions included [the menu change](https://github.com/diegoagd10/open-combat/pull/45) in an isolated copy.

Turning at the north spawn brings the Sagrario into view. The longest Medium frame there went from 88.82 ms before preloading to 19.86 ms. The arrows compare the same two builds at both spawns.

| Quality | Start | FPS | Longest frame (ms) | Final p95 (ms) | Final p99 (ms) | Final frames over 16.67 ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Low | North | 189.6 → 197.5 | 54.5 → 14.1 | 6.56 | 7.86 | 0 |
| Low | South | 212.9 → 207.2 | 51.6 → 9.5 | 6.19 | 6.93 | 0 |
| Medium | North | 121.9 → 122.2 | 88.8 → 19.9 | 9.79 | 10.63 | 2 |
| Medium | South | 125.8 → 126.0 | 17.3 → 11.9 | 9.37 | 10.29 | 0 |
| High | North | 119.3 → 120.9 | 83.4 → 18.0 | 9.88 | 11.06 | 2 |
| High | South | 124.0 → 125.7 | 14.6 → 11.8 | 9.50 | 10.55 | 0 |

## What changed

- The [Blender source](../ruinas/ruinas.blend) separates [Ruinas](../ruinas/ruinas.glb) from the [41 m crossing](../ruinas/puente.glb). The [distant Ruinas](../ruinas/ruinas-lejos.glb) and [distant crossing](../ruinas/puente-lejos.glb) switch independently. The pairs total 56,130 triangles at 2.65 MB and 11,478 at 0.42 MB. No new external assets or Tripo credits. See the [model license](../../modelos/LICENSE.md).
- The renderer tests groups of 192 triangles and skips any group entirely outside the camera’s view. The moon uses a separate view so a wall behind the camera can still cast a shadow. These checks saved up to 232,298 triangles in the main pass and between 18,804 and 23,196 triangles in the shadow pass across 312 views. Each image matched the version with both optimizations disabled. In a separate occlusion test, 258 of the 312 views submitted less geometry. All 312 pairs matched pixel for pixel.
- Where WebGL supports multi-draw, objects in a kit share a submission per texture atlas. Otherwise the game uses one instanced mesh per object type and detail level. Both paths passed the same 312-view check. The two paths submitted the same number of triangles in all 40 comparisons. At 960 × 540, 39 pairs matched pixel for pixel. Five color channels differed in the remaining pair.
- The [opponent visibility test](../luces/README.md#visibility) covered both teams at 38 locations on Medium. Across the 76 views the final median difference in displayed luma was 49.15 out of 255, with a minimum of 20.8. The cameras matched the lighting test in #49.
- A separate [character route](recorrido.jpg) covered 1,110.98 m in 180 segments per run, including both directions of the crossing. All 15,502 headroom samples cleared the new models at both levels of detail. The four Ruinas and bridge combinations passed 2,969 step, floor and clearance checks each. All 2,432 map boxes are unchanged in shape and order. The 155,562-point navigation file rebuilt byte for byte. The three seeded matches finished without a stuck bot.

## Bot time

The benchmark measures how long the seven bots and their shared path search spend on the main thread, including any pauses during those calls. Values below cover the 54 runs per build at default scales. The p95 column takes the largest per-run 95th percentile.

| Build | Combat frames | p95 (ms) | Peak (ms) | Pathfinding at peak (ms) | Frames over 2 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 31c36cd | 7,962 | 1.320 | 2.795 | 2.655 | 41 |
| 5271ded | 8,272 | 1.345 | 2.905 | 2.820 | 39 |
| Final | 8,283 | 1.185 | 3.100 | 2.655 | 33 |

Bot work exceeded the 2 ms limit in 33 of 8,283 combat frames. The largest spike was 3.100 ms at 0.017 s in the plaza on High. The shared path search accounted for 2.655 ms of that frame. In 25 of the 31 runs that exceeded the bot budget, the peak fell within the first 50 ms of combat. The separate native Low control had 17 frames over 2 ms out of 2,588, with a 3.44 ms peak.

The match runs [the shared search](../../../src/partida/rutas.ts#L301) with a [4,000-step budget](../../../src/partida/partida.ts#L13) before each of the seven bots decides what to do. That budget is the first place to check. This map change leaves the bots, match rules, health and weapons untouched.

## Integration check

The five map changes applied in order to a separate copy of main. The build, match, menu and dodge checks passed on this branch. The return check reproduced an existing timeout on Escape immediately after Resume. It passed with 125 ms between Playwright actions. With [the mouse capture fix in #51](https://github.com/diegoagd10/open-combat/pull/51) included, all four checks passed at normal speed. The map changes leave the input code untouched.

## Reproducing the results

Hardware was a GeForce RTX 4060 Ti with 16 GB of video memory (driver 620.85.02), a Core i7-13700F and 32 GB of system memory. Chromium 159.0.8154.112 ran through ANGLE Vulkan on the NVIDIA driver, with the frame cap and vsync disabled. The benchmark rejects software WebGL. The separate [44-second bot match in #50](https://github.com/diegoagd10/open-combat/pull/50) uses a different workload. The figures here cover eight visible characters in close combat at three fixed locations.

```sh
npm run build
node scripts/recorrer-mapa.mjs
PASSES=6 node scripts/medir-mapa.mjs
PASSES=6 LEVEL=Low NATIVE=1 node scripts/medir-mapa.mjs
SWEEP=1 node scripts/medir-mapa.mjs
```

Use `CHROMIUM` to point to a hardware-accelerated Chromium binary if it is installed outside `/usr/bin/chromium`. Each command prints one JSON object per run. Point `DIST` at a production build to repeat the first walk against it. The walk reports the measurements before failing if a frame exceeds 25 ms. The last command checks 320 views per quality against the triangle, draw call and download limits. Use `LEVEL=Medium SWEEP=1 node scripts/medir-mapa.mjs` to check Medium alone.

Each combat run opens a fresh browser context on the built match page. The player faces north with three teammates and four opponents at fixed starting points. After loading and 30 warmup frames the script clocks animation frames during the countdown and then live play. Combat ends at the first knockout or five seconds, whichever comes first. The live samples here lasted 0.49 to 2.70 seconds. Short firefights and frame scheduling introduce variation. The [CSV](mediciones.csv) includes the sample durations and countdown results.

The optional `BASE_DIST` and `PREVIOUS_DIST` variables take paths to the two earlier production builds. The test rotates build order between passes. The combat benchmark tests all three builds when both paths are set. Each paired and native run uses the same random seed for bot decisions across all three versions and a separate stream for particle effects and models. Each matched set produced the same number of bot decisions. The 162 paired and 54 native runs supply the combat tables. The first-turn rows cover the earlier [north spawn fix](https://github.com/diegoagd10/open-combat/tree/d54f9e9). The early rows cover the version before preloading. The pilot rows were collected in separate sessions with a shared random stream. Blank cells mark counters introduced after the pilot. The earlier pilot reached 300 draws during a firefight on High at the Sagrario.
