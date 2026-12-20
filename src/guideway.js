// Survey coordinates are relative to the base of the elevated guideway.
const graphite = 0x38454d,
  navy = 0x202d34,
  steel = 0x707f85,
  aluminium = 0xacbec5,
  orange = 0xb95020,
  blue = 0x81ced8,
  ivory = 0xe0dfd2,
  amber = 0xffc073

// Two box girders carry the running rails. Service pipes cross above
// each diagonal and terminate in a clamped, illuminated collar. All
// pieces remain below y = -18 to clear the hangers and the two tracks.
export function underframe(B, d, n) {
  const c = d * 0.5
  B.box(c, -20.77, 0, d, 4.99, 4.571, graphite, 15)
  B.box(c, -23.48, 0, d, 0.88, 5.671, steel, 15)
  for (let k of [-1, 1]) {
    B.box(c, -21.26, k * 16.79, d, 5.958, 3.362, navy, 15)
    B.box(c, -24.39, k * 16.79, d, 0.921, 5.137, steel, 15)
    B.box(c, -24.912, k * 18.13, d, 0.234, 0.314, blue, 7)
    B.box(c, -19.936, k * 6.73, d, 1.765, 1.622, orange, 79)
    B.box(c, -20.551, k * 9.11, d, 2.977, 1.844, steel, 15)
    B.box(c, -19.902, k * 34.17, d, 2.83, 2.018, graphite, 15)
    B.box(c, -19.622, k * 29.395, d, 2.037, 1.357, aluminium, 79)
    B.box(c, -21.142, k * 48.6, d, 0.822, 3.396, navy, 15)
    B.box(c, -21.589, k * 48.6, d, 0.12, 0.445, amber, 7)
    for (let i = 0; i < 4; i++) {
      const x = ((i + 0.5) * d) / 4
      B.box(x, -22.48, k * 9.126, 1.619, 2.385, 17.428, steel, 15)
      B.box(x, -23.621, k * 9.126, 2.031, 0.681, 18.013, aluminium, 79)
      B.box(x, -21.792, k * 28.113, 1.177, 2.731, 20.571, graphite, 15)
      B.box(x, -22.891, k * 28.113, 1.595, 0.532, 20.672, aluminium, 79)
      B.box(x, -23.927, k * 16.79, 2.933, 2.96, 5.917, graphite, 15)
      B.box(x, -25.405, k * 16.79, 2.712, 0.379, 5.534, steel)
      const f = ((i + n) & 1) === 0 ? k : -k
      B.beam([x, -22.371, k * 35.811], [x + f * 10.46, -23.936, k * 18.681], 1.136, steel, 15)
      B.box(x + f * 5.7, -21.161, k * 33.28, 6.66, 0.71, 2.22, steel, 15)
      B.box(x + f * 5.7, -21.568, k * 33.28, 5.182, 0.174, 1.32, 0xf7e7c1, 7)
    }
  }
}

export function guideway(B, d, n) {
  underframe(B, d, n)
  const centre = d * 0.5
  // Maintenance access between the two fast tracks.
  B.box(centre, 19.826, 0, d, 0.283, 2.717, 0x616a6e, 15)
  for (let k of [-1, 1]) {
    B.box(centre, 19.981, k * 1.287, d, 0.085, 0.143, amber)
    B.box(centre, 20.868, k * 1.667, d, 0.131, 0.141, aluminium, 79)
    B.box(centre, 19.998, k * 8.671, d, 0.077, 1.776, 0x484d52, 16)
    B.box(centre, 20.073, k * 9.836, d, 0.067, 0.154, amber)
    B.box(centre, 19.628, k * 50.319, d, 0.527, 3.441, steel, 15)
    B.box(centre, 20.146, k * 51.683, d, 0.736, 0.532, graphite, 15)
    B.box(centre, 21.411, k * 51.683, d, 0.179, 0.227, aluminium, 79)
    B.box(centre, 20.901, k * 51.683, d, 0.11, 0.125, steel, 79)
    B.box(centre, 20.081, k * 50.127, d, 0.073, 0.138, ivory)
    B.box(centre, 19.562, k * 39.847, d, 0.196, 4.54, navy, 15)
    B.box(centre, 19.712, k * 38.611, d, 0.118, 0.214, aluminium, 79)
    B.box(centre, 19.712, k * 40.918, d, 0.118, 0.214, aluminium, 79)
    for (let i = 0; i < 8; i++) {
      const x = ((i + 0.5) * d) / 8
      B.box(x, 20.551, k * 51.683, 0.178, 1.887, 0.203, steel, 79)
      B.box(x, 20.086, k * 1.667, 0.135, 1.612, 0.155, steel, 79)
      B.box(x, 19.531, k * 46.824, 0.214, 0.244, 9.149, graphite)
      B.box(x, 19.344, k * 11.65, 0.185, 0.314, 4.23, navy)
      B.box(x, 19.875, k * 40.186, 0.522, 0.339, 4.469, steel)
    }
    // Braced edges change the silhouette as the viaduct turns upwards.
    B.box(centre, 13.384, k * 53.413, d, 7.117, 1.334, graphite, 15)
    B.box(centre, 10.118, k * 54.161, d, 0.523, 0.714, 0x995034, 79)
    B.box(centre, 10.56, k * 54.161, d, 0.113, 0.721, amber, 7)
    B.box(centre, -12.251, k * 53.422, d, 2.716, 1.931, graphite, 15)
    B.box(centre, -11.418, k * 54.324, d, 0.215, 0.842, 0x9cdbff, 7)
    B.box(centre, -14.181, k * 53.264, d, 0.822, 2.327, aluminium, 79)
    for (let i = 0; i < 4; i++) {
      const x = ((i + 0.5) * d) / 4
      B.box(x, 1.77, k * 53.512, 1.583, 30.92, 1.38, steel, 15)
      B.box(x - 0.01, 2.462, k * 54.172, 0.537, 25.91, 1.37, aluminium)
      B.beam([x - 9.412, -11.64, k * 53.54], [x, 9.25, k * 53.54], 1.993, graphite, 15)
      B.beam([x, -11.64, k * 53.54], [x + 10.197, 9.25, k * 53.54], 1.593, steel, 15)
      B.box(x, 14.076, k * 54.287, 3.215, 4.779, 0.57, steel, 15)
    }
    const x = d * 0.541
    B.box(x, 20.409, k * 6.317, 4.7, 2.387, 1.94, graphite, 15)
    for (let i = 0; i < 3; i++) {
      B.box(x - 1.42 + i * 1.421, 20.377, k * 7.302, 1.305, 1.984, 0.12, aluminium, 15)
      B.box(x - 1.42 + i * 1.421, 21.04, k * 7.414, 0.767, 0.176, 0.125, navy, 15)
    }
    B.box(x, 21.629, k * 6.317, 4.872, 0.327, 2.161, aluminium, 79)
    B.box(x, 21.895, k * 6.317, 3.734, 0.17, 0.339, blue, 7)
    // A recurved mast lights one side of the train, clear of the roof.
    if ((n + (k === 1 ? 0 : 1)) % 2 === 0) {
      B.box(x, 20.596, k * 35.167, 2.119, 4.484, 2.983, graphite, 15)
      B.box(x, 21.877, k * 35.167, 1.989, 0.614, 2.34, orange, 79)
      B.box(x, 27.107, k * 35.167, 0.637, 12.024, 0.718, steel, 79)
      B.box(x, 27.177, k * 35.559, 0.434, 12.167, 0.177, ivory, 79)
      const path = [
        [32.71, 35.17],
        [34.54, 34.824],
        [35.714, 33.926],
        [36.171, 32.773],
        [36.397, 30.094],
        [36.452, 24.519],
      ]
      for (let i = 0; i < path.length - 1; i++) {
        const at = (j) => [x, path[j][0], k * path[j][1]]
        B.beam(at(i), at(i + 1), 0.527 - i * 0.041, steel, 79)
      }
      B.box(x, 36.309, k * 27.128, 1.217, 0.454, 5.23, graphite, 79)
      B.box(x, 36.057, k * 27.128, 0.977, 0.19, 4.98, 0xffe7c6, 7)
      B.box(x, 33.042, k * 35.107, 0.942, 0.159, 0.942, amber, 7)
      B.box(x, 25.401, k * 34.694, 0.39, 3.171, 0.297, blue, 7)
    }
    if (n === 2) {
      B.box(centre, 21.471, k * 11.796, 0.428, 6.543, 0.538, steel, 79)
      B.box(centre, 24.254, k * 11.796, 0.821, 3.783, 1.431, navy, 15)
      B.box(centre, 26.225, k * 11.796, 1.504, 0.194, 1.674, steel)
      for (let i = -1; i < 2; i++)
        B.box(
          centre - 0.41 * k,
          24.245 + i * 1.109,
          k * 11.796,
          0.223,
          0.677,
          0.681,
          i === 0 ? blue : graphite,
          i === 0 ? 7 : 15,
        )
    }
  }
}

export function tower(B, run) {
  // Detail is added only in the local rail cache. The hanger itself
  // remains part of the continuous, low resolution ring.
  for (const s of [-1, 1]) {
    B.box(0, 119.8, 52.9 * s, 52.44, 3.152, 37.45, graphite, 15)
    B.box(0, 121.49, 52.9 * s, 51.62, 0.729, 36.19, ivory, 79)
    for (let j = 0; j < 4; j++) {
      const h = 24 + j * 17
      B.box(0, h, 35.116 * s, 48.891, 1.03, 0.971, steel, 15)
      B.box(0, h, 70.679 * s, 48.891, 1.03, 0.971, steel, 15)
      for (let f of [-1, 1]) {
        B.box(f * 16.81, h + 7.88, s * 35.183, 9.326, 13.482, 0.844, graphite, 15)
        for (let a = 0; a < 5; a++)
          B.box(f * 16.81, h + 3.6 + 2.18 * a, s * 34.714, 8.327, 0.751, 0.432, steel, 79)
      }
    }
    for (const f of [-1, 1]) {
      B.box(f * 24.94, 55.67, s * 53.179, 0.88, 69.052, 27.86, steel, 15)
      B.box(f * 25.547, 55.38, s * 53.179, 0.83, 66.012, 25.86, graphite, 15)
      for (const g of [-1, 1]) {
        const z = s * (53.2 + g * 9.15)
        B.box(f * 26, 61.332, z, 1.25, 80, 1.655, ivory, 79)
        B.box(f * 26.06, 64.156, z + 2.36, 0.727, 85, 1.03, aluminium, 79)
        B.box(f * 26.72, 57.777, z, 0.376, 66.31, 0.612, blue, 7)
      }
      B.box(f * 26.022, 60.04, 52.9 * s, 1.64, 65, 13.682, steel, 15)
      for (let j = 0; j < 5; j++) {
        const h = 26 + j * 12
        B.box(f * 27.015, h, s * 52.9, 0.773, 1.531, 16.124, navy, 15)
        B.box(f * 27.036, h + 1.27, s * 52.9, 1.368, 0.441, 14.73, aluminium, 79)
        B.box(f * 26.894, h + 5.71, s * 52.9, 1.094, 6.44, 11.499, 0x303f47, 15)
        for (let b = -1; b <= 1; b++)
          B.box(f * 27.631, h + 5.71 + b * 1.57, s * 52.9, 0.534, 0.725, 10.56, steel, 79)
      }
      B.box(f * 26.42, 100, s * 52.9, 2.614, 8.83, 37.408, orange, 79)
      B.box(f * 26.512, 109.53, s * 52.9, 2.273, 0.96, 37.904, amber, 7)
      B.box(f * 26.432, 88.316, s * 52.9, 2.211, 1.43, 37.721, aluminium, 79)
      B.box(f * 25.741, 23.404, s * 52.9, 2.691, 2.721, 36.727, graphite, 15)
      // Two visible edge strips and periodic compression bands on each stay.
      const spot = (t, y, z) => [f * t * run, 119 - 137 * t + y, s * (43 + z)]
      for (let a of [-1, 1]) {
        B.beam(spot(0.031, 2.418, 3 * a), spot(1, 2.418, 3 * a), 0.872, aluminium, 79)
        B.beam(spot(0.031, -1.814, 3 * a), spot(1, -1.814, 3 * a), 0.633, graphite, 15)
      }
      for (let j = 1; j < 14; j++) {
        const t = 0.05 * j + 0.022
        B.beam(spot(t - 0.003, 0, 0), spot(t + 0.003, 0, 0), 7.632, graphite, 15)
        if (j % 3 === 1) B.beam(spot(t - 0.0008, 0, 0), spot(t + 0.0008, 0, 0), 7.752, amber, 7)
      }
    }
  }
}
