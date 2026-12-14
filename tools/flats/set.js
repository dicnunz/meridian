import { Batch } from '../../src/batch.js'
import { hash } from '../../src/land.js'
import { bevel, patch, pivot, turned, pipe, pathOf } from '../../src/craft.js'
import { jewel, disc, circle, M } from '../../src/bell/iron.js'
export { hash, pivot, pipe, pathOf, bevel, patch, turned, jewel, disc, circle, M }
export const W = 3.62,
  H = 3.262,
  D = 4.083
export const mat = {
  floor: 80,
  paper: 81,
  oak: 82,
  stone: 83,
  check: 84,
  lit: 85,
  picture: 86,
  spine: 87,
  cloth: 88,
  print: 89,
  tile: 90,
  rug: 91,
  slats: 92,
}
export const ink = 0x242226,
  coal = 0x293236,
  ash = 0x84502a,
  wood = 0xa06537,
  gilt = 0xc8873b,
  ivory = 0xe6d2ac,
  pine = 0x164e4a,
  sage = 0x5e8658,
  white = 0xf3e8d3,
  cherry = 0x7d3722,
  light = 0xffe8bc,
  cream = 0xdcbb85,
  frost = 0xf0eddf,
  slate = 0x40525c,
  umber = 0x513627,
  linen = 0xe4dfc6
export const paints = [
  0x728077, 0xacac87, 0xb59374, 0x734938, 0x638582, 0x5e7181, 0xbb9c68, 0xa9967c, 0x5c8776, 0x777163,
  0x794630, 0x314348,
]
export const fabric = [
  0x345e68, 0x933b31, 0x213d42, 0x95984c, 0x3a6d73, 0xc0713b, 0xaf7637, 0x80283b, 0xb3966e, 0x395852,
  0x9f4f3b, 0x63796e, 0x52768c,
]
export const library = [
  0xbc984d, 0x844526, 0x27433a, 0x37566a, 0x813031, 0x78724b, 0x2d3131, 0xb9b9a5, 0xb97638, 0x964839,
  0x587064, 0x4a537c, 0x703347, 0xc79569,
]
export const timber = [0x49231d, 0x965331, 0x4d3731, 0x5a301c, 0x633f29, 0x90663b, 0xa9662d, 0x793c26]
export const enamel = [0x345d52, 0x3f5763, 0x702f24, 0x7b7326, 0x38383c, 0xaa7140, 0x624234]
export const vines = [0x2f5f39, 0x487530, 0x688333, 0x376359, 0x395a23, 0x3e7526, 0x598455]
export const both = [-1, 1]
const { cos, sin, floor, PI } = Math
export class Room extends Batch {
  constructor(i) {
    super(true)
    this.id = i
    this.lights = []
    this.layers = []
    this.layer = 0
    this.variant = i % 8
    this.office = i >= 16 && i < 24
    this.shop = i >= 24
    this.warehouse = i >= 36
    this.ceiling = this.office || this.shop ? 0xe8e1ce : ivory
    this.trim = this.pick(this.shop ? enamel : timber, 516)
    this.soft = this.pick(fabric, 313)
    this.wall = this.pick(paints, 561)
    this.slats = this.pick(timber, 541)
    this.stone = this.pick([0xccb090, 0x737770, 0xece6d8], 645)
    this.cove = this.pick([0xede3cb, 0xf5edd9, 0xd5b791, 0xe8e6da, 0xebc89a], 638)
  }
  pick(options, seed) {
    return options[floor(hash(this.id, seed, 883) * options.length)]
  }
  quad(...args) {
    this.layers.push(this.layer)
    super.quad(...args)
  }
  object(layer, x, y, z, a, fn) {
    const previous = this.layer
    this.layer = layer
    pivot(this, x, y, z, a, fn)
    this.layer = previous
  }
  at(layer, x, y, z, fn) {
    this.object(layer, x, y, z, 0, fn)
  }
  lamp(x, y, z, k, colour = 0xffdca3, r = 0.248) {
    const a = k / 255
    this.lights.push([
      ...this.point(x, y, z),
      (colour >> 16) * a,
      ((colour >> 8) & 255) * a,
      (colour & 255) * a,
      r,
    ])
  }
  edge(i, pos, y, fn) {
    if (i === 0) this.object(0, pos, y, -D, 0, fn)
    else if (i === 1) this.object(1, -W / 2, y, -D / 2 - pos, PI / 2, fn)
    else this.object(2, W / 2, y, -D / 2 + pos, -PI / 2, fn)
  }
  cush(x, y, z, w, h, d, c, m = mat.cloth, tilt = 0, roll = 0, r = 0.062) {
    bevel(this, x, y, z, w, h, d, r, c, m, { tilt, roll, plump: 0.013, coarse: true })
  }
  frame(x, y, z, w, h, d, t, c, m = mat.oak) {
    this.box(x, y - h / 2 + t * 0.5, z, w, t, d, c, m)
    this.box(x, y + h / 2 - t * 0.5, z, w, t, d, c, m)
    this.box(x + w / 2 - t * 0.5, y, z, t, h - t * 2, d, c, m)
    this.box(x - w / 2 + t * 0.5, y, z, t, h - t * 2, d, c, m)
  }
  put(x, y, z, a, fn) {
    pivot(this, x, y, z, a, fn)
  }
}
export function shell(B) {
  const warehouse = B.warehouse
  const studio = B.office || warehouse
  const modern = B.id > 16 && (B.id % 3 === 0 || B.office)
  const bright = modern || B.shop
  // The only open side is the street facing the window.
  const plaster = bright ? B.cove : B.wall
  for (let i = 0; i < 3; i++) {
    let width = i ? D : W
    const t = i === 0 ? B.trim : B.slats
    B.edge(i, 0, 0, () => {
      const accent = i === 0 && !warehouse && B.id % 3 === 0
      const colour = warehouse ? 0x85857c : accent ? B.wall : plaster
      B.box(
        0,
        H * 0.5,
        -0.057,
        width + 0.063,
        H + 0.113,
        0.114,
        colour,
        warehouse ? mat.slats : accent ? mat.paper : M.lime,
      )
      B.box(0, 0.071, 0.026, width, 0.142, 0.052, t, mat.oak)
      B.box(0, H - 0.054, 0.04, width, 0.108, 0.079, B.ceiling, M.lime)
      B.box(0, H - 0.131, 0.048, width, 0.067, 0.056, B.cove, M.lime)
      if (!modern && !warehouse && (B.id % 5 !== 2 || B.shop)) {
        const h = B.id % 2 ? 0.861 : 1.086
        B.box(0, h / 2, 0.013, width, h, 0.026, B.id % 3 ? B.slats : pine, mat.oak)
        const n = i ? 8 : 7
        for (let j = 0; j < n; j++) {
          const x = ((j + 0.5 - n * 0.5) * width) / n
          B.frame(x, h * 0.51, 0.027, width / n - 0.093, h - 0.307, 0.024, 0.024, t, mat.oak)
          B.box(x, h * 0.513, 0.033, width / n - 0.169, h - 0.412, 0.021, t, mat.oak)
        }
        B.box(0, h, 0.046, width, 0.067, 0.067, t, mat.oak)
        B.box(0, h + 0.037, 0.039, width, 0.027, 0.08, gilt, M.brass)
      }
      if (warehouse || modern) {
        for (let t of both)
          B.box(width * 0.43 * t, H * 0.5, 0.047, 0.149, H, 0.107, i ? slate : B.trim, M.paint)
      }
    })
  }
  B.at(3, 0, 0, 0, () => {
    const type = B.shop && B.variant % 3 === 0 ? mat.check : B.warehouse ? mat.stone : mat.floor
    const c = type === mat.check ? B.cove : type === mat.stone ? 0x928873 : B.pick(timber, 93)
    B.box(0, -0.061, -D * 0.5, W + 0.066, 0.122, D + 0.054, c, type)
    if (!studio && B.id % 3 !== 1) {
      B.box(-0.026, 0.009, -2.165, 2.827, 0.015, 2.696, B.soft, mat.rug)
      for (let i of [-1, 1]) {
        B.box(i * 1.352 - 0.026, 0.017, -2.165, 0.066, 0.008, 2.693, cream, mat.cloth)
        B.box(-0.026, 0.017, -2.165 + 1.29 * i, 2.825, 0.008, 0.063, cream, mat.cloth)
      }
    }
  })
  B.at(4, 0, 0, 0, () => {
    B.box(0, H + 0.055, -D * 0.5, W + 0.069, 0.111, D + 0.075, warehouse ? slate : B.ceiling, M.lime)
    if (warehouse) {
      for (let i = 0; i < 6; i++) B.box(0, H - 0.159, -0.338 - 0.66 * i, W, 0.221, 0.129, B.trim, M.iron)
      for (let x of [-1.21, -0.973, 0.733])
        pipe(
          B,
          [
            [x, 2.91, 0],
            [x, 2.91, -4.092],
          ],
          0.066,
          x < 0 ? copper : slate,
          M.copper,
          8,
        )
    } else if (studio || modern) {
      for (let i = 0; i < 7; i++) {
        B.box(-1.8 + i * 0.6, H - 0.011, -2.044, 0.029, 0.035, D, slate, M.paint)
        B.box(0, H - 0.011, -i * 0.676, W, 0.036, 0.024, slate, M.paint)
      }
    } else if (B.id % 4 === 1) {
      for (let i = 0; i < 5; i++)
        B.box(-1.425 + i * 0.715, H - 0.081, -2.044, 0.117, 0.173, D, B.slats, mat.oak)
    } else {
      for (let i of [0, 1]) {
        const d = 1.376 - i * 0.065
        for (let t of both) {
          B.box(t * d, H - 0.018, -D * 0.5, 0.031, 0.039, d * 2 + 0.372, B.cove, mat.oak)
          B.box(0, H - 0.018, (d + 0.186) * t - D * 0.5, d * 2, 0.039, 0.03, B.cove, mat.oak)
        }
      }
    }
  })
}
const copper = 0xaa6235
