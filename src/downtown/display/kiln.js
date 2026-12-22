// Slip-cast stoneware, hand-blown bottles and cast metal lamp hardware.
// Profiles are measured from the foot. The final rings turn inside the
// mouth of the vessel, so it has a shadow even when viewed from above.
import { ink, ivory, steel, gilt, silver, spruce, shadow, pair, pick } from './kit.js'
const { PI, cos } = Math
const glazes = [0x395e6c, 0x659787, 0x823b34, 0xe3c8a2, 0x87988c, 0xac7b46, 0x2b4c51, 0x715361, 0x334060]
const glass = [0x316965, 0x417182, 0x6f8577, 0x622e20, 0x64472b, 0x2e6c87, 0x636592, 0x918843]
const shape = [
  [
    [0, 0.541],
    [0.037, 0.78],
    [0.137, 0.78],
    [0.289, 0.96],
    [0.454, 1],
    [0.659, 0.941],
    [0.862, 0.611],
    [0.951, 0.417],
  ],
  [
    [0, 0.746],
    [0.133, 0.811],
    [0.797, 0.969],
    [0.918, 1],
    [0.961, 0.89],
  ],
  [
    [0, 0.469],
    [0.07, 0.641],
    [0.365, 0.994],
    [0.516, 1],
    [0.83, 0.447],
    [0.936, 0.365],
  ],
  [
    [0, 0.583],
    [0.115, 0.824],
    [0.341, 1],
    [0.581, 0.929],
    [0.709, 0.581],
    [0.833, 0.246],
    [0.962, 0.227],
  ],
  [
    [0, 0.359],
    [0.076, 0.481],
    [0.118, 0.386],
    [0.599, 0.157],
    [0.645, 0.817],
    [0.802, 0.958],
    [0.954, 1],
  ],
  [
    [0, 0.779],
    [0.053, 0.911],
    [0.343, 0.937],
    [0.633, 0.981],
    [0.669, 1],
    [0.716, 0.921],
    [0.842, 0.297],
    [0.96, 0.267],
  ],
  [
    [0, 0.391],
    [0.186, 0.599],
    [0.55, 0.773],
    [0.798, 0.858],
    [0.942, 1],
  ],
  [
    [0, 0.663],
    [0.064, 0.693],
    [0.539, 0.991],
    [0.776, 0.932],
    [0.961, 0.428],
  ],
]
export function vessel(S, x, y, z, r, h, k, clear = false, sides = 11, handles = 0) {
  const arr = shape[k & 7]
  const neck = arr[arr.length - 1][1]
  const band = clear ? silver : pick([gilt, ink, ivory, spruce], k + S.frame)
  const col = pick(clear ? glass : glazes, k + S.key)
  const top = arr.concat([
    [0.962, neck * 1.117, band, 922],
    [1, neck * 1.139],
    [1, neck * 0.812, shadow, 14],
    [0.868, neck * 0.719],
    [0.853, 0],
  ])
  S.lathe(x, y, z, r, h, top, col, clear ? 920 : 921, sides)
  if (handles)
    for (let dir of handles === 1 ? [1] : pair)
      S.arc(
        x + dir * r * 0.822,
        y + h * 0.547,
        z,
        r * 0.456,
        h * 0.228,
        0.031,
        col,
        10,
        -0.52 * PI + (dir < 0 ? PI : 0),
        1.074 * PI,
        0.027,
      )
}
export function pottery(S) {
  const k = S.variant
  const clear = S.card.genre === 'glass'
  const d = k % 2 ? 1 : -1
  const h = 0.114 + 0.211 * S.r()
  S.stand(0, h, 1.866, 0.612)
  if (k === 1 || k === 3 || k === 6) {
    const step = 0.692
    S.poles(h + step + 0.117)
    S.table(0, h + step, 1.808, 0.047, 0.53)
    for (let j = 0; j < 2; j++) {
      const n = j === 0 ? 4 : k === 1 ? 3 : 2
      const type = clear ? (j === 0 ? 4 : k === 3 ? 6 : 5) : j === 0 ? 6 : (k + 2) % 8
      for (let i = 0; i < n; i++) {
        const x = ((i - (n - 1) * 0.5) * 1.722) / n
        vessel(
          S,
          x,
          h + j * step,
          0.016,
          (j === 0 ? 0.149 : 0.204) * (0.866 + 0.249 * S.r()),
          (j === 0 ? 0.381 : 0.513) + S.r() * 0.137,
          type,
          clear,
          j === 0 ? 9 : 12,
          j === 1 && !clear && k !== 1 ? 1 : 0,
        )
      }
      S.ticket(j === 0 ? -0.437 : 0.263, h + step * j, 0.241, S.key + j, 14, 58)
    }
    return
  }
  const large = clear ? (k === 0 ? 5 : 3) : k === 2 ? 2 : k === 5 ? 0 : 7
  const r = clear ? 0.233 : 0.269
  const level = h + 0.109 + 0.191 * S.r()
  if (level - h > 0.085) S.lip(d * 0.396, (level + h) * 0.5, 0.294, 0.611, level - h, 0.584, S.back, 51)
  vessel(S, d * 0.396, level, 0, r, 0.91 + 0.251 * S.r(), large, clear, 18, !clear && k === 2 ? 2 : 0)
  const other = h + 0.487 + S.r() * 0.143
  S.stand(-d * 0.451, other, 0.697, 0.466)
  vessel(S, -d * 0.451, other, -0.014, 0.187, 0.527 + 0.315 * S.r(), clear ? 7 : 1, clear, 14)
  for (let i of pair)
    vessel(S, -d * 0.451 + i * 0.164, h, 0.035, 0.129, 0.213 + 0.152 * S.r(), clear ? 4 : 6, clear, 9)
  S.ticket(-d * 0.612, h, 0.263, S.key, 22, 67)
}
function lamp(S, x, y, z, r, h, model, col) {
  const c = pick([steel, gilt, S.trim], model)
  const dome = model === 1 || model === 5
  const height = dome ? r * 0.748 : 1.018 * r
  const top = y + h - height
  if (model === 0 || model === 4) {
    vessel(S, x, y, z, r * 0.58, h - height * 0.966, model % 3, false, 12)
  } else {
    S.lathe(
      x,
      y,
      z,
      r,
      h - height * 0.637,
      [
        [0, 0.553],
        [0.048, 0.586],
        [0.093, 0.483],
        [0.115, 0.313],
        [0.17, 0.061],
        [0.91, 0.057],
        [0.952, 0.168],
        [1, 0.135],
      ],
      c,
      922,
      12,
    )
  }
  if (model === 2 || model === 5) {
    const count = 4
    for (let i = 0; i < count; i++) {
      const a = (i * PI) / count
      const d = 0.451 * r * (0.35 + 0.65 * Math.abs(cos(a))),
        q = r * 0.298 * cos(a)
      S.arc(x, top - (h - height) * 0.463, z + q, d, 0.281 * (h - height), 0.016, c, 13, 0, 2 * PI, 0.018)
    }
  }
  const lower = col === ivory ? 68 : 921
  const folded = dome
    ? [
        [0, 0.411, ivory, 68],
        [0, 1, gilt, 922],
        [0.083, 0.994, col, 921],
        [0.361, 0.927],
        [0.711, 0.676],
        [0.949, 0.341],
        [1, 0.103],
      ]
    : [
        [0, 0.264, ivory, 68],
        [0, 1, c, 922],
        [0.051, 0.967],
        [0.943, model === 3 ? 0.84 : 0.494],
        [0.978, model === 3 ? 0.854 : 0.518, c, 922],
        [1, model === 3 ? 0.847 : 0.519, ivory, 68],
        [1, 0],
      ]
  S.lathe(x, top, z, r, height, folded, col, lower, 16)
  S.lathe(
    x,
    y + h - 0.012,
    z,
    0.032,
    0.071,
    [
      [0, 0.521],
      [0.492, 1],
      [1, 0],
    ],
    c,
    922,
    8,
  )
  if (model === 3 || model === 6) {
    const u = x + r * 0.547
    S.lip(u, top - 0.127, z, 0.006, 0.26, 0.006, gilt)
    S.disc(u, top - 0.262, z, 0.019, c, 14, 8)
  }
}
export function lights(S) {
  const k = S.variant
  const h = 0.137 + S.r() * 0.193
  const x = k % 2 === 0 ? -0.392 : 0.392
  if (k === 1 || k === 3 || k === 6) {
    S.stand(0, h)
    for (let i of [-1, 0, 1]) {
      const tall = i === 0
      lamp(
        S,
        i * 0.576,
        h,
        0,
        tall ? 0.289 : 0.228,
        (tall ? 1.263 : 0.707) + 0.171 * S.r(),
        tall ? k : 6 - k,
        tall ? ivory : S.paint,
      )
    }
    S.ticket(x, h, 0.239, S.key, 45, 120)
  } else {
    const r = 0.3 + 0.04 * S.r()
    lamp(S, x, 0, 0, r, 1.719 + S.r() * 0.183, k, ivory)
    const level = 0.359 + 0.328 * S.r()
    S.stand(-x, level, 0.721, 0.521)
    lamp(S, -x, level, -0.019, 0.277, 0.58 + 0.294 * S.r(), (k + 3) % 7, S.back)
    S.ticket(-x + 0.237, level, 0.22, S.key, 34, 120)
  }
}
