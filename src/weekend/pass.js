// The printed guide and the player share the same small vocabulary of
// stops. A link can request a surveyed activity, never an arbitrary
// position, saved state, API call or untrusted string on the load screen.
import { cards } from './stops.js'

export function requestedCard(query) {
  const key = query.get('visit')
  return key && cards.find((card) => card.key === key)
}
export function travelLink(c) {
  const [kind, ...index] = c.code
  const site =
    kind === 'M'
      ? Number(index.join(''))
      : kind === 'F' || kind === 'H'
        ? 39
        : 'ASBV'.includes(kind)
          ? 40
          : 34
  return 'Meridian.html?' + new URLSearchParams({ site, visit: c.key })
}
