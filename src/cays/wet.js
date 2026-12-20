import { sloop } from './rig.js'
import { prawn, barge } from './fishermen.js'
import { marina, models } from './moorings.js'
import { current } from './tide.js'
import { coaster } from './packet.js'
import { wherry, lido } from './pleasure.js'
export function wet(add) {
  const { boats, groups } = marina()
  const makers = [wherry, lido, sloop, prawn, barge]
  for (let j = 0; j < models.length; j++) {
    const m = models[j],
      big = j === 5
    if (big)
      for (const o of groups[j])
        add(m.name + o.code, (f) => coaster(f, m, o.code), [o], [39, 112, 4350], [12, 79, 3110], {
          active: true,
        })
    else
      add(m.name, (f) => makers[j](f, m), groups[j], [8, 42, 154, 761], [0, 19, 83, 477], { active: true })
  }
  return (eye, t, storm) => current(boats, eye, t, storm)
}
