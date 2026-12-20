// Look both ways along the same exact path even when the camera drops
// into the show mid-phrase. A bank into a turn depends on acceleration,
// aerodynamic drag and the local gravity, never on the frame interval.
export function flightPath(flight, venue) {
  const { point } = venue
  const current = flight.positions
  const previous = new Float32Array(current.length)
  const next = new Float32Array(current.length)
  const times = []
  const distances = new Float32Array(flight.size)
  const epsilon = 0.142
  const d = 1 / (epsilon * epsilon)
  const drag = 0.121 / (2 * epsilon)
  const a = {},
    b = {},
    c = {}
  function position(list, k, target) {
    return point(list[k], list[k + 1], list[k + 2], target)
  }
  function lift(u, v, w) {
    return (w - 2 * v + u) * d + (w - u) * drag
  }
  const compare = (i, j) => distances[i] - distances[j]
  return {
    near(eye, radius) {
      times.length = 0
      const limit = radius * radius
      for (let i = 0, j = 0; i < flight.size; i++, j += 3) {
        position(current, j, a)
        let d2 = (a.x - eye.x) ** 2 + (a.y - eye.y) ** 2 + (a.z - eye.z) ** 2
        if (d2 >= limit) continue
        distances[i] = d2
        times.push(i)
      }
      return times.sort(compare)
    },
    load(time) {
      flight.step(time - epsilon, previous)
      flight.step(time + epsilon, next)
    },
    pose(index) {
      const j = 3 * index
      position(previous, j, a)
      position(current, j, b)
      position(next, j, c)
      b.liftX = lift(a.x, b.x, c.x)
      b.liftY = lift(a.y, b.y, c.y) + 9.806 * (1 - b.y / 15000)
      b.liftZ = lift(a.z, b.z, c.z)
      b.d2 = distances[index]
      return b
    },
  }
}
