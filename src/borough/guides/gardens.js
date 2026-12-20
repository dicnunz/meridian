// The meeting points are surveyed from the raised lunar sculpture and
// the centre of the arch, in each monument's own pavement coordinates.
import { pin } from '../../bell/survey.js'

export const terraces = []
export function gatherIn(plan) {
  terraces.length = 0
  for (const [type, distance, view, name] of [
    ['arch', 15, 6.6, 'Victory Arch'],
    ['steps', 8.73, 4.14, 'Selene Steps'],
  ]) {
    const s = plan.sites.find((site) => site.type === type)
    const [x, z] = s.world(0, distance)
    const height = s.y + s.surface(0, distance) + 1.72
    const angle = Math.atan2(s.y + view - height, distance)
    const here = pin(name, s.p.name, x, z, -s.a, angle)
    terraces.push({ name, s, distance, height, here })
  }
}
