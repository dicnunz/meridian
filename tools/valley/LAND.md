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
