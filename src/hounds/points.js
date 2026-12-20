// A medium working dog in the chart's metre units. The front points
// are shoulder, elbow, carpus and paw. The rear limb folds the other way.
export const limbs = Array.from({ length: 4 }, (_, k) => {
  const s = k % 2 ? 1 : -1
  return k < 2
    ? [
        [s * 0.071, 0.444, 0.242],
        [s * 0.069, 0.284, 0.17],
        [s * 0.067, 0.123, 0.201],
        [s * 0.066, 0.045, 0.218],
      ]
    : [
        [s * 0.073, 0.458, -0.247],
        [s * 0.078, 0.283, -0.166],
        [s * 0.077, 0.159, -0.321],
        [s * 0.074, 0.043, -0.294],
      ]
})
export const breast = [0, 0.418, 0.19]
export const pelvis = [0, 0.449, -0.141]
export const scruff = [0, 0.48, 0.218]
export const skull = [0, 0.672, 0.36]
export const mandible = [0, 0.625, 0.429]
export const tongue = [0, 0.604, 0.506]
export const throat = [0, 0.534, 0.397]
export const ears = [
  [-0.056, 0.736, 0.39],
  [0.056, 0.736, 0.39],
]
export const muzzle = [0, 0.67, 0.594]
export const brush = [
  [0, 0.498, -0.321],
  [0, 0.457, -0.396],
  [0, 0.394, -0.468],
  [0, 0.354, -0.557],
  [0, 0.352, -0.651],
  [0, 0.379, -0.731],
]
export const bones = 30
export const legs = 14
