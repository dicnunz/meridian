// A suspension pier in the yard. All heights are jig measurements on a
// sea-level foundation. The vertex spring says how much of the foundation
// elevation to carry up to each bolt. The two high bearings stay level on
// the entire 94 km hoop, through a 554 m change in grade below them.
import { Float32BufferAttribute } from 'three'
import { Batch } from '../batch.js'
import { shellX, shellZ } from '../valley/caisson.js'
export const side = [-1, 1]
export const steel = 0x5c6b70,
  white = 0xb7b8ac,
  bright = 0xe2e5d8,
  blue = 0x293c44,
  coal = 0x18252b,
  vent = 0x455459,
  black = 0x101b22,
  silver = 0x8b999d,
  vermilion = 0xb54821,
  orange = 0xd2702d,
  amber = 0xffbd61,
  pale = 0x9edbea,
  radiant = 0xffebc1,
  fog = 0x7d898c
export const skin = 1,
  sleeve = 2,
  offices = 3,
  slotted = 4,
  paint = 5,
  enamel = 6,
  light = 7,
  copper = 8,
  rotor = 9,
  shutter = 10,
  logo = 11,
  digit = 12,
  glass = 13,
  iron = 14,
  warning = 15,
  meshDeck = 16,
  brace = 17,
  signal = 18
export const asLeg = (t, k) => [88 + 881 * t, k * (129 - 88 * t)]
export class Press extends Batch {
  springs = []
  // Flat landings follow one anchor. The long ties telescope between two.
  pin(f = 0, moving = 0) {
    this.rise = f
    this.clampSpan = 0
    this.moving = moving
  }
  between(y0, y1, low, high) {
    this.pin(low)
    this.below = y0
    this.clampSpan = (high - low) / (y1 - y0)
  }
  quad(a, b, c, d, col, m = 0, u = 1, v = 1, shade = 1) {
    // Retain the tone of the folded edge. The key light is evaluated
    // after fitting, using the normal of the final aluminium sheet.
    super.quad(a, b, c, d, col, m, u, v, 0.84 + 0.16 * shade)
    // Keep the tangent constant on the two triangles of each plate.
    // Picking it per fragment at the 45 degree chamfers causes shimmer
    // and makes a reversed stencil out of half of a bevel.
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2]
    const dx = d[0] - a[0],
      dy = d[1] - a[1],
      dz = d[2] - a[2]
    const east = x * dy - y * dx,
      north = z * dy - y * dz
    const span = Math.hypot(east, north) || 1
    for (let v of [a, b, c, d]) {
      let f = this.rise
      if (this.clampSpan) f += (v[1] - this.below) * this.clampSpan
      this.springs.push(f, this.moving, east / span, north / span)
    }
  }
  build() {
    const g = super.build()
    g.setAttribute('spring', new Float32BufferAttribute(this.springs, 4))
    return g
  }
  // Join two octagonal sections on arbitrary axes. End caps can be
  // omitted where they terminate inside the footing or another flange.
  collar(a, b, colour, m = 0, caps = true) {
    const shape = ([x, y, z, w, d, e]) => {
      w *= 0.5
      d *= 0.5
      return [
        [x - w + e, y, z + d],
        [x + w - e, y, z + d],
        [x + w, y, z + d - e],
        [x + w, y, z - d + e],
        [x + w - e, y, z - d],
        [x - w + e, y, z - d],
        [x - w, y, z - d + e],
        [x - w, y, z + d - e],
      ]
    }
    const lo = shape(a),
      hi = shape(b)
    for (let k = 0; k < 8; k++) {
      let j = (k + 1) % 8
      this.quad(
        lo[k],
        lo[j],
        hi[j],
        hi[k],
        colour,
        m,
        Math.hypot(lo[k][0] - lo[j][0], lo[k][2] - lo[j][2]),
        b[1] - a[1],
        k & 1 ? 1.14 : 0.994,
      )
    }
    if (caps) {
      for (const [q, col] of [
        [lo, 0.76],
        [hi, 1.09],
      ]) {
        for (let k = 1; k <= 5; k += 2)
          this.quad(q[0], q[k], q[k + 1], q[k + 2], colour, m, q[1][0] - q[0][0], q[1][2] - q[4][2], col)
      }
    }
  }
  casing(x, y, z, w, h, d, corner, colour, m = 0) {
    this.collar([x, y - 0.5 * h, z, w, d, corner], [x, y + 0.5 * h, z, w, d, corner], colour, m)
  }
  // A rolled lip surrounds the rotating blade plate. Crossbars and
  // the spindle stand proud of it to maintain parallax at a low angle.
  intake(x, y, z, r) {
    const at = (i, rise, ratio) => {
      const theta = (i * Math.PI) / 8
      return [x + r * ratio * Math.sin(theta), y + r * rise, z + r * ratio * Math.cos(theta)]
    }
    for (let j = 0; j < 16; j++) {
      this.quad(
        at(j, -0.02, 1),
        at(j + 1, -0.02, 1),
        at(j + 1, 0.122, 0.98),
        at(j, 0.122, 0.98),
        steel,
        iron,
      )
      this.quad(
        at(j, 0.122, 0.98),
        at(j + 1, 0.122, 0.98),
        at(j + 1, 0.122, 0.858),
        at(j, 0.122, 0.858),
        silver,
        paint,
      )
      this.quad(
        at(j, 0.122, 0.858),
        at(j + 1, 0.122, 0.858),
        at(j + 1, -0.01, 0.9),
        at(j, -0.01, 0.9),
        black,
        iron,
      )
    }
    const half = 0.939 * r
    this.quad(
      [x - half, y + 0.029, z - half],
      [x + half, y + 0.029, z - half],
      [x + half, y + 0.029, z + half],
      [x - half, y + 0.029, z + half],
      blue,
      rotor,
    )
    for (let j = 0; j < 8; j += 2)
      this.beam(at(j, 0.119, 0.924), at(j + 8, 0.119, 0.924), 0.045 * r, blue, iron)
    this.tube(x, y, z, 0.184 * r, 0.224 * r, silver, paint, 12, 0.169 * r)
    this.tube(x, y + 0.222 * r, z, 0.13 * r, 0.032 * r, coal, iron, 12)
  }
  // Front of an enamel sign. k denotes the outward normal on the
  // X or Z face. The UV axes always read left to right from outside.
  panel(axis, k, x, y, z, w, h, m, colour = bright) {
    const at = (u, v) => (axis === 0 ? [x, y + h * v, z - k * u * w] : [x + k * u * w, y + h * v, z])
    this.quad(at(-0.5, -0.5), at(0.5, -0.5), at(0.5, 0.5), at(-0.5, 0.5), colour, m)
  }
}
// Plate, both legs, the two tie bars, runway saddle and cable hangers.
// This first silhouette is kept even on the opposite side of the world.
export function backbone(B) {
  B.pin(1)
  // The outermost plates sit just inside the 82 × 204.5 m half-spans.
  B.box(0, -80, 0, 2 * shellX, 296, 2 * shellZ, fog, offices, [silver, meshDeck])
  B.box(0, 77, 0, 131, 23, 380, white, sleeve, [silver, meshDeck])
  B.box(0, 84.26, 0, 132, 5.41, 381, orange, enamel)
  B.box(0, 63.92, 0, 163.756, 1.403, 408.76, radiant, light)
  for (let k of side) {
    B.between(88, 969, 1, 0)
    B.collar([0, 83, k * 129.5, 58, 61, 7.81], [0, 973, k * 40.58, 52.5, 49, 6.43], white, skin, false)
    B.beam([0, 85, k * 160.21], [0, 957, k * 67.14], 9.16, blue, iron)
    B.pin()
    B.box(0, 1080.2, k * 52.9, 49, 140.6, 35, white, skin)
    B.box(0, 1130, k * 52.9, 51, 22, 38, vermilion, paint)
    B.tube(0, 1149.9, k * 52.9, 3.72, 9.84, 0xfb3813, warning, 8, 2.98)
    // A subdivided runner matches the hanger stays on the live track.
    for (let s of side)
      for (let j = 0; j < 5; j++) {
        const p = (t) => [(s * t * 30000 * Math.PI) / 128, 1149 - 137 * t, k * 43]
        B.beam(p(j / 5), p((j + 1) / 5), 6.024, blue, iron)
      }
  }
  B.pin(0.68)
  B.box(0, 329.6, 0, 91, 24, 243, silver, sleeve)
  B.pin(0.27)
  B.box(0, 751.9, 0, 81, 25, 164, blue, sleeve)
  B.pin()
  B.box(0, 994, 0, 118, 43, 162, silver, sleeve)
  B.box(0, 994, 0, 121, 10, 167, blue, iron)
}
// Folded spines and service rails. The octagonal body of each leg
// remains visible between two ribs from any direction.
export function winding(B) {
  B.pin(1)
  B.box(0, 66.39, 0, 163.957, 2.35, 408.957, steel, iron)
  B.box(0, 87.11, 0, 132.3, 0.848, 381.4, blue, iron)
  for (let k of side) {
    B.pin(1)
    B.collar([0, 88, k * 128, 93, 99, 13], [0, 124, k * 125.5, 66, 70, 9], silver, sleeve)
    B.casing(0, 125, k * 125, 65, 5.21, 66.5, 8, coal, iron)
    B.casing(0, 128.88, k * 125, 63, 3.37, 66, 8, orange, enamel)
    B.between(88, 969, 1, 0)
    for (let s of side) {
      for (let l of side)
        B.beam(
          [s * 28.4, 116, k * 126 + l * 17.71],
          [s * 25.79, 960, k * 42 + l * 14.51],
          4.4,
          silver,
          iron,
        )
      B.beam([s * 29.39, 109, k * 127], [s * 26.77, 966, k * 41.3], 9.77, blue, slotted)
      B.beam([s * 33.91, 128, k * 125], [s * 31.15, 959, k * 42.16], 1.482, orange, enamel)
    }
    B.beam([0, 130, k * 89.7], [0, 961, k * 16.76], 4.31, blue, iron)
    B.beam([0, 126, k * 88.04], [0, 961, k * 15.68], 1.818, pale, light)
    B.beam([0, 126, k * 160.47], [0, 960, k * 72.06], 1.72, pale, signal)
    // Multiple small collars carry the inspection trolley and power feed.
    for (let i of [1, 4, 7, 9]) {
      const t = i * 0.1,
        [h, z] = asLeg(t, k)
      B.pin(1 - t)
      B.casing(0, h, z, 69, 9.64, 72, 10, blue, iron)
      B.casing(0, h + 1.82, z, 70.5, 2.77, 73.2, 10, orange, enamel)
    }
    B.pin()
    B.casing(0, 1152.04, k * 52.9, 49.81, 1.86, 34.2, 5.63, silver, meshDeck)
    B.casing(0, 1153.63, k * 52.9, 17.13, 2.11, 15.26, 3.82, blue, slotted)
    B.tube(0, 1154.39, k * 52.9, 4.97, 1.23, silver, iron, 12)
    B.tube(0, 1159.57, k * 52.9, 3.391, 1.03, blue, iron, 12, 2.78)
    B.tube(0, 1157.4, k * 52.9, 3.74, 0.47, coal, iron, 12)
    B.collar([0, 921, k * 45.82, 55, 58, 6], [0, 972, k * 40.96, 76, 73, 10], steel, iron)
    for (let a of side) {
      B.beam([a * 19, 910, k * 45], [a * 52.4, 979, k * 41.5], 11.29, silver, brace)
      B.beam([a * 48, 983, k * 55], [a * 129, 1016, k * 35], 10.08, steel, iron)
    }
    B.box(0, 971.66, k * 41.65, 83, 7.62, 78, blue, iron)
    B.box(0, 966.73, k * 41, 77, 2.26, 72, orange, enamel)
    B.box(0, 1012.02, k * 62, 119.4, 3.1, 36.22, blue, iron)
    B.box(0, 1014.32, k * 62, 122, 1.55, 38.35, orange, enamel)
  }
  for (let [s, h, w, d] of [
    [0.68, 329.6, 91, 243],
    [0.27, 751.9, 81, 164],
    [0, 994, 118, 162],
  ]) {
    B.pin(s)
    const delta = h === 994 ? 20.7 : 12
    B.box(0, h + delta, 0, w + 3.2, 2.83, d + 4, steel, iron)
    B.box(0, h - delta, 0, w + 2.3, 2.89, d + 5, blue, iron)
    B.box(0, h - delta + 3, 0, w + 2.44, 1.47, d + 4.84, amber, light)
    for (let k of side) {
      B.box(k * (w * 0.5 + 0.216), h + 1.53, 0, 1.35, 9.23, d * 0.97, blue, glass)
      B.box(k * (w * 0.5 + 0.732), h + 7.66, 0, 1.16, 2.12, d * 0.95, white, paint)
    }
  }
}
