# Motion and exposure

There are two different effects on a travelling frame. Between draws, the game keeps a short history of where each piece of scenery was on the curved floor. During an exposure, the game integrates the light along the local path of each visible point. These operations share the projection math. The exposed image never goes back into the history buffer.

* The shutter opens for up to 7.33 ms. A complete streak spans at most 1.25 percent of the height, with less movement around the point of regard. Seven weighted samples are filtered after a partial linearisation of display light.
* A turn about a fixed eye sweeps both sides of a railing in unison. Running introduces parallax. Compare depth when mixing these samples and keep the operator and instruments out of the streaks.
* Inside the car, the dashboard, wheel and driver's hands use the near part of the depth buffer to keep scenery out. Recover the original distance using the corresponding compact, reverse or logarithmic depth transform. Filter in seat coordinates and reject old samples when the wheel or needle crosses a marking. These surfaces only participate in stabilisation at reduced resolution.
* During pursuit the renderer has the car's transformation in both frames. Invert its position on the cylinder, its bank, its suspension and its heave, then project the local coordinates back to the last image. The piece of road next to the wheel stays in the world frame.
* At the Waterworks each driver has a separate clock. Transform the visible point from the camera to station coordinates, find the nearest spindle, rotate through the signed angle since the prior frame and transform the displacement back. The painted white arc slows with steam admission, coasts to rest and accelerates on reopening. The third engine is cold. A tapered volume around each wheel and a soft tolerance for depth quantisation limit the effect to the rim and spokes. Overlap at the hub or a blade passing in front of a pipe is approximate. The operator's hand retains its near-depth protection.
* The moving and intermediate renderers share the existing presentation draw. At native size the shutter uses a separate unjittered pass for a moving camera or a close view of a turning flywheel. It skips other static frames, native frames over 2,560 × 1,440 pixels in area, reduced frames over 3.12 megapixels, long pauses, hard cuts and the system's reduced-motion setting. Transfers back to the stationary view do not accumulate a trail.

All samples come from the active frame. A box around the die approximates the silhouette of the car. The car's individual tyres, changing dents and individually moving bystanders have no velocity buffer, so occlusion, newly revealed material and independent motion remain approximate. This is a presentation effect. It does not change the time step, input, collision or the aiming ray.

## Reproducing the checks

Run `node tools/valley/wheelSweep.js` for the match between the transforms of the actual wheel mesh and the velocity calculation. This evaluates both sides of all four engines during shutdown and restart at eight intervals from 1/144 to 1/12 s. It measures displacement in space, before depth quantisation, sector coverage and filtering. For the fixed-eye test compare a moving rim with the overhead pipes, railing and the third engine.

```json
{"audit":"rolling","out":"shutterRim","scale":1,"count":3,"hour":16.11,"start":3.26,"rate":30,"yawRate":0,"at":[43.53,-25811.58],"yaw":-0.27,"pitch":0.047,"fov":63,"frozen":true}
```

Run `node tools/perf/rays.js` for the stationary world and `node tools/valley/exposure.js` for suspension, cuts, native frames, accessibility and timing. To reproduce the visual check in Chromium, give the studio these lines with a freshly built game. The two images for each pose share the same simulation, history, shadows, screen and exposure meter. Only the last draw is repeated. The control has zero shutter duration.

```json
{"audit":"rolling","frozen":true,"count":5,"start":17.231,"scale":1,"at":[43.615,-25813.385],"yaw":-0.211,"pitch":-0.071,"lamp":true,"rate":60,"yawRate":1.374,"out":"nativeTurn"}
{"audit":"rolling","frozen":true,"count":5,"start":17.231,"scale":0.556,"at":[43.615,-25813.385],"yaw":-0.211,"pitch":-0.071,"lamp":true,"rate":30,"yawRate":2.32,"out":"mobileTurn","keys":["KeyW"]}
{"audit":"rolling","frozen":true,"count":4,"start":17.231,"scale":0.558,"at":[43.615,-25813.385],"yaw":-0.211,"pitch":-0.071,"lamp":true,"rate":60,"yawRate":1.374,"out":"reducedTurn","reduced":true}
{"audit":"rolling","frozen":true,"count":5,"start":31.723,"scale":1,"at":[1.867,-25180.44],"yaw":-0.394,"pitch":-0.148,"drive":{"v":26,"model":5,"chase":true,"paint":6},"hour":16.512,"keys":["KeyW","KeyD"],"rate":30,"yawRate":0,"out":"pursuit"}
```

The rates are simulation inputs. Readback and capture on software GL do not establish device frame rates.

For the cabin test in the same studio, use the following line. Each receipt includes the coordinate system, per-frame exposure and speed. A negative first dimension designates the cabin. A positive one denotes a tracked car with its physical width.

```json
{"audit":"rolling","frozen":true,"count":11,"start":31.723,"scale":0.56,"at":[1.867,-25180.44],"yaw":-0.394,"pitch":-0.216,"drive":{"chase":false,"v":18,"model":5,"paint":8},"hour":14.34,"keys":["KeyW","KeyD"],"rate":48,"yawRate":-0.26,"out":"cabinTurn"}
```
