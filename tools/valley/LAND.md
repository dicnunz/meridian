# Streets and their edges

The settlement and street charts share metre coordinates on the inside of Meridian's rotating shell. The X coordinate wraps every 30,000π metres. Street edges, tree wells, ramps, lights and actor placement all have to agree as the view crosses that seam. The shared chart uses the wrapped town index for seeds and the current unwrapped position for geometry.

## Crossing a street

The four corners each carry two independent crossing ramps. The corner curve and the straight frontage sections share control points. Each crossing has a detectable surface with small raised dots, a low lip and a return into the higher coping stones. The arc leaves the road below visible. Its asphalt, channel and joints need to match the curve in both ground shaders.

Each active paving tile is also a contact surface. The client bins its original four-vertex faces in squares five metres wide. The visible index buffer changes when the camera turns. Retaining the positions lets the player step backwards and feel the same surface. The final contact is the higher of the paved point and the rest of the existing world, including bridge approaches. A lower-priority deck estimate applied last can erase the curb. On a pedestrian the same contact also governs the slope used by the ankle. Releasing the tile removes its references from the bins.

## Light and gardens

Commercial frontage records travel with the foundation data. A light is a finite stretch of shop glass, indexed by actual position and orientation. The nearest lit stretches spill onto the stair, curb, a passing person or a car. Night tests include both a dry metered bay and a rain-wet crossing. The eight closest sources have a fixed rendering cost. They complement street lamps.

Where two street surveys meet, trees fill the odd lots between the last shop and the first houses on the outer streets. Keep a setback in front of private entrances, short return hedges, openings along the footway and a wider space around mature trees. The grade comes from the same height field as the road. A secondary layer of stems, shoots and blossoms streams near the viewer. Farther away the main hedge remains in the regular street mesh. There is no new biome menu or navigation layer.

## Repeating checks

Run these at the repository root with the supplied assets. The road checks run on the real production height field. The browser audits run in a full WebGL2 session.

- `node tools/valley/roads/corners.js` compares the repeated vertices of curved paving, face winding and the height of both ramps.
- `node tools/valley/roads/soles.js` uses streamed surface meshes, tests contacts on both sides of the circumference seam, checks the lower shore and simulates removal of every active tile.
- `node tools/valley/roads/windowLight.js` follows the same routes across the two copies of the settlement and checks the selected panes.
- `node tools/valley/roads/gardens.js` checks all surveyed suburban approaches for setbacks, trees, trunk-to-hedge clearances and repeatability.
- `node tools/valley/roads/checkPacking.js` compares worker cargo with the uncompressed builder, including both the fast and near-detail passes.
- `tools/valley/crosswalk.js` issues movement controls to the game. Each pass walks or runs four crossings. The two browser audit inputs are `{"audit":"crosswalk","i":26,"j":-7}` and `{"audit":"crosswalk","i":14,"j":-29}`. The simulation rates test input and collision across frame lengths. They do not measure display rate.

## Lawns and garden borders

The gravel sheet's spare alpha holds the clipped grass scan. Both render paths evaluate the blade response on the original terrain coordinates. This keeps the blades anchored during camera turns, streaming and changes in internal resolution. The full path adds a second scale from the same sheet.

The near borders include cupped flowers, open daisies and spotted tubular flowers with buds. Their colours and spacing follow the property seed. The second texture coordinate carries both the lateral coordinate and the attachment height on the stem. The head, sepals and side leaves can follow the same wind at their joints without a new vertex attribute. At high longitudes, two adjacent horizontal positions can be nearly 4 mm apart. The smallest attachment geometry takes that spacing into account.

- `node tools/valley/roads/turf.js` checks the grass mask across buildings, pavements and approaches.
- `node tools/valley/flowerCheck.js` compares 256 borders in the two mesh builders at large coordinates. It checks triangle area, UV continuity, sockets and the relative wind motion at each attachment.
- `tools/valley/flowerRig.js` substitutes one surveyed plot for development comparisons in an open browser. Rebuild the game and verify it without substitutions before releasing.

## Village commons

The routes run through empty spaces in the existing village plan. A gap in one row of shops need not be aligned with one in the next. Measure the walls, existing street trees and furniture on both sides before drawing the path. Store both offsets to the nearest eighth of a metre. Compute the curves in road coordinates with the shear of the return street. Use the perpendicular distance for the gravel, the grass cut, walking surfaces and planting. The foot traffic shares the centreline, then swings round at the ends to join the pavement.

1. Run `node tools/valley/roads/through.js` to survey. Reject a change to the checked-in layout unless deliberate. The route map is independent of the trees and flowers along the path itself, so improving the garden does not change the survey. The `--save` option explicitly regenerates the table.
2. Run `node tools/valley/roads/walkGreens.js --tiles`. Test the full route including each street approach against the actual geometry of potential obstructions, along with ground, footwear and vegetation. Save the points of view for browser testing.
3. Run `node tools/valley/roads/throughWalkers.js`. Test both directions of each pedestrian circuit, pace and turn continuity and position on the path.
4. In the WebGL2 studio run `{"audit":"greenWalk","key":14688,"frozen":true}` and repeat with key 14690. The horizon and position come from moving the player with the normal walking and running controls. The audit does not set a target display rate.

## Outer approaches

Use the original station along the town's east or north survey line to select the polynomial interval. Use the actual road ordinate and its derivative to position the frontage and to offset a parked car, a kerbside tree or a pedestrian. Transform back to the local sheared chart only at the end. On the outer approaches these two charts can differ by more than sixty metres. This also affects the smaller sites between streets. Check each footprint against the actual road and reserve the full front walk if the foundation is shortened to fit a slope.

* Run `node tools/valley/roads/approaches.js` to compare the whole set of 832 approaches to the independent projection used by road traffic. It also measures footprint corners, parked cars, street furniture and pedestrian routes.
* Run `node tools/valley/roads/gardens.js` to check gaps between plantings, adjacent buildings and roads. Run `node tools/valley/roads/licenses.js` after any change to plot allocations. A new distribution changes the order of neighbouring business names.
* On the built client in the studio run `{"audit":"driveTown","frozen":true,"hz":60}`. The eight steering tests use four locations that were obstructed. Set `"renders":4,"shot":true,"out":"driveby"` for real cockpit shots and GL checks. A test step measures simulated time, independent of the display rate.

## The backs of the houses

The back of each building uses the same station, bay centres and dimensions as the front. Its local positive z axis faces out into the garden. Each proposal allows the facing neighbour the same depth, plus its existing front garden. The deeper of two proposals has therefore tested at least the final clearance of both. This keeps the result independent of which tile the worker sees first.

Where clearance and grade permit, an entrance takes the place of a window on the ground floor. The doors here are closed. At each proposed landing, test the grade at the centre and both edges. Lower steps get equal rises to the terrain at the middle of the bottom lip. Measure the remaining drop on both sides independently. Most of the small architectural details stream with the front doors and planting, while the steps, handrails and raised beds take part in physical contact. The shorter grass between the houses uses the contact field in the street page. Its four samples include the nearest paving edges even as the camera moves between pages.

1. Run `node tools/valley/roads/rearSurvey.js` to test steps, roads, adjacent plots and the station seam. It writes a set of ground-level arrival positions to `qa/lab/stepIns.json`.
2. In the studio run `{"audit":"stoopWalk","frozen":true}` on a fresh production build. Repeat with `"group":"county","cases":[12,13,15,23,32]`, `"group":"arcade","cases":[97,101,104,105,106]` and `"group":"ribbon","cases":[1818,1820,1821,81835]`. This uses the walking controls in both directions at three simulation rates. Review the remaining drop, camera excursion and end positions.
3. Run `node tools/valley/roads/lawnCheck.js --all` to sample the growing area on streamed contact pages in the villages. Also recheck `walkGreens.js --tiles`, `checkPacking.js`, `windowLight.js` and `soles.js` after changes to back gardens.
4. Run `node tools/valley/flowerCheck.js` after changes to cut flowers. This covers the small planters and the taller street borders at the largest station coordinates.
5. Run `node tools/valley/roads/estateBudget.js` on Node 24 after the survey to compare transfer sizes at twelve stops with and without the rear geometry. The comparison uses a process-local module hook to omit the rear call on the second copy of the tile builder. It leaves the actual source untouched.

Run `node tools/valley/roads/tJunctions.js` after changes to junctions, signs or tree placement. It checks the front face area, verifies the arrow at the end of Pump House Lane, tests five positions across every board against pavement and roadside obstacles, and rebuilds nearby vegetation tiles to check clearance across tile edges. The placement pass rejects a tree only after its random choices are complete so that the next tree keeps its original position.
