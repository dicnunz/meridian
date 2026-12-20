import { playStation } from '../borough/gardens/pastimes.js'
import { terraces } from '../borough/guides/gardens.js'
import { airspace } from './venues.js'

// Both conductors stand on the surveyed pavement used by the guide.
// A daytime visitor can enter the night performance from the same spot.
export function admission(launch) {
  return terraces.map((terrace, id) => {
    const venue = airspace(terrace, id)
    playStation(terrace.s, 0, terrace.distance, 'Play the sky organ', 'Sky organ', venue.name, launch, 0, {
      range: id ? 4.134 : 4.539,
      venue,
    })
    return venue
  })
}
