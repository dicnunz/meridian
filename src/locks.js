import { arch } from './valley/people/arch.js'
import { layHair } from './valley/people/groom.js'
import { cilia } from './valley/people/orbit.js'
import { hash, smooth, mix, clamp } from './land.js'

const haircuts = [1, 7, 6, 3, 2, 9, 3, 0, 4, 5, 2, 4, 1, 7, 8, 3, 0, 7, 3, 3, 6, 9, 1, 5]
export function readLocks(read) {
  const [n, count] = read(2, true)
  const refs = Array.from({ length: 12 }, () => read(n * 3))
  const styles = Array.from({ length: count }, () => {
    const [size, tris] = read(2, true)
    return {
      size,
      scale: read(36, true),
      refs: read(size * 8),
      uv: read(size * 2, true),
      idx: read(tris * 3, true),
    }
  })
  const medium = styles.slice(0, 10).map((base) => {
    const [size, tris] = read(2, true)
    const ids = read(size, true)
    const refs = new Int16Array(size * 8),
      uv = new Uint16Array(size * 2)
    for (let j = 0; j < size; j++) {
      const i = ids[j]
      refs.set(base.refs.subarray(i * 8, i * 8 + 8), j * 8)
      uv.set(base.uv.subarray(i * 2, i * 2 + 2), j * 2)
    }
    return { size, scale: base.scale, refs, uv, idx: read(tris * 3, true) }
  })
  for (let i = 10; i <= 13; i++) medium.push(distantBrow(styles[i]))
  return { n, refs, styles, medium }
}
// Use the same pair of targets and continuous expression-independent
// proportions as the head beneath each mesh.
export function outline(B, id, hair, hat, build) {
  const style = hat ? (build ? 7 : 3) : haircuts[id % haircuts.length]
  const volume = style === 6 ? 1.19 : style === 4 || style === 5 ? 1.141 : 1
  B.ellipse(0, 0.183, -0.012, 0.093 * volume, 0.079 * volume, 0.115 * volume, hair, 2, 7, 5)
  if (style > 3 && style !== 6) {
    B.ellipse(0, 0.101, -0.083, 0.09, 0.119, 0.052, hair, 2, 7, 5)
    if (style === 7 || style === 8 || style === 9) {
      const w = style === 9 ? 0.089 : style === 8 ? 0.025 : 0.044
      B.shell(
        [
          [-0.162, w * 0.317, 0.013, -0.142],
          [-0.018, w, 0.033, -0.154],
          [0.113, w, 0.048, -0.134],
        ],
        hair,
        2,
        7,
      )
    }
  }
  if (typeof hat === 'function') return hat(B)
  if (hat) {
    B.ellipse(0, 0.208, -0.008, 0.103, 0.067, 0.129, hat, 4, 8, 4)
    B.ellipse(0, 0.161, 0.115, 0.087, 0.012, 0.092, hat, 4, 7, 3)
  }
}
export function fitHair(B, library, mixShape, id, hair, hat, build, front) {
  const { a, b, age, weight, width, depth } = mixShape
  const blend = (v, w, x, y) => mix(mix(v, w, age), mix(x, y, age), weight)
  const refs = library.refs
  const anchors = new Float32Array(library.n * 3)
  for (let i = 0; i < anchors.length; i++)
    anchors[i] = blend(refs[a][i], refs[a + 1][i], refs[b][i], refs[b + 1][i]) * 0.00005
  const draw = (style, tone, mat) => {
    const { size, scale, refs, uv, idx } = (B.level === 1 ? library.medium : library.styles)[style]
    const begin = B.pos.length / 3
    const axis = (k) =>
      blend(scale[a * 3 + k], scale[a * 3 + 3 + k], scale[b * 3 + k], scale[b * 3 + 3 + k]) * 0.000000001
    const scaleX = axis(0),
      scaleY = axis(1),
      scaleZ = axis(2)
    for (let i = 0; i < size; i++) {
      const j = i * 8
      const ra = refs[j] * 3,
        rb = refs[j + 1] * 3,
        rc = refs[j + 2] * 3
      const wa = refs[j + 3] / 4096,
        wb = refs[j + 4] / 4096,
        wc = 1 - wa - wb
      let x = anchors[ra] * wa + anchors[rb] * wb + anchors[rc] * wc + scaleX * refs[j + 5]
      let y = anchors[ra + 1] * wa + anchors[rb + 1] * wb + anchors[rc + 1] * wc + scaleY * refs[j + 6]
      let z = anchors[ra + 2] * wa + anchors[rb + 2] * wb + anchors[rc + 2] * wc + scaleZ * refs[j + 7]
      x *= mix(1, width, smooth(0.022, 0.067, Math.abs(x)))
      z *= mix(1, depth, smooth(0.155, 0.181, y) + 1 - smooth(0.085, 0.108, y))
      if (mat === 13) {
        if (y > 0.122) y = 0.122 + (y - 0.122) * 0.861
        else y = 0.122 + (y - 0.122) * 0.876
        z -= 0.00028
      }
      if (mat === 11) {
        x *= 1.013
        z *= 1.018
        y += 0.0011
        if (id === 4 || id === 10) {
          // Sweep the fringe over the top of the glasses, under
          // the longer locks by the ear.
          const frame = smooth(0.028, 0.091, z) * (1 - smooth(0.046, 0.093, Math.abs(x)))
          y += frame * 0.71 * Math.max(0, 0.173 - y)
        }
        if (id === 11) {
          const part =
            smooth(0.006, 0.095, z) * (1 - smooth(0.093, 0.211, y)) * (1 - smooth(0.014, 0.066, x))
          x += part * (-0.059 - 0.53 * x)
          z -= part * 0.019
        }
        if (style === 3) {
          const taper = (1 - smooth(0.015, 0.078, y)) * smooth(0.049, 0.084, -z)
          z += 0.021 * taper
          y += 0.0045 * taper * (1 - 0.76 * smooth(0.0, 0.047, Math.abs(x)))
        }
        if (hat) {
          const squash = smooth(0.137, 0.22, y)
          x *= 1 - 0.167 * squash
          y -= squash * 0.024
          z *= 1 - 0.11 * squash
          if (style === 7) {
            // Carry the gathered tail out beneath the back seam.
            const tie = smooth(0.055, 0.123, -z) * smooth(-0.129, 0.108, y)
            y -= 0.0631 * tie
          }
        }
      } else z += mat === 12 ? 0.00062 : 0.00019
      const hang = mat !== 11 ? 0 : style === 7 ? 0.311 : style === 8 ? 0.111 : style === 9 ? 0.211 : 0
      B.vertex(x, y, z, tone, mat + hang)
    }
    if (mat === 12 && front) arch(B, begin, size, style, id, build, front)
    if (mat === 13 && B.detailedHead)
      cilia(B, begin, (build ? 0.88 : 0.798) * (0.92 + 0.161 * hash(id, 473, 108)))
    for (const k of idx) B.index.push(begin + k)
    B.motion.layers.push({ begin, uv })
    if (B.detailedHead && mat !== 13) layHair(B, begin, style, size, idx, tone, hat)
  }
  B.motion ??= { coord: [], tile: 0 }
  B.motion.layers = []
  draw(10 + Math.floor(hash(id, 5, 488) * 4), hair, 12)
  if (B.level === 2) {
    draw(build ? 15 : 14, 0x302128, 13)
  }
  const style = hat ? (build ? 7 : 3) : haircuts[id % haircuts.length]
  draw(style, hair, 11)
}

// A two-row cut of the same curved UV patch keeps the outer shape
// and the atlas detail at a distance without allocating the inner rows.
function distantBrow(base) {
  const low = [22, 1, 0, 4, 6, 8, 10, 12, 14, 16, 18, 20]
  const high = [23, 3, 2, 5, 7, 9, 11, 13, 15, 17, 19, 21]
  const size = low.length * 4
  const refs = new Int16Array(size * 8),
    uv = new Uint16Array(size * 2),
    idx = []
  for (let side = 0; side < 2; side++)
    for (let j = 0; j < low.length; j++) {
      const start = 2 * (low.length * side + j)
      for (let k = 0; k < 2; k++) {
        const n = (k ? high : low)[j] + side * 63
        const i = start + k
        refs.set(base.refs.subarray(n * 8, n * 8 + 8), 8 * i)
        uv.set(base.uv.subarray(n * 2, n * 2 + 2), 2 * i)
      }
      if (!j) continue
      if (side) idx.push(start - 1, start, start - 2, start + 1, start, start - 1)
      else idx.push(start - 2, start, start - 1, start - 1, start, start + 1)
    }
  return { size, refs, uv, idx, scale: base.scale }
}
