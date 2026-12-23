# Passing weather

In ordinary play the fronts move with the station clock. Follow one from the old intake to Haven Ridge. Early drops come and go, a squall reaches the road, another short shower follows, low sunlight gets under the cloud and the standing water drains away. The timing depends on both the location and which bank has arrived. See [GLASS.md](GLASS.md) for the behaviour of water on the windscreen and window glass.

## Continuity

The player, wiper drive, tyres, sky, pedestrians, land, road sheen, runoff and ears read the same local forecast. One broad pattern takes 1,128 simulation seconds to pass. The following bank has a new angle and strength. In the first cycle at the intake, try 321, 417, 498, 539 and 598 seconds. In the capture harness enable `settings.front` and use weather 0. A fixed weather shot retains its fixed state.

The cylindrical coordinate winds an integer number of times. A short quadrature along a patch's rain history reconstructs the standing film, with continuous evaporation after the rain ends. Sudden changes of viewpoint do not transfer a puddle between districts. The front describes conditions local to the observer. There is no separate weather simulation running in every distant valley. The low-sun rainbows use the viewing direction relative to the sun with spectral separation and an inverted outer arc.

Rain impacts are attached to physical positions in a periodic surface field. A cache moves with the player and only refreshes columns or rows as necessary. The CPU and GPU agree on a droplet centre, active interval and water age before projecting the little crown, ejecta and travelling slope of the water. The far field and economy path use the cheaper surface response. The crown is a small ballistic approximation. It does not integrate a fluid volume at each impact.

## Storm light and sound

The existing lightning generator supplies the sky, the flash illuminating the Waterworks and the moving pressure front. In the hall the second local daylight depth target briefly looks toward the discharge. The main sun projection remains live. Contact detail resumes from a fresh projection and cache when the pulse dies. The second chart includes the metalwork, glass supports, vanes, moving parts and leaf casters. The light can travel through the painted wheel, strike a surface, illuminate haze in its path and appear in a floor reflection. The emitter is approximated by a direction toward the high channel. The room uses the same single soft pulse and reduced-motion behaviour as the sky.

The wide rain wash is joined by seven independent surface impact streams and five local strainer voices. They respond to local shelter, the first dry ground beyond a door, nearby window bays, roof edges and trees at the quay, speed and orientation inside the vehicle. The cabin glass is brighter than the roof lining. Runoff continues with residual water after rain ends. Each arrival excites a short noise burst and damped pressure modes. The stereo delay and power follow the direction, the speed of sound delays the thunder, and a strike can arrive as the storm moves away. A separate audio processor does this at the sample rate. Where the browser blocks loading an audio worklet, short buffers carry the same synthesis. No network access is required.

## Reproduction

```
node tools/valley/frontProof.js
node tools/valley/gearProof.js
MERIDIAN_MESA=1 node tools/valley/splashProof.js
node tools/valley/splashProof.js
node tools/valley/patterProof.js
node tools/valley/drops.js
node tools/rumble.js
node tools/works/closeSun.js
```

The impact check uses WebGL transform feedback for 262,144 candidate sites. The audio checks cover nine rates and two block sizes, a change of bearing in the cabin, driving behind shelter, the two playback paths, loss of air under water, and 955 moving observers after the storm has passed. The shadow test verifies cached projection, texel alignment, the eight survey corners at 143 incoming angles, restoration of draw ranges and reuse of the same texture after the pulse. On the standalone lighting stage, set `PULSE='[0.982,0.432,-0.093,0.667]'` to hold the bright phase for inspection. The last element is its intensity. A normal play session needs no external controls.

## Surface impacts

`node tools/valley/scatterProof.js` compares every live event against an independent CPU reconstruction. The rain hits have a periodic clock with a permuted offset, also used on the ground and in the roof mask. A conservative extra band around the phase boundary covers different floating point contraction in drivers. Separate meshes are uploaded for the scalloped crown and the smaller droplets. This cut the submitted vertex count from 212,557,824 to 38,262,516 across the test route without dropping a live event in 5,904,384 candidates. This measures geometry on this route, not the total cost of a frame.

Run `node tools/valley/eaves.js` on SwiftShader and with `MERIDIAN_MESA=1` to check the envelope of the hangar, two entrance roofs and delivery bay on 3,932,160 points each. The cast paving outside the hall takes a projected reflection and the same ring events as the outside world. Expansion gaps, high spots and the edge of the roof keep the path from flooding evenly. The mirror test in `node tools/works/sight.js` includes cameras on the outer apron.

## Roof drainage

The five shoes in `src/works/conductors.js` supply the rolled lips, arc of each jet, edge of the grating, secondary beads and the local sound. During a squall, each 244 m² half-roof receives the equivalent of 67 mm/hour before the short-term variations. The two large outlets discharge from the lower part of the bore. A circular-segment solve finds the wet chord. The smaller pipes use a round cross section. The stream accelerates and contracts along a ballistic path. Capillary rolls, light scatter, bar wetting and the airborne spray are approximations. The rain and retained surface water control the supply. The audio mixes the arrival of water striking each grate in listener space.

Run `node tools/works/drainage.js` with `MERIDIAN_MESA=1` and `MERIDIAN_MESA=0`. It checks 165,765 hydraulic states, 4,500 repeatable splash populations and 219,600 transformed vertices. The driver readback covers the seating of the stream in each mouth, the joined edges and the clearance of each trajectory within the ironwork. Rebuild the irradiance with the drawings if any of these castings move.
