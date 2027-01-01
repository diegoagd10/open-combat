# open-combat

An open source third-person shooter that runs in the browser.
Built with TypeScript, Three.js and Vite.

You can already play a match with bots, from 1 vs 1 to 8 vs 8, in the Zócalo at night, or roam the map without rivals. The [map](art/models/rendimiento) includes the festival plaza, Ruinas, elevated crossings and subway.
There are three modes: [Team combat](docs/juego.md#match), where you choose from one to five lives and the surviving team wins, [Capture the flag](docs/juego.md#capture-the-flag) and [Hotspot](docs/juego.md#hotspot).

| Key | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Mouse | Look |
| Left click | Fire |
| Right click | Aim |
| R | Reload |
| G, held | Aim the Piñata, and release to throw it. Right click cancels |
| Wheel, 1 or 2 | Switch weapons |
| Shift | Sprint |
| Ctrl, held | Crouch, in Chrome, Edge, Opera and on a Mac |
| C | Crouch until you press it again |
| Space | Jump |
| Space with A or D | Hop to that side |
| Tab | Scoreboard |
| M | Map |
| Esc | Pause |

The game opens in full screen, because otherwise Ctrl + W would close the tab while you walk crouched. Chrome, Edge and Opera block that key there. Other browsers ask before closing, but Firefox closes anyway if W stays pressed. So in those browsers only C crouches, except on a Mac, where the shortcut is Cmd + W.

In free roam, V switches between first and third person, M shows the aerial view and R goes back to the start.

## Running it

You need Node.js 22.12 or later.

```sh
npm install
npm run dev
```

See the [delivery plan](docs/plan.md) and the [game design](docs/juego.md). The whole game opens at `/`, from the intro to the match. The menu loads `match.html` and `map.html` in a frame, so the address stays the same, and `/match.html` on its own goes to `/`. For tests, `/match.html?test` opens the match directly. Old addresses `/partida.html`, `/mapa.html`, `/efectos.html` and `?prueba` still open the same pages.

Open the address shown in the terminal, usually http://localhost:5173.

To build the final version: `npm run build`.

## Testing gameplay

Run `npm run check` for types and the fast gameplay suite, or `npm run test:all` to include the build and Chromium.
The [regression guide](docs/regression/README.md) covers replaying a failure, reviewing screenshots and measuring performance.

## Plans and concept art

[docs/planos](docs/planos) has the floor plans, the section, the Palacio elevation and a video of the 3D model rotating.
Open [the full document](docs/planos/index.html) in the browser to also see the night scenes, the T-poses, the weapons and the map objects.
The [original PNG files](art/concept/zocalo/noche) are references for 3D modeling.
The [first 3D models](docs/planos/index.html#modelos) are Luz, El Patrón, the weapons, the vehicles and the objects. They include videos of their animations and the proposed weapon mechanics. The editable files are in [art/modelos](art/modelos).
In the same document you can [try the audio and the menu](docs/planos/index.html#sonido).
The [asset inventory](art/assets.json) gathers the paths of the images and sounds. The [audio guide](art/audio/README.md) describes when to play each clip.

The plans and the video are generated from the map's measurements. If the map changes, generate them again with these commands.

```sh
npm run planos
npm run video
```

The video needs `ffmpeg` and Chromium. If Chromium is not at `/usr/bin/chromium`, set its path in the `CHROMIUM` variable.

The names on the plans, the table of areas and the table of bridges are changed by hand.

## License

The code uses the [MIT](LICENSE) license.

The 3D models, including the Catedral, and their videos, including the ones of Luz in the menu, are [all rights reserved](art/modelos/LICENSE.md). You may view them and use them to play and develop open-combat. You may not use them in other projects or to train artificial intelligence. The third-party animations and motion captures used by Luz (100STYLE, ACCAD, CMU and Quaternius) keep their [own license](art/modelos/LICENSE.md#third-party-motion-capture).

The music and effects, including On Guard, the menu theme, were generated with ChatGPT. Their [origin and permissions](art/audio/README.md#origin-and-permissions) are documented.

The models, sounds and maps you contribute must be original or freely licensed.
