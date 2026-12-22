// Different addresses can share a trade. Carry its shelving, lighting
// and stock together with the permanent licence key. The palette
// belongs to the tenant even when approached across the longitudinal cut.
const families = [
  'print records',
  'gallery frames travel',
  'mens hats shoes silk leather',
  'motors tools bikes',
  'camera audio optics time',
  'pastry bakery confection',
  'tea coffee',
  'produce pantry',
  'pharmacy',
  'florist',
  'lights',
  'boats toys strings paint',
  'pots glass',
]
const category = Object.create(null)
families.forEach((list, i) => {
  for (let t of list.split(' ')) category[t] = i
})
export function counterPlan(card) {
  return ((category[card.genre] || 0) << 19) | (card.code & 0x7ffff)
}
