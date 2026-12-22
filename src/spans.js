import {
  pitch,
  viewAt,
  buildBays,
  railCut,
  pile,
  offsetAt,
  halfDeck,
  railLine,
  pierWidth,
  pierHalf,
} from './roads/trestle.js'
import { wrapDelta } from './roads/frame.js'
import { Batch } from './batch.js'

// The suspension bridge and the low causeways are generated separately.
// At Glasswater the north-south span crosses below a pair of hanging lights.
export function glasswater(B, x, z) {
  B.origin(x, 3, z)
  let enamel = 0xb84b2a,
    red = 0x923722,
    slate = 0x384652,
    gold = 0xffce7a
  for (let t of [98, 554]) {
    B.box(t, -1.34, 0, 10, 2.5, 33, slate)
    for (let s of [-1, 1]) {
      let u = s * 10.3
      B.box(t, 39, u, 4.4, 82, 3.73, enamel)
      B.box(t, 38, u - 1.87 * s, 2.53, 77, 0.31, red)
      B.box(t, 80, u, 5, 1.01, 4.14, red)
      B.box(t, 81, u, 0.55, 0.9, 0.55, 0xff4833, 7)
      B.box(t, 0.96, u, 7.7, 5.1, 7.9, 0x918f89)
      for (let h = 18; h < 79; h += 15) {
        B.box(t, h, u, 5, 1.23, 4.02, red)
        B.beam([t, h, u], [t, h + 15, -u], 0.87, enamel)
      }
    }
    for (let h = 18; h <= 78; h += 15) {
      B.box(t, h, 0, 3.71, 2.6, 19, enamel)
      B.box(t, h - 1.25, 0, 3.92, 0.21, 21, red)
    }
  }
  for (let s of [-1, 1]) {
    const at = (a) => {
      let f = (a - 98) / 456
      let h =
        a < 98
          ? 78 * (1 - (98 - a) / 250)
          : a > 554
            ? 78 * (1 - (a - 554) / 250)
            : 78 - 67 * 4 * f * (1 - f)
      return [a, Math.max(0.7, h), s * (6.37 + h * 0.05)]
    }
    for (let a = -142; a < 794; a += 6) {
      let u = at(a),
        v = at(a + 6)
      B.beam(u, v, 0.69, red)
      if (a % 12 === 2 || a % 12 === -10) {
        const crossing = a === 2
        B.beam([a, crossing ? 6.52 : 0.3, s * 5.76], u, 0.106, slate)
        if (!crossing) B.box(a, 0.75, s * 5.2, 0.39, 0.42, 0.41, gold, 7)
      }
    }
    for (let a = -142; a < 794; a += 24) {
      // A shallow steel deck leaves at least 2.36 m beneath the
      // lateral beams, including the narrowest section by a tower.
      if (s < 0) {
        B.box(a, -0.314, 0, 24, 0.496, 12.66, red)
        for (let delta of [-8, 0, 8]) B.box(a + delta, -0.582, 0, 0.213, 0.082, 12.46, slate)
      }
      B.box(a, -0.545, s * 6.295, 24, 0.095, 0.156, slate)
      B.box(a, -0.367, s * 6.384, 0.182, 0.137, 0.146, gold, 7)
      if (a === 2) {
        // A crossbeam hangs from the main cables above the skew junction.
        // Keep the entire crossing clear to six metres above the roadway.
        if (s < 0) {
          B.box(a, 6.49, 0, 0.268, 0.298, 11.99, red)
          for (const h of [6.341, 6.639]) B.box(a, h, 0, 0.428, 0.065, 11.99, slate)
        }
        B.box(a, 6.53, s * 5.76, 0.471, 0.538, 0.42, enamel)
        B.box(a, 6.319, s * 3.36, 0.333, 0.135, 0.741, slate)
      } else {
        B.beam([a, 0, s * 5.53], [a, 5.79, s * 5.53], 0.125, slate)
        B.beam([a, 5.79, s * 5.53], [a, 6.23, s * 3.4], 0.147, slate)
      }
      B.box(a, 6.22, s * 3.36, 0.52, 0.11, 1.04, gold, 7)
    }
  }
}

function onTurn(e, s, x) {
  const a = viewAt(e, s)
  a.x = x + wrapDelta(a.x - x)
  return a
}
const both = [-1, 1]
// A plate runs between the two section frames. Keep one bearing at
// every endpoint. This also closes the narrow triangular gaps on bends.
function plate(B, a, b, u, y, v, h, col, mat = 0, shade = 1) {
  const span = b.s - a.s
  B.quad(
    offsetAt(a, u, 0, y),
    offsetAt(b, u, 0, y),
    offsetAt(b, v, 0, h),
    offsetAt(a, v, 0, h),
    col,
    mat,
    span,
    Math.hypot(u - v, y - h),
    shade,
  )
}
function structure(B, q) {
  const rise = q.y - 0.429
  B.origin(q.x, rise, q.z, Math.atan2(-q.dz, q.dx))
  const h = rise + 0.69,
    spread = 2 * q.wing
  B.box(0, -h * 0.5, 0, pierHalf * 2, h, pierWidth * 2 + spread, 0x827d73, 901)
  B.box(0, -0.314, 0, 1.75, 0.523, 9.24 + spread, 0x928b7b, 901)
  B.box(0, -0.671, 0, 1.501, 0.173, 8.91 + spread, 0x6c6962, 901)
  B.box(0, 0.078, 0, 1.14, 0.17, 8.62 + spread, 0x494844, 901)
  B.box(0, 0.008 - rise, 0, 1.58, 0.61, 8.827 + spread, 0x696454, 901)
}
function parapet(B, net, e, index, a, b, side, close) {
  const route = railCut(net, e, a, b, side)
  if (!route) return
  const [u, v] = route,
    w = railLine * side
  if (!close) {
    // The turned-down toe and bevelled leading edge catch different light.
    plate(B, u, v, w + 0.177 * side, -0.37, w + 0.177 * side, 0.17, 0x726e66, 901)
    plate(B, u, v, w + 0.177 * side, 0.17, w - 0.271 * side, 0.17, 0xb6b1a6, 901)
    plate(B, u, v, w - 0.271 * side, 0.17, w - 0.329 * side, 0.111, 0xa49a89, 901)
    plate(B, u, v, w - 0.329 * side, 0.111, w - 0.329 * side, -0.037, 0x79736b, 901)
    B.beam(offsetAt(u, w, 0, 0.743), offsetAt(v, w, 0, 0.743), 0.117, 0x929592, 902)
    B.beam(offsetAt(u, w, 0, 0.194), offsetAt(u, w, 0, 0.811), 0.112, 0x81847e, 902)
    if (v.s < b.s) B.beam(offsetAt(v, w, 0, 0.151), offsetAt(v, w, 0, 0.793), 0.107, 0x8d8f8a, 902)
    if (!(index & 7) && u === a) {
      B.box(...offsetAt(u, w, 0, 0.799), 0.237, 0.094, 0.247, 0x383e42)
      B.box(...offsetAt(u, w, 0, 0.912), 0.143, 0.132, 0.179, 0xffd192, 7)
      B.box(...offsetAt(u, w, 0, 0.994), 0.17, 0.031, 0.191, 0x565653)
    }
    return
  }
  const gap = v.s - u.s
  const n = Math.round(gap / 2)
  const span = gap / Math.max(1, n)
  B.beam(offsetAt(u, w, 0, 0.481), offsetAt(v, w, 0, 0.481), 0.064, 0x84847f, 902)
  B.beam(offsetAt(u, w, 0, 0.882), offsetAt(v, w, 0, 0.882), 0.06, 0xb5b6ac, 902)
  for (let j = 0; j < n; j++) {
    const q = j ? onTurn(e, u.s + j * span, u.x) : u
    if (j) B.beam(offsetAt(q, w, 0, 0.166), offsetAt(q, w, 0, 0.811), 0.083, 0x93958e, 902)
    const p = offsetAt(q, w)
    B.origin(...p, Math.atan2(-q.dz, q.dx))
    B.box(0, 0.809, 0, 0.091, 0.143, 0.093, 0x8d918b, 902)
    B.box(0, 0.177, 0, 0.263, 0.052, 0.239, 0x5b5e59, 902)
    for (const k of both) B.box(k * 0.094, 0.206, -0.064 * side, 0.027, 0.023, 0.027, 0xb4b4a6)
    if (!j) {
      B.box(0, 0.652, -0.063 * side, 0.118, 0.114, 0.045, 0x313b42)
      B.box(0, 0.652, -0.089 * side, 0.089, 0.084, 0.014, side > 0 ? 0xedbc69 : 0xece7d8)
      B.box(0, 0.491, 0, 0.16, 0.105, 0.132, 0x787b78, 902)
    }
    B.origin(0, 0, 0)
  }
  if (!(index & 1) && gap > 4.5) {
    const inlet = offsetAt(onTurn(e, v.s - 1.49, u.x), w - 0.301 * side, 0.019)
    B.origin(...inlet, Math.atan2(-v.dz, v.dx))
    B.box(0, 0.014, 0, 0.71, 0.025, 0.211, 0x1b2221)
    for (let q = -4; q <= 4; q++) B.box(q * 0.071, 0.031, 0, 0.023, 0.013, 0.203, 0x686658, 902)
    B.box(0, 0.13, -0.03 * side, 0.77, 0.042, 0.103, 0x494a42, 902)
    B.origin(0, 0, 0)
  }
}
function ribbon(B, x, z, s, close) {
  buildBays(x, z, s, (net, e, k, p, q, dx) => {
    const a = { ...p, x: p.x + dx },
      b = { ...q, x: q.x + dx }
    // Keep the rail tests in the original chart. A wrapped road and its
    // neighbour may be represented on different turns of the cylinder.
    if (!close) {
      if (pile(e, k, p)) {
        structure(B, a)
        B.origin(0, 0, 0)
      }
      const lip = halfDeck
      plate(B, a, b, lip, 0.013, -lip, 0.013, 0x636464, 208)
      for (let j = B.st.length - 8; j < B.st.length; j += 2) B.st[j] += a.s
      plate(B, a, b, -lip, -0.386, lip, -0.386, 0x5a5752, 901)
      for (const side of both) {
        plate(B, a, b, side * lip, -0.386, side * lip, 0.013, 0x9a9489, 901)
        plate(B, a, b, side * 4.31, -0.386, side * 4.31, -0.587, 0x514c42, 901)
        plate(B, a, b, side * 4.31, -0.587, side * 3.97, -0.587, 0x49453e, 901)
      }
    }
    for (const side of both) parapet(B, net, e, k, a, b, side, close)
  })
  return B.build()
}
export function bridges(x, z, s) {
  return ribbon(new Batch(), x, z, s, false)
}
export function bridgeDetail(x, z, s) {
  return ribbon(new Batch(), x, z, s, true)
}
