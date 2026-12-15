import { C, M, arc, circle, jewel, plate, disc, spline } from '../../bell/iron.js'
import { pivot, patch, bevel, pipe } from '../../craft.js'
import { L } from './varnish.js'
import { bezel, casing, brass, bottle, iron, both, nut, plateWhite } from './fittings.js'
import {
  part,
  porch,
  openDoor,
  flank,
  leading,
  firstStep,
  glassRail,
  headRail,
  railFloor,
  pocket,
} from './carriage.js'
const { PI, sin, cos, min } = Math
const fine = { coarse: true }
const timber = 0x844629
const gilt = 0xefbd63
const edge = 0x3d231a
const rubber = 0x161e1b
const yellow = 0xe3ab52
const chalk = 0xf7e5bb
const joint = porch - openDoor * 0.5
const glassGap = porch + openDoor * 0.5
const sideLight = (joint * 2) / 7
const glassMiddle = (headRail + glassRail) * 0.5
export { sideLight, joint, glassGap, timber, gilt, edge, rubber, yellow, chalk }
export const sideMat = L.green
export const lightMat = L.stripe

// The four fillets are infills outside the glass. The outer frame and
// the dark rubber sealing strip meet at a real, rounded arris.
export function fillets(B, k, x, y, z, w, h, r, tint, mat, rim = false) {
  for (let s of both)
    for (let v of both) {
      let u = x + s * (w * 0.5 - r)
      let top = y + v * (h * 0.5 - r)
      const n = k > 2 ? 8 : 4
      const at = (a) => [u + r * s * cos(a), top + r * v * sin(a), z]
      const corner = [x + s * w * 0.5, y + v * h * 0.5, z]
      for (let j = 0; j < n; j++) {
        const a = (PI * 0.5 * j) / n,
          b = (PI * 0.5 * (j + 1)) / n
        B.quad(corner, at(a), at(b), corner, tint, mat, r, r)
      }
      if (rim) {
        const a = v > 0 ? (s > 0 ? 0 : -PI / 2) : s > 0 ? PI / 2 : PI
        arc(B, u, top, z, r, r, 0.014, 0.027, a, a + PI * 0.5, rubber, M.rubber, n)
      }
    }
}

function sash(B, k, x, w) {
  const a = x - w * 0.5,
    h = glassRail,
    b = headRail
  B.box(a + 0.003, glassMiddle, -0.053, 0.105, b - h + 0.028, 0.112, C.cream, lightMat)
  B.box(x, b + 0.096, -0.051, w, 0.212, 0.106, C.cream, lightMat)
  if (k === 1) return
  B.box(a, glassMiddle, -0.111, 0.117, b - h + 0.037, 0.027, edge, M.wood)
  B.box(a, glassMiddle, 0.004, 0.064, b - h - 0.019, 0.021, chalk, lightMat)
  B.box(a, glassMiddle, -0.139, 0.041, b - h - 0.059, 0.034, timber, M.wood)
  const wide = w - 0.109
  for (let s of both) {
    const u = x + s * wide * 0.5
    B.box(u, glassMiddle, -0.062, 0.044, b - h - 0.023, 0.063, timber, M.wood)
    B.box(u - s * 0.026, glassMiddle, -0.053, 0.017, b - h - 0.024, 0.032, rubber, M.rubber)
    if (k > 2) {
      B.box(u, glassMiddle, -0.028, 0.021, b - h - 0.051, 0.009, brass, M.brass)
      B.box(u, glassMiddle, -0.103, 0.012, b - h - 0.037, 0.016, brass, M.brass)
    }
  }
  for (let [v, z_, th, s] of [
    [h + 0.008, -0.046, 0.061, timber],
    [b - 0.014, -0.046, 0.053, timber],
    [2.61, -0.057, 0.052, timber],
    [h + 0.045, -0.064, 0.016, rubber],
    [b - 0.046, -0.064, 0.019, rubber],
  ]) {
    B.box(x, v, z_, wide, th, 0.079, s, M.wood)
  }
  B.box(x, b + 0.085, -0.109, w, 0.204, 0.047, timber, M.wood)
  if (k > 2) {
    fillets(
      B,
      k,
      x,
      glassMiddle,
      -0.069,
      wide - 0.063,
      b - h - 0.086,
      min(0.087, (wide - 0.063) * 0.3),
      timber,
      M.wood,
      true,
    )
    for (let u of [x - 0.129, x + 0.129]) {
      B.box(u, 2.614, -0.111, 0.065, 0.032, 0.026, brass, M.brass)
      B.box(u, 2.631, -0.122, 0.036, 0.021, 0.022, brass, M.brass)
    }
    B.box(x, 2.61, -0.013, wide - 0.017, 0.016, 0.012, brass, M.brass)
    for (let j of [-1, 1]) {
      nut(B, a, glassMiddle + j * 0.492, 0.019, 0.009, C.mould)
      B.box(a, glassMiddle + j * 0.547, -0.103, 0.123, 0.026, 0.091, C.copper, M.copper)
    }
    B.box(a, 1.773, -0.132, 0.064, 0.083, 0.044, brass, M.brass)
    for (let u of [-0.032, 0.032]) nut(B, a, 1.773 + u, -0.154, 0.011, C.mould)
  }
}
function glassWindow(B, k, x, w) {
  plate(B, x, glassMiddle, -0.061, w - 0.088, headRail - glassRail, C.pane, M.pane)
}
function lowSide(B, k, w, x, lead, doors) {
  const side = 0.072
  B.box(x, 1.114, -0.07, w, 1.032, 0.128, plateWhite, sideMat)
  B.box(x, 2.993, -0.044, w, 0.217, 0.139, plateWhite, lightMat)
  B.box(x, 1.593, -0.034, w, 0.113, 0.11, plateWhite, lightMat)
  if (!k) {
    plate(B, x, 2.239, -0.031, w, 1.209, 0x49605a, L.opaque)
    B.box(x, 0.711, -0.003, w, 0.048, 0.038, gilt, M.brass)
    return
  }
  B.box(x, 0.606, -0.061, w, 0.111, 0.152, plateWhite, sideMat)
  B.box(x, 0.563, 0.008, w, 0.049, 0.043, C.black, M.rubber)
  B.box(x, 0.734, 0.0, w, 0.03, 0.022, gilt, M.brass)
  B.box(x, 1.522, 0.011, w, 0.042, 0.034, brass, M.brass)
  B.box(x, 3.044, 0.017, w, 0.043, 0.039, plateWhite, sideMat)
  if (k === 1) return
  // Lipped mahogany sill and cap rail, fluted below. The interior
  // wainscot sits independently of the exterior beading and transfers.
  B.box(x, 1.246, -0.134, w, 0.697, 0.061, timber, M.wood)
  B.box(x, 1.589, -0.127, w, 0.084, 0.131, edge, M.wood)
  B.box(x, 1.651, -0.133, w, 0.041, 0.157, C.maple, M.wood)
  B.box(x, 1.674, -0.162, w, 0.014, 0.079, brass, M.brass)
  B.box(x, 1.553, -0.158, w, 0.012, 0.094, brass, M.brass)
  B.box(x, 2.868, -0.115, w, 0.064, 0.163, edge, M.wood)
  B.box(x, 2.994, -0.097, w, 0.207, 0.078, timber, M.wood)
  B.box(x, 2.903, -0.152, w, 0.016, 0.071, gilt, M.brass)
  B.box(x, 3.024, -0.119, w, 0.087, 0.141, edge, M.wood)
  for (let [y, c, m, z, d, h] of [
    [0.635, brass, M.brass, 0.013, 0.017, 0.021],
    [0.783, gilt, M.brass, 0.004, 0.018, 0.009],
    [1.396, gilt, M.brass, 0.0, 0.017, 0.011],
    [1.437, gilt, M.brass, 0.003, 0.021, 0.017],
    [1.588, chalk, M.paint, 0.032, 0.021, 0.021],
    [1.646, brass, M.brass, 0.021, 0.046, 0.019],
    [2.881, gilt, M.brass, 0.009, 0.014, 0.018],
    [2.993, bottle, M.iron, 0.036, 0.028, 0.013],
    [3.07, brass, M.brass, 0.034, 0.044, 0.019],
  ])
    B.box(x, y, z, w, h, d, c, m)
  if (k < 3) return
  const count = Math.max(1, Math.round(w / sideLight))
  for (let i = 0; i < count; i++) {
    let t = x - w * 0.5 + ((i + 0.5) * w) / count
    let u = t - (0.5 * w) / count
    if (i) B.box(u, 1.086, 0.002, 0.013, 0.591, 0.014, 0xbfbfbf, sideMat)
    for (let p of [1.519, 0.636])
      for (let n = 0; n < 4; n++) {
        const v = t + ((n / 4 - 0.375) * w) / count
        nut(B, v, p, p > 1 ? 0.028 : 0.021, 0.009, C.mould)
      }
    B.box(t, 1.206, -0.163, w / count - 0.041, 0.554, 0.021, edge, M.wood)
    B.box(t, 1.206, -0.179, w / count - 0.128, 0.49, 0.024, C.oak, M.wood)
    B.box(t, 1.206, -0.194, w / count - 0.172, 0.453, 0.017, timber, M.wood)
    B.box(u, 1.248, -0.194, 0.041, 0.601, 0.029, edge, M.wood)
  }
}
function medallions(B, k, doors) {
  // Enamel transfers on both sides of the saloon.
  plate(B, 0, 1.089, 0.015, 1.772, 0.443, plateWhite, L.print + 20)
  if (k)
    for (let s of both) {
      plate(B, s * sideLight * 2.839, 1.114, 0.021, 0.51, 0.311, plateWhite, L.number)
      if (k >= 2) {
        bezel(B, k - 1, s * 1.657, 1.093, 0.049, 0.198, L.crest, bottle)
        for (let j of both) B.box(s * 1.657, 1.091 + j * 0.267, 0.006, 0.683, 0.009, 0.019, gilt, M.brass)
      }
      if (!doors) {
        if (k >= 2) {
          casing(B, k - 1, s * 4.299, 1.094, 0.023, 0.953, 0.36, L.print + 53, 0.022)
        } else if (k) plate(B, s * 4.299, 1.094, 0.024, 0.953, 0.36, plateWhite, L.print + 53)
      }
      if (k > 2) {
        for (let n = 0; n < 3; n++) {
          const u = s * (1.074 + n * 0.086)
          const h = (0.059 + 0.027 * n) * 0.5
          B.quad(
            [u - h, 1.074, 0.029],
            [u, 1.074 - h, 0.029],
            [u + h, 1.074, 0.029],
            [u, 1.074 + h, 0.029],
            brass,
            M.brass,
          )
        }
      }
    }
}
function jamb(B, k, x, sign) {
  B.box(x + sign * 0.048, 1.529, -0.045, 0.096, 1.877, 0.128, plateWhite, sideMat)
  B.box(x + sign * 0.053, 2.226, -0.041, 0.106, 1.228, 0.132, plateWhite, lightMat)
  B.box(x + sign * 0.024, 1.614, 0.014, 0.039, 2.319, 0.033, edge, M.rubber)
  if (k < 2) return
  B.box(x + sign * 0.036, 1.719, -0.107, 0.109, 2.288, 0.173, edge, M.wood)
  B.box(x + sign * 0.053, 1.729, -0.217, 0.073, 2.304, 0.071, timber, M.wood)
  const t = x + sign * 0.071
  B.tube(t, 0.614, -0.311, 0.021, 1.941, brass, M.brass, k > 2 ? 13 : 6)
  for (let h of [0.616, 1.423, 2.539]) {
    B.beam([t, h, -0.316], [t, h, -0.157], 0.031, C.copper, M.copper)
    B.tube(t, h - 0.016, -0.31, 0.031, 0.043, C.mould, M.brass, 9)
  }
  if (k > 2) {
    for (let y of [0.768, 1.619, 2.734]) {
      B.box(x + sign * 0.043, y, 0.024, 0.073, 0.128, 0.031, brass, M.brass)
      nut(B, x + sign * 0.044, y, 0.04, 0.01, C.mould)
    }
  }
}

function steps(B, k, x) {
  const w = openDoor
  const wood = 0x85563a
  // Retracting tread projects beyond the open leaves. Fixed upper
  // steps are inset for the leading and trailing wheel flanges.
  B.group(part.tread, () => {
    B.box(x, firstStep - 0.024, -0.113, w - 0.017, 0.046, 0.24, darkSteel, M.iron)
    B.box(x, firstStep - 0.047, -0.113, w - 0.071, 0.054, 0.168, edge, M.rubber)
    B.box(x, firstStep - 0.014, -0.013, w - 0.02, 0.019, 0.039, yellow, M.paint)
    if (k > 1)
      for (let j = 1; j <= 8; j++)
        B.box(x, firstStep - 0.002, -0.025 * j, w - 0.057, 0.008, 0.011, j % 3 ? C.mould : C.steel, M.rail)
  })
  B.box(x, 0.328, -0.13, w, 0.209, 0.06, edge, M.wood)
  B.box(x, 0.423, -0.149, w, 0.066, 0.209, darkSteel, M.iron)
  B.box(x, 0.544, -0.238, w, 0.216, 0.074, wood, M.wood)
  B.box(x, 0.634, -0.351, w, 0.074, 0.29, darkSteel, M.iron)
  B.box(x, 0.748, -0.486, w, 0.225, 0.063, timber, M.wood)
  B.box(x, 0.844, -0.551, w, 0.075, 0.214, wood, M.wood)
  if (k > 1) {
    for (let [z, y, d] of [
      [-0.15, 0.456, 0.194],
      [-0.341, 0.671, 0.251],
      [-0.519, railFloor, 0.141],
    ]) {
      B.box(x, y + 0.002, z, w - 0.044, 0.011, d, 0x5a5246, L.tread)
      B.box(x, y + 0.004, z + d * 0.5, w, 0.013, 0.033, gilt, M.brass)
      B.box(x, y - 0.023, z + d * 0.5 + 0.011, w, 0.042, 0.016, yellow, M.paint)
      if (k > 2)
        for (let t of both)
          for (let n = 0; n < 3; n++) {
            const u = x + t * (0.477 - 0.188 * n)
            disc(B, u, y - 0.024, z + d * 0.5 + 0.021, 0.008, C.mould, M.steel, 6)
          }
    }
    for (let t of both) {
      B.box(x + t * (w * 0.5 + 0.021), 0.664, -0.293, 0.065, 0.436, 0.428, darkSteel, M.iron)
      B.box(x + t * (w * 0.5 - 0.009), 0.697, -0.374, 0.021, 0.367, 0.385, timber, M.wood)
      if (k > 2) {
        B.box(x + t * (w * 0.5 - 0.015), 0.693, -0.307, 0.033, 0.094, 0.153, brass, M.brass)
        B.box(x + t * (w * 0.5 - 0.029), 0.694, -0.303, 0.019, 0.06, 0.114, C.lamp, L.opal)
      }
    }
  }
}

const darkSteel = 0x393f3b
function leaf(B, k, x, sign, glass) {
  const w = openDoor * 0.5
  let u = x + w * 0.5 * sign
  B.group(part.door + (sign > 0 ? 1 : 0), () => {
    if (glass) {
      plate(B, u, 2.118, -0.021, w - 0.088, 1.079, C.sky, M.pane)
      return
    }
    B.box(u, 0.961, -0.023, w, 1.227, 0.043, plateWhite, sideMat)
    B.box(u, 2.731, -0.023, w, 0.168, 0.048, plateWhite, lightMat)
    for (let s of both)
      B.box(u + (w * 0.5 - 0.035) * s, 2.119, -0.023, 0.071, 1.134, 0.044, plateWhite, lightMat)
    B.box(x + 0.011 * sign, 1.567, 0.0, 0.024, 2.479, 0.049, rubber, M.rubber)
    B.box(u, 1.528, 0.01, w, 0.058, 0.038, brass, M.brass)
    if (k < 2) return
    B.box(u, 1.589, -0.015, w, 0.051, 0.054, chalk, lightMat)
    for (let s of both) {
      const v = u + (w * 0.5 - 0.064) * s
      B.box(v, 2.113, -0.023, 0.019, 1.074, 0.058, brass, M.brass)
      B.box(v, 2.123, -0.062, 0.053, 1.111, 0.026, edge, M.wood)
    }
    B.box(u, 2.643, -0.023, w - 0.119, 0.024, 0.061, brass, M.brass)
    B.box(u, 0.927, -0.059, w - 0.038, 1.132, 0.047, timber, M.wood)
    B.box(u, 1.057, -0.086, w - 0.117, 0.711, 0.027, edge, M.wood)
    B.box(u, 1.064, -0.101, w - 0.171, 0.652, 0.021, C.oak, M.wood)
    B.box(u, 0.946, 0.006, w - 0.088, 0.957, 0.023, 0xdddddd, sideMat)
    B.box(u, 1.067, 0.019, w - 0.146, 0.627, 0.021, plateWhite, sideMat)
    B.box(u, 0.679, 0.019, w - 0.069, 0.026, 0.023, gilt, M.brass)
    B.box(u, 0.392, -0.008, w, 0.046, 0.079, brass, M.brass)
    B.box(u, 0.456, 0.027, w - 0.064, 0.033, 0.013, gilt, M.brass)
    if (k > 2) {
      for (let i of both) {
        const q = u + i * (w * 0.5 - 0.046)
        B.box(q, 0.986, 0.007, 0.014, 0.976, 0.023, brass, M.brass)
        for (let h of [0.493, 0.637, 1.416]) nut(B, q, h, 0.025, 0.01)
      }
      fillets(B, k, u, 2.129, -0.019, w - 0.136, 1.011, 0.066, brass, M.brass, true)
      B.box(u, 1.528, -0.06, w, 0.047, 0.063, edge, M.wood)
      B.box(u, 1.591, -0.063, w, 0.024, 0.071, gilt, M.brass)
      B.box(u, 2.776, -0.064, w, 0.029, 0.041, timber, M.wood)
      casing(B, k - 1, u, 0.567, 0.029, 0.306, 0.119, L.print + 51, 0.014)
    }
    if (sign > 0) bezel(B, k - 1, u, 1.206, 0.065, 0.116, L.badge, bottle)
    else {
      plate(B, u, 1.108, 0.038, 0.197, 0.197, plateWhite, L.print + 29)
      B.box(u, 1.108, 0.033, 0.22, 0.22, 0.009, brass, M.brass)
    }
    pivot(B, u, 1.104, -0.127, PI, () => casing(B, k - 1, 0, 0, 0, 0.299, 0.121, L.print + 55, 0.012))
    B.tube(x + sign * 0.082, 1.026, 0.045, 0.016, 0.373, brass, M.brass, 9)
    for (let y of [1.029, 1.399]) B.box(x + sign * 0.082, y, 0.032, 0.04, 0.029, 0.058, C.copper, M.copper)
  })
}

function pocketDoor(B, k, x, glass) {
  if (glass) {
    for (let s of both) leaf(B, k, x, s, true)
    return
  }
  if (!k) {
    B.box(x, 1.127, -0.017, openDoor, 1.511, 0.081, plateWhite, sideMat)
    plate(B, x, 2.17, 0.03, openDoor, 1.064, 0x504332, L.opaque)
    B.box(x, 2.917, -0.021, openDoor, 0.381, 0.113, chalk, lightMat)
    return
  }
  steps(B, k, x)
  for (let s of both) {
    jamb(B, k, x + openDoor * 0.5 * s, s)
    leaf(B, k, x, s, false)
  }
  const w = openDoor + 0.037
  B.box(x, 2.929, -0.052, w, 0.251, 0.184, plateWhite, lightMat)
  B.box(x, 2.882, -0.168, w, 0.144, 0.091, timber, M.wood)
  B.box(x, 2.866, 0.071, 2 * openDoor + 0.138, 0.092, 0.094, bottle, M.iron)
  B.box(x, 2.894, 0.119, 2 * openDoor + 0.14, 0.028, 0.023, gilt, M.brass)
  if (k >= 2) {
    casing(B, k - 1, x, 2.984, 0.056, 0.443, 0.137, L.print + 57, 0.013)
    pivot(B, x, 2.874, -0.224, PI, () => casing(B, k - 1, 0, 0, 0, 0.521, 0.19, L.print + 51, 0.021))
    for (let s of both) {
      B.box(x + s * 0.566, 2.839, 0.072, 0.071, 0.09, 0.108, brass, M.brass)
      if (k > 2) nut(B, x + s * 0.566, 2.841, 0.128, 0.013, C.mould)
    }
  }
}

export function flanks(B, k, glass = false) {
  for (let i of both)
    pivot(B, i * flank, 0, 0, i * PI * 0.5, () => {
      const doors = i < 0
      function section(x, w, n) {
        if (!glass) lowSide(B, k, w, x, 0, doors)
        for (let j = 0; j < n; j++) {
          const a = x - w * 0.5 + ((j + 0.5) * w) / n
          if (glass) glassWindow(B, k, a, w / n)
          else if (k) sash(B, k, a, w / n)
          else B.box(x - w * 0.5 + (j * w) / n, glassMiddle, -0.021, 0.117, 1.304, 0.061, C.cream, lightMat)
        }
      }
      section(0, joint * 2, 7)
      for (let s of both) {
        section((leading + glassGap) * 0.5 * s, leading - glassGap, 1)
        if (doors) pocketDoor(B, k, porch * s, glass)
        else section(porch * s, openDoor, 1)
      }
      if (!glass) {
        medallions(B, k, doors)
        if (k) {
          for (let s of both)
            B.box(s * (leading - 0.038), glassMiddle, -0.054, 0.106, 1.227, 0.109, chalk, lightMat)
          B.box(0, 3.088, 0.018, 2 * leading, 0.071, 0.129, bottle, M.iron)
        }
      }
    })
}
