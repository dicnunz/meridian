// The shop and the wardrobe use the same dye order, including the
// numbered four-colour patterns in the book of printed samples.
export const colours = [
  ['Madder', 0xc85736],
  ['Lake', 0x307b7b],
  ['Saffron', 0xd89e44],
  ['Storm', 0x455d7c],
  ['Flax', 0xf0d9ad],
  ['Sage', 0x768c64],
  ['Brick', 0x9e4340],
  ['Chestnut', 0x443631],
  ['Ochre', 0xb67247],
  ['Fir', 0x3d514d],
  ['Heather', 0x9e5f72],
  ['Ink', 0x2a2927],
]
export const prints = ['Clover', 'Star', 'Check', 'Lantern']
export const cuts = ['Work shirt', 'Summer tee', 'Suit', 'Overalls']
export const topper = (k) => k === 'straw' || k === 'fedora'
const sewable = new Set([
  'shirt',
  'checkShirt',
  'mannequin',
  'bolt',
  'bundle',
  'spool',
  'textile',
  'sewingMachine',
])
export const wearable = (k) => topper(k) || sewable.has(k)
export const fittingKey = (recipe) => JSON.stringify([recipe.top, recipe.hat])
const file = 'meridian.fitting.1'
function exact(n, limit) {
  return Number.isInteger(n) && n >= 0 && n < limit
}
function clean(data) {
  const { hat, top } = data || {}
  return {
    top:
      exact(top?.cut, cuts.length) && exact(top?.fabric, colours.length + prints.length)
        ? { cut: top.cut, fabric: top.fabric }
        : null,
    hat: topper(hat?.kind) && exact(hat.dye, colours.length) ? { kind: hat.kind, dye: hat.dye } : null,
  }
}
export function fit(base, { kind, variant }) {
  const samples = variant % 4,
    dye = variant % 12
  const current = clean(base)
  if (topper(kind)) current.hat = { kind, dye }
  else if (sewable.has(kind)) {
    const patterned = ['bolt', 'checkShirt', 'bundle'].includes(kind)
    const cut =
      kind === 'mannequin' ? 2 : kind === 'shirt' ? 0 : kind === 'checkShirt' ? 1 : (current.top?.cut ?? 0)
    const fabric = patterned ? 12 + samples : dye
    current.top = { cut, fabric }
  }
  return current
}
export function dressingRoom(storage = () => localStorage) {
  let outfit = clean(),
    saved = true
  try {
    outfit = clean(JSON.parse(storage().getItem(file)))
  } catch {
    saved = false
  }
  let revision = 0
  function use(next) {
    const value = clean(next)
    if (fittingKey(value) !== fittingKey(outfit)) {
      outfit = value
      revision++
    }
    try {
      storage().setItem(file, JSON.stringify(outfit))
      saved = true
    } catch {
      saved = false
    }
    return saved
  }
  return {
    use,
    copy: () => clean(outfit),
    get saved() {
      return saved
    },
    get revision() {
      return revision
    },
  }
}
let personal
export function clothes() {
  return (personal ??= dressingRoom())
}
