import { bell } from '../../bell/survey.js'
import { dawn } from './design.js'
import { seats, occupied, cushion } from './grove.js'
export function gardenGuests(p, t, people) {
  if (!dawn.ready || Math.abs(p.x - dawn.x - 22) > 74 || Math.abs(p.z - dawn.z) > 77) return
  for (let i = 0; i < seats.length; i++)
    for (let j = 0; j < 2; j++) {
      if (!occupied(i, j)) continue
      const q = cushion(i, j)
      people.place(p, bell.x + q.x, bell.z + q.z, t + i * 0.439, 17 + i * 3, q.a + 0.067, 0, {
        base: dawn.top,
        aboard: 'bench',
        role: i % 2 ? 'listen' : 'rest',
        shop: 413767 + i * 2 + j,
        look: 0.141 * Math.sin(t * 0.524 + q.z * 0.247),
      })
    }
}
