// Rendering and contact physics share one queue. Keep this factory for
// replaying recorded or synthetic timetables in the street test harness.
import { mainRoads } from './motors/district.js'
export function neighbourhood(source) {
  const flow = mainRoads(source)
  return flow.draw
}
