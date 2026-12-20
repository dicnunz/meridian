import { pose, streets, offset } from './lots.js'
import { toss } from './book.js'
import { tableY, shelves } from './awning.js'
import { labels } from './receipts.js'
export const goods = [
  'harvest',
  'harvest',
  'florist',
  'bread',
  'forge',
  'harvest',
  'pasta',
  'florist',
  'coffee',
  'preserve',
  'sweets',
  'soda',
  'harvest',
  'bread',
  'pots',
  'florist',
]
const rear = [
  'preserve',
  'soda',
  'vase',
  'loaf',
  'vase',
  'organic',
  'pasta',
  'vase',
  'coffee',
  'preserve',
  'coffee',
  'soda',
  'organic',
  'loaf',
  'vase',
  'vase',
]
// A separate warm/cool palette for each of the six lots on the counter.
export const swatches = [
  [0xfd9228, 0xdd4338, 0x75243d, 0x5a375e, 0xff9f76, 0xf4ca7f],
  [0xfc8a50, 0xf27315, 0xffd32b, 0xf88b11, 0x88b235, 0xeea518],
  [0xe88cb1, 0xffeee1, 0xf44c76, 0xc293cd, 0xfe8d7d, 0xe83f1c],
  [0xe1a755, 0xe1af52, 0xcf7d34, 0xb15122, 0xdf7936, 0xf09b3b],
  [0xdfac59, 0xce8c36, 0x9a3f29, 0xcba060, 0xb76131, 0xc68c45],
  [0xc4371f, 0xcfca65, 0x9e6020, 0xf1ca29, 0xe63a12, 0x9bbe3d],
  [0xd78637, 0xeeae39, 0xdfa551, 0xf4bd38, 0xe29333, 0xe69843],
  [0xffb900, 0xf27417, 0xe22523, 0xf9e1b1, 0xeb517a, 0x9e3665],
  [0xc53e1f, 0x643019, 0x447298, 0xac663c, 0x294644, 0x204233],
  [0x71314a, 0xf39936, 0xf9761c, 0x839333, 0x9e1d34, 0xdcb244],
  [0xb97548, 0xf78787, 0x73401a, 0xffdc6a, 0xf2906e, 0xffefcf],
  [0xe0922b, 0xc32e19, 0x8eae23, 0xfab258, 0xf86285, 0xcdcc6a],
  [0xe82d15, 0xfca615, 0x8abf39, 0xf24514, 0xc52e17, 0xc91b0f],
  [0xcc7b38, 0xb46630, 0x9f5622, 0xe69e51, 0xd49044, 0xc58437],
  [0x25505a, 0xbe7047, 0xe4ab4d, 0xce5436, 0x30577c, 0xf6ecd2],
  [0xf9434a, 0xce5481, 0xf16132, 0xffb512, 0xe88a9a, 0xe9dbed],
]
export const lotX = (j) => (j - 2.5) * 1.018 + (j < 3 ? -0.127 : 0.127)
let cache
export function contents() {
  if (cache) return cache
  const sections = {},
    lots = [],
    cards = []
  const { stands } = streets().mercato
  function stock(kind, o) {
    ;(sections[kind] ??= []).push(o)
    return o
  }
  for (const q of stands) {
    const i = q.number
    const d = toss(8561 + i * 57437)
    const where = (x, z, y, angle, color, code, scale = 1, height = 1) => {
      const loc = offset(q, x, z, y)
      return pose(loc.x, loc.y, loc.z, q.a + angle, color, code, scale, scale * height, scale)
    }
    for (let j = 0; j < 6; j++) {
      const x = lotX(j),
        ink = swatches[i][j],
        code = i * 6 + j
      const kind = goods[i]
      const k = stock(kind, where(x, 1.551, tableY, (d() - 0.5) * 0.0271, ink, code))
      k.merchant = q
      k.title = labels[code]
      k.type = kind
      lots.push(k)
      cards.push(where(x, 1.984, tableY + 0.113, 0, ink, code))
      for (let row = 0; row < 3; row++) {
        // Keep some daylight between stacks of tins and earthenware.
        const idx = (row * 2 + j + i) % 6
        const col = swatches[i][idx]
        const scale = 0.856 + 0.103 * d()
        const y = shelves[row],
          a = (d() - 0.5) * 0.11
        const kind = rear[i]
        if (kind === 'vase' && i !== 4 && i !== 14) {
          stock(
            'vase',
            where(
              x,
              -1.112,
              y,
              a,
              [0x877664, 0x4b6655, 0x88503d, 0xb89053][idx % 4],
              code,
              scale,
              0.89 + d() * 0.25,
            ),
          )
        } else if ((i === 4 || i === 14) && row !== 0 && d() < 0.31) {
          stock('plates', where(x, -1.113, y, a, col, code, scale))
        } else if (
          (kind === 'preserve' || kind === 'coffee' || kind === 'soda' || kind === 'organic') &&
          d() < 0.082
        )
          continue
        else stock(kind + '-stock', where(x, -1.076, y, a, col, i * 6 + idx, scale, 0.937 + d() * 0.078))
      }
    }
  }
  cache = { sections, lots, cards }
  return cache
}
