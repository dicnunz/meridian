# Bellwether field notes

A city born on a watershed between two lakes. The working station is a winter garden, market and neighborhood living room. It should be easy to notice the tram from the concourse, cross the arcade and get on it, watch the city go by, get off by the water and walk up a side street on the return. A street photograph from the far end should still identify the building by its roof.

## Survey

The origin of the city is (−18407.769454627694, 8593.75) in longitudinal and axial metres. Negative local Z is north, positive X is east. Existing through roads are 781.25 m north and south and approximately 736.31 m east and west. Existing lake shores are about 1.3 km to the west, and 1.8 km to the east. North and south both climb. All of this remains inside the continuous 94.25 km circumference world.

- Central ridge at +43.25 m with the old station concourse 0.32 m higher. Raise the pavement just enough to reveal a kerb. Preserve the downhill approaches.
- The winter garden is aligned with the station axis, Z −48 to +48. Main nave ±15 m, 30 m clear span, 13 m springline, 26 m crest. Sixteen 6 m structural bays. Western aisle with tram tracks and platform, eastern trading aisle and upper gallery. Covered end portals, east and west arcades. Main end glazing exposes a real city beyond.
- Brass station clock marks the crossing. Street doors open onto a plaza, buskers, bicycles, terraced buildings, deliveries and busier routes. A visitor can reach street level, the upper gallery, the gardens, rail platform, market, service areas and elevated views.
- The principal roof has bidirectional structure. Full-depth trusses, transverse purlins, lantern, vents, gutter, maintenance walk and external flashings. Old green-black iron in a humid room with brass wear where human hands reach. Stone paving reflects lamps and the vaulted roof. Signage uses rich green, cream, amber and enamel orange. Patterns echo the salvaged metalwork.
- Layer work by distance. Silhouette down the length of the habitat, mid-scale blocks and street facades on a moving tram, a few metres of expressive material and movement while walking, hand-scale fittings in reach. Lit window glass, people, public transport and foliage soften the geometry.

## Working notes

Keep the place original. Distinct material language, sound, schedules and small human touches. Separate the camera and light culling tests. Test grade, rails and streets for continuity, doors with real player dimensions and the market from both sides of the light. Plan for weaker GPUs as well as full resolution. Check builds on WebGL, and treat actual smoothness on a visitor's hardware as unknown until measured there.

## Line 1 working plan

A continuous streetcar running north through the west aisle of Bellwether Central. Use a smooth loop and named stops on the elevated terrace and the western shoreline. Establish pedestrian arrival points on the left and right and keep rail clearances generous in the turns.

1. Bellwether Central at x −21.34, z 0
2. North Gate just north of center
3. Glass Market in the northwest
4. Basin Bridge near the old road crossing
5. The Quays at the western shore
6. Foundry Lane in the southwest
7. Mill Park and the formal park approach
8. Exchange Square on the approach from the south

Use this order for newsstands, hand-painted maps, illuminated platform boards, onboard information and captions. The station is a real-world coordinate on the curved surface, not a separately loaded room.

## Exchange program

Use the Glass Exchange and Palm Court as the local place names. Another town already has a café called The Winter Garden. The hall is both a city gathering place and a functioning transport terminal.

- Two shared walking lanes at x ±2.6. Keep the centre at x 0 passable at all times. Cross at the central clock, z 0. Open the view beyond both portals. Leave diagonal sightlines to the western streetcar.
- The eastern fountain at x 8.061, z 0 fills the gap in the garden. Free west side at x −8 opposite the fountain for a street performance. Seating, papers, baggage, displays, umbrella stands and plant labels as accents.
- Four shops at different scales. A small handcart with produce in the main nave, a book stall, an island newspaper and information kiosk and a patisserie arcade facing the covered street.
- Amber lights should be bright enough to read by after dark. The lamps and their reflections mark out the main path to the exit. Retain pools of shadow between them. Bring the acoustic response, weather, rail and PA announcements indoors.
- Clock and papers carry local time, posters advertise destinations, signs and customers direct visitors to real locations. The arcade has floor-level interactions and upstairs terraces with seats, an open landing and a view over the city.
- Check actual gameplay as well as stills. The clearest sign that this is working will be a continuous journey from away in the city to the hall, arcade and gallery or a different part of town, with no map jump, interior loading barrier or interrupted sightline.

## Rights of way

The through roads remain part of the 64-by-64 regional network. Between them, 370 surveyed links join 215 intersections and bound 154 building or garden plots plus two circus islands. Existing highways account for 6.106 km of the 42.894 km centreline length. The form of each block comes from walking the half edges clockwise and following the back of the footway through each corner. This keeps the concave parks, diagonal mews, and skewed road mouths as drawn. The same curves drive pavement, traffic and facade setbacks.

- The station is block 88. The civic gardens and the two streetcar approaches occupy the line of blocks through its heart.
- The waterfront curves continue through a new street on the west shore at +3.625 m. The rail approaches follow an eased embankment, then level off at the station ridge. Beyond the terraces the ground climbs to +58 m on the southeast road.
- The north and south crescents follow large-radius bends around the ends of the central shopping streets. A pair of circles, Lily Circus and Victory Gardens, break the smaller grid. The eastern quarter has a long diagonal. There is space for a larger park on block 129.
- Reproduce the internal working drawing with `node tools/boroughMap.js terrain.rgba plan.svg` after a terrain test. Numbers label blocks. The drawing is generated from the simulation graph.

## Street walls

The title plan provides 2,291 footprints on 133 building plots with courtyards, service yards, through paths and a building line suited to each quarter. Run the development drawing with `--built` after the width to see the arrangement from above. The bright line marks each principal frontage. The height numbers on 40 inner court towers are storeys.

Set the old city around the Exchange and the glass dealers on the west slope. Curve or clip the shop window at a street corner and carry it around the return, fitting the buildings that share the rear wall to the change of angle. Put taller banks in the deep courts on the diagonal east of the Exchange. Seven prow buildings follow the triangular sites. Keep the outer rows of homes and the industrial sheds square even where the roads bend. Bring light into their gardens. Vary the roof line and give people small, individual reasons to care for these places.

## Hollis 150 series

A preserved double-bogie streetcar runs alongside cars and bicycles. The municipal workshop keeps the numbers 151 to 157 on the route. Car 151 has the green lacquer and cream waist of the municipal electric. The others have individual coats of paint. The same porcelain plates, ribbed brass windows, seat fabric, punched ticket and driver's instruments should be recognisable in any of the cars. The cab should be a favourite place to watch it rain. An evening on the running board should be entirely different from a street at noon.

- Local +Z leads, +X points to the motorman's left, doors open on the right. Local y 0 is the top of the running rail. Angle 0 points south. Track distance increases northwards out of the central station. Each bogie follows its two axles independently, with the suspended body on the chord between the bogies. The diamond frame above the roof adjusts to each span wire.
- Double-leaf sliding doors centred at z ±4.296 m. Outside wall at x ±1.254. The first tread reaches out to −1.441 m, leaving a 67 mm gap. Three steps at +0.246 m, +0.457 m and +0.671 m lead up into the car at +0.881 m. Inside, keep a comfortable path the length of the car and both door wells clear.
- Passenger windows under a cream transom run to a rounded nose beginning at ±5.568 m and ending at ±6.411 m. A central windscreen with a single broad wiper, tall corner panes, a lit destination sign, brass-trimmed central lamp, glazed numbers and sweep of gold under the window band. Ventilators, lightning arresters, a clerestory, cabling and collector on the crown of a barrel roof. Lower wood panelling, warm inspection lamps and slatted wooden floor, contrast the bright glass and brass above the seats with dark shadows beneath.
- Retain both central traffic lanes, standing space by the entrances and room for a driver. Clear visual connection from the seat out through the glass, protect the passenger from the weather, and respect the platform and door animations. Leaving the car should be a continuation of the walk, with the destination, service clocks, street and other passengers all remaining in agreement.
