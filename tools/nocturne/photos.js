// Produce deterministic camera poses for tools/review, using real seats.
import { surveyWorld } from '../outingSetup.js'
import { airspace } from '../../src/nocturne/venues.js'
import { terraces } from '../../src/borough/guides/gardens.js'
import { crossing } from '../../src/nocturne/crossing.js'
import { medusae } from '../../src/nocturne/medusae.js'
import { gallery, views as seats } from '../../src/nocturne/seat.js'
import { writeFileSync } from 'node:fs'
surveyWorld(null, null)
const [path = 'qa/seats.json', w = 1152, h = 648, stills = '0,12,27,48', section = '0,1,2,3'] =
  process.argv.slice(2)
const views = []
for (let [i, venue] of terraces.map(airspace).entries()) {
  const show = [crossing, medusae][i]()
  for (let k of section.split(',').map(Number))
    for (let t of stills.split(',').map(Number)) {
      const clock = t + venue.shift
      const p = show.step(clock)
      const {
        eye: { x, y, z },
        yaw,
        roll,
        fov,
        pitch,
      } = gallery(venue, p, t, k, w / h, h < 540, false, false)
      views.push({
        name: (i ? 'm' : 'w') + seats[k] + t,
        at: [x, z, yaw, pitch],
        p: { y, yaw, roll, pitch, landing: false },
        mode: 'fly',
        clock: t,
        hour: venue.hour,
        weather: 0,
        fov,
      })
    }
}
writeFileSync(path, JSON.stringify({ firstSite: 34, h: +h, views }, null, 2))
