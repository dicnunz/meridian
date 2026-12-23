// A register of tenants generated from the survey address. A street in
// an unloaded district must make exactly the same signs as it did last
// visit, regardless of arrival direction or which worker makes the shop.
import { streets } from '../roads/state.js'
import { nodeKey } from '../roads/frame.js'
const names =
  'Abbott Adams Adley Ahmed Akers Allen Alvarez Andrews Ansel Archer Arias Arnold Avery Ayala Bach Bailey Baker Banks Barber Barker Barnes Barr Barton Bass Baxter Beck Bell Bennett Benson Bentley Berg Berry Bishop Black Blake Blair Bloom Boyle Brady Brand Brooks Brown Bryant Burke Burns Butler Byrd Cameron Campbell Carey Carl Carr Carter Casey Castro Chan Chen Cho Clarke Cole Collins Cook Cooper Costa Cruz Dale Davis Day Dean Diaz Dixon Doyle Drake Drew Ellis Evans Faulkner Feng Fields Fisher Flores Flynn Ford Foster Fox Francis Frank Fraser Frost Fu Garcia Gardner Gibson Gill Gomez Grant Gray Green Hall Hardy Harper Harris Hart Harvey Hill Hayes Ho Holden Holt Howard Hudson Hunt Hurley Ines Ito James Jang Jones Jordan Kapoor Kelly Kim King Klein Knox Kwan Lam Lane Larsen Lau Lee Levin Lewis Li Lim Lin Lloyd Logan Long Lopez Lowe Lu Lynch Malik Martin Mason Mills Moon Morris Murphy Murray Nash Nelson Ng Nichols North Novak Ochoa Olsen Park Patel Perez Perry Peters Phan Pierce Price Quinn Ramos Reed Reese Reid Reyes Rice Rivera Ross Ruiz Russo Ryan Sato Scott Shah Shaw Silva Singh Smith Soto Stone Tan Tanner Taylor Thomas Tran Turner Tyler Valdez Vega Wang Ward Warren Watts Weber Wells West White Wu Yang Young Yu Zhu Yates York Wood Woods Wynn Yoon Weston Walsh Wallace Walker Wade Vaz Vale Torres Todd Tate Summers Sullivan Santos Rivers Rhodes Reynolds Ramirez Porter Powell Owen Ortiz Oliver Neal Miles Mitchell Miller Meyer Medina May Mack Lucas Lowell Khan Kent Jenkins Ingram Hughes Henry Hahn Marin'.split(
    ' ',
  )
const words =
  'Acorn Alchemy Allium Amber Arcade Arrow Aspen Aster Atlas Autumn Aurora Avenue Axis Azalea Barley Bay Beacon Bee Birch Bird Bluebird Bonnet Bonsai Brass Brick Briar Bright Brim Bronze Brook Brush Bud Cable Cadence Calico Camber Camp Candle Canvas Cape Caravan Cardinal Cedar Chalk Charm Cherry Chestnut Cirrus Clay Clover Coal Cobalt Cobble Coast Comet Compass Coral Cove Crane Creek Crescent Cricket Crown Cypress Daisy Dancer Dawn Daybreak Delta Dew Dove Drift Dune Dust Echo Elm Ember Equinox Etude Falcon Fern Fig Finch Fir Fjord Flint Flora Fog Folio Forest Foundry Fountain Frame Fennel Fernleaf Firefly Garden Gate Ginger Glass Glow Goldenrod Gravel Grove Gull Harbour Harvest Hazel Heather Hilltop Holly Honey Horizon Iris Island Ivy Jade Jasmine Jet Jubilee Juniper Kite Lake Lantern Larch Lark Laurel Lavender Leaf Lemon Linden Linen Loom Lotus Lumen Luna Lyric Magnolia Maple Marble Meadow Mercury Midnight Mimosa Mint Mist Moth Moss Muse Nectar Noon Nova Nutmeg Oak Ocean Olive Onyx Opal Orange Orbit Ore Otter Owl Palm Paper Pearl Penny Pepper Petal Pine Pioneer Plum Pond Poppy Port Prairie Prism Quail Quartz Quay Rain Raven Reedbank Ridge River Rose Ruby Rust Sage Salt Sand Satin Sea Shade Shell Shore Skylark Slate Snow Solar Solstice Song Sparrow Spruce Spring Star Steam Steel Sterling Stream Summer Sun Sunset Swan Sycamore Tangerine Teal Terra Thistle Thorn Tide Timber Tonic Tulip Velvet Vine Violet Vista Wave Willow Wind Winter Wren Yard Zephyr Bellflower Birdsong Bloomfield Brightstar Copper Cotton Dahlia Drizzle Elder Fairlight Feather Fernwood Floodlight Glasshouse Ground Highline Indigo Laurelwood Lilac Marigold Mulberry'.split(
    ' ',
  )
const adjectives =
  'New Old Grand Upper Lower Little Silver Golden Red Green Blue White Black Amber Soft Bright First Last Winter Summer Autumn Spring North South East West High Low Hidden Wild Quiet Gentle Scarlet Ocean Vivid Good Long Short Lucky Early Late Royal Slow Small Common Cool Clear Open Sweet Dark Warm Free True Velvet Urban Rising Shining Wide Cloudy Twin Fine Evening Morning Sunday'.split(
    ' ',
  )
const entities =
  'Star Hills Lane House Fox Horse Finch Sun Garden Corner Road Tree Moon Valley Bridge Bay'.split(' ')
const roots =
  'Ash Black Brent Bright Broad Brook Cedar Chart Clear Clover Cold Cran Crow Deep Deer Drift East Edge Elm Fair Fox Gold Green Grey Hazel Heart Hen Hill Holly Hope King Lake Lang Lime Lin Long Mill Mont Moor North Oak Pine Port Queens Rain Red Rich Ridge Rock Rose Sand Severn South Stone Summer Sun Thorn West White Wild Wind Winter Wood York'.split(
    ' ',
  )
const endings = 'view vale brook point ford more field wick mont dale land burn'.split(' ')

export const signatories = ['Lightwell Gallery', 'Juniper Books', 'The Winter Garden', 'Copper Market']
export const originals = [
  [17, -14, -1, 1],
  [-5, 7, 1, -1],
  [-16, -5, -1, 1],
  [-3, 21, -1, -1],
]
export const arcades = [
  [
    'gallery',
    'Gallery|Photographs|Arthouse|Picture Room|Framing|Photo Studio|Editions|Fine Art|Exhibitions|Darkroom|Collection|Photography|Images|Atelier|Art Space|Print Gallery',
  ],
  [
    'print',
    'Books|Bookshop|Book Room|Booksellers|Books & Maps|Reading Room|Rare Books|Library|Bindings|Book Exchange|Book Hall|Bookstore|Book Co.|Books & Prints|Book Club|Paperback',
  ],
  [
    'florist',
    'Conservatory|Garden Room|Greenhouse|Botanics|Nursery|Palms|Gardens|Botanical Hall|Garden Centre|Hothouse|Plant House|Floral Hall|Botanic Garden|Orchids|Garden Court|Plant Room',
  ],
  [
    'produce',
    'Market|Fruit Co.|Market Hall|Greengrocer|Produce|Orchards|Fruit Market|Vegetables|Farm Shop|Grocer|Green Market|Food Hall|Harvest|Fruit Stand|Farm Market|Provisions',
  ],
].map(([kind, titles]) => [kind, titles.split('|')])
export const specialities = [
  ['print', 'News|Stationers|Press|Daily'],
  ['records', 'Records|Music|Vinyl|Record Shop'],
  ['audio', 'Radio|Hi Fi|Stereo|Audio'],
  ['optics', 'Opticians|Spectacles|Eyewear|Optics'],
  ['camera', 'Cameras|Photo Supply|Film|Lenses'],
  ['time', 'Time|Watches|Watchmaker|Clocks'],
  ['bakery', 'Bakery|Bread|Bakehouse|Breads'],
  ['coffee', 'Coffee|Roastery|Coffee Co.|Beans'],
  ['tea', 'Tea Shop|Tea Room|Tea Co.|Teas'],
  ['confection', 'Confectioners|Sweets|Bonbons|Chocolate'],
  ['pantry', 'Deli|Grocery|General Store|Food Store'],
  ['florist', 'Florist|Flowers|Floral|Blooms'],
  ['produce', 'Farmstand|Fresh Foods|Fruits|Orchard'],
  ['silk', 'Cloth|Textiles|Fabrics|Linens'],
  ['mens', 'Tailor|Menswear|Shirtmaker|Shirts'],
  ['leather', 'Leather|Bags|Luggage|Travel Goods'],
  ['hats', 'Hats|Milliner|Hat Shop|Headwear'],
  ['shoes', 'Shoes|Boots|Footwear|Shoemaker'],
  ['pots', 'Ceramics|Pottery|Porcelain|Stoneware'],
  ['lights', 'Lighting|Lamps|Lamp Co.|Lights'],
  ['motors', 'Motors|Motor Co.|Auto Supply|Motorworks'],
  ['tools', 'Hardware|Tools|Workshop|Supply'],
  ['bikes', 'Bicycles|Cycles|Bike Shop|Cycle Co.'],
  ['strings', 'Instruments|Strings|Guitars|Luthier'],
  ['travel', 'Travel|Tours|Voyages|Travel Bureau'],
  ['boats', 'Boats|Marine Supply|Model Boats|Yachts'],
  ['pastry', 'Cakes|Pastry|Patisserie|Cake Shop'],
  ['pharmacy', 'Pharmacy|Apothecary|Chemists|Dispensary'],
  ['paint', 'Art Supply|Paint|Paints|Artists Supply'],
  ['toys', 'Toys|Models|Toy Store|Hobbies'],
  ['glass', 'Glassworks|Glassware|Crystal|Glass'],
  ['frames', 'Prints|Fine Prints|Posters|Maps'],
].map(([kind, titles]) => [kind, titles.split('|')])

export function houseName(k) {
  if (k < 256) return names[k]
  if (k < 512) return words[k - 256]
  if (k < 1536) {
    const i = k - 512
    return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[(19 * (i & 255) + 7 * (i >> 8) + 5) % 26] + '. ' + names[i & 255]
  }
  if (k < 2304) {
    const i = k - 1536
    return names[i & 255] + ' & ' + names[(i + 37 + 61 * (i >> 8)) & 255]
  }
  if (k < 3328) {
    const i = k - 2304
    return adjectives[i >> 4] + ' ' + entities[i & 15]
  }
  const i = k - 3328
  if (k === 3461) return 'Rook'
  if (k === 3877) return 'Castlemont'
  if (k === 3995) return 'Hillside'
  if (k === 4004) return 'Millhaven'
  return roots[i & 63] + endings[i >> 6]
}
const registers = new WeakMap()
function town(i, j) {
  const net = streets()
  if (!net) return nodeKey(i, j) % 384
  let ids = registers.get(net)
  if (!ids) {
    ids = new Uint16Array(4096)
    let col = 0
    for (let n of net.nodes) if (n && n.flags & 1) ids[n.key] = col++
    registers.set(net, ids)
  }
  return ids[nodeKey(i, j)]
}
const axis = (u) => (u < 0 ? u + 6 : u + 5)
// Each city has at most twelve rows of twelve sites. The centre cross
// belongs to the tramway. Each wall can take two independent leases.
export function siteNumber(i, j, u, v) {
  return town(i, j) * 144 + axis(u) * 12 + axis(v)
}
export function licenceNumber(t, wall, index) {
  const site = siteNumber(t.i, t.j, t.u, t.v)
  return site * 8 + (wall.main ? 0 : 4) + (wall.s > 0 ? 2 : 0) + index
}
// A permutation mixes nearby addresses without assigning two numbers
// to one business. Sixteen or nineteen bits cover the two registers.
function order(id, mask) {
  let n = (id * 278177 + 53941) & mask
  n ^= n >>> 9
  n = (n * 105733 + 7329) & mask
  n ^= n >>> 7
  return n
}
export function shopCard(serial) {
  const code = order(serial, 524287)
  const face = code >>> 12
  const [genre, labels] = specialities[face & 31]
  const brand = houseName(code & 4095) + (serial >= 524288 ? ' & Co.' : '')
  const trade = labels[face >>> 5]
  return { name: brand + ' ' + trade, brand, trade, genre, code, serial }
}
export function hallCard(i, j, u, v, kind) {
  const serial = siteNumber(i, j, u, v)
  const code = order(serial, 65535)
  const [genre, labels] = arcades[kind]
  const brand = houseName(code & 4095)
  const trade = labels[code >>> 12]
  const original = originals.some(([a, b, c, d]) => (a & 63) === (i & 63) && j === b && u === c && v === d)
  const name = original ? signatories[kind] : brand + ' ' + trade
  return { name, brand, trade, genre, code, serial, original }
}

// Paired initials and surnames occupy a separate register on the
// original cross streets. Partners' offsets never coincide with the
// pairs already assigned to the other high streets.
export function partnership(i, j, index) {
  const serial = town(i, j) * 192 + index
  const ticket = shopCard(serial)
  const k = ticket.code & 255
  const h = (ticket.code >>> 8) & 15
  const letter = (n) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[n % 26]
  const brand =
    h < 6
      ? names[k] + ' & ' + names[(k + 11 + 7 * h) & 255]
      : h < 10
        ? letter((k * 3 + 7) % 26) + '. ' + letter((k * 5 + h) % 26) + '. ' + names[k]
        : h < 13
          ? ['North', 'Little', 'Old'][h - 10] + ' ' + names[k]
          : names[k] + [' House', ' Brothers', ' & Son'][h - 13]
  return { ...ticket, serial: 2000000 + serial, brand, name: brand + ' ' + ticket.trade }
}

// Reserve the unused end of the high-street directory for existing
// villages and suburbs. A separate set of trades signs the workshops.
// The allowance follows the type of settlement. A future extension
// can spill into a second register without renumbering its neighbours.
const industries = [
  'Foundry',
  'Distribution',
  'Engineering',
  'Cold Storage',
  'Freight',
  'Joinery',
  'Machinery',
  'Plumbing',
  'Electric',
  'Warehouse',
  'Metalworks',
  'Service',
  'Logistics',
  'Machinists',
  'Mills',
  'Steel',
]
export function ribbonCard(kind, id) {
  if (kind === 'shops') return shopCard(1000000 + id)
  const code = order(id, 65535),
    trade = industries[code >>> 12]
  const brand = houseName(code & 4095) + ' & Sons'
  return { name: brand + ' ' + trade, brand, trade, genre: 'mill', code, serial: 200000 + id }
}
const regions = new WeakMap()
function rangeMap(net) {
  if (regions.has(net)) return regions.get(net)
  let base = 0
  for (const n of net.nodes) if (n && n.flags & 1) base += 144 * 8
  let freight = 0
  const list = []
  let rank = 0
  for (const p of net.plans) {
    if (!p) continue
    const retail = p.mill ? 54 : 324,
      works = p.mill ? 48 : 128
    list[nodeKey(p.i, p.j)] = { base, freight, rank: rank++, retail, works }
    base += retail
    freight += works
  }
  regions.set(net, list)
  return list
}
export function registerOutlets(plan, plots) {
  const net = streets()
  const range = net && rangeMap(net)[nodeKey(plan.i, plan.j)]
  if (!range) return
  let shops = 0,
    works = 0
  for (const b of plots) {
    if (b.kind === 'shops') {
      const id = shops++
      b.tenant = shopCard(
        id < range.retail ? range.base + id : 524288 + range.rank * 512 + id - range.retail,
      )
    } else if (b.kind === 'works') {
      const id = works++
      const serial = id < range.works ? range.freight + id : 65536 + range.rank * 128 + id - range.works
      const code = order(serial, 65535)
      const brand = houseName(code & 4095) + (serial >= 65536 ? ' & Co.' : '')
      const trade = industries[code >>> 12]
      b.tenant = { name: brand + ' ' + trade, brand, trade, genre: 'mill', code, serial }
    }
  }
}

export const departments = {
  print: 'print',
  records: 'album',
  audio: 'music',
  optics: 'craft',
  camera: 'craft',
  time: 'craft',
  bakery: 'pantry',
  coffee: 'pantry',
  tea: 'pantry',
  confection: 'pantry',
  pantry: 'pantry',
  florist: 'florist',
  produce: 'pantry',
  silk: 'silk',
  mens: 'silk',
  leather: 'silk',
  hats: 'silk',
  shoes: 'silk',
  pots: 'craft',
  lights: 'craft',
  motors: 'craft',
  tools: 'craft',
  bikes: 'craft',
  strings: 'album',
  travel: 'poster',
  boats: 'craft',
  pastry: 'pantry',
  pharmacy: 'pantry',
  paint: 'print',
  toys: 'craft',
  glass: 'craft',
  frames: 'poster',
  gallery: 'gallery',
}
