import { M, jewel, disc, circle } from '../../bell/iron.js'
import { L } from './coating.js'
import { mask, lining } from './boards.js'
import { pivot } from '../../craft.js'
import { placement } from '../placements.js'
import { hash } from '../../land.js'
const { min, PI } = Math
const cream = 0xf4e8ca,
  white = 0xffffff,
  ivory = 0xd8c9a2,
  gold = 0xe2b361,
  copper = 0x965c31,
  brass = 0xb47d3c,
  card = 0xb29863,
  steel = 0x9eaeaf,
  black = 0x1e1f21,
  rubber = 0x16191a
const both = [-1, 1]

// Centred about a pair of inward-opening leaves. The stop sits behind
// the pivot. Positive Z faces out into the street. Blade dimensions are
// normalised in x and y only. Depth stays constant down to the screws.
export function reveal(B, k) {
  for (let s of both) {
    B.box(s * 0.519, 0.507, 0.006, 0.056, 1.017, 0.214, white, L.line)
    if (!k) continue
    B.box(s * 0.523, 0.508, 0.119, 0.061, 1.024, 0.03, white, L.oak)
    B.box(s * 0.542, 0.513, 0.125, 0.014, 1.01, 0.056, ivory, L.oak)
    B.box(s * 0.502, 0.502, 0.138, 0.004, 1, 0.016, brass, M.brass)
    B.box(s * 0.505, 0.492, -0.108, 0.037, 0.984, 0.046, white, L.oak)
    if (k === 2) {
      B.box(s * 0.521, 0.067, 0.144, 0.067, 0.131, 0.067, white, L.line)
      B.box(s * 0.521, 0.136, 0.129, 0.066, 0.018, 0.096, cream, L.oak)
      B.box(s * 0.52, 0.143, 0.124, 0.069, 0.006, 0.113, brass, M.brass)
      B.box(s * 0.523, 0.937, 0.132, 0.071, 0.083, 0.069, white, L.oak)
      B.box(s * 0.524, 0.991, 0.147, 0.079, 0.021, 0.088, white, L.line)
      B.box(s * 0.521, 0.489, 0.143, 0.017, 0.659, 0.024, white, L.oak)
      B.box(s * 0.521, 0.489, 0.154, 0.006, 0.666, 0.016, white, L.line)
      for (let t of [0.927, 0.953]) {
        B.box(s * 0.523, t, 0.168, 0.041, 0.006, 0.004, brass, M.copper)
      }
    }
  }
  B.box(0, 1.013, 0.006, 1.13, 0.054, 0.24, white, L.line)
  B.box(0, 0.009, 0.061, 1.02, 0.019, 0.22, card, M.brass)
  if (!k) return
  B.box(0, 1.039, 0.037, 1.146, 0.013, 0.276, white, L.oak)
  B.box(0, 1.019, 0.082, 1.116, 0.023, 0.139, white, L.oak)
  B.box(0, 1.034, 0.17, 1.149, 0.004, 0.024, gold, M.brass)
  B.box(0, 0.993, -0.085, 0.993, 0.037, 0.094, cream, L.line)
  for (let i = 0; i < 3; i++) {
    B.box(0, 0.019, 0.117 - 0.029 * i, 0.99, 0.004, 0.008, rubber, M.iron)
  }
}
function panels(B, x, y, z, w, h, k) {
  B.box(x, y, z, w, h, 0.039, ivory, L.line)
  if (!k) return
  lining(B, x, y, z + 0.017, w * 0.987, h * 0.947, 0.012, 0.012, 0.033, cream, L.oak)
  B.box(x, y, z + 0.024, w - 0.058, h - 0.037, 0.031, white, L.oak)
  if (k === 2) lining(B, x, y, z + 0.034, w - 0.084, h - 0.052, 0.004, 0.004, 0.013, ivory, L.line)
}
function rivet(B, x, y, z, r = 0.006) {
  disc(B, x, y, z, r, copper, M.copper, 7)
  B.box(x, y, z + 0.001, r, 0.001, 0.002, black, M.iron)
}
function pull(B, x, k) {
  const y = 0.438
  const n = k === 2 ? 13 : 6
  B.box(x, y, 0.121, 0.047, 0.231, 0.014, black, M.iron)
  B.box(x, y, 0.132, 0.039, 0.218, 0.014, brass, M.brass)
  if (k === 2) lining(B, x, y, 0.141, 0.038, 0.219, 0.002, 0.0017, 0.003, gold, M.brass)
  for (let t of both) {
    B.box(x, y + t * 0.086, 0.163, 0.021, 0.018, 0.067, copper, M.copper)
    if (k === 2) {
      disc(B, x, y + t * 0.086, 0.143, 0.015, 0xffdc8a, M.brass, 12)
      B.tube(x, y + t * 0.087 - 0.01, 0.197, 0.012, 0.022, gold, M.brass, n)
      rivet(B, x, y + t * 0.101, 0.144, 0.0041)
    }
  }
  B.tube(x, y - 0.098, 0.197, 0.0098, 0.196, brass, M.brass, n)
  B.tube(x, y - 0.065, 0.197, 0.011, 0.13, 0xa16b37, M.wood, n)
  if (k === 2) {
    for (let s of both) {
      B.tube(x, y + s * 0.066 - 0.006, 0.197, 0.012, 0.012, brass, M.brass, n)
      jewel(B, x, y + s * 0.104, 0.197, 0.011, 0.012, gold, M.brass, 10, 5)
    }
    disc(B, x, 0.271, 0.117, 0.016, 0xc39965, M.brass, 13)
    disc(B, x, 0.271, 0.121, 0.011, brass, M.brass, 11)
    B.box(x, 0.271, 0.126, 0.0026, 0.012, 0.004, black, M.iron)
  }
}
// Separate front and back plates. The loose card is held by two fine
// chains. It opens on the right-hand leaf and faces the passer-by.
function cardHolder(B, s, k) {
  const x = s * 0.259,
    y = 0.619,
    z = 0.082
  if (!k) return
  for (let t of both) {
    B.beam([x, y + 0.158, z - 0.008], [x + t * 0.095, y + 0.025, z], 0.003, brass, M.brass)
  }
  B.box(x, y, z, 0.221, 0.067, 0.011, card, M.brass)
  mask(B, x, y, z + 0.006, 0.209, 0.057, L.promise)
  if (k === 2) {
    lining(B, x, y, z + 0.007, 0.221, 0.067, 0.004, 0.004, 0.004, gold, M.brass)
    jewel(B, x, y + 0.158, z, 0.006, 0.008, gold, M.brass, 6, 4)
    pivot(B, x, y, z, PI, () => mask(B, 0, 0, 0.006, 0.209, 0.057, L.return))
  }
}
function leaves(B, k, privateDoor) {
  for (let s of both) {
    const middle = 0.249 * s
    B.box(0.025 * s, 0.501, 0.065, 0.046, 0.962, 0.088, white, L.line)
    B.box(0.471 * s, 0.501, 0.065, 0.044, 0.962, 0.085, white, L.oak)
    B.box(middle, 0.111, 0.057, 0.453, 0.181, 0.089, white, L.oak)
    B.box(middle, 0.938, 0.061, 0.451, 0.087, 0.093, white, L.oak)
    if (!k) {
      B.box(s * 0.039, 0.451, 0.132, 0.023, 0.188, 0.069, gold, M.brass)
      B.box(middle, 0.073, 0.107, 0.412, 0.054, 0.007, brass, M.brass)
      continue
    }
    B.box(middle, 0.202, 0.076, 0.438, 0.024, 0.081, white, L.line)
    B.box(middle, 0.892, 0.066, 0.439, 0.019, 0.117, white, L.line)
    for (let t of both) {
      const z = t < 0 ? 0.017 : 0.102
      lining(B, middle, 0.547, z, 0.429, 0.686, 0.019, 0.017, 0.019, white, L.oak)
      lining(B, middle, 0.547, z + 0.011 * t, 0.407, 0.663, 0.0043, 0.0043, 0.009, brass, M.brass)
    }
    panels(B, middle, 0.126, 0.097, 0.387, 0.116, k)
    B.box(middle, 0.052, 0.122, 0.399, 0.048, 0.012, brass, M.brass)
    B.box(middle, 0.075, 0.128, 0.41, 0.004, 0.009, gold, M.brass)
    B.box(s * 0.032, 0.457, 0.102, 0.056, 0.318, 0.037, white, L.line)
    pull(B, s * 0.035, k)
    B.box(middle, 0.054, 0.01, 0.399, 0.051, 0.011, brass, M.brass)
    B.box(s * 0.029, 0.459, 0.014, 0.048, 0.226, 0.018, brass, M.brass)
    B.box(middle, 0.452, -0.016, 0.387, 0.023, 0.031, card, M.brass)
    for (let t of both) B.box(middle + 0.175 * t, 0.451, 0.001, 0.03, 0.047, 0.06, copper, M.copper)
    if (k === 2) {
      for (let j = 0; j < 3; j++) {
        let y = 0.083 + j * 0.368
        B.box(s * 0.466, y + 0.034, 0.116, 0.043, 0.068, 0.019, black, M.iron)
        B.tube(s * 0.492, y, 0.108, 0.008, 0.071, gold, M.brass, 8)
        for (let t of both) rivet(B, s * 0.458, y + 0.03 + t * 0.014, 0.127, 0.0041)
      }
      for (let t of both) rivet(B, middle + t * 0.182, 0.051, 0.13, 0.0049)
      B.box(middle, 0.038, 0.131, 0.374, 0.002, 0.004, copper, M.copper)
      B.box(s * 0.002, 0.52, 0.098, 0.002, 0.894, 0.034, rubber, M.iron)
      if (!privateDoor) {
        if (s === -1) mask(B, middle, 0.947, 0.11, 0.253, 0.055, L.entry)
        else mask(B, middle, 0.947, 0.11, 0.253, 0.055, L.fittings)
      }
    }
    if (!privateDoor && s > 0) cardHolder(B, s, k)
    if (privateDoor && s > 0) mask(B, middle, 0.134, 0.144, 0.213, 0.064, L.private)
  }
}
export function pairs(B, k) {
  leaves(B, k, false)
}
export function flats(B, k) {
  leaves(B, k, true)
}
export function leafGlass(B) {
  for (let s of both) {
    const x = 0.249 * s
    mask(B, x, 0.547, 0.057, 0.424, 0.672, s < 0 ? L.frosted : L.reed)
  }
}
export function lobbyGlass(B) {
  for (let s of both) mask(B, s * 0.249, 0.547, 0.057, 0.424, 0.672, L.frosting)
}

export function single(B, k) {
  B.box(0, 0.492, 0.052, 0.986, 0.947, 0.082, white, L.oak)
  if (!k) {
    for (let s of both) B.box(0.211 * s, 0.503, 0.103, 0.37, 0.812, 0.034, ivory, L.line)
    B.box(0.392, 0.436, 0.13, 0.093, 0.037, 0.081, brass, M.brass)
    return
  }
  B.box(0, 0.483, 0.102, 0.029, 0.917, 0.033, white, L.oak)
  B.box(0, 0.457, 0.099, 0.914, 0.084, 0.043, cream, L.oak)
  for (let s of both) {
    panels(B, 0.211 * s, 0.161, 0.092, 0.356, 0.199, k)
    panels(B, 0.211 * s, 0.321, 0.092, 0.356, 0.104, k)
    panels(B, 0.211 * s, 0.664, 0.092, 0.356, 0.298, k)
    panels(B, 0.211 * s, 0.889, 0.092, 0.356, 0.08, k)
  }
  B.box(0.431, 0.444, 0.127, 0.099, 0.156, 0.015, brass, M.brass)
  disc(B, 0.431, 0.424, 0.138, 0.024, ivory, M.steel, 12)
  B.box(0.431, 0.424, 0.14, 0.004, 0.019, 0.006, black, M.iron)
  B.box(0.431, 0.471, 0.156, 0.028, 0.024, 0.066, copper, M.copper)
  B.box(0.374, 0.472, 0.193, 0.149, 0.018, 0.029, gold, M.brass)
  B.box(0, 0.459, 0.132, 0.375, 0.052, 0.02, brass, M.brass)
  B.box(0, 0.459, 0.146, 0.342, 0.031, 0.014, rubber, M.iron)
  B.box(0, 0.464, 0.154, 0.332, 0.023, 0.009, card, M.brass)
  if (k === 2) {
    for (let i of [-1, 1]) {
      rivet(B, 0.168 * i, 0.461, 0.16, 0.006)
      rivet(B, 0.431, 0.444 + 0.065 * i, 0.136, 0.006)
    }
    B.box(0, 0.718, 0.152, 0.08, 0.088, 0.021, white, L.line)
    jewel(B, 0, 0.728, 0.182, 0.022, 0.019, gold, M.brass, 12, 6)
    circle(B, 0, 0.689, 0.183, 0.047, 0.011, 0.011, gold, M.brass, 17)
    jewel(B, 0, 0.635, 0.168, 0.012, 0.013, brass, M.brass, 10, 5)
    for (let y of [0.128, 0.481, 0.804]) {
      B.tube(-0.48, y, 0.118, 0.012, 0.079, brass, M.brass, 10)
      B.box(-0.452, y + 0.042, 0.103, 0.058, 0.063, 0.024, black, M.iron)
    }
    B.box(0, 0.966, 0.097, 0.942, 0.009, 0.047, 0x513b28, M.iron)
    B.box(0, 0.044, 0.107, 0.93, 0.042, 0.022, brass, M.brass)
  }
}

export function shutter(B, k) {
  for (let s of both) {
    B.box(0.481 * s, 0.499, 0.039, 0.062, 1.011, 0.136, white, L.line)
    if (k) {
      B.box(0.454 * s, 0.505, 0.091, 0.009, 0.979, 0.076, steel, M.steel)
      B.box(0.497 * s, 0.505, 0.112, 0.011, 0.974, 0.028, copper, M.iron)
    }
  }
  B.box(0, 1, 0.091, 1, 0.079, 0.201, white, L.line)
  B.box(0, 0.031, 0.064, 0.962, 0.061, 0.086, black, M.iron)
  if (!k) return
  B.box(0, 0.989, 0.124, 0.962, 0.051, 0.167, white, L.oak)
  mask(B, 0, 0.994, 0.211, 0.328, 0.054, L.receiving)
  const n = k === 2 ? 27 : 14
  for (let i = 0; i < n; i++) {
    let h = ((i + 0.5) * 0.926) / n + 0.03
    if (h > 0.425 && h < 0.584) continue
    B.box(0.0, h, 0.051, 0.897, 0.004, 0.021, ivory, L.line)
  }
  for (let s of both) {
    B.box(s * 0.362, 0.118, 0.096, 0.073, 0.041, 0.041, card, M.iron)
    B.box(s * 0.362, 0.127, 0.133, 0.086, 0.012, 0.034, steel, M.steel)
  }
  if (k === 2) {
    B.box(0.416, 0.347, 0.081, 0.041, 0.104, 0.067, black, M.iron)
    for (let i = 0; i < 2; i++) {
      let c = i ? 0xbc3f28 : 0x71854c
      B.box(0.416, 0.333 + 0.04 * i, 0.134, 0.023, 0.022, 0.047, c, M.paint)
    }
    for (let s of both)
      for (let i = 0; i < 7; i++) {
        rivet(B, s * 0.476, 0.082 + i * 0.149, 0.112, 0.005)
      }
  }
}
export function carveDoors(ground) {
  const rows = Object.fromEntries(
    ['reveal', 'single', 'pairs', 'flats', 'shutter', 'lobbyGlass', 'leafGlass'].map((k) => [k, []]),
  )
  for (let e of ground.doors.records) {
    const v = ground.boxes.get(e.id)
    const trade = e.type === 'shop'
    // Leave an air gap below a sheltered entrance. This keeps
    // even a tall pair of glazed hotel doors clear when swinging.
    if (v?.soffit) e.height = min(e.height, (v.soffit - 0.036) / 1.046)
    const tile = trade ? v.tile : 1500 + e.id
    const mood = trade ? v.mood : e.mood
    const colour = trade ? (hash(e.id, 889) > 0.224 ? v.colour : e.paint) : e.paint
    let row = placement(e.x, e.y, e.z, e.yaw, 0, tile, v?.code || 0, colour, mood, e.width, e.height, 1)
    if (e.type === 'freight') {
      row[5] = e.head
      rows.shutter.push(row)
      continue
    }
    rows.reveal.push(row)
    if (trade) {
      let moving = row.slice()
      moving[7] = -71
      rows.pairs.push(moving)
      rows.leafGlass.push(moving)
    } else if (e.type === 'single') rows.single.push(row)
    else {
      rows.flats.push(row)
      rows.lobbyGlass.push(row)
    }
  }
  return rows
}
