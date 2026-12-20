import { links, segments, girder, lane } from './book.js'
import { pose } from './lots.js'
import { slate, iron, gilt, cream, red, blue, sand, pale, stone, chalk, amber } from './joiner.js'
const { floor, ceil, abs, min, max, PI, sin, cos } = Math
function cross(f, b) {
  const n = segments(b),
    w = b.width,
    length = b.size
  const long = b.outer || b.long
  const hue = b.id % 3 === 0 ? 0x6c3432 : b.id % 3 === 1 ? 0x24565b : 0x3e606f
  const skirting = b.style === 1 ? 0x986e52 : long ? hue : 0xa39177
  const point = (u, v, y = 0) => [(u - 0.5) * length, girder(b, u) + y, v]
  const arches = b.outer ? 0.22 : 0.308
  const depth = (u) => (long ? 0.817 : 0.65 + 0.64 * (2 * u - 1) ** 4)
  function slab(t, h, y, e, z, c, m = 0, s = 1) {
    const a = t / n,
      d = (t + 1) / n
    f.quad(
      point(a, h, y),
      point(d, h, y),
      point(d, e, z),
      point(a, e, z),
      c,
      m,
      length / n,
      Math.hypot(y - z, h - e),
      s,
    )
  }
  for (let i = 0; i < n; i++) {
    const a = i / n,
      k = (i + 1) / n
    const y = depth(a),
      z = depth(k)
    slab(i, lane, 0, -lane, 0, 0x625f5a, 19)
    f.st.splice(
      f.st.length - 8,
      8,
      lane,
      length * a,
      lane,
      length * k,
      -lane,
      length * k,
      -lane,
      length * a,
    )
    f.quad(
      point(a, w, -y),
      point(k, w, -z),
      point(k, -w, -z),
      point(a, -w, -y),
      0x4d4942,
      17,
      length / n,
      w * 2,
      0.652,
    )
    for (let side of [-1, 1]) {
      const at = (r) => r * side
      const rail = at(w - 0.198)
      slab(i, at(lane), 0, at(lane + 0.16), 0.138, sand, 17)
      slab(i, at(lane + 0.16), 0.138, at(w), 0.138, 0xb4a48e, 8)
      const outer = at(w)
      f.quad(
        point(a, outer, -y),
        point(k, outer, -z),
        point(k, outer, 0.138),
        point(a, outer, 0.138),
        skirting,
        long ? 7 : 17,
        length / n,
        y + 0.138,
      )
      f.beam(point(a, rail, 1.239), point(k, rail, 1.239), 0.111, b.style ? iron : hue, 7)
      if (!f.mid) continue
      f.beam(point(a, side * (lane + 0.38), 0.15), point(k, side * (lane + 0.38), 0.15), 0.035, pale, 17)
      for (let ht of [0.084, -0.373])
        f.beam(point(a, outer, ht), point(k, outer, ht), 0.17, long ? iron : stone, long ? 7 : 17)
      for (let ht of [0.332, 1.06]) f.beam(point(a, rail, ht), point(k, rail, ht), 0.052, hue, 7)
      if (i === n - 1) f.box(...point(1, rail, 0.664), 0.143, 1.164, 0.133, iron, 7)
      f.box(...point(a, rail, 0.716), 0.115, 1.11, 0.115, iron, 7)
      if (f.detail) {
        f.box(...point(a, rail, 0.246), 0.232, 0.18, 0.227, slate, 1)
        f.box(...point(a, rail, 1.203), 0.147, 0.11, 0.147, gilt, 1)
        const j = (a + k) * 0.5
        for (const sign of [-1, 1]) {
          f.beam(point(a, rail, 0.694), point(j, rail, 0.694 + 0.351 * sign), 0.044, hue, 7)
          f.beam(point(k, rail, 0.694), point(j, rail, 0.694 + 0.351 * sign), 0.044, hue, 7)
        }
        if (f.near) {
          for (let m = 0; m < 5; m++) {
            const s = a + (m + 0.5) / (5 * n)
            f.box(...point(s, rail, 0.707), 0.022, 0.743, 0.022, iron, 7)
          }
          f.box(...point(j, rail, 0.707), 0.061, 0.771, 0.063, gilt, 1)
        }
      }
      if (long && i % 2 === 0) {
        f.beam(point(a, outer, -0.72), point(k, outer, -0.16), 0.084, iron, 7)
        f.beam(point(a, outer, -0.16), point(k, outer, -0.72), 0.084, iron, 7)
      }
    }
    if (f.detail) f.beam(point(a, -w, -y), point(a, w, -y), 0.22, long ? slate : stone, long ? 7 : 17)
  }
  for (let side of [-1, 1]) {
    const z = side * (w - 0.197)
    const lamp = (u, high = 0) => {
      const p = point(u, z, 0)
      const old = f.pivot(...p)
      const h = 4.714 + high
      f.box(0, 0.724, 0, 0.294, 1.081, 0.305, iron, 7)
      f.box(0, h * 0.5, 0, 0.127, h, 0.146, iron, 7)
      f.box(0, h, 0, 0.464, 0.76, 0.399, cream, 3)
      f.box(0, h + 0.431, 0, 0.611, 0.119, 0.552, iron, 7)
      if (f.detail) {
        f.box(0, h - 0.438, 0, 0.593, 0.117, 0.49, hue, 7)
        f.turned(
          0,
          h + 0.478,
          0,
          [
            [0, 0.381],
            [0.196, 0.113, hue, 7],
            [0.279, 0, gilt, 1],
          ],
          8,
        )
        for (const a of [-0.224, 0.224])
          for (const t of [-0.19, 0.19]) f.box(a, h, t, 0.043, 0.836, 0.042, iron, 7)
        for (const l of [1.208, h - 0.593]) f.box(0, l, 0, 0.248, 0.089, 0.246, gilt, 1)
      }
      f.light(0, h, 0, 3.79)
      f.origin(...old)
    }
    if (f.mid) for (let k of [0.024, 0.976]) lamp(k)
    if (!long) {
      // Stone archivolts cut back from the navigable section. The
      // haunches die into the quay, never into a boat lane.
      const v = w + 0.16
      for (let j = 0; j < n; j++) {
        const a = j / n,
          t = (j + 1) / n
        const ha = (u) => -0.87 - 0.83 * (2 * u - 1) ** 4
        const btm = (s, up = 0) => point(s, side * v, ha(s) + up)
        f.quad(btm(a), btm(t), btm(t, 0.47), btm(a, 0.47), sand, 17, length / n, 0.47)
        if (f.mid) {
          f.beam(btm(a), btm(t), 0.184, stone, 17)
          f.beam(btm(a, 0.462), btm(t, 0.462), 0.118, pale, 17)
          if (f.detail) f.beam(btm(a), btm(a, 0.476), 0.073, 0x695446, 17)
        }
      }
      if (f.mid) {
        f.box(...point(0.5, side * v, -0.694), 0.947, 0.809, 0.421, sand, 17)
        f.box(...point(0.5, side * (v + 0.209), -0.64), 0.436, 0.433, 0.071, 0xab7444, 1)
      }
      continue
    }
    for (const sign of [-1, 1]) {
      const u = 0.5 + arches * sign,
        px = length * (u - 0.5)
      const low = girder(b, u) - depth(u)
      if (side < 0) {
        f.box(px, (low - 27) * 0.5, 0, 1.86, low + 27.21, 14.097, 0x906f58, 6)
        f.box(px, low - 0.594, 0, 2.492, 1.467, 15.32, stone, 17)
        f.box(px, 0.531, 0, 2.531, 1.61, 14.662, slate, 6)
      }
      const y = girder(b, u)
      f.box(px, (low + 1.51) * 0.5, z, 0.987, low + 1.121, 0.872, 0x764b38, 17)
      f.box(px, y + 0.741, z, 1.239, 1.17, 1.12, stone, 17)
      f.box(px, y + 1.362, z, 1.388, 0.231, 1.315, sand, 17)
      if (f.mid) {
        f.box(px, 0.858, side * 7.584, 0.547, 0.57, 0.13, sign > 0 ? 0x76ff9c : 0xff5134, 3)
        f.light(px, 0.86, side * 7.83, 2.71, sign > 0 ? 0x56ff9c : 0xff5134)
      }
    }
    if (b.outer) {
      if (f.mid) for (let j = 0; j < 6; j++) lamp((j + 1) / 7)
      continue
    }
    // A pair of bowstrings with diagonal struts and a perforated spandrel.
    // The ties reach real bearings at ±30.8 percent of the span.
    const at = (i, h = 0, dir = side) => {
      const t = i / 18,
        wave = 4 * t * (1 - t)
      return [
        length * (2 * t - 1) * arches,
        girder(b, 0.5 - arches) + 1.47 + wave * 14.27 + h,
        dir * (7.13 - 0.889 * wave),
      ]
    }
    for (let i = 0; i < 18; i++) {
      const u = 0.5 - arches + (2 * arches * i) / 18
      f.beam(at(i), at(i + 1), 0.428, hue, 7)
      f.beam(at(i, 0.932), at(i + 1, 0.932), 0.327, hue, 7)
      f.beam(at(i), at(i + 1, 0.932), 0.182, hue, 7)
      if (i > 0) f.beam(at(i), point(u, z, 1.094), 0.154, hue, 1)
      if (side > 0 && i > 3 && i < 16 && !(i % 2)) {
        f.beam(at(i, 0.831), at(i, 0.831, -1), 0.283, hue, 7)
        if (i < 14 && f.mid) {
          f.beam(at(i, 0.931), at(i + 2, 0.931, -1), 0.141, iron, 7)
          f.beam(at(i, 0.931, -1), at(i + 2, 0.931), 0.141, iron, 7)
        }
      }
      if (f.mid) {
        f.beam(at(i, 0.932), at(i + 1), 0.111, hue, 7)
        f.beam(at(i, 1.076), at(i + 1, 1.076), 0.048, cream, 3)
        if (i % 2 === 1) {
          f.box(...point(u, z, 1.54), 0.212, 0.306, 0.182, cream, 3)
          f.light(...point(u, z, 1.54), 1.721)
        }
      }
    }
  }
}
export function crossings(add) {
  for (const b of links)
    add(
      'link' + b.id,
      (f) => cross(f, b),
      [pose(b.x, 0, b.z, b.along ? 0 : -PI * 0.5, 0xffffff, b.id)],
      [22, 79, 383, 4390],
      [0, 42, 196, 3612],
      { order: 0.071 },
    )
}
