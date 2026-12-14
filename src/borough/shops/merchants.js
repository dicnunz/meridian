import { townNumbers } from './address.js'
import { hash } from '../../land.js'
import { trade, guilds } from '../trades.js'
const { floor } = Math
const split = (s) => s.split('|')
const firms = [
  'Good Margins|A Brief Visit|The Uncut Page|Telltale|North of Noon|The Blue Pencil|Fernleaf|On Paper|Lighthouse Press|Passing Notes|Stargazer|Little Red Hen|Light Reader|Pica|Off Campus|Red Freight|The Long Shelf|The First Line|Bright Type|The Alcove|Bookmarks|Four Editions|In Small Print|One More Chapter|Counterfoil|Second Reading|The Longhand|Cinnabar|Backlist|Illustrated|The Fold|Unbound|Offset|Recto & Verso|Loose Leaf|Four Volumes|Clothbound|The Dry Pen|Footnotes|Turn the Page|Faraway',
  'Harvest Moon|The West Cellar|Many Vines|Bottle Green|The Round Vat|Juniper Hall|Early Harvest|Stone Fruit|Soft Rain|Table Wine|The Vintage|To the Lees|Salt & Cask|Bottleglass|Red Leaves|Old Stock|At the Spout|Graft|Trellis Hill|Pressed Fruit|The Larder|Winter Pear',
  'Tuberose|Windflower|Fresh Cut|Symmetry|A Field Apart|The Marigold|Blackthorn|Sweet William|Knotgrass|The Flower Box|Orchid Room|Morning Fog|Open Petal|Wild Thyme|Acanthus|Lucerne|Larkspur|In Bloom|Honeybee|Garden Path|Saffron|The Vine Door',
  'Blue Selvedge|Twine|The Cutting Room|Wool & Weft|Russet|Fold & Pleat|Cambric|Forty Yards|Poplin|Gold Thread|Brocade|Argyle|Thistledown|Flying Shuttle|Copper Silk|The Loom|Madder Rose|Soft Linen|Calico House|Indigo|Periwinkle|The Swatch',
  'Rise Early|The Oven Door|Brown Butter|Rye Society|The Proving Tin|Sugar & Salt|Poppyseed|A Little More|Dawn Roll|Wild Grain|Cinnamon Star|The Tin Loaf|Early Bird|Sticky Bun|Brioche|Hot Cross|The Millstone|Puff Pastry|Round & Rye|The Kneading Bowl|Lemon Tart|Paris Bun',
  'Current|The Reflector|Luminette|Canopy Light|Dappled|Prism House|Hearthlight|Illumine|The Glass Shade|Small Hours|Lamplight|North Beam|Tungsten|Chandelier Row|Leadlight|Brass & Glass|Pale Sun|Under the Eaves|Warm White|Arc Light|The Glowworm|Soft Brass',
  'All Hours|Second Bell|At the Chime|Late Again|The Hour Hand|The Flywheel|Half Past|A Fine Balance|Fifteen Minutes|The Black Dial|On the Dot|Brass Movement|Golden Hour|The Time Loft|First Light|Precise|Blue Minute|Watch Key|West Meridian|Silver Bell|In Good Time|Last Tick',
  'Seam & Sleeve|The Pinstripe|Morning Coat|Navy Blue|The White Button|Black Tie|Well Fitted|Upper Hem|Tweed & Silk|The South Lapel|The Fitting Room|Top Hat|Buttonhole|Finishing Touch|The Cotton Reel|Bowline|Fine Gauge|The Silk Knot|After Five|Bespoke|The Dress Rail|Houndstooth',
  'Porcelain Blue|The Kiln Door|Tin Glaze|River Clay|Vessel|The Good Earth|The Clay Room|Slow Wheel|Earthen|A Pinch of Salt|Fire & Water|The Black Bowl|Sienna|Terracotta|Slipware|Amber Glaze|The Tea Set|Blue Willow|Glaze Test|Orange Peel|One Handle|Hand Thrown',
  'Table Twelve|The Wake Up|Smoke & Sugar|Rise & Grind|The Steam Press|Half a Cup|A Warm Place|The Counter|High Roast|Dark Honey|Five Tables|Little Birch|A Quiet Minute|Morning Shift|The East Window|Roast House|Brown Paper|The Daily Cup|Good Company|Up Early|Small Batch|Stone Street',
  'Flash Powder|Silver Salt|The Stop Bath|Picture Post|Still Life|Night Shift|Fast Glass|Lens Cap|In Focus|Skyline Film|Softbox|Blue Negative|Light Leak|The Focal Plane|Red Lamp|Little Darkroom|Film & Paper|The Print Shop|Tripod|Sightline|Open Shutter|Field Camera',
  'The Blue Wall|Off Centre|Corner Studio|Still Water|Distant Land|Ochre|The Long View|Umbra|Lakeside Arts|Exhibition Room|The White Line|Brushwork|Yellow Dust|The Plinth|Unframed|Last Drawing|Inner Light|Sight & Sound|Point of View|The Easel|Daylight Room|Wet Paint',
].map(split)
const suffix = [
  'Books|Bookshop|Library|& Sons|Booksellers|Press|Editions|Fine Books|& Co.',
  'Cellars|Vintners|Wine|Bottles|Fine Wines|Ales|& Co.|Wines',
  'Flowers|Gardens|Floral|Florist|& Fern|Bouquets|Blooms|Petals',
  'Textiles|Cloth|Fabrics|Drapers|Silks|Cotton|Mill|Linen',
  'Bakes|Bakery|Bread|Cakes|Pastry|Bakehouse|Bakers|Ovens',
  'Lighting|& Brass|Lamps|Electric|Lights|Luminaire|Lamp Co.|Glass',
  'Clocks|Time|Watches|Clockworks|& Son|Timepieces|Repairs|Watch Co.',
  'Tailors|Atelier|Suits|Studio|& Sons|Dress|Tailoring|& Daughters',
  'Pottery|Ware|Works|Porcelain|Ceramics|Clay|Glaze|Kilns',
  'Roasters|Coffee|Coffee Co.|Café|Roastery|Espresso|Beans|Coffee Bar',
  'Camera|Optical|Photo|Film|Photo Lab|Cameras|Optics|Photographic',
  'Fine Art|Studio|Gallery|Arts|Prints|Frames|Art House|Atelier',
].map(split)
export const lines = [
  'NEW & USED BOOKS|BOOKS & STATIONERY|INDEPENDENT BOOKSELLERS|FINE EDITIONS|BOOKS AND MAPS|BOOKS FOR ALL AGES',
  'LOCAL WINES & CIDER|BOTTLE MERCHANTS|WINE & PROVISIONS|VINTNERS|WINE CELLARS',
  'SEASONAL FLOWERS|PLANTS & CUT FLOWERS|BLOOMS DELIVERED|FLORIST|FRESH FROM THE GROWERS',
  'DRAPERY  •  FABRICS|SILKS & LINENS|CLOTH MERCHANTS|WOOL  •  COTTON  •  SILK|FABRICS BY THE METRE',
  'BREAD & PASTRY|CRAFT BAKERS|FRESH BREAD DAILY|BREAD  •  CAKES|BAKERY & PATISSERIE',
  'LAMPS & FITTINGS|LIGHTING WORKS|LAMPS MADE TO ORDER|LIGHTING AND REPAIR|HANDMADE LIGHTS',
  'WATCHES & CLOCKS|CLOCKMAKERS|SALES AND REPAIRS|WATCHMAKERS|CLOCKS REPAIRED',
  'FINE TAILORING|MADE TO MEASURE|TAILORS|BESPOKE CLOTHING|ALTERATIONS',
  'HANDMADE CERAMICS|STONEWARE & GLASS|POTTERS|PORCELAIN|CERAMICS STUDIO',
  'COFFEE ROASTERS|COFFEE & CAKE|SEASONAL COFFEE|ESPRESSO BAR|FRESH ROASTED COFFEE',
  'CAMERA SUPPLIES|OPTICAL WORKS|PHOTO LAB|PRINTS & PROCESSING|CAMERAS AND LENSES',
  'PAINTING & SCULPTURE|CONTEMPORARY ART|ART DEALERS|PRINTS & DRAWINGS|ART GALLERY',
].map(split)
const owners = split(
  'Adel|Aitken|Akino|Alden|Allard|Ames|Amiri|Aoki|Arden|Arlo|Armitage|Atwood|Baird|Baker|Balsam|Barros|Basu|Bean|Beck|Bell|Benoît|Bishop|Blair|Bose|Bowen|Bradley|Brandt|Breuer|Brooks|Burke|Byrne|Byron|Calder|Calvo|Campbell|Cao|Carson|Castro|Chai|Chang|Chen|Cho|Chou|Chua|Clarke|Clyde|Cohen|Cole|Cooper|Corbin|Cruz|Dahl|Dale|Daniel|Das|Davis|Delgado|Deng|Diaz|Dinh|Doyle|Drake|Du|Dubois|Dufour|Duke|Eaton|Ellis|Emery|Eren|Everett|Faber|Fang|Farr|Faye|Finch|Flores|Flynn|Ford|Fox|Franklin|Frost|Fuji|Gale|Gao|Garcia|Ghosh|Gill|Glass|Gould|Grant|Gray|Green|Gupta|Hall|Han|Hart|Hassan|Hayes|Hill|Hirano|Ho|Hoang|Holt|Hsu|Hu|Hughes|Imai|Inoue|Iqbal|Isaac|Ito|Jain|James|Jang|Jansen|Jiang|Jones|Jordan|Joshi|Kane|Kato|Kaur|Kaya|Kenny|Kim|King|Klein|Knoll|Kumar|Kwon|Lam|Lane|Lang|Larsen|Laurent|Le|Lee|Lewis|Li|Liao|Lima|Lin|Long|Lopez|Lowe|Lu|Lund|Ma|Mack|Malik|Mann|Martin|Mehta|Meyer|Miller|Mori|Morris|Moss|Muir|Murray|Nakamura|Nash|Nelson|Neri|Ng|Nguyen|Noor|Nova|Ochoa|Olsen|Ortiz|Owens|Pace|Page|Park|Patel|Perry|Pham|Phillips|Pike|Pires|Quinn|Rai|Rao|Ray|Reed|Reyes|Reza|Richards|Rivera|Robinson|Rossi|Roy|Ruiz|Santos|Sato|Scott|Sethi|Shah|Shaw|Shen|Silva|Singh|Smith|Soto|Stone|Sun|Suzuki|Tan|Tang|Tate|Taylor|Teo|Thomas|Till|Tran|Turner|Ueda|Vale|Vega|Walsh|Wang|Ward|West|White|Williams|Wong|Wood|Wright|Wu|Xu|Yamamoto|Yang|Yates|Yoon|Young|Yu|Zaidi|Zhang|Zhou|Zimmer',
)
const places = split(
  'Alder|Almond|Alpine|Amber|Apple|Arcade|Aster|Atlas|Aurora|Autumn|Azure|Bamboo|Basin|Beacon|Beech|Birch|Blackbird|Bluebell|Bluebird|Brass|Bridge|Briar|Brick|Brightwater|Café Hill|Canal|Cedar|Cherry|Chestnut|Cinder|Clover|Comet|Copper|Crescent|Dahlia|Dale|Dockside|Dover|East Hill|Elm|Evergreen|Fairfield|Finch|Five Oaks|Foundry|Foxglove|Garden|Glasshouse|Glen|Goldfinch|Grove|Harbour|Hazel|Heather|Heron|Highland|Holly|Iris|Ivory|Juniper|Kingfisher|Laurel|Lemon|Lily|Linden|Little Oak|Magnolia|Maple|Market|Meadow|Merlin|Mill|Moon|Museum|New Town|Northgate|Oak|Olive|Orchard|Palm|Pear|Pebble|Pepper|Pier|Pine|Plaza|Poplar|Quarry|Quay|Railway|Reed|Ridge|Rose|Rosebay|Rowan|Rush|Sandpiper|Selene|Silver|South End|Sparrow|Spruce|Starlight|Station|Summer|Summit|Sunrise|Swallow|Swan|Theatre|Third|Tulip|Union|Vale|Valley|Victory|Violet|Walnut|Warwick|West Hill|Willow|Windmill|Winter|Wren',
)
const initials = 'ABCDEFGHIJKLMNOPRSTVWY'
export const favoured = new Map([
  [311488, 'Morning Service'],
  [405504, 'Silver & Light'],
  [315520, 'Half Moon'],
  [409664, 'Velvet Reed'],
  [409602, 'Tuck & Fold'],
  [311426, 'Aster & Pear'],
  [405505, 'Afterglow'],
  [315521, 'The Decanter'],
  [311489, 'Shuttle House'],
  [311425, 'West Arcade'],
  [405506, 'North Star'],
  [409601, 'Chapter Nine'],
  [315459, 'Fine Line'],
  [405697, 'High Sun Bakery'],
  [311424, 'Good Grain'],
  [409600, 'The Golden Loom'],
  [315584, 'Blackbird'],
  [405568, 'East Cask'],
])
const select = (arr, v, h, tryAgain = 0) => arr[floor(hash(v, h, 24772 + tryAgain) * arr.length)]
function fill(v, number, used) {
  const b = v.block,
    seed = b.id,
    t = v.code
  const presets = firms[t]
  let s = favoured.get(seed)
  if (s) return s
  if (number < presets.length) return presets[number]
  for (let i = 0; i < 80; i++) {
    let a = select(owners, seed, 1, i),
      d = select(owners, seed, 2, i),
      y = select(places, seed, 3, i)
    let c = select(suffix[t], seed, 4, i),
      k = hash(seed, 5, 5280 + i)
    let letter = select(initials, seed, 6, i)
    let name
    if (k < 0.133) name = a + ' & ' + d
    else if (k < 0.222) name = letter + '. ' + a
    else if (k < 0.307) name = a + (a.endsWith('s') ? '’' : '’s')
    else if (k < 0.401) name = a
    else if (k < 0.67) name = a + ' ' + c
    else if (k < 0.885) name = y + ' ' + c
    else name = y
    if (
      name.length < 4 ||
      name.length > 20 ||
      name.endsWith(' & ') ||
      a === d ||
      y === c ||
      a === c ||
      used.has(name)
    )
      continue
    return name
  }
  throw Error('No shop name for ' + seed)
}
export function directory(stock, street = townNumbers(stock)) {
  const stores = stock.filter((b) => b.facade.market).map((b) => ({ block: b, code: trade(b) }))
  const used = new Set([...favoured.values(), ...firms.flat()])
  stores.sort((a, b) => hash(a.block.id, 335) - hash(b.block.id, 335))
  const seq = Array(12).fill(0)
  for (let v of stores) {
    const b = v.block,
      k = v.code
    const number = seq[k]
    if (!favoured.has(b.id)) seq[k]++
    v.name = fill(v, number, used)
    used.add(v.name)
    v.line = select(lines[k], b.id, 964)
    v.style = floor(hash(b.id, 7256) * 16)
    v.address = street.get(b.id)
    v.number = v.address.n
    v.guild = guilds[k]
  }
  stores.sort((a, b) => a.block.id - b.block.id)
  stores.forEach((v, i) => {
    v.tile = i
  })
  return stores
}
