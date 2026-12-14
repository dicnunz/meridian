import { hash } from '../land.js'
import { quarter } from './quarters.js'
const { floor } = Math
// Each block has a common building line, eaves rhythm and preferred
// materials. The more recent additions have their own setbacks.
const view = new Map([
  [49, 6],
  [60, 9],
  [102, 10],
  [112, 7],
  [111, 18],
  [120, 12],
  [130, 9],
])
const horizon = new Map([
  [1, 11],
  [7, 17],
  [13, 13],
  [19, 10],
  [37, 11],
  [42, 9],
  [53, 12],
  [56, 14],
  [62, 11],
  [64, 12],
  [67, 9],
  [75, 9],
  [78, 10],
  [83, 13],
  [85, 15],
  [91, 16],
  [93, 12],
  [97, 14],
  [98, 15],
  [99, 16],
  [100, 13],
  [101, 19],
  [103, 22],
  [105, 10],
  [107, 19],
  [108, 29],
  [109, 39],
  [110, 31],
  [113, 26],
  [114, 13],
  [117, 15],
  [118, 21],
  [119, 37],
  [122, 34],
  [123, 18],
  [124, 9],
  [127, 13],
  [128, 16],
  [132, 11],
  [134, 8],
])
// Minimum width is a frontage rhythm, before subtracting alleys.
const rules = {
  arcade: [18.82, 15.74, 1.21, 5, 4],
  books: [14.71, 13.47, 1.04, 3, 4],
  palace: [22.62, 15.2, 1.72, 4, 4],
  bank: [23.71, 14.5, 1.372, 5, 5],
  mill: [28.84, 23.89, 2.23, 3, 3],
  works: [35.16, 25.4, 4.61, 1, 3],
  terrace: [17.36, 13.662, 2.856, 3, 3],
  lodge: [16.619, 11.471, 5.29, 2, 2],
  villa: [20.052, 13.47, 5.813, 2, 2],
  court: [26.361, 15.54, 4.856, 3, 5],
}
const includes = (a, n) => a.includes(n)
export function charter(f) {
  const name = quarter(f),
    n = f.index
  let style
  const choice = hash(n, 20, 9000)
  switch (name) {
    case 'The Exchange':
      style = 'arcade'
      break
    case 'The Triangle':
      style = 'bank'
      break
    case 'Lanterns':
    case 'Glass Market':
      style = 'books'
      break
    case 'Mill Park':
      style = includes([30, 41, 42], n) ? 'mill' : choice < 0.63 ? 'terrace' : 'books'
      break
    case 'Museum Hill':
      style = includes([131, 132, 133, 146], n) ? 'palace' : 'villa'
      break
    case 'Foundry':
    case 'The Quays':
      style = includes([1, 3, 7, 8, 9, 13, 16], n) ? 'mill' : includes([4, 10, 14], n) ? 'terrace' : 'works'
      break
    case 'Lily Hill':
      style = includes([27, 36, 37, 38, 84, 85, 118], n) ? 'palace' : choice < 0.63 ? 'court' : 'terrace'
      break
    case 'South Gardens':
      style = includes([80, 91, 103, 114, 123], n)
        ? 'palace'
        : choice < 0.36
          ? 'court'
          : choice < 0.58
            ? 'terrace'
            : 'villa'
      break
    default:
      style = includes([83, 93, 104, 105], n) ? 'court' : choice < 0.512 ? 'lodge' : 'villa'
  }
  const [width, depth, offset, count, extra] = rules[style]
  return {
    name,
    style,
    width,
    depth,
    offset,
    count,
    extra,
    point: view.get(n),
    tower: horizon.get(n),
    home: style === 'villa' || style === 'lodge',
    loose: ['court', 'villa', 'lodge', 'works', 'mill'].includes(style),
  }
}
export function floors(block, s, type, corner) {
  const { style, count, extra } = block
  if (type === 'tower') return block.tower
  if (type === 'wedge') return block.point
  if (type === 'yard') return 1 + floor(hash(s, 95) * 3.7)
  const r = hash(s, 11, 4)
  if (block.home) return count + (r < 0.128 ? 1 : 0)
  return count + floor(extra * r * 0.957) + (corner && hash(s, 88) < 0.292 ? 1 : 0)
}
export function addressKind(plan, s, flats) {
  const { style } = plan
  const r = hash(s, 91)
  const take = (...a) => a[floor(r * a.length)]
  if (flats === 'tower') return take('fin', 'glass', 'terrace', 'honey', 'glass', 'fin', 'bronze')
  if (flats === 'wedge') return take('piano', 'honey', 'piano', 'high')
  if (flats === 'yard') return plan.home ? 'house' : style === 'works' ? 'works' : 'court'
  switch (style) {
    case 'bank':
      return take('hall', 'piano', 'court', 'bronze', 'arch', 'high', 'high')
    case 'arcade':
      return take('arch', 'piano', 'arch', 'hall', 'manor', 'piano', 'high', 'cherry')
    case 'books':
      return take('cherry', 'arch', 'dutch', 'hall', 'manor', 'cherry', 'dutch')
    case 'palace':
      return take('manor', 'piano', 'manor', 'arch', 'high', 'balcony')
    case 'mill':
      return take('loft', 'dock', 'loft', 'loft', 'cherry')
    case 'works':
      return take('works', 'dock', 'loft', 'works')
    case 'terrace':
      return take('cherry', 'manor', 'court', 'dutch', 'dutch', 'row')
    case 'court':
      return take('balcony', 'row', 'court', 'court', 'high', 'balcony')
    case 'lodge':
      return take('house', 'villa', 'house', 'gables', 'row')
    default:
      return take('villa', 'gables', 'villa', 'row', 'villa')
  }
}
