import { bell } from '../survey.js'
import { C, X, Z, homeZ, shift, smooth, wrap } from '../../land.js'
import { inMarket } from '../market/visit.js'
// Surface positions match the civic atlas. +Z runs towards the south
// lock. Turn by the shorter arc even when a stop crosses the seam.
const point = (name, i, j, detail) => ({ name, x: i * X + shift(j * Z), z: j * Z, detail })
export const surveyStops = [
  { name: 'Bellwether', x: bell.x, z: bell.z, detail: 'THE GLASS QUARTER' },
  { name: 'Haven Ridge', x: 6.1, z: homeZ, detail: 'FARMS AND HIGHLANDS' },
  point('Glasswater', 4, -13, 'THE CAUSEWAY'),
  point('Port Aurora', -15, 19, 'SOUTHERN WATERFRONT'),
  point('Kestrel Heights', -24, 6, 'RADIO ARRAY'),
  point('Solstice', 26, 3, 'THE TWIN TOWERS'),
  point('Crown Array', 11, 22, 'AXIAL LIGHTS'),
  point('North Aperture', 0, -28, 'ENDCAP APPROACH'),
]
export const exhibit = [23.776, bell.gallery, -11.958, -Math.PI / 2]
export const slice = { base: 1.312, r: 0.5, low: -2.192, high: 1.096, span: 100 / 30, focus: -0.625 }
export function createExhibit() {
  const initial = surveyStops[0].x / C
  let state = { index: 0, from: initial, to: initial, at: -10, serial: 0 }
  const pose = (now) => {
    const u = smooth(0, 1.268, now - state.at)
    const centre = state.from + (state.to - state.from) * u
    return {
      centre,
      turn: centre - slice.focus / (Math.PI * 2),
      i: state.index,
      point: surveyStops[state.index],
      serial: state.serial,
    }
  }
  function change(now, d = 1) {
    const { centre, i } = pose(now)
    const n = (i + d + surveyStops.length) % surveyStops.length
    state = {
      index: n,
      from: centre,
      to: centre + wrap(surveyStops[n].x - centre * C) / C,
      at: now,
      serial: state.serial + 1,
    }
    return surveyStops[n]
  }
  function action(p) {
    if (!inMarket(p) || Math.abs(p.y - bell.top - bell.gallery - 1.72) > 1.041) return
    const dx = exhibit[0] + bell.x - p.x,
      dz = exhibit[2] + bell.z - p.z
    if (dx < 0.382 || dx > 3.441 || Math.abs(dz) > 3.132) return
    let n = (state.index + 1) % surveyStops.length
    const next = surveyStops[n]
    return {
      label: 'Locate ' + next.name,
      use: () => {
        change(p.now)
        const dist = (50000 + next.z) / 1000
        return next.name + '  ·  ' + dist.toFixed(1) + ' km from the north end'
      },
    }
  }
  return { pose, change, action }
}
export const barrel = createExhibit()
