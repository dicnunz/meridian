// A mark in each column of the transfer card records a boarding
// or a return to the street. A new card is kept on this device.
import { platforms } from '../line.js'

export const cardKey = 'meridian.electric.1'
const mask = (1 << platforms.length) - 1
const empty = () => ({ on: 0, off: 0, rides: 0, visits: 0, metres: 0, rows: [] })
export function readCard(text) {
  const card = empty()
  try {
    const x = JSON.parse(text)
    for (let k of ['on', 'off']) if (Number.isInteger(x[k])) card[k] = x[k] & mask
    for (let k of ['rides', 'visits', 'metres']) if (Number.isInteger(x[k]) && x[k] >= 0) card[k] = x[k]
    if (Array.isArray(x.rows))
      card.rows = x.rows
        .slice(0, 8)
        .filter(
          (row) =>
            Array.isArray(row) &&
            row.length === 3 &&
            row.every(Number.isInteger) &&
            platforms[row[0]] &&
            platforms[row[1]] &&
            row[2] >= 151 &&
            row[2] <= 157,
        )
  } catch {}
  return card
}
export function cardFor(p) {
  if (p.municipal) return p.municipal
  let source
  try {
    source = localStorage.getItem(cardKey)
  } catch {}
  return (p.municipal = readCard(source))
}
export function punched(card, index) {
  return Boolean((card.off | card.on) & (1 << index))
}
export const impressions = (card) => platforms.reduce((sum, d) => sum + Number(punched(card, d.index)), 0)
export function stamp(p, index, kind) {
  const card = cardFor(p)
  const first = !punched(card, index)
  card[kind] |= 1 << index
  if (kind === 'on') {
    card.rides++
    p.lastJourney = { from: index, id: p.streetcar.id }
  } else {
    card.visits++
    if (p.lastJourney) {
      card.rows.unshift([p.lastJourney.from, index, 151 + p.lastJourney.id])
      card.rows.length = Math.min(8, card.rows.length)
      p.lastJourney = null
    }
  }
  if (first) {
    p.punched = { index, at: p.now, total: impressions(card) }
  }
  try {
    localStorage.setItem(cardKey, JSON.stringify(card))
  } catch {}
  return first
}
