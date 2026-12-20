import { pin } from './bell/survey.js'

// The filmed approach cards come from this camera, at 65 degrees and
// the first simulation step. These are also available after loading.
export const entrances = [
  {
    id: 'city',
    label: 'City',
    name: 'The Glass Quarter',
    area: 'Bellwether',
    hour: 15.5,
    note: 'Start beneath the clock in Palm Court.',
    start: pin('Bellwether', 'Palm Court', -1.26, 25.77, 0.048, 0.121),
  },
  {
    id: 'farm',
    label: 'Country',
    name: 'Haven Ridge',
    area: 'The farmstead',
    hour: 14.5,
    note: 'Follow the hill road down to the lake.',
    site: 0,
  },
  {
    id: 'flight',
    label: 'Flight',
    name: 'Above Bellwether',
    area: 'Free flight',
    hour: 7.5,
    note: 'Fly through the skyline at first light.',
    start: pin('Above Bellwether', 'Free flight', -155, -192.64, 1.917, 0.025, { alt: 115 }),
  },
  {
    id: 'tour',
    label: 'Tour',
    name: 'Guided tour',
    area: 'Across Meridian',
    note: 'Ride along or take control at any point.',
  },
]

export function localTime(hour) {
  const digits = (n) => String(Math.floor(n)).padStart(2, '0')
  return digits(hour) + ':' + digits((hour * 60) % 60)
}
