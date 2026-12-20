# Meridian · The Glass Quarter

A browser exploration game inside a rotating cylinder. Choose Country on the opening screen. At Haven Ridge, look past the barn and up through the clouds. Pick a patch of farmland high overhead and press **F** to fly. Hold **E** to climb. Move sideways with **A** or **D** to circle the light structure along the axis. The distant land will rotate beneath your feet. Use **Q** to descend, then **G** to set down or swim.

The habitat is 100 km long and 15 km in radius. Its inner surface measures approximately 94.25 km around and 9,425 km² including the lakes. The ground and the landscape overhead use the same terrain data. East and west meet. The end walls bound travel to the north and south.

## Start playing

Use a recent desktop browser with WebGL 2 and hardware acceleration. The game contains its own terrain, models, images, music, video and scripts. You can play without an account or an internet connection.

**Portable package.** Extract the entire folder. Open `Meridian.html` in a browser or start with `Meridian-Field-Guide.html`. The guide has 28 illustrated pages. Press **/** to search for a page, stop, activity or panorama. Follow its links to arrive at the corresponding place in the game. A separate PDF includes the maps, bookmarks and instructions for printing.

**Local launcher.** If the browser restricts local HTML, run `python3 play.py --guide` from the extracted folder. Windows users can use `py play.py --guide`. The launcher requires Python 3.9+ and its standard library. It opens `http://127.0.0.1:8765/` on your own computer. Omit `--guide` for the game only, or use `--panoramas` for the gallery. Only the selected HTML documents and their game links are served. Add `--no-browser` to print the address. Press Ctrl+C in the terminal to stop.

**Panoramas.** Open `Meridian-360.html` without WebGL. The images show 20 locations rendered in the game. Drag or use the arrows, pinch or scroll to zoom, and press **M** for the index. **U** looks straight up. **Home** returns to the original view. Press **B** for directional stereo, **Space** to turn slowly or **P** to keep the current view. Tap the scenery or press **H** to hide the controls. Choose **Play here** in the index to open the scene in the neighbouring game. The optional Pocket edition uses lower resolution images.

**Photo spheres.** The separate `Meridian-photospheres.zip` has the same 20 views as silent 8,192 × 4,096 JPEGs. Use a compatible panorama or headset photo viewer and select 360°, 2∶1 and mono. These are still viewpoints.

**Desktop pictures.** `Meridian-4K.zip` contains eight 3,840 × 2,160 JPEGs exported through Photo mode. Find the same viewpoints by name in the 360° gallery, from dawn above Bellwether to Watch Light at night.

**Film.** `Meridian-Travel.mp4` is the compact 1080p edition of *The Hours Between*. The larger `Meridian-The-Hours-Between.mp4` uses a higher bit rate. The two prints have the same 3,750 pictures, original score, chapters and optional English sound captions. A player that cannot read embedded subtitles may accept the separate SRT or VTT file. Watch the film on its own or link it to the live tour as described below.

**Source package.** Run the following in the folder with `package.json`. The tested environment used Node 24 and npm 11. The first install needs access to the npm registry or a populated package cache. All of the processed game assets are supplied.

```sh
npm ci
npm run build
python3 play.py
```

The build writes one file to `dist/index.html`. You may also serve that file with any static web server. The development command `npm run serve` serves the entire dist folder with Python on all interfaces at port 3000. Use the loopback launcher for private local play.

## Your first few minutes

1. **Take a look around.** The City entrance starts beneath the clock in Palm Court. Drag the landscape, turn with the arrow keys or click to capture your mouse. Esc releases it. The wheel zooms. **B** turns on sound.
2. **Meet Basil.** Press **9** for Highlights or click the Meridian emblem. Choose Meet Basil, select Visit and press **X**. Hold **Space** to aim across the lawn. Release to throw. When he brings it back, try a biscuit or walk together.
3. **Play the sky.** In Highlights, visit The first crossing. Press **X**. Watch a pair of humpbacks swim overhead. Play notes with **1–8**, layer a four-bar loop with **R** and save a WAV recording with **W**.
4. **Go up.** Press **M**, select **34 · Haven Balloon**, choose **Travel here** and press **X** at the basket. The cable pays out automatically. **R** stops or resumes the winch. Move around with **A / D**. Use **C** for the outside view and **X** to return to the field.
5. **See the whole station.** Choose **33 · South Terminal**. Use **X** by the survey craft to launch through the lock. Try **C** for the cabin. In orbit, **R** circles the station and **X** returns to the dock. **O** goes straight between the habitat and space.

Press **?** for actions in your current activity. Open the Field guide sections for controller bindings, tips and links to the illustrated map. In **Highlights**, use **S** to save a stop, **L** to choose the lighting and **P** for a postcard. Build an itinerary from 36 destinations and print your own trip card.

## Walk into a film

Press **J** for *The Hours Between*. The live tour uses 25 moving cameras and lasts 2 min 05 s. Press **Space** to pause, **G** to open the scene index, **C** to read sound captions and **H** to hide controls. Use the arrows to change scenes or drag the timeline. **Take control** puts you in the world at that point. Some moving cameras land on a nearby safe path.

For pre-rendered playback, open the scene index and choose **MP4**. Select the included `Meridian-Travel.mp4` or the optional full print. The browser reads only the file you select, on this device. It uses the film for the picture and keeps Meridian’s synchronized score and soundscape. You can still move between scenes and take control. Open **G → MP4 → Use live 3D** to switch back. The film link lasts for the current tab session. The original 175-second tour is still available by opening the game with `?tour=first` and pressing **J**.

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
| 5 / 9 | City guide outings or Highlights. |
| 6 / 7 / 8 | Ghost Signs, Road book or directions. |
| J / ? | Guided tour or controls. |

On a touchscreen, drag the left stick to move and swipe the landscape to look. The right arrows change height, jump or brake. The double arrow boosts speed. Tap the contextual action beside Map. Landscape orientation gives you more room. For a standard gamepad, move and look with the sticks. A jumps or brakes, X interacts, Y changes the view and RB controls cruise. View opens the map and Menu opens settings.

## Finding your way

Open **M** to select any of 41 landmarks or pick a custom point on the surface. Drag, pinch or use the zoom buttons. With the map focused, use the arrow keys to pan, plus and minus to zoom, Home to locate yourself and Enter to choose the center. Zoom in to separate nearby stops and see individual shop entrances, parked cars and local landmarks.

- **Travel here** goes straight to the selected location. A custom surface point starts in low flight.
- **Set bearing** keeps you where you are and adds a direction and distance. Click the bearing to clear it.
- **Drive** appears for reachable road routes. Follow the last stretch on foot. Brake or steer to take over.
- **Save position** keeps the latest 24 distinct saves. Pick one in the list beneath **Recall** and press **Recall**. It stores a location and supported travel states such as your seat on a train. Time, weather and the surrounding world continue separately.

The game uses browser storage for saved locations, controls, favourite stops, tour stamps, minigame records and other activity progress. Storage belongs to the browser profile and address, including the port. A **Session** label means the current position was retained in memory only. Photographs in the gallery, a borrowed car’s parking spot, lights and similar changes are temporary. Keep your downloaded JPEGs.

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
| 35 | Explore Bellwether, follow a tram, try the model railway or take a photo assignment for Lucent. Use **5** for the 30 City guide outings. |
| 36–39 | Find Sunbow, the Orangery, High Wire and Lantern Walk. |
| 40 | Visit Peach Oaks Fair. Ride the Sun Wheel and Flying Mares. Try Ring Toss or Lucky Star, then see the flying trapeze in Violet Comet. |
| 41 | Take Firecrest or Kingfisher through the Lantern Islands. Transfer at Citrine. Borrow a bike, climb Watch Light or take flowers to one of seven gardens. |

The station also has 602 mill villages. Zoom in on the map to find their grain elevators. The surrounding road network carries you from farmland to larger settlements.

## Light, sound and pictures

Press **T** to change the hour, day length, weather, field of view and flight speed. Try the wet streets in Port Aurora after dark. The music setting controls when the score plays. Choose **Always** with sound enabled to hear the selected tour score while you explore. The weather system includes rain and lightning. Choose Clear if you want to avoid storms.

**Shift + P** freezes a scene for composition. Drag to frame, tap to focus, or adjust focal length, aperture, focus, exposure, white balance and color profile. Select an aspect ratio and an image size up to 3,840 pixels. **P** saves a JPEG. **I** opens the last five photographs and lets you return to a location. The pictures also appear in Lightwell Gallery.

**360°** in Photo mode, or **O** while the camera is open, photographs the entire scene from the same eye. Choose 2,048, 4,096 or 5,120 pixels across and take the panorama. The camera keeps the selected exposure, white balance and profile and levels the horizon. It uses deep focus. Preview with the mouse, touch or arrow keys. Save a 2∶1 GPano JPEG for a compatible viewer. Alternatively, turn to a view you like and choose **Save viewer**. That HTML file opens at your selected angle and lets someone else look around without installing the game. Custom photographs are silent.

## Performance and scope

The standalone file is about 125 MB and uses considerably more memory while running. First load includes terrain preparation, texture decoding and shader compilation. Hardware acceleration matters. A software-only browser can take a minute or more to start and may pause the first time you enter a new environment.

Adaptive quality reduces cost in motion and sharpens the picture when you stop. On slower machines choose **Smooth** or **Low** under **T → Render quality**. Try **High** or **Ultra** on a fast graphics card. If the graphics context is lost, close other 3D tabs and reload. For a quick way home, open Controls and choose **Haven Ridge**.

Meridian is an original, single-player exploration prototype. It uses procedural terrain, repeated building families, local detail and simplified distant geometry. Many roadside homes and shops can be entered. Other structures have exterior geometry only. People use short written exchanges. Vehicles, collision, weather, gravity, water and wildlife are approximations. Expect some intersections between objects, changes in detail as you approach, frame-rate variation and repetition over long distances. The film was rendered frame by frame and its frame rate is independent of interactive performance.

## For developers

The source archive contains all runtime assets for the game. It excludes the finished MP4s and panorama negatives. The live tour works without either. Building does not regenerate the optional models, sample banks, maps or film. See [testing and reproduction](TESTING.md), [field guide production](guide/README.md) and [credits](CREDITS.md). The included third-party notices cover [Three.js](THREE-LICENSE.txt) and [fflate](FFLATE-LICENSE.txt).

