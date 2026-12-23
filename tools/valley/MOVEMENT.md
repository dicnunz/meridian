# Walking

The body moves in metres. Foot contacts determine the start and end of each step. The desired speed falls off towards the side and rear. On a change of heading, planting a foot brakes the previous motion independently of the push in the new direction. Ground acceleration has a finite cap with an exponential tail. Integrate velocity and displacement together. The last clear position at a wall comes from bracketing a support circle, then measuring the free tangent locally. Resolve long walking frames in short pieces so a tread cannot vanish between two tests.

C lowers the hips and bends both legs on foot. C again, a run, or a jump raises them. C in a car is still the chase camera. Space accepts one jump per press. Stepping off a ledge and landing just after a fresh press both have a small grace interval. A jump against a low rail can push off once when clear, or settle on the top edge. A landing compresses the legs, drops the eye briefly, strikes the ground with both shoes and sends a single acoustic event. When the ground is soft or there's water underfoot it can disturb loose material. The little wave fronts are cosmetic. The wetness model does not track displaced water between footprints.

## Regression checks

Run from the project root.

- `node tools/valley/strideProof.js` checks acceleration, short steps along oblique walls, takeoff, eye response and the knee solver.
- `node tools/valley/scuffProof.js` checks throws, impact times and the responses of the wet surface. Use `MERIDIAN_MESA=1` and `MERIDIAN_MESA=0` to compare the browser paths here.
- `npm run build && MERIDIAN_MESA=1 node tools/valley/studio.js 1064 '' intake` opens a controlled browser. Each of the following is a separate input line. Walks follow six routes, including the two flights of stairs, the terrace and the outside approach, in several directions and at different paces. Numeric rates change the intervals between issued controls. They do not measure rendering throughput.

```
{"audit":"groundTruth","verify":true,"walk":"full"}
{"audit":"footRates","rates":[20,24,27,30,35,40,45,48,50,60,72,75,90,100,120,144,165]}
{"audit":"journey","render":true,"verify":true}
{"audit":"perch","verify":true}
{"audit":"stance","out":"strideA"}
quit
```

For faster simulation work a separate instrumented build can skip the first captured frame. Use `MERIDIAN_DRILL=1 MERIDIAN_BUILD=qa/works/tmp/practice npm run build && MERIDIAN_MESA=1 node tools/valley/practice.js`. The isolated output folder is mandatory. Send `{"tag":"first","original":true,"verify":true}` to use the compiled functions. Without `original`, each input reloads four walking functions. Changes elsewhere need a fresh build. Confirm the final controls, collisions, graphics, and sound in the game.

## Field clothing and inspection light

The default first-person body is cut in millimetres in `src/valley/people`. The sleeve and trouser patterns travel continuously across the elbow and the knee. The materials use independent surface coordinates for grain and a measured edge distance for the stitching. A piece number of 27 selects the gloved hand holding the inspection lamp in place of the free right hand on joint 11. Alternate outfits and hand poses for other activities retain their own rigs.

Rebuild `assets/oilskin.bin` with `tools/valley/people/oil.sh 1024` after changing the pattern. This uses Embree 4, a C++20 compiler, OpenMP and the header root in `EMBREE_INCLUDE`. The file contains the vertex count, triangle count and one byte of short-range two-sided visibility per vertex in pattern order. The wardrobe worker shares the result across lighting passes. A mismatch in either count signals a stale bake.

`reach.js` draws the lamp via a low carry to prevent a flip when raising it overhead. The wrist is pulled back on a swept obstruction with the elbow following a second pivot. The camera and the hand withdraw separately. The ray originates at a physical point on the barrel with a final guard against shining through a narrow obstacle. During contact a glove may still brush scenery. The collision shape is approximate.

The hall shadow atlas and the water reflection sample the posed rig. The permanent depth source omits the player. `visitor.js` synchronizes the articulated joint transforms, combines the head and coat and records both ends of each boot in survey space. `soleShade` tapers with the distance to the heel-to-toe segment and its elevation. A step onto a dry stone, a rising foot, the figure under a window beam and a reflection in a puddle all move with the same ankle transform. Reflections of the walker use a simplified diffuse response.

Additional checks

- `node tools/valley/people/fieldProof.js` checks both the shipped geometry and lighting, the exact barrel endpoint and the wardrobe transfer.
- `node tools/valley/armProof.js -v` measures finger-side lens clearance, angular limits, upper and lower link lengths, projection direction, light origin, pose continuity and retraction. Use the worst-case rows to locate a frame.
- `node tools/valley/link.js tailor contact` compiles both variants of the clothing and ground-contact shaders.
- `MERIDIAN_MESA=1 node tools/valley/fitting.js` accepts one JSON request per line for the neutral studio. Example input below. Set `ao` to false while changing the pattern. The studio loads a fresh set of patterns and materials with every line.
- In the game studio, `{"audit":"stance","out":"strideB","lamp":true}` exercises the inspection lamp. A scripted row contains the capture name, seconds elapsed, keys, pitch, optional yaw and optional lamp switch. `{"audit":"reflectWalker","out":"strideP"}` checks the difference made by the character in a pair of mirror renders from one eye pose.

```
{"ao":true,"width":1024,"ss":1.4,"out":"fit","views":{"standing":{"pitch":-1.48},"stride":{"pitch":-1.34,"speed":3,"gait":0.49},"watch":{"local":14,"from":[0.214,0.057,0.184],"to":[0.032,-0.012,0.026],"fov":24},"grip":{"held":true,"parts":[27],"local":11,"from":[0.256,-0.22,0.416],"to":[0.02,-0.095,0],"fov":33}}}
quit
```

## At the wheel

The suspension and the person sitting on it have different responses. Each control step integrates the upper body in the car's local frame. A hard stop loads the diagonal belt. Acceleration loads a stiffer backrest. Side support progressively stiffens, with both shoulders moving relative to the wheel. The two arms solve back to fixed points on the rim. The seat absorbs the onset of short vertical bumps. Collision impulses are in the local forward and lateral axes of the car, so a glancing hit, being struck from behind and braking have different effects.

The driver looks a short way through a turn, returning to the player's own aim at the side window. These offsets never write to the heading, steering, aiming input or track of the car. A camera cut, boarding, cruise or leaving the seat removes them. The system preference for reduced motion removes the added head and shoulder response. The ordinary motion of the car remains visible.

Run `node tools/valley/seatProof.js` for the simulated stop, impulse, grip and clip-plane checks over all eight vehicles, nine control cadences and 132 directions of contact. `node tools/valley/dynamics.js` checks the underlying drive. The studio's `manoeuvre` audit records the cockpit against the rendered eye and accepts `reduced` for system motion preferences. These are bounded motion cues. Neither the camera travel nor the model of occupant restraint predicts a real crash.

## Controller response

The simulation supplies the contact time and motion to the two gamepad motors. A hard landing uses the leading shoe and surface. The valve has a grip and a stop. The car contributes door detents, shifts under load, short suspension and slip events, and collision impulse. The launch uses its fender and spray envelope. The controller is quiet at idle. Pause, disconnect, loss of focus, switching back to pointer control and the browser's reduced motion preference all stop feedback. This uses an optional standard controller actuator. Unsupported controllers still steer.

```sh
node tools/valley/padTest.js
node tools/valley/padTrial.js
```

The first command samples the powered car models at 12 polling frequencies from 10 to 240 Hz, with exceptions and rejected promises for missing actuators. The second exercises the actual browser poll, controller entry, the walk-to-boat contact at Haven Pier, analog trigger travel, a simulated fender strike, pause, resume, reduced motion and disconnect. Both capture actuator commands on simulated controllers. A physical controller will vary in throw and latency.

## Yielding roadside markers

The car tests the white delineators separately from rails, chevrons, lamp standards, signs, fences and bridge edges. Those still stop the car. A low bumper contact bends a light marker in the direction the bumper was travelling. The foot stays fixed, even while the cap lies under a parked car. Reverse and sideways hits work from the same velocity field. After the rear bumper clears the tip the spring overshoots, then settles. Geometry in newly arrived road tiles picks up the motion in progress. The sound has a short stereo click at the reflector and a second lower sound as the plastic folds. Their separation depends on impact speed. A hard collision on the same frame keeps priority on the controller.

- `node tools/valley/guideposts.js 720` checks a sample of road tiles and all six at the works. It checks pedestrians, rigid obstacles, forward, reverse, parking, streaming, the cylinder seam, both vertex layouts, the release and the restored normals.
- `node tools/valley/reflectorSound.js` checks impact side, delayed contact, level, expiry and one event per hit from 22.05 through 96 kHz.
- `node tools/valley/turnTrial.js yardProof --posts` runs two departures in Chromium using the same input stream with a different delay after entering. The first clears the markers. The second crosses three and stops just short of the road.
- The studio audit `{"audit":"flex","out":"spring","frozen":true}` repeats the second drive and reads back the displacements of the six tops from the rendered fencing mesh.
- `node tools/valley/roads/edges.js 1 --strict` checks road furniture along the survey. Power spans use the pole placement rules at both ends, including near the two ends of the habitat.

## Joining the county road

As you turn out of the yard, the flared edge at the T follows the bend of the main road. The top surface and the wheel-height query share the same cross sections. The dampers act after the car finds its new ground height. A single simulation step of lag used to increase the shock over a short change of grade.

Run `node tools/valley/roads/tarmacSeam.js` for the wheel plane, mesh and chart joins. For the two routes through moving traffic, use `node tools/valley/trafficMile.js --all`. It uses the normal start beside the car and takes the same inputs as the Departure recording until the first stop. A test driver then feeds the analogue steering and pedal axes, follows another car beyond a mile, and repeats the drive without reacting to the vehicle ahead. The second run must strike that same car, mark the front and rear bumpers on the correct vehicles, and carry the other car forward while the driver brakes. The seven step rates apply to the drive from the junction. The test driver is absent from the game.
