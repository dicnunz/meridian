# Meridian · Release checks

The Glass Quarter is the second edition of Meridian. The scene files, tests, photographs and guide in this archive describe the same project. The first published edition is separate.

## Where the numbers come from

The development machine ran Linux, Chromium and Playwright. Mesa rendered WebGL 2 in software. The input tests used a real browser with keyboard, pointer and emulated touch. Controller tests injected standard Gamepad API states. Scripted geometry tests used deterministic clocks. The final video prints were encoded independently of interactive performance.

| Area | What was checked | Result |
| --- | --- | --- |
| Unpacked game | Opened both the ordinary game and the gallery through the launcher, then entered the live world at the angle selected in the gallery | [12 browser checkpoints](reports/launcher.json), including a saved balloon flight, a downloaded photograph, an album, a tour and a return to the balloon. Only the three expected document requests were made |
| Movement | Drove the full circumference and checked walking, jumping, swimming, farm machinery, rail, lifts and low-gravity movement | [18 traversal scenarios and 86 grouped checks](reports/travel-checks.json) passed in Chromium |
| World | Full module suite, including extended road, chamber, harbour, crowd, game, landmark and animation checks | [274 checks passed](reports/world.json) |
| City | Every tower in the shop-front sweep | 30,968 buildings and 1,515,344 step samples |
| Countryside | Road centres, offsets and plot boundaries | 602 mill villages, 528.586 km of roads, 3,896,705 road samples and 2,068,616 foundation checks |
| Lantern Islands | Waterbus routes, mooring, bridges and timing | 144,722 timed samples, 7,091,378 hull probes and 868,332 channel and bridge checks |
| Island streets | Merging, opposing and following traffic | 10,704,750 car positions and 678 hire-car merges |
| Island walking | Paths, street crossings, stalls and shopfronts | 329 local routes with 2,248,657 checks. A separate pedestrian routing graph has 1,197 links including 256 crossings |
| Sky organ | Drone clearance and the motion of two shows sampled at 24 Hz | 84,147,840 individual positions across both performances |
| Companion | Routes between real obstacles at multiple walking and running speeds | 744 walk courses and 2,160 extended trail courses |
| Starting points | Keyboard, touch, saved choices, alternate lighting and real Visit actions | All 36 Highlights visits reached their expected activity. 41 viewport sizes covered 2,952 interface states |
| Camera | Desktop Palm Court photographs, cancellation, orientation, six overlapping lenses and restored exposure | 4,096 × 2,048 and 5,120 × 2,560 JPEGs and self-contained HTML viewers. A separate decoder compared 465,708 directions across the two outputs |
| 4K photographs | Stood at eight surveyed places with the simulation clock held and used the in-game camera controls | [Eight original 3,840 × 2,160 JPEG exports](reports/photowalk.json) independently decoded, with exposure and lens metadata checked. All eight returned to the same position and the last image appeared in the album |
| Touch camera | Took a 2,048 × 1,024 panorama at Citrine, returned to the standard camera, reopened the exported viewer and saved a 1,508 × 3,264 crop | All six lens comparisons passed. Two follow-up tests covered 18 quick swipes, 36 immediate button presses and two exports |
| Gallery | Reopened each standalone gallery with WebGL disabled | [Full](reports/gallery.json) and [Pocket](reports/pocket.json) each have 20 scenes. Each index passed 15,000 control checks at 50 screen sizes, including a touch-to-keyboard handoff after Escape. Synthetic projection tests compared 10,583,928 pixels to known directions |
| Guide to game | Searched for the film, opened a panorama and followed a guide link to Victory Lawn in a running game | [147 links to 99 distinct targets](reports/guide-launch.json), a playable sky organ, eight played notes, a 15-second 44.1 kHz stereo WAV and a photograph in the album |
| Field guide | Browser layouts, maps, page edges, landmarks and destinations | [28 printed pages](reports/guide.json), 85 bookmarks, 173 internal PDF links, 125 search entries and 147 direct travel links |
| Film | Full decode, seek, contrast, chapters, sound captions and audio loudness | [Master](reports/master.json) and [compact](reports/travel.json) each decoded 3,750 pictures, 25 chapters and 25 captions. Both measured −16.8 LUFS and −2.5 dBTP |
| Film in the game | Wrong file, both local MP4s, sound, captions, pause, return to Palm Court, natural finish and switch back to live scenes | [28 seeks and no reported page errors](reports/linked.json) |

The unpacked game and movement checks ran on the distribution HTML with SHA-256 `0de1a6b94d409240104cbf824698af464cec9f6788a28647496da0325dec8990`. Five browser layouts with hardware graphics disabled showed the WebGL recovery instructions without overflow. A separate camera fixture passed 866 button bounds and hit checks across 38 screen sizes.

The extended world run included the gameplay and geometry work through the harbour, Highlights and city fixes. Packaging and camera-input changes were tested separately. The report records development checks across revisions. It does not represent an exhaustive rerun of every browser test on the last byte of the archive.

## Live play on the test machine

I ran the ordinary game at 1,280 × 720 with sound on. The renderer was ANGLE over Mesa llvmpipe, which renders on the CPU. The game took 139.4 seconds to become playable in this run. I visited the city, farm, lake, train, fair, islands and balloon and returned to Haven Ridge. The [full record](reports/live.json) covers 321 drawing frames in 14 samples, with no WebGL errors, context loss or external requests.

These are elapsed times between animation callbacks with indexed drawing on the game canvas. Smaller intervals mean smoother motion. The samples include stalls. They cannot measure presentation on a physical screen.

| Sample | Quality | Frames sampled | Median interval | Longest interval |
| --- | --- | ---: | ---: | ---: |
| Walk in Palm Court | Adaptive | 10 | 487 ms | 1,494 ms |
| Walk at Haven Ridge | Smooth | 18 | 246 ms | 595 ms |
| Drive over Glasswater | Low | 36 | 134 ms | 280 ms |
| Ride the Boreal Line | Low | 31 | 143 ms | 404 ms |
| Turn in the rain at Port Aurora | Low | 25 | 188 ms | 424 ms |
| Look around Peach Oaks Fair | Smooth | 17 | 225 ms | 551 ms |
| Turn toward the harbour at Citrine | Adaptive | 18 | 191 ms | 1,241 ms |

Software WebGL was too slow for fluid play. The longest gap in the entire run was 21.49 seconds between the first two draws after switching to Balanced on the farm. Later draws in that sample ranged from 638 to 948 ms apart. The tests establish which activities ran and how they behaved on this machine. A Mac with hardware acceleration still needs a direct frame-rate test.

## Motion and image quality

- A controlled sweep of 66 street views reduced the combined submitted triangle count from 25.09 to 19.62 million. Each comparison restored the original setting to check repeatability. No compared pixels changed. A second sweep of 60 harbour views reduced the count from 44.22 to 40.71 million with no compared pixels changed.
- At the Smooth setting, scripted camera pans at two angular speeds compared the luminance of registered frames. Temporal reconstruction reduced mean differences from 12.49 to 3.15 and from 8.18 to 2.93 on a 0–255 scale. These are repeatability measurements on those pans.
- The movement test generated keyboard presses between frames. For 100 ms frames, mean timing error fell from 75.09 to 1.76 ms in that case. It cannot shorten the time required to render a frame.
- Use **T → Show frame rate** to inspect frame pacing on your computer. Try Adaptive first. Smooth and Low can help on slower hardware.
- Film playback uses a 30 fps source. On one five-second linked-film sample Chromium counted 151 video frames and four drops. Live movement and frame-by-frame movie rendering have different performance characteristics.

## Reproduction and limits

The packaged source build was extracted to a separate directory. A clean dependency install from the local npm cache and `npm run build` reproduced the playable HTML byte for byte. The six short module checks passed in that directory. An archive check compares each entry with its source, verifies the 8K panorama tags, checks the original JPEGs and their cover image against the camera report, checks each film against its decode report and compares the two sidecar formats.

See [testing and reproduction](TESTING.md) for the main commands and [guide production](guide/README.md) for print instructions. Tests that run automatically use local loopback or isolated fixtures. They do not require access to a public deployment.

The build was exercised in Chromium. The cloud browser's direct local-file policy prevented an automated Finder-style launch. A network-isolated browser exercised the bundled HTML and local workers. The loopback launcher provides a second way to run the same file. Physical macOS hardware, Safari, physical controllers, VR headsets, speaker playback and a discrete GPU were unavailable for verification.

The station uses procedural geometry, repeated architecture, level-of-detail transitions and selected walkable interiors. The harbour and villages have distinct density and traffic rules. A collision sweep samples particular paths, so a clear test does not guarantee every possible approach. Some glass, reflections, rain and camera effects are screen-space approximations. A panorama can show slight differences at lens joins. The film captures an earlier state of the scenery, and its 25 shots do not cover every district.
