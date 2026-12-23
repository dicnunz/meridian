# Walking

The body moves in metres. Feet, not the viewer's forward axis, determine the start and end of each step. The desired speed falls off towards the side and rear. On a change of heading, planting a foot brakes the previous motion independently of the push in the new direction. Ground acceleration has a finite cap with an exponential tail. Integrate velocity and displacement together. The last clear position at a wall comes from bracketing a support circle, then measuring the free tangent locally. Resolve long walking frames in short pieces so a tread cannot vanish between two tests.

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
