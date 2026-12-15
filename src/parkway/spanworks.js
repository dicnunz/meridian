import { pose } from './tape.js'
import { regionOf } from './swath.js'
import { crossings } from './crossings.js'
import { form, beam, zinc, plate, navy, iron, dark, snow, facing, inks, extendBounds } from './members.js'

const { abs, ceil, max, min } = Math

// Four nested sets of members per piece of deck. Connections between
// pieces are retained at every distance, including the sloping ties.
// Density of rivets and stringers changes before the silhouette does.
function shop(r) {
  const work = new Map()
  let piece
  function within(s) {
    const z = regionOf(r, s)
    if (!work.has(z))
      work.set(z, {
        z,
        runs: Array.from({ length: 4 }, () => []),
        array: new Float32Array(16),
        at: 0,
        level: 3,
      })
    piece = work.get(z)
    return piece
  }
  function write() {
    const { z, array, runs } = piece
    const s = z.bounds.x,
      t = z.bounds.z
    const x = max(abs(array[0] - s), abs(array[4] - s)),
      w = max(abs(array[2] - t), abs(array[6] - t))
    const reach = Math.hypot(x, w) + max(array[3], array[7], array[8], array[9]) + 2
    const margin = max(0, reach - (z.standard || z.bounds).radius)
    extendBounds(z, min(array[1], array[5]) - 4, max(array[1], array[5]) + 4, margin)
    const a = runs[piece.level]
    for (let i = 0; i < 16; i++) a.push(array[i])
  }
  const sink = {
    at: 0,
    reserve() {
      return piece.array
    },
  }
  function join(s, a, b, size, tint, kind = 1, level = 3, depth = size) {
    within(s).level = level
    beam(sink, a, b, size, tint, kind, depth)
    write()
  }
  function laying(s, operation) {
    const p = pose(r, s)
    const tool = form(sink, p)
    let depth = 3
    function call(fn) {
      return (...args) => {
        within(s).level = depth
        fn(...args)
        write()
      }
    }
    operation({
      post: call(tool.pillar),
      box: call(tool.box),
      strut: call(tool.strut),
      point: tool.locate,
      set: (v) => {
        depth = v
      },
    })
  }
  function at(s, u, h) {
    const p = pose(r, s, u)
    p.y += h
    return p
  }
  function finish() {
    let n = 0
    for (let { z, runs } of work.values()) {
      z.rig = runs.map((a) => new Float32Array(a))
      for (let a of runs) n += a.length / 16
    }
    return n
  }
  return { join, laying, at, finish }
}

const towerColour = [
  0xa83d28, 0xcee4dc, 0x496e74, 0xe2c09a, 0x648093, 0xf9e1b2, 0xf2e8ce, 0xb5482f, 0x955343, 0x8eb1ab,
  0xffc465, 0xeeebe2, 0x446870, 0xecac49, 0xe2e0c9, 0xc76544, 0x597788, 0xe0ded3, 0x9c433c, 0x98bdbe,
  0xebb974, 0x54767a, 0xd5e0db, 0x9b5941, 0xb54233,
]

const warm = 0xffc171,
  red = 0xff3314,
  mint = 0x72e2ac,
  shell = 0xb7bdb7,
  cable = 0xbbc0ba
function lighter(p) {
  const adjust = (k) => min(255, ((p >> k) & 255) + 29)
  return (adjust(16) << 16) + (adjust(8) << 8) + adjust(0)
}

function portal(work, b, s, sign, tint) {
  const height = b.rise
  const harp = b.style === 'harp'
  const high = height - 5.37
  const lean = harp ? 2.226 : 14.999
  const span = 16.81
  const accent = inks[b.route]
  work.laying(s, ({ post, box, strut, set }) => {
    for (let j of [-1, 1]) {
      const foot = span * j,
        lip = 16.75 * j,
        head = lean * j
      const stone = harp ? facing : tint
      const back = sign * (harp ? -1.6 : 0)
      set(3)
      post(foot, -2.857, 0, lip, 7.602, 0, 5.575, 7.112, stone, harp ? 0 : 1, 4.57, 6.619)
      post(lip, 7.4, 0, head, high, back, 4.49, 6.47, tint, 1, 3.57, 5.211)
      post(head, high - 0.21, back, head, height + 3.7, back, 3.619, 5.23, tint, 1, 3.29, 4.473)
      box(head, height + 3.82, back, 3.41, 0.44, 4.741, iron, 2)
      set(2)
      box(head, height + 4.32, back, 1.882, 0.741, 2.21, lighter(tint), 1)
      post(head, height + 4.26, back, head, height + 8.71, back, 0.296, 0.312, zinc, 2, 0.131, 0.127)
      box(head, height + 8.861, back, 0.494, 0.473, 0.482, red, 8)
      box(foot, 1.271, 0, 5.672, 0.49, 7.149, navy, 1)
      box(lip, 6.679, 0, 5.273, 1.223, 6.887, lighter(tint), 1)
      box(lip, 7.141, 0, 5.36, 0.239, 6.932, accent, 1)
      for (let v of [-1, 1]) {
        post(lip, 8.1, 3.174 * v, head, high - 0.9, back + 2.571 * v, 1.934, 0.135, iron, 1, 1.082, 0.11)
        post(lip, 8.1, 3.26 * v, head, high - 0.92, back + 2.635 * v, 0.173, 0.163, shell, 4, 0.129, 0.111)
      }
      set(1)
      for (let corner of [-1, 1]) {
        box(foot, 3.741, corner * 3.494, 2.482, 2.862, 0.264, plate, 1)
        box(foot, 3.735, corner * 3.631, 2.288, 2.65, 0.071, iron, 2)
        box(foot, 4.341, corner * 3.702, 1.841, 0.28, 0.126, accent, 1)
        box(foot, 4.652, corner * 3.702, 1.841, 0.108, 0.124, snow, 4)
        box(foot, 3.127, corner * 3.727, 1.727, 0.912, 0.114, tint, 1)
        for (let n = 0; n < 6; n++)
          box(foot, 2.863 + n * 0.104, corner * 3.81, 1.216, 0.053, 0.063, iron, 2)
        box(foot - j * 1.65, 2.459, corner * 3.188, 0.717, 2.136, 0.661, 0xffb435, 7)
      }
      set(0)
      // Inspection walkway, grab rail, heels and a hinged service
      // door in the lower drum of each main tower.
      const a = foot - j * 3.09
      box(a, -0.243, 0, 1.974, 0.366, 10.104, plate, 2)
      box(a, 0.041, 0, 1.756, 0.214, 9.718, zinc, 2)
      box(a + j * 0.613, 1.47, 0, 0.276, 2.683, 1.754, iron, 1)
      box(a + j * 0.393, 1.405, 0, 0.216, 2.486, 1.526, 0x425867, 1)
      box(a + j * 0.251, 1.861, 0.366, 0.098, 0.341, 0.18, zinc, 2)
      box(a + j * 0.281, 2.914, 0, 0.383, 0.108, 1.397, warm, 4)
      for (let z of [-4.8, -3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6, 4.8]) {
        box(a - j * 0.83, 0.642, z, 0.046, 0.986, 0.064, zinc, 2)
        box(a - j * 0.83, 0.192, z, 0.092, 0.261, 0.125, dark, 2)
      }
      for (let y of [0.651, 1.166]) box(a - j * 0.83, y, 0, 0.064, 0.069, 9.74, zinc, 2)
      for (let z of [-4.8, 4.8]) {
        box(a, 0.651, z, 1.75, 0.067, 0.068, zinc, 2)
        box(a, 1.166, z, 1.75, 0.069, 0.062, zinc, 2)
        box(a, 0.911, z, 0.161, 0.231, 0.361, mint, 9)
      }
    }
    if (harp) {
      set(3)
      box(0, height - 1.793, -sign * 1.6, 6.71, 6.391, 4.127, tint, 1)
      box(0, height + 4.186, -sign * 1.6, 5.328, 1.259, 3.962, zinc)
      strut(-14.46, 20.26, -sign * 0.2, 14.46, 20.26, -sign * 0.2, 1.66, 1.46, tint, 1)
      return
    }
    set(3)
    const bright = lighter(tint)
    for (let y of [height * 0.256, height * 0.718, height - 10.41]) {
      box(0, y, 0, 31.39, 2.438, 4.762, tint, 1)
      set(2)
      for (let z of [-1, 1]) {
        box(0, y, z * 2.4, 28.42, 1.184, 0.096, navy, 1)
        box(0, y + 0.473, z * 2.47, 28.42, 0.146, 0.089, bright, 1)
        box(0, y - 0.428, z * 2.47, 28.42, 0.094, 0.097, zinc, 2)
      }
      set(3)
    }
    const low = height * 0.256,
      up = height * 0.718
    for (let j of [-1, 1]) {
      strut(j * 15.6, low + 1.26, 0, -j * 15.58, up - 1.121, 0, 1.19, 1.248, bright, 1)
      strut(j * 15.48, up + 1.22, 0, -j * 15.21, height - 11.421, 0, 0.989, 1.122, tint, 1)
      set(1)
      strut(j * 15.29, low - 9, 0, j * 8.12, low - 0.35, 0, 2.64, 1.86, tint, 1)
      set(3)
    }
    set(1)
    for (let k = -3; k <= 3; k++) box(k * 3.716, low - 1.4, 0, 1.476, 0.457, 0.618, warm, 4)
  })
}

function hanger(work, s, u, y, colour) {
  const sign = Math.sign(u)
  work.laying(s, ({ post, box, strut, set }) => {
    set(2)
    strut(sign * 11.3, -1.233, 0, u, -1.233, 0, 0.875, 0.844, colour, 1)
    if (y > 0.23) {
      post(u, -1.47, 0, u, y + 0.032, 0, 0.151, 0.151, cable, 3)
      post(u, -1.36, 0, u, 1.246, 0, 0.437, 0.44, colour, 1, 0.267, 0.27)
      box(u, 1.209, 0, 0.394, 0.17, 0.409, zinc, 2)
      set(1)
      box(u, y - 0.086, 0, 0.727, 0.494, 0.523, iron, 2)
      box(u, y - 0.137, 0, 0.761, 0.155, 0.343, zinc, 2)
      box(u, 1.427, 0, 0.257, 0.189, 0.279, warm, 4)
      set(0)
      for (let j of [-1, 1]) {
        box(u + j * 0.243, -0.698, 0, 0.112, 1.129, 0.529, zinc, 2)
        for (let z of [-0.146, 0.146]) box(u + j * 0.236, -0.432, z, 0.218, 0.083, 0.082, dark, 2)
      }
    }
  })
}
function suspension(work, b, colour) {
  for (let half of [-1, 1]) portal(work, b, b.s + half * b.span * 0.5, half, colour)
  const side = 15.085,
    high = b.rise
  const at = work.at
  const shade = lighter(colour)
  for (let j of [-1, 1]) {
    const u = j * side
    for (let k = 0; k < 3; k++) {
      const start = b.stations[k],
        stop = b.stations[k + 1],
        size = stop - start
      const runs = ceil(size / 11.5)
      function elevation(m) {
        if (k === 1) return high - (high - 13.25) * 4 * m * (1 - m)
        const x = k === 0 ? m : 1 - m
        return 0.513 + (high - 0.513) * x * (0.27 + 0.73 * x)
      }
      for (let i = 0; i < runs; i++) {
        const t = i / runs,
          B = (i + 1) / runs
        const a = start + t * size,
          d = start + B * size,
          h = elevation(t),
          H = elevation(B)
        const s = 0.5 * (a + d)
        work.join(s, at(a, u, h), at(d, u, H), 0.927, shade, 1, 3)
        work.join(s, at(a, u, h + 0.553), at(d, u, H + 0.553), 0.138, zinc, 2, 2)
        work.join(s, at(a, u - 0.373 * j, h + 0.182), at(d, u - 0.373 * j, H + 0.182), 0.069, snow, 4, 2)
        if (i > 0) hanger(work, a, u, h, colour)
        if (i > 0 && i % 2 === 0) {
          work.laying(a, ({ box, set }) => {
            set(2)
            box(u, h + 0.83, 0, 0.314, 0.476, 0.321, zinc, 2)
            box(u, h + 1.091, 0, 0.438, 0.441, 0.45, warm, 4)
          })
        }
        // A lower longitudinal member ties the cantilevers together.
        work.join(s, at(a, u, -1.271), at(d, u, -1.271), 0.56, colour, 1, 2, 0.839)
      }
    }
    for (let s of [b.a, b.b]) {
      work.laying(s, ({ box, post, set }) => {
        box(u, -1.014, 0, 4.04, 4.529, 9.693, colour, 1)
        box(u, 1.682, 0, 3.633, 1.634, 6.319, facing)
        set(1)
        box(u, 0.872, 0, 4.368, 0.193, 9.971, snow, 1)
        box(u, 2.348, 0, 3.198, 0.432, 6.482, plate, 1)
        for (let k of [-2, -1, 0, 1, 2]) box(u - j * 1.875, 1.748, 1.095 * k, 0.236, 0.814, 0.328, zinc, 2)
      })
    }
  }
}

function stayed(work, b, colour) {
  const at = work.at,
    tint = lighter(colour)
  for (let side of [-1, 1]) {
    const s = b.s + side * b.span * 0.5
    portal(work, b, s, side, colour)
    for (let d of [-1, 1]) {
      const size = d === side ? b.wing : b.span * 0.5
      const n = ceil(size / 11.94)
      for (let j of [-1, 1]) {
        for (let k = 0; k < n; k++) {
          const f = (k + 0.21) / n
          const height = (0.568 + 0.402 * f) * b.rise
          const drift = (height - 7.4) / (b.rise - 12.77)
          const q = 17 + (size - 19) * f
          const w = s + d * q
          const outer = j * 14.38
          const topU = j * (16.75 + (2.226 - 16.75) * drift)
          const h = at(s - side * 1.55 * drift, topU, height),
            toe = at(w, outer, -0.13)
          const thick = 0.186 + 0.116 * f
          work.join(0.5 * (w + s), h, toe, thick, snow, 3, k % 2 ? 2 : 3)
          if (k % 3 === 0) work.join(0.5 * (w + s), h, toe, thick + 0.016, snow, 4, 2)
          const p = {
            x: toe.x + 0.029 * (h.x - toe.x),
            y: toe.y + 0.029 * (h.y - toe.y),
            z: toe.z + 0.029 * (h.z - toe.z),
          }
          work.join(w, toe, p, 0.479, plate, 2, 2)
          work.laying(w, ({ box, set }) => {
            set(2)
            box(j * 13.29, -0.934, 0, 3.625, 1.665, 1.424, tint, 1)
            box(outer, 0.074, 0, 0.914, 1.338, 1.419, colour, 1)
            set(1)
            box(outer, 0.612, -0.087, 0.923, 0.143, 1.597, navy)
            box(outer, 0.719, 0, 0.744, 0.141, 1.643, zinc, 2)
            box(outer, 0.896, 0.539, 0.527, 0.261, 0.279, warm, 4)
            set(0)
            for (let u of [-1, 1])
              for (let t of [-1, 1]) {
                box(outer + u * 0.429, 0.05, t * 0.369, 0.269, 0.182, 0.174, iron, 2)
                box(outer + u * 0.564, 0.05, t * 0.369, 0.041, 0.073, 0.111, zinc, 2)
              }
          })
        }
      }
    }
  }
}

function tied(work, b, colour) {
  const bright = lighter(colour),
    n = 28
  for (let k = 0; k < 3; k++) {
    const a = b.stations[k]
    function section(i, j) {
      const x = i / n,
        y = 4 * x * (1 - x)
      const s = a + x * b.span
      return { s, u: j * (15.27 - 2.16 * y), h: b.rise * y - 1.03 }
    }
    const point = (i, j) => {
      const { s, u, h } = section(i, j)
      return work.at(s, u, h)
    }
    for (let j of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const p = section(i, j),
          q = section(i + 1, j)
        const mid = 0.5 * (p.s + q.s)
        work.join(mid, point(i, j), point(i + 1, j), 1.764, colour, 1, 3, 1.78)
        work.join(mid, work.at(p.s, p.u, p.h + 0.941), work.at(q.s, q.u, q.h + 0.941), 0.211, bright, 1, 2)
        work.join(
          mid,
          work.at(p.s, j * 15.12, -1.047),
          work.at(q.s, j * 15.12, -1.047),
          1.441,
          bright,
          1,
          3,
          1.769,
        )
        if (i === 0) continue
        work.laying(p.s, ({ box, post, strut, set }) => {
          set(2)
          box(j * 13.791, -1.153, 0, 3.977, 0.716, 0.88, colour, 1)
          post(j * 14.881, -1.251, 0, p.u, p.h + 0.018, 0, 0.199, 0.197, zinc, 3)
          post(j * 14.881, -0.589, 0, j * 14.767, 1.358, 0, 0.31, 0.317, plate, 2)
          box(j * 14.767, 1.451, 0, 0.391, 0.303, 0.363, warm, 4)
          set(1)
          box(p.u, p.h - 0.276, 0, 1.894, 2.018, 0.69, bright, 1)
          box(p.u, p.h + 0.872, 0, 0.396, 0.477, 0.417, warm, 4)
        })
        if (i >= 2 && i <= n - 4 && i % 2 === 0)
          work.join(mid, point(i, j), point(i + 2, -j), 0.481, bright, 1, 2)
        if (i >= 2 && i <= n - 2 && i % 4 === 2 && j === 1) {
          work.join(p.s, point(i, j), point(i, -j), 0.994, colour, 1, 3, 0.793)
          work.laying(p.s, ({ box, set }) => {
            set(1)
            for (let a of [-1, 1]) box(5 * a, p.h - 0.479, 0, 1.992, 0.213, 0.641, warm, 4)
          })
        }
      }
    }
  }
  for (let s of b.stations)
    work.laying(s, ({ box, set }) => {
      for (let i of [-1, 1]) {
        box(i * 15.28, -0.315, 0, 4.573, 4.732, 8.171, colour, 1)
        box(i * 13.44, -1.709, 0, 5.711, 1.647, 5.474, navy, 1)
        set(1)
        for (let h of [0.166, 1.733]) box(i * 15.28, h, 0, 4.714, 0.223, 8.254, bright, 1)
        set(3)
      }
    })
}
export function rig(roads) {
  let total = 0
  for (let b of crossings) {
    const work = shop(roads[b.route]),
      colour = towerColour[b.id]
    if (b.style === 'harp') stayed(work, b, colour)
    else if (b.style === 'hang') suspension(work, b, colour)
    else tied(work, b, colour)
    total += work.finish()
  }
  return total
}
export function emitRig(level) {
  return (zone, sink) => {
    if (!zone.rig) return
    for (let i = level; i < 4; i++) {
      const data = zone.rig[i]
      if (data.length) {
        const dest = sink.reserve(data.length / 16)
        dest.set(data, sink.at)
      }
    }
  }
}
