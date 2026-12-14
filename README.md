# Meridian

A browser exploration game inside a rotating cylinder. At Haven Ridge, look past the barn and up through the clouds. Pick a patch of farmland high overhead and press **F** to fly. Hold **E** to climb. Move sideways with **A** or **D** to circle the light structure along the axis. The distant land will rotate beneath your feet. Use **Q** to descend, then **G** to set down or swim.

The habitat is 100 km long and 15 km in radius. Its inner surface measures approximately 94.25 km around and 9,425 km² including the lakes. The ground and the landscape overhead use the same terrain data. East and west meet. The end walls bound travel to the north and south.

## Start playing

Use a recent desktop browser with WebGL 2 and hardware acceleration. The game contains its own terrain, models, images, music, video and scripts. You can play without an account or an internet connection.

**Portable package.** Extract the folder and open `Meridian.html`. If local HTML files are restricted, run `python3 play.py` from the extracted folder, or `py play.py` on Windows. The launcher uses the Python 3.9+ standard library and serves only the selected HTML document at `http://127.0.0.1:8765/`. It opens the game by default. Add `--panoramas` to open the 360° gallery. Keep the terminal open and press Ctrl+C to stop. Add `--no-browser` to open the address yourself.

**Panoramas.** The offline package also includes `Meridian-360.html`. This separate gallery works without WebGL. Open it in a current browser and drag, pinch, scroll or use the arrow keys. Use **U** to look straight up, **Home** to return to the original view and **1** through **8** to switch places. Press **B** for directional sound. The eight views use still photographs from inside the game and a separate soundscape for each location. Tap anywhere on the scenery or press **H** to hide the controls or bring them back.

**Photo spheres.** The optional `Meridian-photospheres.zip` holds the same eight views as full 360° photographs. Extract the JPEGs and choose a compatible panorama or headset photo player. If it asks for a format, choose 360°, 2:1 and mono. The JPEGs are silent and allow you to look around from a fixed point.

**Source package.** Run the following in the folder with `package.json`. The tested environment used Node 24 and npm 11. The first install needs access to the npm registry or a populated package cache. All of the processed game assets are supplied.

```sh
npm ci
npm run build
python3 play.py
```

The build writes one file to `dist/index.html`. You may also serve that file with any static web server. The development command `npm run serve` serves the entire dist folder with Python on all interfaces at port 3000. Use the loopback launcher for private local play.

## Your first few minutes

1. **Look around.** Drag the landscape or use the arrow keys. Click the view to capture the mouse. Esc releases it. The wheel zooms. **B** turns on sound.
2. **Walk to the mailbox.** Use **W A S D**. Press **X** to open the box and **X** again to read the postcards. Each gives you a place to try.
3. **Go up.** Press **M**, select **34 · Haven Balloon**, choose **Travel here** and press **X** at the basket. The cable pays out automatically. **R** stops or resumes the winch. Move around with **A / D**. Use **C** for the outside view and **X** to return to the field.
4. **See the whole station.** Choose **33 · South Terminal**. Use **X** by the survey craft to launch through the lock. Try **C** for the cabin. In orbit, **R** circles the station and **X** returns to the dock. **O** goes straight between the habitat and space.
5. **Take a tour.** Press **J** for 25 views. Use Space to pause, the arrows to change scenes, or drag the timeline. **Take control** leaves you in the scene. The separate 2:55 film includes an original stereo score, chapters and optional English captions.

Use **?** or the Controls button at any time to see actions for your current activity. Open the Field guide sections for controller bindings, tips and links to the illustrated map.

The shorter film, *The Crossing*, follows one continuous camera path from Haven Ridge to the opposite lake. The dot on the diagram follows the camera along its 30.97 km path. Altitude is measured from lake level. Both films are rendered frame by frame. The speed of the camera in the crossing is scripted. For a hands-on version, try the flight in the opening paragraph. The separate one-page *Across the sky* flight card gives the compass heading, climb and landing cues for the 31.52 km keyboard route.

## Useful keys

| Keys | Action |
| --- | --- |
| W A S D | Move, drive or steer. W flies where you look. |
| Shift / Q | Run or stroll on foot. Shift also boosts several modes of transport. |
| Space | Jump, brake or take a shot in a sport. |
| X | Use the nearby action, board, sit, stand or step away. Read the prompt beside Map. |
| E | Greet a nearby resident. Press it again to pin a suggestion. |
| C | Change the view. At a sofa, control the TV. At a telescope, change the target. |
| G / V / N / F | Walk, drive, board a train or fly. Walking over deep water becomes swimming. |
| E / Q in flight | Ascend or descend. Change maximum speed in Environment. |
| R | Cruise, start a guided circuit, change the view on a train, or skip the tram ride. |
| Y / L | Open the garage or start cycling. |
| K / U | Take a skiff or dive. Underwater, use E and Q to change depth, C for the lamp and X to surface. |
| M / T | Open the map or Environment. |
| Z / B / H | Flashlight, sound or interface visibility. |
| P / Shift + P / I | Save a photo, open Photo mode or browse the gallery. |
| J / ? | Guided tour or controls. |

On a touchscreen, drag the left stick to move and swipe the landscape to look. The right arrows change height, jump or brake. The double arrow boosts speed. Tap the contextual action beside Map. Landscape orientation gives you more room. For a standard gamepad, move and look with the sticks. A jumps or brakes, X interacts, Y changes the view and RB controls cruise. View opens the map and Menu opens settings.

## Finding your way

Open **M** to select any of 34 landmarks or pick a custom point on the surface. Drag, pinch or use the zoom buttons. With the map focused, use the arrow keys to pan, plus and minus to zoom, Home to locate yourself and Enter to choose the center. Zoom in to separate nearby stops and see individual shop entrances, parked cars and local landmarks.

- **Travel here** goes straight to the selected location. A custom surface point starts in low flight.
- **Set bearing** keeps you where you are and adds a direction and distance. Click the bearing to clear it.
- **Drive** appears for reachable road routes. Follow the last stretch on foot. Brake or steer to take over.
- **Save position** keeps the latest 24 distinct saves. Pick one in the list beneath **Recall** and press **Recall**. It stores a location and supported travel states such as your seat on a train. Time, weather and the surrounding world continue separately.

The game uses browser storage for saved locations and batting records. Storage belongs to the browser profile and address, including the port. A **Session** label means the current position was retained in memory only. Photographs in the gallery, a borrowed car’s parking spot, lights and similar changes are temporary. Keep your downloaded JPEGs.

## Places to explore

| Map stops | Things to try |
| --- | --- |
| 01, 09, 22, 34 | Walk the farm road, drive the tractor, try a porch swing, visit a furnished house or ride the balloon. |
| 02, 06, 23–26, 29 | Take a tower lift, cross the sky bridges, visit a bookshop or roof garden, or collect produce for Orbit café. Backspace cancels an order. |
| 03, 05 | Cruise across Glasswater or cycle beside Verdant Reach. Use E for the bicycle bell and R for pedal assist. |
| 04, 16 | Walk in the snow at Kestrel Heights. Turn on sound and use X at the receiver to scan four signals. |
| 07, 08, 10, 11 | Fly above Crown Array, view the planet from North Aperture, try a low-gravity jump on Helios Walk or visit Cassini Hall. |
| 12, 15 | Bat at Larkspur Field or play tennis at Aurora Courts. Press Space when the indicator turns gold. |
| 13, 21, 30, 31 | Find the walkway behind the falls, dive at Sunfish Shoal or board a floatplane with X. R starts a sightseeing circuit at the dock. |
| 14, 33 | Inspect the exterior or launch from South Terminal. |
| 17–20, 27, 28 | Watch the express trains. Walk inside a passenger car or take the 34.5 km Zenith tram across the cylinder. |
| 32 | Follow the gold lake circuit for 2.12 km, take the teal ridge shortcut or follow the cream signs to the pier. Move quietly near deer. |

## Light, sound and pictures

Press **T** to change the hour, day length, weather, field of view and flight speed. Try the wet streets in Port Aurora after dark. The music setting controls when the score plays. Choose **Always** with sound enabled to hear *An Acre of Sky* while you explore. The weather system includes rain and lightning. Choose Clear if you want to avoid storms.

**Shift + P** freezes a scene for composition. Drag to frame, tap to focus, or adjust focal length, aperture, focus, exposure, white balance and color profile. Select an aspect ratio and an image size up to 3,840 pixels. **P** saves a JPEG. **I** opens the last five photographs and lets you return to a location. The pictures also appear in Lightwell Gallery.

## Performance and scope

The standalone file is about 70 MB and uses considerably more memory while running. First load includes terrain preparation, texture decoding and shader compilation. Hardware acceleration matters. A software-only browser can take a minute or more to start and may pause the first time you enter a new environment.

Adaptive quality reduces cost in motion and sharpens the picture when you stop. On slower machines choose **Low** or **Balanced** under **T → Render quality**. Try **High** or **Ultra** on a fast graphics card. If the graphics context is lost, close other 3D tabs and reload. For a quick way home, open Controls and choose **Haven Ridge**.

Meridian is an original, single-player exploration prototype. It uses procedural terrain, repeated building families, local detail and simplified distant geometry. Many roadside homes and shops can be entered. Other structures have exterior geometry only. People use short written exchanges. Vehicles, collision, weather, gravity, water and wildlife are approximations. Expect some intersections between objects, changes in detail as you approach, frame-rate variation and repetition over long distances. The film was rendered frame by frame and its frame rate is independent of interactive performance.

## For developers

The source archive contains all runtime assets. Building does not regenerate the optional models, sample banks, maps or film. See [testing and reproduction](TESTING.md), [field guide production](guide/README.md) and [credits](CREDITS.md). The included third-party notices cover [Three.js](THREE-LICENSE.txt) and [fflate](FFLATE-LICENSE.txt).

