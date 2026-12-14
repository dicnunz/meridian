import { X, Z, ground, shift, hash } from './land.js'
const z = 19 * Z - 16.6,
  x = -15 * X + shift(z) - 128
export const square = { x, z }
export const marketPin = {
  x: x + 23.419,
  z: z + 0.61,
  yaw: -1.604,
  pitch: -0.021,
  name: 'Grove Market',
  kind: 'Port Aurora',
}
export const includesMarket = (p, pad = 0) =>
  Math.abs(p.x - x) < 21.72 + pad && Math.abs(p.z - z) < 6.03 + pad && Math.abs(p.y - 30) < 9.7 + pad
export const varieties = [
  ['Orchard', 'PEARS    •    POMEGRANATES', 0x963d35, 0xd7b59a],
  ['Citrus', 'LEMONS      /      LIMES', 0x335a49, 0xcebb8d],
  ['Valley Farm', 'ROOTS    &    VEGETABLES', 0xbc753e, 0xf1debc],
  ['Juniper', 'CLAY   •   GLAZES   •   BRASS', 0x365768, 0x9faea9],
  ['Far Field', 'AVOCADO    /    KIWI    /    LYCHEE', 0x727d3f, 0xc9ba96],
  ['Morning Star', 'SMALL BATCH ROASTERY', 0x773737, 0xc98953],
  ['Aster', 'FRESH CUT FLOWERS', 0x7a5765, 0xe7a66b],
  ['North Mill', 'BAKERY     /     CAKES', 0x27685f, 0xe4b277],
]
// The same names identify the scanned models, the chalk signs and the café order.
export const groceriesByName = {
  avocado: ['Avocados', '2.10 each'],
  lime: ['Limes', '1.20 each'],
  lychee: ['Lychees', '5.50 / kg'],
  pear: ['Pears', '3.20 / kg'],
  pomegranate: ['Pomegranates', '1.95 each'],
  ginger: ['Ginger', '4.50 / kg'],
  kiwi: ['Kiwis', '1.40 each'],
  lemon: ['Lemons', '1.00 each'],
  yam: ['Sweet potatoes', '2.30 / kg'],
  onion: ['Onions', '1.85 / kg'],
  apple: ['Apples', '2.90 / kg'],
  buns: ['Bread rolls', '2.60 / 3'],
  carrot: ['Carrot cake', '3.80 / slice'],
  chocolate: ['Berry cake', '4.10 / slice'],
  glaze: ['Porcelain', '16.50 each'],
  gazania: ['Cut flowers', '9.00 / bunch'],
}
export const produceByStand = [
  ['pomegranate', 'pear', 'pomegranate', 'apple', 'pear'],
  ['lemon', 'lime', 'avocado', 'lime', 'lemon'],
  ['onion', 'ginger', 'yam', 'onion', 'yam'],
  [],
  ['kiwi', 'lychee', 'avocado', 'kiwi', 'avocado'],
]
export const marketModels = [
  'avocado',
  'lime',
  'lychee',
  'pear',
  'pomegranate',
  'ginger',
  'kiwi',
  'lemon',
  'yam',
  'onion',
  'trug',
  'trays',
  'coffee',
  'buns',
  'carrot',
  'chocolate',
  'pitcher',
  'glaze',
  'pot',
  'folding',
  'dolly',
  'chair',
  'rack',
]
export const stands = []
for (const [s, slots] of [
  [1, [3, 0, 7, null, 5, null, 2, 6, 1]],
  [-1, [2, 4, 1, null, null, null, 3, 7, 0]],
]) {
  for (let j = 0; j < slots.length; j++) {
    const type = slots[j]
    if (type == null) continue
    const n = stands.length
    const a = x + (j - 4) * 4.31,
      b = z - 4.026 * s
    const seed = hash(n, 51, 55)
    const turn = s > 0 ? 0 : Math.PI
    const height = 2.592 + seed * 0.236
    const point = (u, v) => [a + s * u, b + s * v]
    stands.push({
      n,
      a,
      b,
      s,
      turn,
      height,
      type,
      seed,
      point,
      get floor() {
        return ground(a, b) + 0.046
      },
      get table() {
        return ground(a, b + s * 1.067) + 0.966
      },
      get title() {
        return varieties[type][0]
      },
    })
  }
}
export const dining = [
  [-4.38, -3.931, 0.147],
  [-0.82, 4.087, -1.501],
  [3.67, -4.113, 0.418],
  [-4.561, 4.141, -0.232],
  [3.521, 4.018, -0.419],
]
export const marketLamps = `
vec3 stallLight(vec3 world,vec3 tint){
  vec2 delta=world.xz-vec2(-22244.495,29670.9);
  if(abs(delta.x)>23.74||abs(delta.y)>8.88||world.y>40.||world.y<24.)return vec3(.0);
  vec3 local=vec3(mod(delta.x+2.155,4.31)-2.155,world.y-32.25+.034*delta.x,abs(delta.y)-3.106);
  float span=dot(local,local);
  float foot=1.-smoothstep(18.56,23.63,abs(delta.x));
  float fall=1.-smoothstep(4.24,8.66,abs(delta.y));
  return tint*vec3(1.,.759,.467)*fall*foot*(.154+.522*(1.-day))*(.441+1.731/(1.+.572*span));
}`
