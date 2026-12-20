// Records are private to this copy of the game. Fetch and walks share a
// single dog card, including cards created before walks were introduced.
const cards = new Map()
const valid = (x) => Number.isSafeInteger(x) && x >= 0 && x < 1e8
export function length(m) {
  return m >= 1000 ? (m / 1000).toFixed(2) + ' km' : Math.round(m) + ' m'
}
export function record(s) {
  const id = 'meridian.dogs.v1.' + s.shape
  if (cards.has(id)) return cards.get(id)
  let best = 0,
    returns = 0,
    catches = 0,
    walks = 0,
    metres = 0
  try {
    const r = JSON.parse(localStorage.getItem(id))
    if (valid(r?.returns) && valid(r?.catches) && r.catches <= r.returns) {
      returns = r.returns
      catches = r.catches
      if (r.best > 0 && r.best <= s.r * 2) best = +r.best
    }
    if (valid(r?.walks) && valid(r?.metres) && r.metres >= 10 * r.walks) {
      walks = r.walks
      metres = r.metres
    }
  } catch {}
  function save() {
    try {
      localStorage.setItem(id, JSON.stringify({ best, returns, catches, walks, metres }))
    } catch {}
  }
  const card = {
    status: () =>
      returns
        ? returns +
          (returns === 1 ? ' return' : ' returns') +
          ' · ' +
          catches +
          ' caught · ' +
          best.toFixed(1) +
          ' m best'
        : '',
    mileage: () =>
      walks ? walks + (walks === 1 ? ' walk' : ' walks') + ' · ' + length(metres) + ' together' : '',
    add(d, air) {
      returns++
      catches += air ? 1 : 0
      const win = best > 0 && d - best > 0.055
      best = Math.max(best, d)
      save()
      return win
    },
    outing() {
      // Each checkpoint only counts the distance since the preceding
      // one, even if both X and a travel transition end the same walk.
      let stored = 0
      return (distance) => {
        const value = Math.floor(distance)
        if (!valid(value) || value < 10 || value <= stored) return
        if (!stored) walks++
        metres += value - stored
        stored = value
        save()
      }
    },
  }
  cards.set(id, card)
  return card
}
