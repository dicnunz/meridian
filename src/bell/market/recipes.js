import { inMarket } from './visit.js'
// Keep the menu and stamp numbers stable across changes to the shop
// assortments. Numbers 0–7 share pastry moulds with Palm Court. The
// remaining samples live only in the merchants' tasting book.
export const recipes = [
  [0, 4, 'Milk bread', 'Fresh milk loaf', 'Warm pull-apart crumb and a salt crust', 'milkLoaf'],
  [2, 4, 'Almond crescent', 'Market hamper', 'A pocket of ground almonds under the last fold', 'hamper'],
  [3, 4, 'Morning spiral', 'Morning spiral', 'Orange peel, ginger and toasted cinnamon', 'roll'],
  [9, 4, 'Berry tart', 'Fruit tart', 'A layer of cold custard under the berries', 'tart'],
  [10, 4, 'Ribbon cake', 'Celebration cake', 'Sour cherries between two layers of sponge', 'cake'],
  [11, 4, 'Seeded rye', 'Dark rye', 'A dark crust with caraway and sea salt', 'rye'],
  [
    12,
    4,
    'Butter toast',
    'Country or long loaf',
    'The edges still crackle from the grill',
    'loaf baguette',
  ],
  [13, 9, 'Latte', 'Caffè latte', 'Soft foam with a trace of hazelnut', 'cup'],
  [
    14,
    9,
    'Espresso',
    'Demitasse or lever machine',
    'Dark chocolate and a little citrus',
    'espresso blackCup',
  ],
  [
    18,
    9,
    'Filter coffee',
    'Coffee tin or parcel',
    'A light roast with a clean, sweet finish',
    'coffeeTin paperBag',
  ],
  [
    19,
    9,
    'Press coffee',
    'Table press or mill',
    'A full-bodied roast with a hint of smoke',
    'handmill pressPot beans',
  ],
  [17, 4, 'Spiced tea', 'Pantry tin', 'Black tea with lemon and crushed cardamom', 'teaTin'],
  [20, 4, 'Cocoa', 'Pantry box', 'Vanilla and a sprinkle of malt', 'carton'],
  [8, 1, 'Fig preserves', 'Orchard jar', 'Fig jam and orange zest on sourdough', 'preserve'],
  [15, 1, 'Apple juice', 'Orchard press', 'Cold, pale gold and just a little tart', 'cider'],
  [16, 1, 'Grape juice', 'Cellar reserve', 'A deep red pressing from the west terraces', 'reserve'],
].map(([kind, trade, name, hint, note, goods], index) => ({
  kind,
  trade,
  name,
  hint,
  note,
  goods: goods.split(' '),
  index,
  drink: kind >= 13,
  hot: kind >= 13 && kind !== 15 && kind !== 16,
}))

export const kitchen = new Map(recipes.flatMap((r) => r.goods.map((item) => [item, r])))
const key = 'meridian.tastes.1'
// Store the address of the first taste. Multiple sips, other shops and
// later visits leave that first mark intact.
export function tastingBook(storage = () => localStorage) {
  const at = new Array(recipes.length).fill(null)
  let permanent = true
  try {
    const items = JSON.parse(storage().getItem(key))
    if (Array.isArray(items))
      for (let i = 0; i < at.length; i++) {
        const k = items[i]
        if (Number.isSafeInteger(k) && k >= 0) at[i] = k
      }
  } catch {
    permanent = false
  }
  function mark(r, shop) {
    if (!r || at[r.index] !== null || !Number.isSafeInteger(shop) || shop < 0) return false
    at[r.index] = shop
    try {
      storage().setItem(key, JSON.stringify(at))
      permanent = true
    } catch {
      permanent = false
    }
    return true
  }
  return {
    mark,
    at,
    get permanent() {
      return permanent
    },
    get count() {
      return at.reduce((n, k) => n + (k !== null), 0)
    },
  }
}
let book
export const palate = () => book ?? (book = tastingBook())

export function takeOrder(p, article) {
  const r = kitchen.get(article.kind)
  if (!r || p.tasting || !canTaste(p)) return false
  p.tasting = {
    kind: r.kind,
    trade: r,
    shop: article.shop,
    tint: article.tint?.slice(),
    since: p.now,
    biteAt: null,
    sips: 0,
  }
  return true
}

export function canTaste(p) {
  return (
    (inMarket(p) ||
      (p.deck?.suite && !p.lift && p.mode === 'walk') ||
      (p.cafeSeat?.spot?.court && p.mode === 'walk')) &&
    !p.wet &&
    !p.spill &&
    !p.scope &&
    !p.pod &&
    !p.match &&
    !p.yard &&
    !p.chimes
  )
}
