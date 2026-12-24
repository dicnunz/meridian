# Meridian

[**Download Waterworks**](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Waterworks-offline.zip) · [Watch *Last Boat Home*](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home.mp4) · [View 16 screenshots](docs/Screenshots.md) · [All downloads](docs/Downloads.md)

[![A sailboat crossing Haven Lake beneath the curved fields of the habitat.](docs/Last-Boat-Home.jpg)](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home.mp4)

At the lake, look up. The fields above the clouds are the far side of the same world. Meridian is a single-player exploration game set inside a rotating habitat, 100 km from end to end. It runs in a desktop browser.

## Play Waterworks

[Download the ZIP](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Waterworks-offline.zip) (110.6 MB), extract it and open **Meridian-Waterworks.html** in a browser with WebGL 2 and hardware acceleration. Wait for **Enter**. On a Mac, use **Open With** and choose your browser. The whole game runs offline.

Walk with **WASD**, look with the **mouse** and press **E** to interact. **Esc** pauses. [Full controls](#first-steps) · [Quick reference](START-HERE.txt)

## Three editions

| Edition | Start here | Downloads | Code |
| :--- | :--- | :--- | :--- |
| [**Waterworks**](https://github.com/dicnunz/meridian/releases/tag/waterworks) | Stop a pump, step out onto Haven Pier or drive into the hills. | [Game](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Waterworks-offline.zip) · [Trailer](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home.mp4) | [Source](https://github.com/dicnunz/meridian/tree/waterworks) · [Website](https://github.com/dicnunz/meridian/tree/web/waterworks) |
| [**The Glass Quarter**](https://github.com/dicnunz/meridian/releases/tag/glass-quarter) | Cross Bellwether by tram or start in the country and fly. | [Game](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-offline.zip) · [Film](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-The-Hours-Between.mp4) | [Source](https://github.com/dicnunz/meridian/tree/glass-quarter) · [Website](https://github.com/dicnunz/meridian/tree/web/glass-quarter) |
| [**Haven Ridge**](https://github.com/dicnunz/meridian/releases/tag/haven-ridge) | Start at the original farmhouse and fly across the cylinder. | [Game](https://github.com/dicnunz/meridian/raw/refs/heads/media/haven-ridge/Meridian-offline.zip) · [Film](https://github.com/dicnunz/meridian/raw/refs/heads/media/haven-ridge/Meridian-tour.mp4) | [Source](https://github.com/dicnunz/meridian/tree/haven-ridge) · [Film player](https://github.com/dicnunz/meridian/tree/web/cinema) |

The [Glass Quarter website](https://github.com/dicnunz/meridian/tree/web/glass-quarter) also serves the original game at `/first/`. Each source tag preserves its edition’s controls, assets and build scripts. The current branch builds Waterworks.

## Films and photography

<a href="https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/screenshots/Meridian_01_The_Engine_Hall.jpg"><img width="49%" src="docs/stills/01.jpg" alt="The engine hall"></a> <a href="https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/screenshots/Meridian_02_Amber_Light.jpg"><img width="49%" src="docs/stills/02.jpg" alt="A rainy crossing in Port Aurora"></a>

- [*Last Boat Home*](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home.mp4) runs for 48 seconds. [Reassemble the trailer](studio/trailer) from its 18 graded shots, stereo mix and original audio tracks.
- [*Meridian in a Minute*](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/gameplay/Meridian-in-a-Minute.mp4) cuts together nine gameplay recordings from The Glass Quarter. [Browse the individual takes](docs/Downloads.md#gameplay).
- [The 4K collection](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Screenshots-4K.zip) includes sixteen photographs and a viewer. The [studio archive](studio) includes the camera positions, lenses and exposure settings.
- The [download index](docs/Downloads.md) covers all three games, the films and captions, photo spheres, field guides, launch cuts, stills and production files. Each file has a [SHA-256 checksum](https://github.com/dicnunz/meridian/blob/media/SHA256SUMS).

## First steps

You start on the main floor of Haven Water and Power. Walk toward the round window. Stop close to a red handwheel beneath a set of dials and look directly at it. Press **E** and watch the gauges fall as the engine coasts down. You can open the valve again.

Keep going through the workshop to the lake. Turn right on the apron and take the wooden gangway to Haven Pier. Walk up alongside the launch to board. For a drive, leave through the doors behind your starting position. The cars are in the service yard. Steer left out of the visitor bay, then right to straighten up through the gate.

On the web edition or the local launcher, the address accepts `?look=pier` and `?look=yard` after the final slash. Both open on foot, one beside the launch and one at the car. The starting point without a query is the engine hall.

| Action | Keyboard and mouse | Standard controller |
| --- | --- | --- |
| Move and look | WASD and mouse, drag or arrow keys | Left and right sticks |
| Run | Hold Shift | Left bumper |
| Jump | Space | A |
| Use, enter or leave | E | X |
| Flashlight | F | D-pad down |
| Crouch on foot or change camera in the car or launch | C | Y |
| Steer | A and D | Left stick |
| Accelerate, slow or reverse | W and S | Right and left triggers |
| Brake | Space | A |
| Pause or resume | Esc | Start |

The controller names follow the Xbox layout. Aim at switches and stand near doors. Use the same action key after stopping the car or slowing beside the dock. A prompt can fade while the action remains available. Press Esc to release a captured mouse. Sound can be switched off from the pause menu. Reloading starts a fresh visit.

## Build from source

The generated game needs no server. To rebuild, use Node.js 24 and npm with the supplied lockfile and processed assets. Run the following commands to download and build only the current game.

```sh
git clone --depth 1 --single-branch --branch main https://github.com/dicnunz/meridian.git
cd meridian
npm ci
npm run build
python3 play.py
```

The Python launcher is optional and binds to the loopback interface. It is useful if a browser restricts local pages. It requires Python 3.9 or later. For the source build, open `dist/index.html` directly or serve that single file. In a standalone download folder the launcher also recognizes `Meridian-Waterworks.html`.

For a static host the web packer takes a completed offline file and an empty output directory. Its same-origin loader verifies packet lengths and uses SHA-256 where Web Crypto is available. A retry keeps already verified packets. Never ship the test tools, source checkout or QA captures in the public web root.

```sh
node tools/valley/web/pack.js dist/index.html ./web ./receipt.json
node tools/valley/web/verify.js ./web dist/index.html
node tools/valley/web/trickle.js
```

## Scope

The cylinder is 100 km long with a 15 km radius and a circumference of about 94.25 km. That describes its surface including water. Towns, buildings, roads and vegetation use procedural layouts, reusable meshes and distance-dependent detail. Only selected structures have accessible interiors. Traffic, weather, light transport and vehicle dynamics are simulations. The game runs locally on your graphics hardware, and the rendering budget adjusts to the device. A software WebGL renderer may take minutes to load and run very slowly.

## Checks and production notes

- `npm test` checks resource bindings and plays through the built game in Chromium. See `tools/chromium.js` for browser configuration.
- [Haven Water and Power](tools/works/QUAY.md) covers indoor lighting and rebaking.
- [Roads and buildings](tools/valley/LAND.md), [walking and driving](tools/valley/MOVEMENT.md) and [windscreens](tools/valley/GLASS.md) describe surface contacts, handling and tests.
- `node tools/valley/fromDoor.js` checks that both direct entrances are free of obstacles and that a driver can leave either berth.
- [The two piers](tools/valley/marine/README.md) covers boarding, the pilot, the camera and the launch.
- [Faces](tools/valley/PORTRAITS.md), [weather](tools/valley/WEATHER.md) and [camera response](tools/valley/EXPOSURE.md) cover the individual rendering and motion checks.
- [Gameplay recording](tools/valley/INTAKE.md) describes the three continuous takes. Their simulation clocks advance at a fixed rate. Video cadence is independent of device performance.
- [Credits](CREDITS.md) are included in the game, along with the library licenses.

The two Glass Quarter documents in `reports` describe the earlier edition. Its controls, maps, guided activities and package names are historical.
