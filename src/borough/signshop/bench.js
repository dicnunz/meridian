import { bell, pin } from '../../bell/survey.js'
import { floor } from '../../land.js'
import { stationList } from '../gardens/pastimes.js'

export function restorationSpots(walls, launch, book) {
  return walls.map((w) => {
    const { name, i, u, v, x, z, y, yaw } = w
    const height = floor(bell.x + u, bell.z + v) + 1.72
    const pitch = Math.atan2(y - height, Math.hypot(u - x, v - z))
    const kind = 'Ghost Signs'
    const at = pin(name, kind, u, v, yaw, pitch, { mural: i })
    const spot = {
      x: at.x,
      y: height,
      z: at.z,
      kind,
      name,
      at,
      launch,
      wall: w,
      range: 4.186,
      get label() {
        return (book.stamps[i] ? 'Revisit ' : 'Restore ') + name
      },
    }
    stationList().push(spot)
    return spot
  })
}
