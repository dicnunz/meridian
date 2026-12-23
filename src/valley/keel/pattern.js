// Finish numbers in the packed launch and pier. Scale is metres in a
// local frame, with the skipper looking towards negative z.
export const finish = {
  shell: 0,
  ink: 1,
  chrome: 2,
  bronze: 3,
  teak: 4,
  oak: 5,
  hide: 6,
  glow: 7,
  stitch: 8,
  tyre: 9,
  wood: 10,
  iron: 11,
  cord: 12,
  aged: 13,
  lead: 14,
  enamel: 15,
  lens: 16,
  green: 17,
  tile: 18,
  pin: 19,
  gauge: 20,
  tag: 23,
  cheek: 24,
  model: 25,
  rating: 26,
  warning: 27,
  serial: 28,
  letter: 29,
  hand: 30,
  rim: 33,
  pack: 34,
  weave: 35,
  tape: 36,
  motor: 40,
  prop: 80,
  pier: 120,
}
export const binnacles = [
  [-0.259, 1.286, -0.621, 0.084],
  [-0.468, 1.269, -0.64, 0.061],
  [-0.049, 1.269, -0.64, 0.061],
]
export const sheer = (s) => 0.842 + 0.346 * ((s + 2.26) / 6.34) ** 1.543
export const cleats = [
  [-1.949, 0.936, sheer(-1.949) + 0.003],
  [2.743, 0.569, sheer(2.743) + 0.006],
]
export const outerTie = (i, k) => [k * cleats[i][1], cleats[i][2] + 0.054, -cleats[i][0]]
// In pier coordinates, forward from the root.
export const anchors = [-2.344, 1.081, 42.419, 51.256]

export const envelope = [
  [-2.26, 0.973],
  [-1.94, 1.088],
  [0.5, 1.17],
  [1.34, 1.117],
  [2.57, 0.85],
  [3.41, 0.439],
  [4.08, 0.048],
]

// Include the swing of the geared case when the outboard is trimmed out.
export const collisionEnvelope = [[-3.004, 0.241], [-2.926, 0.537], ...envelope]

// Flat middle for the wiper and rolled wings in a single sweep.
// The rubber rebate follows the same curve along the scuttle.
export function screenAt(t, h) {
  const a = Math.abs(t)
  const angle = Math.max(0, a - 1.24) * 1.39
  const s = Math.sign(t)
  const x = Math.min(0.62, 0.5 * a) + 0.232 * Math.sin(angle)
  return [
    x * s,
    1.179 + h * 0.371 - 0.042 * (1 - Math.cos(angle)) * h,
    -0.963 + 0.232 * (1 - Math.cos(angle)) - 0.136 * h,
  ]
}
export const bladeSpindle = [-0.262, 1.203, -0.972]
export const bladeTilt = -Math.atan(0.136 / 0.371)

// Centrelines measured in hull space, shared by the instrument panes,
// wheel and engine control. St is in metres on the tilted glass.
export const plotPoint = (x, y, z = 0) => [0.32 + x, 1.112 + y + z * 0.367, -0.437 - y * 0.367 + z]
export const plotHalfWidth = 0.204,
  plotHalfHeight = 0.119
export const swivelAt = [0.237, 0.769, -0.16]
export const throttleGrip = [-0.079, 0.218, 0]
export const swivelTurn = (gas) => -0.493 * gas
