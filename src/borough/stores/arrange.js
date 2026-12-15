const { pi, PI, sin, cos, abs, min, max, floor, ceil, round } = Math

// Width/depth in metres, followed by the ideal number of layers.
// A shop receives an assortment, not a single product across every bay.
const collections = [
  ['upright', 'book', 'flatBook', 'upright', 'upright', 'newspaper', 'book', 'upright'],
  ['reserve', 'cider', 'cider', 'reserve', 'reserve', 'preserve', 'reserve', 'cider'],
  ['poppies', 'bouquet', 'poppies', 'aloe', 'bouquet', 'daisies', 'bay', 'aloe', 'palm'],
  ['bolt', 'textile', 'bundle', 'spool', 'spool', 'bolt', 'bundle', 'textile', 'checkShirt', 'bolt'],
  [
    'loaf',
    'rye',
    'milkLoaf',
    'hamper',
    'baguette',
    'carton',
    'tart',
    'milkLoaf',
    'rye',
    'carton',
    'teaTin',
    'loaf',
  ],
  ['opal', 'lantern', 'shade', 'libraryLamp', 'shade', 'opal'],
  ['mantel', 'alarm', 'alarm', 'mantel', 'slideCase'],
  [
    'fedora',
    'shirt',
    'slideCase',
    'checkShirt',
    'checkShirt',
    'straw',
    'bundle',
    'fedora',
    'shirt',
    'mannequin',
  ],
  ['bowl', 'urn', 'carafe', 'teapot', 'bowl', 'vase', 'vase', 'urn', 'carafe'],
  [
    'paperBag',
    'beans',
    'cup',
    'coffeeTin',
    'paperBag',
    'blackCup',
    'pressPot',
    'handmill',
    'paperBag',
    'beans',
  ],
  [
    'rangefinder',
    'film',
    'reflex',
    'slideCase',
    'film',
    'telephoto',
    'rangefinder',
    'film',
    'rangefinder',
    'film',
  ],
  ['landscape', 'poster', 'landscape', 'cardRack', 'landscape', 'flatBook'],
]
const specials = [
  ['flatBook', 'newspaper', 'folio', 'book', 'flatBook', 'cardRack'],
  ['cider', 'reserve', 'preserve', 'reserve'],
  ['poppies', 'palm', 'bay', 'bouquet', 'daisies', 'bouquet'],
  ['sewingMachine', 'bundle', 'bolt', 'spool', 'textile'],
  ['hamper', 'cake', 'tart', 'roll', 'milkLoaf', 'baguette', 'hamper'],
  ['shade', 'libraryLamp', 'opal', 'lantern'],
  ['mantel', 'alarm', 'mantel', 'alarm'],
  ['straw', 'mannequin', 'fedora', 'shirt', 'checkShirt', 'slideCase'],
  ['teapot', 'bowl', 'urn', 'vase', 'carafe'],
  ['paperBag', 'handmill', 'cup', 'coffeeTin', 'pressPot', 'blackCup'],
  [
    'tripod',
    'reflex',
    'slideCase',
    'rangefinder',
    'film',
    'telephoto',
    'contactPrint',
    'reflex',
    'rangefinder',
  ],
  ['easel', 'landscape', 'poster', 'cardRack'],
]
const maxLayers = {
  spool: 2,
  shirt: 3,
  checkShirt: 3,
  bundle: 4,
  flatBook: 6,
  film: 3,
  newspaper: 2,
  textile: 2,
  beans: 2,
  carton: 2,
  contactPrint: 2,
  cartons: 2,
  preserve: 2,
  coffeeTin: 2,
  teaTin: 2,
}
const pitch = {
  spool: 0.174,
  bolt: 0.193,
  shirt: 0.319,
  checkShirt: 0.311,
  bundle: 0.324,
  mannequin: 0.421,
  straw: 0.489,
  fedora: 0.421,
  sewingMachine: 0.61,
  poppies: 0.499,
  bouquet: 0.431,
  daisies: 0.383,
  bay: 0.469,
  aloe: 0.4,
  palm: 0.533,
  shade: 0.382,
  libraryLamp: 0.461,
  opal: 0.337,
  lantern: 0.243,
  bowl: 0.361,
  vase: 0.224,
  urn: 0.32,
  carafe: 0.287,
  teapot: 0.439,
  cider: 0.133,
  reserve: 0.148,
  preserve: 0.162,
  coffeeTin: 0.179,
  teaTin: 0.182,
  paperBag: 0.199,
  handmill: 0.366,
  pressPot: 0.376,
  cup: 0.287,
  blackCup: 0.262,
  roll: 0.225,
  tart: 0.326,
  cake: 0.562,
  hamper: 0.574,
  loaf: 0.453,
  rye: 0.456,
  baguette: 0.6,
  milkLoaf: 0.355,
  upright: 0.053,
  flatBook: 0.309,
  newspaper: 0.409,
  folio: 0.421,
  book: 0.229,
  cardRack: 0.417,
  portrait: 0.49,
  landscape: 0.496,
  poster: 0.502,
  easel: 0.661,
  film: 0.137,
  reflex: 0.317,
  rangefinder: 0.303,
  telephoto: 0.184,
  tripod: 0.467,
  slideCase: 0.338,
  alarm: 0.37,
  mantel: 0.493,
  contactPrint: 0.304,
  textile: 0.241,
  carton: 0.223,
  beans: 0.198,
}
const growth = {
  upright: 1.13,
  flatBook: 1.067,
  book: 1.27,
  rangefinder: 1.25,
  reflex: 1.21,
  slideCase: 1.16,
  telephoto: 1.34,
  film: 1.031,
  alarm: 1.19,
  mantel: 1.163,
}

function chooseSlot(rack, a, tag) {
  return a[floor(a.length * rack.roll(tag, 342))]
}
function chooseProduct(rack, tag, middle) {
  const { r, island, framed, behind, level } = rack
  const type = r.code
  const hero = island || framed || (behind && level === 1)
  const list = (hero ? specials : collections)[type]
  if (island && middle) {
    if (type === 10) return 'tripod'
    if (type === 3) return 'sewingMachine'
    if (type === 7) return 'mannequin'
    if (type === 9) return 'handmill'
    if (type === 5) return 'libraryLamp'
    if (type === 8) return 'teapot'
    if (type === 2) return 'bay'
    if (type === 4) return 'cake'
    if (type === 0) return 'folio'
    if (type === 11) return 'easel'
  }
  if (type === 0 && !hero && level <= 1 && rack.roll(tag + 82) > 0.26) return 'upright'
  if (type === 10 && !hero && level === 0) return rack.roll(tag, 321) < 0.517 ? 'film' : 'slideCase'
  if (type === 4 && !hero && level === 0 && rack.roll(tag + 11) < 0.536) return 'hamper'
  if (type === 9 && !hero && level === 0) return 'paperBag'
  if (type === 1 && !hero && level <= 1) return 'reserve'
  if (type === 11 && level === 0 && !hero) return 'cardRack'
  return chooseSlot(rack, list, tag)
}
function group(rack, kind, tag, X, Y, Z, w, h, d, sign, flag) {
  const { roll, sample, show, behind, island, framed } = rack
  const obj = sample(kind)
  const books = kind === 'upright',
    paper = books || kind === 'flatBook'
  const ideal = pitch[kind] || obj.w * 1.32
  const more = island && flag ? 1.19 : behind && flag ? 0.993 : 1
  const density = books ? 1 : (island ? 0.777 : 0.934) + roll(tag + 9) * 0.201
  const n = max(1, min(60, round((w * density) / (ideal * more))))
  const gap = w / n
  const base = roll(tag + 591) * 53
  const limit = (growth[kind] || 1.18) * (island ? 1.151 : 1)
  const maxTurn = books ? 0.0069 : kind === 'book' ? 0.076 : island ? 0.278 : framed ? 0.199 : 0.093
  const linked =
    kind === 'upright' ||
    kind === 'film' ||
    kind === 'textile' ||
    kind === 'carton' ||
    kind === 'beans' ||
    kind === 'reserve' ||
    kind === 'cider' ||
    kind === 'paperBag'
  let x0 = X - w * 0.5
  for (let i = 0; i < n; i++) {
    const r = tag * 461 + i + 1
    const a = (roll(r, 1) - 0.5) * maxTurn * 2
    const ca = abs(cos(a)),
      sa = abs(sin(a))
    const space = ca * obj.w + sa * obj.d
    const border = ca * obj.d + sa * obj.w
    const scale = min(
      (gap * (books ? 0.977 : 0.951)) / space,
      (d * 0.97) / border,
      (h * 0.963) / obj.h,
      limit * (0.836 + 0.188 * roll(linked ? tag : r, 2)),
    )
    if (scale < 0.11) continue
    const sx = books ? max(0.021, gap * (0.875 + 0.1 * roll(r, 42))) : obj.w * scale
    const sy = scale * obj.h * (books ? 0.844 + 0.155 * roll(r, 91) : 1)
    const sz = scale * obj.d
    const dx = max(0, (gap - (ca * sx + sa * sz)) * 0.47)
    const dz = max(0, (d - (ca * sz + sa * sx)) * 0.484)
    const x = x0 + gap * (i + 0.5) + (books ? 0 : dx * (roll(r, 3) - 0.5) * 0.717)
    const z =
      Z +
      sign *
        dz *
        (books
          ? 0.596 + roll(r, 5) * 0.229
          : island
            ? (roll(r, 5) - 0.5) * 1.711
            : 0.203 + roll(r, 5) * 0.716)
    const count = max(1, min(floor((h - 0.002) / (sy + 0.0007)), maxLayers[kind] || 1))
    const stack = count > 1 ? 1 + floor(roll(r, 7) * count) : 1
    const first = floor(base) + (linked && kind !== 'upright' ? floor(i / 4) : floor(roll(r, 17) * 124))
    for (let k = 0; k < stack; k++) {
      const wobble = k ? (roll(r, k + 29) - 0.5) * min(0.017, dx * 0.91) : 0
      show(kind, x + wobble, Y + k * (sy + 0.00035), z, sx, sy, sz, sign, a, first + (paper ? k : 0))
    }
  }
}
export const signature = [
  'libraryLamp',
  'reserve',
  'bouquet',
  'sewingMachine',
  'cake',
  'opal',
  'mantel',
  'mannequin',
  'teapot',
  'espresso',
  'tripod',
  'easel',
]
export const extra = [
  'book',
  'preserve',
  'daisies',
  'bundle',
  'roll',
  'lantern',
  'alarm',
  'fedora',
  'bowl',
  'cup',
  'rangefinder',
  'cardRack',
]
export function arrange(rack) {
  const { B, r, c, item, w, h, d, behind, level, seed, island, framed, side, show, sample, roll } = rack
  if (item.name === 'counter') {
    const k = (level === 0 ? signature : extra)[r.code]
    const g = sample(k)
    const az = level === 0 ? (r.code === 9 ? 0 : -0.103 * side) : 0.139 * side
    const ca = abs(cos(az)),
      sa = abs(sin(az))
    const scale = min(
      level === 0 ? 1.241 : 1.09,
      w / (ca * g.w + sa * g.d),
      d / (ca * g.d + sa * g.w),
      h / g.h,
    )
    show(k, 0, 0.0003, 0, g.w * scale, g.h * scale, g.d * scale, 1, az, floor(roll(63) * 92))
    return
  }
  let rows = 1
  if (island) rows = max(2, min(4, round(d / 0.454)))
  const depth = d / rows
  for (let j = 0; j < rows; j++) {
    const z = (0.5 - (j + 0.5) / rows) * d
    const facing = island && j >= rows * 0.5 ? -1 : 1
    const base = seed + 63 * j + 7
    const gap = island ? 0.765 : r.code === 0 ? 0.931 : r.code === 10 ? 0.863 : 0.979
    const n = max(1, min(4, round(w / (gap * (0.834 + roll(base + 73) * 0.513)))))
    const segment = w / n
    for (let i = 0; i < n; i++) {
      const t = base + i * 147
      const x = (0.5 + i - 0.5 * n) * segment
      const hero = i === floor(n * 0.5) && j === floor((rows - 1) * 0.5)
      const kind = chooseProduct(rack, t, hero)
      group(rack, kind, t, x, 0.00016, z, segment - 0.009, h, depth - 0.008, facing, hero)
    }
  }
}
