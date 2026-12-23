# Meridian · Waterworks

A single-player world on the inside of a rotating cylinder, built on the Glass Quarter edition of Meridian. The road at the pump house, the water beyond its windows and the country overhead all belong to the same playable landscape.

## Play

Open **Meridian-Waterworks.html** in a desktop browser with WebGL 2 and hardware acceleration. Wait for **Enter**. On a Mac, open the downloaded file in the browser itself. Finder's Quick Look preview cannot run it. The offline edition contains the whole game. The offline edition needs no account.

You start on the main floor of Haven Water and Power. Walk toward the round window. Stop close to a red handwheel beneath a set of dials and look directly at it. Press **E** and watch the gauges fall as the engine coasts down. You can open the valve again.

Keep going through the workshop to the lake. Turn right on the apron and take the wooden gangway to Haven Pier. Walk up alongside the launch to board. For a drive, leave through the doors behind your starting position. The cars are in the service yard. Steer left out of the visitor bay, then right to straighten up through the gate.

The same web address accepts `?look=pier` and `?look=yard` after the final slash. Both open on foot, one beside the launch and one at the car. The starting point without a query is the engine hall.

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

## Local build

The generated game needs no server. To rebuild, use Node.js 24 and npm with the supplied lockfile and processed assets. Run the following in a clean checkout.

```sh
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
