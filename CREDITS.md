# Meridian credits

Meridian is an original rotating habitat and exploration prototype. The terrain, architecture, procedural trees, clouds, vehicles and observation balloon were made for this project, along with the sound design and camera paths. The deer were modeled and articulated for Meridian. The arrival scene, destination photographs, wall prints, postcards and television footage come from the game itself.

The bundled renderer uses [Three.js](https://threejs.org/), under the [MIT license](THREE-LICENSE.txt). The game unpacks its embedded data with [fflate](https://github.com/101arrowz/fflate) by Arjun Barrett, distributed with Three.js under the [MIT license](FFLATE-LICENSE.txt).

## Textures

The following photographic materials are from [Poly Haven](https://polyhaven.com/license) under CC0.

- [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) by Rob Tuytel
- [Aerial Rocks 01](https://polyhaven.com/a/aerial_rocks_01) by Rob Tuytel
- [Asphalt 02](https://polyhaven.com/a/asphalt_02) by Rob Tuytel
- [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) by Rob Tuytel
- [Grass Ground](https://polyhaven.com/a/grass_ground) by Charlotte Baglioni
- [Gravel Road](https://polyhaven.com/a/gravel_road) by Amal Kumar
- [Grey Roof 01](https://polyhaven.com/a/grey_roof_01) by Rob Tuytel
- [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) by Dimitrios Savva

### Leaves and conifers

The individual blades, compound leaves and needle clusters in the procedural canopy use the diffuse and opacity scans for [Island Tree 02](https://polyhaven.com/a/island_tree_02), [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree) and [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) by Rob Tuytel and Rico Cilliers from Poly Haven (CC0). Run `tools/grow.sh` to regenerate the eight terminal sprays, tree meshes, sky exposure, and three views per crown.

## Character geometry

The residents use head geometry, adult proportions and facial movements adapted from [MakeHuman hm08, macrodetails and expression units](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data), released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) in September 2020. The source files credit Manuel Bastioni, Data Collection AB, Joel Palmius and Jonas Hauquier. The game crops and blends the meshes and uses the eye closure, eyebrow lift, mouth corner puller and mouth parling shapes.

Additional head textures and hair are adapted from the [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html), credited to makehuman_system under CC0. This includes the head portions of 12 young and old adult skin textures, the short01–04, bob01–02, afro01, ponytail01, braid01 and long01 hairstyles, eyebrow001, eyebrow003, eyebrow007, eyebrow011, eyelashes01 and eyelashes02. Meridian's preparation scripts `tools/faces.py` and `tools/portraits.py` bind the hair to the adapted skulls and convert the face, brow, lash and hair maps into two compact atlases.

The street wardrobe adapts the same CC0 system collection. It uses male_casualsuit02, 03, 05 and 06, male_elegantsuit01, male_worksuit01, female_casualsuit01, female_sportsuit01, shoes01, shoes02, shoes03 and shoes05, plus hands and forearms adapted from hm08. `tools/wardrobe.py` fits them to two adult frames, extends the running top, edits materials and binds the cloth to the joints. `tools/tailor.js` prepares distant views with [meshoptimizer](https://github.com/zeux/meshoptimizer) from Three.js.

The rig, gait, sports and travel gear, hats, additional accessories, expression timing, gaze and rendering were made for Meridian.

### Surface atlas

The wood, cloth, stone, iron and straw surfaces use color and normal maps from [Poly Haven](https://polyhaven.com/license) under CC0. The offline build tiles, normalizes and packs the maps.

- [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey) by Rob Tuytel
- [Plank Flooring 02](https://polyhaven.com/a/plank_flooring_02) by Dario Barresi, Dimitrios Savva
- [Wood Table Worn](https://polyhaven.com/a/wood_table_worn) by Dimitrios Savva, Rico Cilliers
- [Kitchen Wood](https://polyhaven.com/a/kitchen_wood) by Rob Tuytel
- [Rough Linen](https://polyhaven.com/a/rough_linen) by colormass, Rico Cilliers
- [Fabric Pattern 05](https://polyhaven.com/a/fabric_pattern_05) by Rob Tuytel
- [Quatrefoil Jacquard Fabric](https://polyhaven.com/a/quatrefoil_jacquard_fabric) by colormass, Rico Cilliers
- [Fabric Leather 02](https://polyhaven.com/a/fabric_leather_02) by Rob Tuytel
- [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall) by Amal Kumar
- [Wood Peeling Paint Weathered](https://polyhaven.com/a/wood_peeling_paint_weathered) by Rob Tuytel, Dimitrios Savva
- [Brick Wall 003](https://polyhaven.com/a/brick_wall_003) by Rob Tuytel, Dimitrios Savva
- [Rustic Stone Wall](https://polyhaven.com/a/rustic_stone_wall) by Dimitrios Savva
- [Withered Grass](https://polyhaven.com/a/withered_grass) by Charlotte Baglioni
- [Reed Roof 04](https://polyhaven.com/a/reed_roof_04) by Rob Tuytel
- [Concrete Floor Worn 02](https://polyhaven.com/a/concrete_floor_worn_02) by Dimitrios Savva
- [Worn Corrugated Iron](https://polyhaven.com/a/worn_corrugated_iron) by Jenelle van Heerden, Dimitrios Savva

### Scanned and modeled objects

The following [Poly Haven](https://polyhaven.com/license) CC0 objects are reduced, relit and instanced throughout the habitat. The source geometry, texture maps and garden masks are processed by `tools/objects.py` and the Three.js copy of meshoptimizer.

- [Rubber Boots](https://polyhaven.com/a/rubber_boots) by L
- [Garden Gloves 01](https://polyhaven.com/a/garden_gloves_01) by Satyaki Mandal
- [Watering Can Metal 01](https://polyhaven.com/a/watering_can_metal_01) by Charles Nderitu
- [Garden Hose Wall Mounted 01](https://polyhaven.com/a/garden_hose_wall_mounted_01) by Kuutti Siitonen
- [Mantel Clock 01](https://polyhaven.com/a/mantel_clock_01) by Yann Kervran, Rico Cilliers
- [Wicker Basket 01](https://polyhaven.com/a/wicker_basket_01) by Kuutti Siitonen
- [Food Apple 01](https://polyhaven.com/a/food_apple_01) by Oliver Harries
- [Bananas](https://polyhaven.com/a/bananas) by Alexander Shulha
- [Fishermans Hat](https://polyhaven.com/a/fishermans_hat) by PierreB3D
- [Pot Enamel 01](https://polyhaven.com/a/pot_enamel_01) by Kuutti Siitonen
- [Antique Ceramic Vase 01](https://polyhaven.com/a/antique_ceramic_vase_01) by James Ray Cock
- [Potted Plant 04](https://polyhaven.com/a/potted_plant_04) by James Ray Cock
- [Metal Toolbox](https://polyhaven.com/a/metal_toolbox) by Mateusz Sadek
- [Wooden Crate 01](https://polyhaven.com/a/wooden_crate_01) by James Ray Cock
- [Wine Barrel 01](https://polyhaven.com/a/wine_barrel_01) by James Ray Cock
- [Wooden Barrels 01](https://polyhaven.com/a/wooden_barrels_01) by James Ray Cock
- [Folding Wooden Stool](https://polyhaven.com/a/folding_wooden_stool) by Ulan Cabanilla
- [Metal Jerrycan Green](https://polyhaven.com/a/metal_jerrycan_green) by Ulan Cabanilla
- [Tool Cart](https://polyhaven.com/a/tool_cart) by Savva Zakharov
- [Portable Generator](https://polyhaven.com/a/portable_generator) by James Ray Cock
- [Compost Bag 02](https://polyhaven.com/a/compost_bag_02) by Satyaki Mandal
- [Metal Jug](https://polyhaven.com/a/metal_jug) by Anzor Lezhava
- [Vintage Oil Lamp](https://polyhaven.com/a/vintage_oil_lamp) by Monsta3D
- [Metal Tool Chest](https://polyhaven.com/a/metal_tool_chest) by Yann Kervran, John Hutcheson
- [Boulder 01](https://polyhaven.com/a/boulder_01) by Rico Cilliers
- [Rock 07](https://polyhaven.com/a/rock_07) by Jenelle van Heerden
- [Tree Stump 01](https://polyhaven.com/a/tree_stump_01) by Rob Tuytel
- [Dead Tree Trunk](https://polyhaven.com/a/dead_tree_trunk) by Rob Tuytel
- [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) by Amal Kumar
- [Flower Gazania](https://polyhaven.com/a/flower_gazania) by James Ray Cock, Jenelle van Heerden
- [Flower Heliophila](https://polyhaven.com/a/flower_heliophila) by Jenelle van Heerden
- [Shrub 01](https://polyhaven.com/a/shrub_01) by Rico Cilliers
- [Baseball 01](https://polyhaven.com/a/baseball_01) by Rico Cilliers
- [Baseball Bat](https://polyhaven.com/a/baseball_bat) by Enrique Martín
- [Wooden Picnic Table](https://polyhaven.com/a/wooden_picnic_table) by Ulan Cabanilla
- [Painted Wooden Bench](https://polyhaven.com/a/painted_wooden_bench) by Kirill Sannikov

## Landscape surfaces

CC0 photography and tangent-space normals from [Poly Haven](https://polyhaven.com/license) were packed into two seamless atlases.

- [Leafy Grass](https://polyhaven.com/a/leafy_grass) by Charlotte Baglioni
- [Sparse Grass](https://polyhaven.com/a/sparse_grass) by Amal Kumar
- [Forest Ground 05](https://polyhaven.com/a/forest_ground_05) by Charlotte Baglioni
- [Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02) by Rob Tuytel
- [Damp Beach Sand](https://polyhaven.com/a/damp_beach_sand) by Dimitrios Savva
- [Coast Sand 03](https://polyhaven.com/a/coast_sand_03) by Rob Tuytel
- [Dry River Pebbles](https://polyhaven.com/a/dry_river_pebbles) by Amal Kumar
- [Mossy Rock](https://polyhaven.com/a/mossy_rock) by Rob Tuytel
- [Snow 02](https://polyhaven.com/a/snow_02) by Rob Tuytel
- [Asphalt Snow](https://polyhaven.com/a/asphalt_snow) by eye-candy.xyz
- [Dark Rock 02](https://polyhaven.com/a/dark_rock_02) by Amal Kumar
- [Aerial Rocks 02](https://polyhaven.com/a/aerial_rocks_02) by Rob Tuytel
- [Farm Soil](https://polyhaven.com/a/farm_soil) by Amal Kumar
- [Worn Asphalt](https://polyhaven.com/a/worn_asphalt) by Amal Kumar
- [Grass Path 3](https://polyhaven.com/a/grass_path_3) by Rob Tuytel
- [Coast Sand Rocks 02](https://polyhaven.com/a/coast_sand_rocks_02) by Rob Tuytel

## Household furnishings

The following models and textures are from [Poly Haven](https://polyhaven.com/license) under CC0. Meridian packs the materials into an atlas and uses reduced meshes adapted to the home layouts.

- [Sofa 02](https://polyhaven.com/a/sofa_02) by Kirill Sannikov
- [Sofa 03](https://polyhaven.com/a/sofa_03) by Fran Calvente
- [Sofa 01](https://polyhaven.com/a/Sofa_01) by Kirill Sannikov
- [Painted Wooden Sofa](https://polyhaven.com/a/painted_wooden_sofa) by Kirill Sannikov
- [Throw Pillows 01](https://polyhaven.com/a/throw_pillows_01) by Serhii Khromov
- [Desk Lamp Arm 01](https://polyhaven.com/a/desk_lamp_arm_01) by Yann Kervran, Kuutti Siitonen
- [Book Encyclopedia Set 01](https://polyhaven.com/a/book_encyclopedia_set_01) by John Malcolm
- [Dining Chair 02](https://polyhaven.com/a/dining_chair_02) by James Ray Cock
- [Dining Table](https://polyhaven.com/a/dining_table) by Aron Łyczek
- [Modern Coffee Table 01](https://polyhaven.com/a/modern_coffee_table_01) by Amin
- [Coffee Table 01](https://polyhaven.com/a/CoffeeTable_01) by Fernando Quinn
- [Modern Arm Chair 01](https://polyhaven.com/a/modern_arm_chair_01) by Vibrant Nordic
- [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) by Rico Cilliers
- [Gothic Bed 01](https://polyhaven.com/a/GothicBed_01) by Kirill Sannikov
- [Alarm Clock 01](https://polyhaven.com/a/alarm_clock_01) by Yann Kervran, James Ray Cock
- [Electric Stove](https://polyhaven.com/a/electric_stove) by Kuutti Siitonen
- [Classic Nightstand 01](https://polyhaven.com/a/ClassicNightstand_01) by Kirill Sannikov
- [Modern Ceiling Lamp 01](https://polyhaven.com/a/modern_ceiling_lamp_01) by James Ray Cock
- [Television 01](https://polyhaven.com/a/Television_01) by Gabriel Radić
- [Side Table 01](https://polyhaven.com/a/side_table_01) by James Ray Cock
- [Wooden Bookshelf Worn](https://polyhaven.com/a/wooden_bookshelf_worn) by Ulan Cabanilla

## Grove Market

The market stalls use additional CC0 scans from [Poly Haven](https://polyhaven.com/).
The packed models and texture atlas were made with `tools/market.py`.

- [Food Avocado 01](https://polyhaven.com/a/food_avocado_01) by Oliver Harries
- [Food Lime 01](https://polyhaven.com/a/food_lime_01) by Oliver Harries
- [Food Lychee 01](https://polyhaven.com/a/food_lychee_01) by Oliver Harries
- [Pears Asian 01](https://polyhaven.com/a/food_pears_asian_01) by Amal Kumar
- [Food Pomegranate 01](https://polyhaven.com/a/food_pomegranate_01) by Oliver Harries
- [Food Ginger 01](https://polyhaven.com/a/food_ginger_01) by Oliver Harries
- [Food Kiwi 01](https://polyhaven.com/a/food_kiwi_01) by Oliver Harries
- [Lemon](https://polyhaven.com/a/lemon) by Kuutti Siitonen
- [Sweet Potato](https://polyhaven.com/a/sweet_potato) by Jan Martens
- [Yellow Onion](https://polyhaven.com/a/yellow_onion) by Kuutti Siitonen
- [Wicker Basket 02](https://polyhaven.com/a/wicker_basket_02) by Kuutti Siitonen
- [Plastic Crate 02](https://polyhaven.com/a/plastic_crate_02) by Fabi_G
- [Coffee Cart 01](https://polyhaven.com/a/CoffeeCart_01) by Joe Seabuhr
- [Hamburger Buns](https://polyhaven.com/a/hamburger_buns) by Alexander Shulha
- [Carrot Cake](https://polyhaven.com/a/carrot_cake) by Greg Zaal, James Ray Cock
- [Strawberry Chocolate Cake](https://polyhaven.com/a/strawberry_chocolate_cake) by Kuutti Siitonen
- [Brass Vase 04](https://polyhaven.com/a/brass_vase_04) by Rico Cilliers
- [Ceramic Vase 01](https://polyhaven.com/a/ceramic_vase_01) by James Ray Cock
- [Planter Pot Clay](https://polyhaven.com/a/planter_pot_clay) by Amal Kumar
- [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01) by James Ray Cock
- [Hand Truck](https://polyhaven.com/a/hand_truck) by Mutanzom3D
- [Painted Wooden Chair 01](https://polyhaven.com/a/painted_wooden_chair_01) by Kuutti Siitonen
- [Worn Metal Rack](https://polyhaven.com/a/worn_metal_rack) by Luca B

## Music

*An Acre of Sky* and *The Hours Between* are original compositions for Meridian. The acoustic
instruments use [VS Chamber Orchestra, Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e)
by Versilian Studios under [CC0](https://github.com/sgossner/VSCO-2-CE/blob/440300901dfe9275fd84e0b7763af1f8443ae62e/LICENSE).
Sam Gossner and Simon Dalzell recorded the samples. Elan Hickler of
Soundemote edited the samples. The handwritten performance, tuning, synthesised
layers, reverb and mix are in `tools/acre.py`, `tools/performance.py` and
`tools/score.py`. The film's environmental effects were synthesised
separately using `tools/place.py`. In-game sounds respond to the player.

For *The Hours Between*, `tools/halfLight.py` arranges fifty bars around
passages of *One Bell*, *Along the High Wire* and *Basin Window*.
`tools/cues.js` takes notes, timings and positions from the world simulation.
`tools/solos.py`, `tools/foley.py` and `tools/evening.py` render the instruments,
environment and separate film and game mixes. The contact sheet in the player
uses frames from the same in-engine tour.


## Forest floor

The following CC0 scans from [Poly Haven](https://polyhaven.com/license) supply the fronds, stems, groundcover and dead wood. The game adapts individual specimens into two levels of detail and packs the coverage masks into a shared texture. The source preparation is in `tools/woodland.py`.

- [Fern 02](https://polyhaven.com/a/fern_02) by Rob Tuytel and Rico Cilliers
- [Nettle Plant](https://polyhaven.com/a/nettle_plant) by Rob Tuytel and Rico Cilliers
- [Grass Bermuda 01](https://polyhaven.com/a/grass_bermuda_01) by Rico Cilliers
- [Grass Medium 01](https://polyhaven.com/a/grass_medium_01) by Rob Tuytel and Rico Cilliers
- [Grass Medium 02](https://polyhaven.com/a/grass_medium_02) by Rico Cilliers
- [Weed Plant 02](https://polyhaven.com/a/weed_plant_02) by Rob Tuytel and Rico Cilliers
- [Dry Branches Medium 01](https://polyhaven.com/a/dry_branches_medium_01) by Rico Cilliers
- [Flower Empodium](https://polyhaven.com/a/flower_empodium) by Jenelle van Heerden and Rico Cilliers


## The First Crossing

The public sculptures in Bellwether use geometry from eight [Poly Haven](https://polyhaven.com/license) CC0 models. Meridian adapts the tabletop figures to monumental scale, welds the meshes, bakes occlusion, and supplies new metal finishes, mounts and inscriptions. The figures can be prepared with `tools/gardens/casts.py` and `tools/gardens/chase.js`.

- [Horse Statue 01](https://polyhaven.com/a/horse_statue_01) by Rico Cilliers
- [Bronze Whale Statue](https://polyhaven.com/a/bronze_whale_statue) by Tina
- [Bronze Ray Statue](https://polyhaven.com/a/bronze_ray_statue) by Tina
- [Concrete Cat Statue](https://polyhaven.com/a/concrete_cat_statue) by Riley Queen with guidance from Rico Cilliers
- [Bull Head](https://polyhaven.com/a/bull_head) by Tina
- [Carved Wooden Elephant](https://polyhaven.com/a/carved_wooden_elephant) by Greg Zaal
- [Horse Head](https://polyhaven.com/a/horse_head) by Tina
- [Lion Head](https://polyhaven.com/a/lion_head) by Tina

### Selene Steps

[CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) from NASA’s Scientific Visualization Studio, visualizer Ernie Wright (STC). The brass instrument combines the Lunar Reconnaissance Orbiter Camera (LROC) colour map with the Lunar Orbiter Laser Altimeter (LOLA) elevation map to illuminate craters on the sphere. The two data layers are stored together in `assets/lunation.jpg`. The sculpture’s one-turn-per-day drive and the colour of its light are artistic choices.

## Observatory Park

The mapping data for Mercury, Venus (surface and atmosphere), Earth (day, clouds and city lights), Mars, Jupiter, Saturn, Uranus, Neptune, the Sun, Saturn’s rings and the Milky Way comes from [Solar System Scope](https://www.solarsystemscope.com/textures/), published by INOVE under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The game resamples and packs the body maps into `heliograph.webp` and uses `annulus.png` and `milkyway.jpg` for ring and star data. The hardware, scene, lighting, movement, rendering and observation game are original to Meridian. The museum models use compressed sizes and rotation periods.

The displayed planetary radii, sidereal periods and equatorial gravity values are rounded from the [JPL Solar System Dynamics planetary physical parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html). The exhibits and simulated telescope views are illustrative.

The optical relay also uses the Moon Kit credited above. The telescope simulates satellite transits with illustrative radii and compressed periods and distances. The four Galilean satellites reuse colour-adjusted lunar relief. The Sun uses the IAU nominal radius of 695,700 km. The mounted pictures and poster include abbreviated source notes. Plain JPEG photographs carry their credits in the comment field. Please include the map credits when posting them where image metadata may be removed.


## Haven Water and Power

The surface library uses photographic scans from [Poly Haven](https://polyhaven.com/license), released under CC0.

- [Factory Brick](https://polyhaven.com/a/factory_brick) by Rob Tuytel
- [Worn Tile Floor](https://polyhaven.com/a/worn_tile_floor) by Dimitrios Savva
- [Sandstone Blocks 05](https://polyhaven.com/a/sandstone_blocks_05) by Rob Tuytel
- [Worn Mossy Plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall) by Amal Kumar
- [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) by Rob Tuytel
- [Concrete Floor Painted](https://polyhaven.com/a/concrete_floor_painted) by Rob Tuytel
- [Dirty Concrete](https://polyhaven.com/a/dirty_concrete) by Rob Tuytel
- [Rust Coarse 01](https://polyhaven.com/a/rust_coarse_01) by Dimitrios Savva and Rico Cilliers
- [Weathered Peeling Timber](https://polyhaven.com/a/weathered_peeling_timber) by Dimitrios Savva
- [Concrete Floor Damaged 01](https://polyhaven.com/a/concrete_floor_damaged_01) by Rob Tuytel
- [Worn Concrete Floor](https://polyhaven.com/a/worn_concrete_floor) by Dimitrios Savva
- [Peeling Painted Wall](https://polyhaven.com/a/peeling_painted_wall) by Dimitrios Savva

### Leaves and window gardens

The planters and damp masonry use additional [Poly Haven](https://polyhaven.com/license) CC0 colour, displacement, normal and roughness scans.

- [Yellow Flower Mulch](https://polyhaven.com/a/yellow_flower_mulch) by Dimitrios Savva
- [Concrete Moss](https://polyhaven.com/a/concrete_moss) and [Mossy Rock](https://polyhaven.com/a/mossy_rock) by Rob Tuytel
- [Worn Mossy Plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall) by Amal Kumar

The 36 blade profiles and the associated color, normal, roughness and opacity atlas use the following material scans from [Poly Haven](https://polyhaven.com/license), all released under CC0.

- [Calathea Orbifolia 01](https://polyhaven.com/a/calathea_orbifolia_01), [Anthurium Botany 01](https://polyhaven.com/a/anthurium_botany_01) and [Nettle Plant](https://polyhaven.com/a/nettle_plant) by Rob Tuytel and Rico Cilliers
- [Shrub 04](https://polyhaven.com/a/shrub_04) by Rico Cilliers
- [Searsia Lucida](https://polyhaven.com/a/searsia_lucida) by James Ray Cock and Jenelle van Heerden
- [Periwinkle Plant](https://polyhaven.com/a/periwinkle_plant) by Amal Kumar

### Maintenance stores and equipment

The following [Poly Haven](https://polyhaven.com/license) models and material maps are released under CC0. The station uses locally packed geometry with three levels of detail and physically based surface maps.

- [Portable Welding Cart](https://polyhaven.com/a/portable_welding_cart) by Georgii Gorbunov
- [Old Drill Press](https://polyhaven.com/a/old_drill_press) by Harsh Vardhan Singh
- [Industrial Storage Cart](https://polyhaven.com/a/industrial_storage_cart) by Jule Bielitz
- [Tool Cart](https://polyhaven.com/a/tool_cart) by Savva Zakharov
- [Metal Toolbox](https://polyhaven.com/a/metal_toolbox) by Mateusz Sadek
- [Metal Tool Chest](https://polyhaven.com/a/metal_tool_chest) by Yann Kervran and John Hutcheson
- [Worn Metal Rack](https://polyhaven.com/a/worn_metal_rack) by Luca B
- [Old Military Compressor](https://polyhaven.com/a/old_military_compressor) by Brian Speight
- [Bench Vice 01](https://polyhaven.com/a/bench_vice_01) by Yann Kervran and Antanas Kep
- [Cross Pein Hammer](https://polyhaven.com/a/cross_pein_hammer) by Tics
- [Adjustable Wrench](https://polyhaven.com/a/adjustable_wrench) by Mateusz Sadek
- [Combination Wrench](https://polyhaven.com/a/combination_wrench) by BKS
- [Pipe Wrench](https://polyhaven.com/a/pipe_wrench) by Will Evarts
- [Small Oil Can 01](https://polyhaven.com/a/small_oil_can_01) by Raven van de Werken
- [Oil Tin](https://polyhaven.com/a/oil_tin) by Niklas
- [Garden Hose Wall Mounted 01](https://polyhaven.com/a/garden_hose_wall_mounted_01) by Kuutti Siitonen
- [Metal Jerrycan Green](https://polyhaven.com/a/metal_jerrycan_green) by Ulan Cabanilla
- [Metal Stool 01](https://polyhaven.com/a/metal_stool_01) by Ulan Cabanilla
- [Rubber Boots](https://polyhaven.com/a/rubber_boots) by L
- [Garden Gloves 01](https://polyhaven.com/a/garden_gloves_01) by Satyaki Mandal
- [Wooden Crate 01](https://polyhaven.com/a/wooden_crate_01) by James Ray Cock
- [Wooden Broom](https://polyhaven.com/a/wooden_broom) by Balen
- [Wooden Bucket 01](https://polyhaven.com/a/wooden_bucket_01) by James Ray Cock
- [Power Box 01](https://polyhaven.com/a/power_box_01) by Rico Cilliers and Yann Kervran
- [Portable Generator](https://polyhaven.com/a/portable_generator) by James Ray Cock
- [Metal Office Desk](https://polyhaven.com/a/metal_office_desk) by Ulan Cabanilla
- [Desk Lamp Arm 01](https://polyhaven.com/a/desk_lamp_arm_01) by Yann Kervran and Kuutti Siitonen
- [Binder Notebook](https://polyhaven.com/a/binder_notebook) by DaDrood
- [Vintage Electric Kettle](https://polyhaven.com/a/vintage_electric_kettle) by SV Garip
- [Painted Wooden Chair 01](https://polyhaven.com/a/painted_wooden_chair_01) by Kuutti Siitonen
- [Vintage Telephone Wall Clock](https://polyhaven.com/a/vintage_telephone_wall_clock) by Adrian C
- [Barrel 03](https://polyhaven.com/a/barrel_03) by Serhii Khromov


The short grass between the town pavements uses the red channel of [Grass 004](https://ambientcg.com/a/Grass004) by ambientCG under [CC0](https://docs.ambientcg.com/license/). The 1K colour scan is stored as WebP and shares a texture unit with the gravel surface.
