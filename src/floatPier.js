// Dock handrails and guide lights, in the jetty's frame. The float
// on the starboard side has 11 cm of water between it and the dock.
const teak = 0x92583a,
  cedar = 0xb67e4d,
  iron = 0x39454a,
  blue = 0x273943
const linen = 0xf0e8d4,
  orange = 0xe84e23,
  rope = 0xaf9871,
  steel = 0xa9b3aa
function sock(B, x, z) {
  B.tube(x, 1, z, 0.093, 5.684, steel, 0, 12, 0.052)
  B.tube(x, 6.62, z, 0.104, 0.09, iron, 0, 12)
  B.tube(x, 6.71, z, 0.091, 0.168, 0xff371c, 7, 12, 0.069)
  const vertex = (s, theta) => {
    const a = 0.302 - 0.167 * s
    return [
      x + 0.51 + 2.61 * s,
      6.166 - 0.652 * s * s + a * Math.cos(theta),
      z - 0.99 * s + a * Math.sin(theta),
    ]
  }
  for (let i = 0; i < 15; i++) {
    const a = i / 15,
      b = (i + 1) / 15
    for (let j = 0; j < 14; j++) {
      const u = (j * Math.PI) / 7,
        v = ((j + 1) * Math.PI) / 7
      B.quad(
        vertex(a, u),
        vertex(a, v),
        vertex(b, v),
        vertex(b, u),
        ((i / 3) | 0) % 2 ? linen : orange,
        207,
        1,
        1,
        0.771 + 0.287 * Math.sin(u + 0.32),
      )
      B.st.splice(-8, 8, a, 0, a, 1, b, 1, b, 0)
      if (!i) {
        B.beam(vertex(a, u), vertex(a, v), 0.019, steel)
        if (!(j % 3)) B.beam([x, 6.603, z], vertex(a, u), 0.009, iron)
      }
    }
  }
}
function serviceBoard(B) {
  const x = 25.935,
    s = 34.12
  B.box(x, 2.343, -s, 0.115, 2.18, 1.261, blue)
  for (let j of [-1, 1]) {
    B.box(x, 2.22, -s + 0.64 * j, 0.138, 2.365, 0.052, steel)
    B.box(x, 1.856, -s + 0.64 * j, 0.161, 0.061, 0.064, iron)
  }
  B.box(x, 3.458, -s, 0.312, 0.095, 1.48, blue)
  B.box(x - 0.128, 3.368, -s, 0.043, 0.026, 1.16, 0xffe5a1, 7)
  const left = x - 0.062
  B.quad(
    [left, 1.305, -s - 0.596],
    [left, 1.305, -s + 0.596],
    [left, 3.388, -s + 0.596],
    [left, 3.388, -s - 0.596],
    linen,
    206,
  )
}
function tie(B, near, far) {
  const at = (t) => [25.863, 1.813 - 0.371 * (4 * t * (1 - t)), -(near + (far - near) * t)]
  for (let j = 0; j < 13; j++) B.beam(at(j / 13), at((j + 1) / 13), 0.037, rope)
}
export function landingPier(B) {
  const start = 35.78,
    length = 9.34
  B.box(25.18, 0.677, -start - length / 2, 1.69, 0.501, length, teak, 1)
  for (let j = 0; j < 28; j++) {
    const s = start + (length * (j + 0.5)) / 28
    B.box(25.18, 0.977, -s, 1.721, 0.128, length / 28 - 0.008, j % 3 ? cedar : 0xb47644, 1)
    B.box(24.49, 1.045, -s, 0.112, 0.009, length / 28 - 0.009, j % 2 ? 0xe1bf50 : iron)
  }
  let before = null
  for (let s of [36.81, 39.55, 42.31, 44.89]) {
    const k = 25.863
    B.tube(k, -1, -s, 0.145, 2.842, teak, 1, 12, 0.135)
    B.tube(k, 1.792, -s, 0.153, 0.11, iron, 0, 12)
    B.tube(k, 1.902, -s, 0.105, 0.189, 0xffe3a1, 7, 12, 0.083)
    B.tube(k, 2.091, -s, 0.148, 0.084, blue, 0, 12, 0.062)
    B.tube(24.538, 1.045, -s, 0.097, 0.036, steel, 0, 15)
    B.tube(24.538, 1.078, -s, 0.051, 0.086, iron, 0, 13)
    B.box(24.538, 1.16, -s, 0.089, 0.04, 0.321, steel)
    if (before) tie(B, before, s)
    before = s
    for (let k of [-1, 1]) {
      const x = 25.183 + k * 0.639
      B.tube(x, -1.38, -s, 0.121, 2.293, teak, 1, 9)
      B.tube(x, 0.37, -s, 0.142, 0.09, iron, 0, 9)
    }
    // Cylindrical fender hanging over the outer edge.
    B.beam([25.862, 1.78, -s], [26.218, 0.97, -s], 0.021, rope)
    B.tube(26.218, 0.227, -s, 0.152, 0.611, linen, 0, 12)
    B.tube(26.218, 0.838, -s, 0.152, 0.134, blue, 0, 12, 0.052)
    B.tube(26.218, 0.103, -s, 0.047, 0.124, orange, 0, 12, 0.152)
  }
  serviceBoard(B)
  sock(B, 25.81, -32.59)
  for (const side of [-1, 1])
    for (let j = 0; j < 9; j++) {
      const x = 22.73 + side * 18.13,
        s = 91 + j * 66.37
      B.tube(x, -0.264, -s, 0.449, 0.479, iron, 0, 8, 0.484)
      B.tube(x, 0.194, -s, 0.473, 0.715, orange, 0, 8, 0.193)
      B.tube(x, 0.417, -s, 0.407, 0.146, linen, 0, 8, 0.361)
      B.tube(x, 0.891, -s, 0.128, 0.228, side > 0 ? 0xa2fff1 : 0xff7458, 7, 8, 0.067)
    }
}
