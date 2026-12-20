// In shelf order from left to right, looking into the booth.
// Stall numbers on the map and signs both use this order.
const names = [
  'Apricots|Nectarines|Victoria|Damsons|White peach|Saturn',
  'Pink pomelo|Seville|Eureka|Valencia|Key lime|Yuzu',
  'Sweet pea|Magnolia|Peony|Stock|Camellia|Poppy',
  'Brioche|Madeleine|Palmier|Cinnamon|Orange bun|Galette',
  'Pitcher|Tankard|Milk jug|Tea urn|Water pot|Coffer',
  'Gala|Pear|Russet|Lemon|Tomato|Green gold',
  'Bucatini|Radiatori|Penne|Fusilli|Orzo|Rigatoni',
  'Sunshine|Parrot|Scarlet|Viridiflora|Fringed|Triumph',
  'Ceylon|Cacao|Bergamot|Assam|Earl Grey|House roast',
  'Plum|Peach|Apricot|Lime|Berry|Pear',
  'Hazelnut|Rose|Coffee|Lemon|Melon|Vanilla',
  'Ginger|Blood orange|Bitter lime|Vanilla|Rose soda|Pear fizz',
  'San Marzano|Citrina|Green pear|Sweet pepper|Piccolo|Costoluto',
  'Eight grain|Fig loaf|Rye|Levain|Ciabatta|Oat sour',
  'Glaze|Salt clay|Citrine|Oxide|Persian blue|Milk white',
  'Anemone|Dahlia|Poppy|Zinnia|Rose|Cosmos',
]
export const units = [
  'kilo',
  'kilo',
  'stem',
  'each',
  'each',
  'kilo',
  'bag',
  'stem',
  'tin',
  'jar',
  'scoop',
  'bottle',
  'kilo',
  'loaf',
  'each',
  'stem',
]
export const labels = names.flatMap((line, i) =>
  line.split('|').map((name, j) => {
    const whole = [3, 2, 1, 1, 12, 2, 3, 2, 4, 3, 2, 1, 2, 4, 22, 1][i]
    const number = whole * 0.76 + ((j * 17 + i * 51) % 27) * 0.057
    const price = (Math.round(number * 10) * 0.1).toFixed(1) + '0'
    return { name, price, unit: units[i], index: i * 6 + j }
  }),
)
export function tickets(g) {
  const mono = 'bold 13px monospace'
  for (let { name, unit, price, index } of labels) {
    g.save()
    g.translate(128 * (index % 16), 2048 + 64 * Math.floor(index / 16))
    g.fillStyle = '#142027'
    g.fillRect(0, 0, 128, 64)
    g.strokeStyle = '#e8c382'
    g.lineWidth = 1.4
    g.strokeRect(5.5, 5.5, 117, 53)
    g.textAlign = 'center'
    g.fillStyle = '#fffae2'
    g.font = 'bold italic 21px Georgia,serif'
    g.fillText(name, 64, 29, 106)
    g.font = mono
    g.fillStyle = '#ffe496'
    g.fillText(price + ' / ' + unit, 64, 48, 102)
    g.restore()
  }
}
