import {
  P,
  M,
  pivot,
  jewel,
  disc,
  both,
  pi,
  tau,
  hash,
  tint,
  turned,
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
const { sin, cos, round, floor, max, min } = Math
// Three families of pendants. Origins are on the luminous plane.
// The rolled rims and inturned lip have distinct inner normals.
function opal(B, c) {
  const n = 16
  turned(
    B,
    0,
    -0.137,
    0,
    [
      [0.014, 0],
      [0.12, 0.015],
      [0.171, 0.063],
      [0.177, 0.111],
      [0.165, 0.154],
      [0.112, 0.201],
      [0.067, 0.21],
    ],
    milk,
    P.lamp,
    n,
  )
  for (let j of [-1, 1]) B.tube(0, -0.04 + 0.015 * j, 0, 0.18, 0.009, brass, M.brass, n)
  turned(
    B,
    0,
    0.058,
    0,
    [
      [0.089, 0],
      [0.111, 0.02],
      [0.103, 0.04],
      [0.068, 0.062],
      [0.042, 0.064],
      [0.029, 0.143],
    ],
    c.bronze,
    M.brass,
    n,
  )
  for (let j = 0; j < 6; j++) {
    const a = (j * pi) / 3
    B.beam(
      [0.116 * sin(a), -0.118, 0.116 * cos(a)],
      [0.183 * sin(a), -0.061, 0.183 * cos(a)],
      0.007,
      c.bronze,
      M.brass,
    )
  }
  jewel(B, 0, -0.146, 0, 0.024, 0.027, c.bronze, M.brass, 9, 4)
}
function hood(B, c) {
  const n = 18
  turned(
    B,
    0,
    -0.029,
    0,
    [
      [0.245, 0],
      [0.254, 0.016],
      [0.236, 0.037],
      [0.109, 0.092],
      [0.072, 0.148],
      [0.068, 0.193],
    ],
    c.metal,
    M.iron,
    n,
  )
  turned(
    B,
    0,
    -0.018,
    0,
    [
      [0.016, 0.141],
      [0.105, 0.079],
      [0.243, 0],
      [0.245, -0.012],
    ],
    ivory,
    M.ceramic,
    n,
  )
  B.tube(0, -0.036, 0, 0.253, 0.024, c.bronze, M.brass, n)
  B.tube(0, 0.137, 0, 0.077, 0.03, brass, M.brass, n)
  B.tube(0, 0.16, 0, 0.049, 0.059, c.metal, M.iron, 10)
  jewel(B, 0, 0.002, 0, 0.081, 0.096, milk, P.lamp, 13, 6)
}
function shade(B, c) {
  const n = 16
  B.tube(0, -0.094, 0, 0.241, 0.251, cream, P.lamp, n, 0.164)
  B.tube(0, -0.106, 0, 0.248, 0.019, c.bronze, M.brass, n)
  B.tube(0, 0.151, 0, 0.171, 0.017, c.bronze, M.brass, n)
  for (let i = 0; i < 10; i++) {
    const angle = (i * tau) / 10
    const x = sin(angle),
      z = cos(angle)
    B.beam([0.249 * x, -0.094, 0.249 * z], [0.172 * x, 0.151, 0.172 * z], 0.009, bronze, M.brass)
  }
  B.tube(0, 0.161, 0, 0.042, 0.058, c.metal, M.iron, 8)
}
export function ceiling(B, r, c) {
  const { h, d, w, nx, nz } = r
  const kind = r.code === 11 ? 1 : r.code === 0 || r.code === 7 ? 2 : floor(2.99 * hash(r.id, 8817))
  const chrome = kind === 1
  const turn = chrome ? steel : c.bronze
  for (let j = 0; j <= nz; j++) {
    const z = -((j / nz) * 0.944 + 0.017) * d
    B.box(0, h - 0.041, z, w, 0.086, 0.169, c.border, M.lime)
    B.box(0, h - 0.094, z, w, 0.039, 0.109, chrome ? c.ceiling : c.trim, P.grain)
    B.box(0, h - 0.109, z, w, 0.019, 0.061, c.bronze, M.brass)
  }
  for (let i = 1; i < nx; i++) {
    const x = (i / nx - 0.5) * w * 0.879
    B.box(x, h - 0.035, -d * 0.5, 0.218, 0.071, d, c.border, M.lime)
    B.box(x, h - 0.079, -d * 0.5, 0.147, 0.034, d, c.trim, P.grain)
    B.box(x, h - 0.101, -d * 0.5, 0.096, 0.014, d, c.lower, P.grain)
  }
  for (let a of r.lights) {
    const hang = min(0.769, h - 2.693)
    a.y = h - hang
    const y = a.y
    pivot(B, a.x, y, a.z, 0, () => {
      if (hang < 0.286) {
        B.tube(0, hang - 0.132, 0, 0.152, 0.103, c.bronze, M.brass, 12)
        jewel(B, 0, hang - 0.146, 0, 0.146, 0.057, milk, P.lamp, 14, 4)
        return
      }
      B.tube(0, hang - 0.036, 0, 0.157, 0.039, c.trim, M.wood, 14)
      B.tube(0, hang - 0.077, 0, 0.113, 0.041, turn, M.brass, 12, 0.137)
      B.tube(0, hang - 0.098, 0, 0.069, 0.026, c.metal, M.iron, 9)
      B.tube(0, 0.116, 0, 0.013, hang - 0.173, turn, M.brass, 7)
      B.tube(0, 0.186, 0, 0.031, 0.028, ink, M.iron, 9)
      ;[opal, hood, shade][kind](B, c)
    })
  }
  // Air supply in the last coffer, striped access plate and sprinklers.
  const count = Math.max(1, nx - 2)
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5 - count * 0.5) * w * 0.207,
      z = -d + 0.652
    B.box(x, h - 0.021, z, 1.361, 0.039, 0.268, c.wash, M.steel)
    B.box(x, h - 0.041, z, 1.236, 0.019, 0.201, slate, M.mesh)
    for (let k = -2; k <= 2; k++) B.box(x, h - 0.059, z + k * 0.039, 1.243, 0.022, 0.018, steel, M.steel)
    for (let s of both) B.box(x + 0.563 * s, h - 0.059, z, 0.014, 0.027, 0.256, c.wash, M.steel)
  }
  for (let i of both)
    for (let j of both) {
      const x = i * w * 0.316,
        z = d * (0.256 * j - 0.5)
      B.tube(x, h - 0.063, z, 0.051, 0.068, c.wash, M.steel, 9)
      B.tube(x, h - 0.128, z, 0.016, 0.072, bronze, M.brass, 8)
      B.tube(x, h - 0.141, z, 0.037, 0.013, 0xa1412e, M.paint, 8)
    }
}
