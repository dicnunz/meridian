// Road signs share the stream and the sunlight silhouette of the
// lanterns. The gantry is readable in reverse as a lattice of joints,
// walkboards, light brackets and the ribs of the aluminium extrusion.
import { form, zinc, dark, plate, iron, inks } from './members.js'

const silver = 0xadb2ac,
  back = 0x7e8787,
  arm = 0x728186,
  channel = 0x556465,
  glow = 0xfff1cb

export function gantry(level, q, sink) {
  const near = level === 0,
    mid = level < 2
  const { pillar, box, strut } = form(sink, q.p)
  const gate = q.kind === 'gate',
    truss = q.arch
  const heavy = truss || gate
  const large = q.panels[0].w > 2.4
  const style = q.kind
  const width = truss ? 0.417 : gate ? 0.312 : large ? 0.211 : 0.107
  const accent = inks[q.r.course?.key ?? q.r.link?.from?.route ?? q.r.link?.to?.route ?? 0]

  for (let p of q.panels) {
    const { u, y, v, w, h } = p
    box(u, y, v + 0.098, w + 0.029, h + 0.029, 0.122, back, -1)
    if (!mid) continue
    if (large) {
      // Channels sandwich a thin corrugated back and tie to the
      // steel frame. The depth to the frame varies by structure.
      const ribs = Math.max(2, Math.round(w / 1.29))
      const tail = truss ? -0.27 : gate ? -0.149 : 0.096
      if (p.style !== 'tab') {
        for (let j = 0; j < ribs; j++) {
          const x = u + w * ((j + 0.5) / ribs - 0.5)
          box(x, y, v + 0.185, 0.096, h * 0.989, 0.096, zinc, 2)
          if (near) {
            box(x, y, v + 0.238, 0.128, h * 0.984, 0.028, silver, 2)
            for (let side of [-1, 1]) {
              const t = y + side * h * 0.292
              const len = tail - v - 0.184
              box(x, t, tail - len * 0.5, 0.074, 0.071, len, plate, 1)
              box(x, t, tail, 0.14, 0.146, 0.037, iron, 2)
            }
          }
        }
        if (near) {
          const n = Math.floor(h / 0.332)
          for (let j = 1; j < n; j++) box(u, y + h * (j / n - 0.5), v + 0.173, w, 0.028, 0.043, silver, 2)
        }
        if (p.bright && near) {
          const base = y - h * 0.5 - 0.269
          const count = w > 5.9 ? 3 : 2
          for (let j = 0; j < count; j++) {
            const x = u + w * ((j + 0.5) / count - 0.5)
            box(x, base, v - 0.182, 0.057, 0.069, 1.149, iron, 2)
            box(x, base + 0.137, v + 0.222, 0.066, 0.571, 0.074, arm, 2)
            strut(x, base, v - 0.137, x, base + 0.444, v + 0.292, 0.033, 0.033, zinc)
            box(x, base + 0.036, v - 0.785, 0.821, 0.128, 0.244, channel, 1)
            box(x, base + 0.112, v - 0.775, 0.719, 0.036, 0.218, glow, 4)
            box(x, base + 0.146, v - 0.895, 0.89, 0.099, 0.034, back, 1)
          }
        }
      }
      for (let i of [-1, 1]) box(u, y + i * h * 0.493, v + 0.084, w + 0.027, 0.047, 0.154, silver, 2)
    } else if (near) {
      for (let i of [-1, 1]) {
        box(u, y + h * i * 0.309, 0.02, w * 0.871, 0.048, 0.103, silver, 2)
        box(0, y + h * i * 0.309, 0.079, 0.158, 0.089, 0.063, iron, 1)
      }
    }
  }

  function mast(u, h) {
    const f = heavy ? 0.173 : 0.068
    const cap = width + 0.067
    const a = width * 1.13
    if (q.landing) {
      // Galvanised shoe let into a circular concrete foundation.
      pillar(u, -0.46, 0, u, 0.39, 0, 0.566, 0.57, 0x918c7b, 1, 0.519, 0.516)
      box(u, 0.427, 0, 0.456, 0.211, 0.476, channel, 1)
      if (near) {
        box(u, 0.528, 0, 0.467, 0.026, 0.446, silver, 2)
        for (let i of [-1, 1])
          for (let j of [-1, 1]) {
            const x = u + 0.172 * i,
              z = 0.16 * j
            box(x, 0.566, z, 0.047, 0.087, 0.047, iron, 2)
            box(x, 0.568, z, 0.069, 0.032, 0.068, silver, 2)
          }
      }
    }
    pillar(u, 0.458, 0, u, h, 0, a, a, arm, 2, width, width)
    if (mid) {
      box(u, 0.931, 0, a + 0.033, 0.513, a + 0.033, channel, 1)
      box(u, 1.154, 0, a + 0.067, 0.138, a + 0.067, accent, 1)
      if (near) {
        box(u, h, 0, cap, 0.066, cap, silver, 2)
        box(u, h + 0.037, 0, width, 0.052, width, iron, 2)
        box(u, 1.267, 0, a + 0.047, 0.033, a + 0.047, zinc, 2)
        box(u, 0.724, 0, a + f, 0.091, a + f, iron, 2)
        box(u, 0.807, 0, a + f, 0.077, a + f, silver, 2)
        if (large) {
          for (let x of [-1, 1])
            for (let z of [-1, 1]) box(u + x * a * 0.541, 0.868, z * a * 0.54, 0.052, 0.093, 0.052, iron, 2)
        }
      }
    }
  }
  if (truss) {
    const right = q.w
    mast(0, 8.728)
    mast(right, 8.728)
    if (mid) {
      const a = 6.454,
        b = 8.414
      const w = right / 14
      for (let y of [a, b]) {
        for (let k of [-1, 1]) {
          box((right + 1) * 0.5, y, 0.331 * k, right + 1.42, 0.147, 0.148, arm, 2)
          if (near) box((right + 1) * 0.5, y + 0.067, 0.331 * k, right + 1.448, 0.033, 0.203, zinc, 2)
        }
        for (let x of [0, right]) {
          box(x, y, 0, 0.536, 0.313, 0.903, plate, 2)
          if (near)
            for (let dir of [-1, 1]) {
              box(x, y + dir * 0.169, 0, 0.57, 0.049, 0.962, silver, 2)
              box(x + dir * 0.147, y, 0.47, 0.071, 0.071, 0.074, dark, 2)
            }
        }
      }
      for (let j = 0; j < 15; j++) {
        const x = w * j
        const A = j % 2 ? a : b,
          B = j % 2 ? b : a
        strut(x, A, 0.321, x + w, B, 0.321, 0.092, 0.082, arm)
        if (near) {
          box(x, A, 0, 0.084, 0.111, 0.701, zinc, 2)
          strut(x, A, -0.317, x + w, B, -0.317, 0.068, 0.084, back)
          strut(x, A, 0.327, x, B, 0.327, 0.072, 0.088, channel)
          strut(x, a, 0.34, x + w, a, -0.338, 0.069, 0.062, zinc)
          box(x, A, 0.351, 0.216, 0.249, 0.056, silver, 2)
          box(x, A, 0.39, 0.061, 0.069, 0.041, iron, 2)
        }
      }
      for (let x of [11.784, 13.258]) box(x, 8.954, -0.387, 0.083, 1.617, 0.121, arm, 2)
      if (near) {
        // Maintenance deck, grate and safety rail. Fixed ladder
        // on the outer post behind the crash barrier.
        box(right * 0.5, 6.004, 0.696, right + 0.6, 0.112, 0.631, plate, 2)
        for (let i = 0; i < 7; i++) {
          box(right * 0.5, 6.068, 0.441 + i * 0.087, right + 0.68, 0.031, 0.043, zinc, 2)
        }
        for (let i = 0; i < 9; i++) {
          const x = (right * i) / 8
          box(x, 6.529, 1.004, 0.071, 1.058, 0.071, arm, 2)
          strut(x, 6.713, 0.266, x, 5.962, 0.844, 0.078, 0.074, zinc)
          box(x, 5.947, 0.501, 0.097, 0.098, 1.098, zinc, 2)
        }
        for (let y of [6.546, 7.064]) box(right * 0.5, y, 1.004, right + 0.094, 0.061, 0.067, silver, 2)
        for (let x of [right - 0.198, right + 0.198]) box(x, 4.866, 0.441, 0.057, 4.437, 0.067, silver, 2)
        for (let j = 0; j < 12; j++) box(right, 2.698 + j * 0.282, 0.429, 0.436, 0.051, 0.061, zinc, 2)
        for (let j = 0; j < 4; j++) box(right, 2.799 + j * 0.96, 0.291, 0.083, 0.074, 0.297, plate, 2)
      }
    } else box(right * 0.5, 7.292, 0, right + 0.37, 0.42, 0.571, arm, 2)
  } else if (gate) {
    mast(0, 8.236)
    for (let y of [6.316, 7.692]) {
      box(-2.546, y, 0, 5.396, 0.249, 0.344, arm, 2)
      if (mid) {
        box(0, y, 0, 0.49, 0.376, 0.506, plate, 1)
        if (near) {
          box(-2.558, y + 0.142, 0, 5.464, 0.051, 0.387, zinc, 2)
          box(-2.558, y - 0.142, 0, 5.464, 0.047, 0.394, zinc, 2)
          for (let j = 0; j < 3; j++) box(-0.514 - j * 2.131, y, -0.181, 0.201, 0.245, 0.075, dark, 2)
        }
      }
    }
    if (mid) {
      strut(0, 5.119, 0, -1.83, 6.289, 0, 0.191, 0.179, arm)
      for (let j = 0; j < 5; j++)
        strut(-j, j % 2 ? 6.316 : 7.692, 0, -j - 1, j % 2 ? 7.692 : 6.316, 0, 0.089, 0.104, arm)
    }
  } else {
    const p = q.panels[0]
    mast(0, p.y + p.h * 0.421)
    if (large || style === 'nose') {
      const far = p.u + p.w * 0.413
      for (let i of [-1, 1]) {
        const y = p.y + i * p.h * 0.292
        box(far * 0.5, y, 0.118, far + 0.137, 0.128, 0.153, channel, 1)
        if (near) {
          box(far * 0.5, y + 0.064, 0.131, far + 0.171, 0.037, 0.191, zinc, 2)
          box(0, y, 0.108, width + 0.127, 0.223, 0.219, plate, 2)
        }
      }
      if (mid) {
        strut(0.031, p.y - p.h * 0.483, 0.102, far * 0.542, p.y - p.h * 0.287, 0.102, 0.099, 0.094, zinc)
        strut(0.042, p.y - p.h * 0.237, 0.107, far * 0.751, p.y + p.h * 0.279, 0.107, 0.081, 0.096, arm)
      }
    }
  }
}
