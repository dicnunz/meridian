import { print } from './press.js'
import {
  P,
  M,
  pivot,
  lining,
  mask,
  jewel,
  disc,
  both,
  pi,
  field,
  hash,
  tint,
  turned,
  circle,
  ink,
  jet,
  brown,
  umber,
  oak,
  gilt,
  brass,
  bronze,
  bone,
  frost,
  cream,
  ivory,
  milk,
  slate,
  steel,
} from './palette.js'
const { abs, ceil, min, max, round, floor } = Math
// A continuous wall behind the mouldings. Doorway and window reveals
// return round into the existing exterior wall. All heights are relative
// to the same stone threshold.
function skirting(B, c, x, z, w) {
  B.box(x, 0.087, z + 0.057, w, 0.178, 0.121, c.dark, P.grain)
  B.box(x, 0.152, z + 0.078, w, 0.049, 0.104, c.lower, P.grain)
  B.box(x, 0.181, z + 0.069, w, 0.014, 0.102, c.light, M.wood)
  B.box(x, 0.021, z + 0.108, w, 0.042, 0.048, c.bronze, M.brass)
}
function running(B, c, h, w, n, k) {
  const section = w / n
  const decorative = c.rare && k !== 0
  B.box(0, h * 0.5, -0.039, w, h, 0.102, c.wall, P.paper)
  B.box(0, 0.568, 0.017, w, 1.117, 0.04, c.lower, P.grain)
  if (decorative) {
    for (let j = 0; j < n; j++) {
      const u = section * (j + 0.5 - n * 0.5)
      field(B, u, 0.614, 0.036, section - 0.08, 0.813, 0.032, c.lower, P.grain)
    }
  }
  skirting(B, c, 0, 0, w)
  B.box(0, 1.12, 0.048, w, 0.082, 0.125, c.lower, P.grain)
  B.box(0, 1.064, 0.043, w, 0.038, 0.083, c.light, P.grain)
  B.box(0, 1.161, 0.058, w, 0.014, 0.129, c.bronze, M.brass)
  const course = h - 0.298
  B.box(0, course + 0.161, 0.039, w, 0.317, 0.121, c.border, P.grain)
  B.box(0, course - 0.007, 0.049, w, 0.041, 0.106, c.lower, P.grain)
  B.box(0, course + 0.046, 0.079, w, 0.032, 0.084, c.bronze, M.brass)
  B.box(0, course + 0.107, 0.082, w, 0.073, 0.106, c.wash, M.lime)
  B.box(0, course + 0.18, 0.076, w, 0.104, 0.158, c.border, M.lime)
  B.box(0, course + 0.215, 0.129, w, 0.059, 0.111, c.wash, M.lime)
  B.box(0, course + 0.261, 0.114, w, 0.082, 0.223, c.frame, P.grain)
  if (h > 3.51) {
    // Frieze. Light picks up the upper fillet even where the beams
    // interrupt the run of small raised blocks.
    B.box(0, h - 0.421, 0.031, w, 0.194, 0.067, c.texture, P.fret)
    B.box(0, h - 0.528, 0.047, w, 0.036, 0.112, c.trim, M.wood)
    if (c.rare) {
      const count = floor(w / 0.181)
      for (let j = 0; j < count; j++) {
        const u = w * ((j + 0.5) / count - 0.5)
        B.box(u, h - 0.316, 0.091, 0.086, 0.119, 0.077, c.wash, M.lime)
      }
    }
  }
}
function floorAndWalls(B, r, c) {
  const { w, h, d } = r
  const floorType = [P.planks, P.tessera, P.stone][c.floor]
  const colour = [c.light, c.wash, c.border][c.floor]
  B.quad(
    [-w * 0.5, 0.0, 0.0],
    [w * 0.5, 0.0, 0.0],
    [w * 0.5, 0.0, -d],
    [-w * 0.5, 0.0, -d],
    colour,
    floorType,
    w,
    d,
  )
  B.quad(
    [-w * 0.5, h, -d],
    [w * 0.5, h, -d],
    [w * 0.5, h, 0.0],
    [-w * 0.5, h, 0.0],
    c.ceiling,
    M.lime,
    w,
    d,
  )
  const matW = min(r.width + 0.301, w - 2 * abs(r.near) - 0.141)
  B.box(r.near, 0.007, -0.694, matW, 0.012, 1.247, c.thread, P.rug)
  for (let k of both) {
    const z = -0.693 + k * 0.563
    B.box(r.near, 0.015, z, matW - 0.081, 0.002, 0.019, c.border, P.cloth)
    B.box(r.near, 0.015, z - k * 0.051, matW - 0.081, 0.002, 0.012, c.border, P.cloth)
  }
  for (let k of both)
    pivot(B, w * 0.5 * k, 0, -d * 0.5, -k * pi * 0.5, () => running(B, c, h, d, ceil(d / 0.893), k))
  pivot(B, 0, 0, -d, 0, () => running(B, c, h, w, ceil(w / 0.893), 0))
  for (let x of both)
    for (let z of both) {
      const X = x * (w * 0.5 - 0.09),
        Z = (z - 1) * d * 0.5 - z * 0.136
      B.box(X, h * 0.5, Z, 0.2, h, 0.193, c.trim, M.wood)
      B.box(X, h - 0.291, Z, 0.246, 0.176, 0.258, c.wash, M.lime)
      B.box(X, h - 0.409, Z, 0.226, 0.037, 0.236, c.bronze, M.brass)
      B.box(X, 0.135, Z, 0.217, 0.267, 0.211, c.trim, P.grain)
    }
}
function window(B, G, w, h, foot, c, r) {
  const mid = foot + h * 0.5
  const y = foot + h
  for (let s of both) {
    // Rebate in the show window. The outer weather stop is thinner.
    B.box(s * (w * 0.5 + 0.033), mid, 0.053, 0.066, h + 0.139, 0.187, c.trim, P.grain)
    B.box(s * (w * 0.5 + 0.074), mid, 0.086, 0.063, h + 0.178, 0.161, c.frame, P.grain)
    B.box(s * (w * 0.5 + 0.043), mid, 0.135, 0.013, h + 0.096, 0.042, c.bronze, M.brass)
    let t = s === 1 ? y : foot
    B.box(0, t + 0.032 * s, 0.063, w + 0.165, 0.082, 0.192, c.trim, P.grain)
    B.box(0, t + 0.036 * s, 0.149, w + 0.166, 0.023, 0.043, c.bronze, M.brass)
  }
  B.box(0, foot - 0.047, 0.101, w + 0.267, 0.074, 0.271, c.stone, M.marble)
  B.box(0, foot - 0.094, 0.097, w + 0.152, 0.024, 0.224, c.frame, M.wood)
  const divider = y - 0.458
  if (w > 1.091) {
    B.box(0, divider, 0.048, w, 0.047, 0.063, c.trim, M.wood)
    B.box(0, divider - 0.019, 0.068, w, 0.009, 0.047, c.bronze, M.brass)
    const n = ceil(w / 0.424)
    for (let j = 1; j < n; j++) {
      B.box(w * (j / n - 0.5), divider + 0.228, 0.054, 0.018, 0.463, 0.037, c.trim, M.wood)
    }
  }
  if (w > 2.48) B.box(0, mid, 0.042, 0.071, h, 0.063, c.trim, M.wood)
  // The thin film attenuates and picks up the interior. The street
  // and traffic still render in their true positions on the other side.
  mask(G, 0, mid, 0.036, w + 0.012, h + 0.024, P.glass)
  // Rolled sun blind, end cheeks, pull and brass acorn.
  const rolled = 0.087 + 0.183 * hash(r.id, 974, floor(w * 100) + floor(foot * 101))
  B.box(0, y - 0.041, 0.187, w + 0.204, 0.103, 0.131, c.frame, P.grain)
  B.box(0, y - 0.054 - rolled * 0.5, 0.181, w - 0.019, rolled, 0.023, c.border, P.gauze)
  B.box(0, y - 0.051 - rolled, 0.189, w, 0.023, 0.032, c.trim, M.wood)
  B.box(0.5 * w - 0.038, y - 0.476, 0.211, 0.006, 0.829, 0.007, c.bronze, M.brass)
  jewel(B, 0.5 * w - 0.038, y - 0.894, 0.211, 0.021, 0.034, c.bronze, M.brass, 9, 4)
}
function frontage(B, G, r, c) {
  const { width, height, near, h, w } = r
  const aperture = { x: near, w: width * 0.984, top: height * 0.988, sill: 0, door: true }
  const parts = [aperture, ...r.windows].sort((a, b) => a.x - b.x)
  let end = -w * 0.5
  function fill(a, b, y, t) {
    if (b - a < 0.001 || t - y < 0.001) return
    const mid = 0.5 * (a + b)
    B.box(mid, (t + y) * 0.5, -0.061, b - a, t - y, 0.1, c.wall, P.paper)
    if (y < 0.053) {
      skirtingFront(mid, b - a)
      B.box(mid, 0.489, -0.122, b - a, 0.653, 0.051, c.lower, P.grain)
    }
  }
  function skirtingFront(x, width) {
    pivot(B, x, 0, -0.078, pi, () => skirting(B, c, 0, 0, width))
  }
  for (let opening of parts) {
    const { x, w, top, sill, door } = opening
    const a = x - w * 0.5,
      b = x + w * 0.5
    fill(end, a, 0, h)
    fill(a, b, top, h)
    fill(a, b, 0, sill)
    if (!door)
      pivot(B, x, 0, -0.059, pi, () =>
        pivot(G, x, 0, -0.059, pi, () => window(B, G, w, top - sill, sill, c, r)),
      )
    end = b
  }
  fill(end, r.w * 0.5, 0, h)
  for (let s of both) {
    let x = near + s * width * 0.526
    B.box(x, 0.495 * height, -0.114, width * 0.066, 0.998 * height, 0.064, c.frame, M.wood)
    B.box(x, 0.495 * height, -0.149, 0.022, 0.995 * height, 0.024, c.bronze, M.brass)
  }
  B.box(near, height + 0.063, -0.112, width * 1.184, 0.128, 0.128, c.trim, P.grain)
  B.box(near, height + 0.118, -0.142, width * 1.206, 0.046, 0.143, c.bronze, M.brass)
  B.box(near, height + 0.034, -0.144, width * 1.208, 0.024, 0.124, c.light, P.grain)
  // Exit plate and a bell on a sprung arm.
  pivot(B, near, height + 0.271, -0.156, pi, () => {
    B.box(0, 0, 0, 0.581, 0.183, 0.079, c.frame, M.paint)
    lining(B, 0, 0, 0.038, 0.578, 0.179, 0.013, 0.012, 0.015, gilt, M.brass)
    print(B, 0, 0, 0.043, 0.496, 0.131, 28, 1, 7)
    B.box(0.366, -0.153, 0.063, 0.027, 0.313, 0.029, c.bronze, M.brass)
    B.box(0.364, -0.004, 0.151, 0.032, 0.028, 0.211, c.bronze, M.brass)
    turned(
      B,
      0.364,
      -0.164,
      0.242,
      [
        [0.069, 0],
        [0.075, 0.011],
        [0.062, 0.024],
        [0.037, 0.066],
        [0.038, 0.109],
        [0.014, 0.128],
        [0.008, 0.165],
      ],
      brass,
      M.brass,
      14,
    )
    jewel(B, 0.364, -0.172, 0.242, 0.016, 0.018, gilt, M.brass, 8, 4)
  })
  B.box(0, h - 0.129, -0.107, w, 0.243, 0.214, c.frame, P.grain)
  B.box(0, h - 0.215, -0.174, w, 0.037, 0.138, c.bronze, M.brass)
}
export function walls(B, G, r, c) {
  floorAndWalls(B, r, c)
  frontage(B, G, r, c)
}
