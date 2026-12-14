// Rest landmarks are in metres, +Z forward. The ankle is below the
// cannon bone. Both halves of each cloven hoof share the last joint.
export const cervix = [0, 0.791, 0.344],
  poll = [0, 1.312, 0.621]
export const muzzle = [0, 1.091, 0.937],
  mandible = [0, 1.207, 0.697],
  tailBase = [0, 0.938, -0.607]
export const pinna = (side) => [side * 0.065, 1.372, 0.605]
export const legJoints = Array.from({ length: 4 }, (_, i) => {
  const s = i % 2 ? 1 : -1
  return i < 2
    ? [
        [s * 0.109, 0.782, 0.372],
        [s * 0.114, 0.599, 0.288],
        [s * 0.114, 0.326, 0.383],
        [s * 0.107, 0.084, 0.377],
      ]
    : [
        [s * 0.117, 0.842, -0.443],
        [s * 0.131, 0.602, -0.264],
        [s * 0.141, 0.352, -0.513],
        [s * 0.126, 0.082, -0.444],
      ]
})
export const articular = 23
export const male = 0,
  doe = 1,
  fawn = 2
export function deerType(id) {
  return id === male ? 'buck' : id === doe ? 'doe' : 'fawn'
}
