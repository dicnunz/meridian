import { recipes, palate } from '../../bell/market/recipes.js'
import { guilds } from '../trades.js'
import { waypoint } from './directory.js'
import counters from './tasting.json'

// Ink cuts for the individual entries in the tasting book. Save the
// first shop of each visit and use the actual counter stock to send a
// visitor to the closest missing item, even across a corner frontage.
const seals = [
  'M8 19q5-11 12-7q5-4 10-1q5-4 10 3l-2 13-19 9-10-5ZM8 19q10-3 12 5l-1 12m1-12 19-9m-20-3q5 1 6 9m4-10q5 0 6 6M25 22v9m7-12v9',
  'M7 32Q2 18 13 15l4-4 3 2q1-4 4-4h3q3 1 3 4l3-1 4 5q9 2 4 17l-9-8-8-2-9 2ZM14 15l5 10m1-12 2 11m8-11-3 11m10-7-6 9M7 30l4-10m27 6-1-5',
  'M8 25c0-19 32-19 32 0s-32 16-32 0Zm0-3c0 16 33 16 31-1-2-12-26-14-26 1 0 10 21 12 21 0 0-8-16-8-16 0 0 5 10 6 10 0q-1-3-5-1M14 33v3m6-1v3m7-3v3m6-5v3',
  'M7 25q0-4 4-4-2-7 5-7 5-8 11-2 7-2 8 5 8 1 6 9l-5 8q-11 6-24 0ZM7 24q17 9 34 1M12 28l3 5m4-3 1 5m5-5v5m6-6-1 5m7-6-1 5M15 15q6 2 4 7-8 4-8-1m16-9q-6 2-4 7 6 6 10-3m2 3q-6 1-4 6m-9-3q5-3 6 3',
  'M8 24l14-10q11 1 17 5v13L8 37Zm0 0 31-5M8 28l31-4m-31 8 31-4M19 14a5 5 0 1 0 10 0 5 5 0 0 0-10 0m6-4q1-4 6-5',
  'M7 24C7 16 17 9 24 9c14 0 20 14 16 24l-9 4-21-2Zm0-1c0-12 25-18 25 5v8m1-11 7-4m-7 9 7-4M13 25l3-2m5-3 3 2m1 6-4 2m-7 0 1-1m-2-8 3-4',
  'M11 34V23C2 17 11 10 22 10s23 6 14 14v10Zm0 0 6 4h20l3-11q7-10-7-14M16 23l9-3 6 4-10 4ZM16 23v4l6 4 9-4v-3',
  'M9 24a14 14 0 1 0 28 0 14 14 0 0 0-28 0m3 0a11 11 0 1 0 22 0 11 11 0 0 0-22 0m25-3q11 2 0 6M23 16v16m0-12-3-2m3 5-5-2m5 6-7-3m7 5-4-1m4-8 3-2m-3 5 5-2m-5 6 7-3m-7 5 4-1',
  'M12 19q2 13 8 14h8q6-1 8-14ZM13 19q11-7 22 0m0 3q13-2 0 6M8 32q12 8 32 0M18 9q-2 3 1 4m7-7q-3 3 0 6',
  'M10 10h28L26 24h-4Zm7 15h14l6 11H11Zm-4 7h21M16 17h16m-11 0 1 6m6-6-2 6M7 24h34m-8 2q11 0 3 6',
  'M13 16h20v21H13ZM9 12h24v4H13Zm14 0V8m-3 0q3-3 6 0m-3 9v14m-7 0h14M13 20h20m0-2q13 1 1 14M13 34h20M18 23l-1 1m12 2-2 2',
  'M11 30q-6-12 8-12h10q13 3 8 14l-4 4H16ZM10 25l-6-7h4l3 2m24 2q11-9 8 2l-6 6m-23-13q2-6 18-2m-8-2V9M16 28q7-6 11 0-8 7-11 0m8 1 5-7',
  'M12 18h22l-2 18H14ZM34 20q13 1-1 10M12 18q1-6 7-5 2-6 8-3 5 1 7 8m-12-2 3-3m-9 10 11 7m-9 0 9-7',
  'M13 12h22l-3 7q6 3 5 12l-3 6H14l-3-6q-1-9 5-12Zm0 4h21M16 19h16M11 24h26m-26 9h26m-13-7q-7 6 0 6t0-6Zm0 0 3-3',
  'M23 16q-13-7-14 6t10 16l5-2 5 2q11-4 10-16t-16-6Zm1 0-3-7m3 7q5-10 11-7-2 6-11 7M13 26q-1-3 3-6m-2 10 2 3',
  'M13 19a4 4 0 1 0 8 0 4 4 0 0 0-8 0m8 1a4 4 0 1 0 8 0 4 4 0 0 0-8 0m-3 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0m-9 0a4 4 0 1 0 8 0 4 4 0 0 0-8 0m4 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0M23 16q-3-8-7-9m7 9q3-11 13-5l-3 4-7-2',
]
function seal(id, stamped) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '-3 -3 54 54')
  svg.setAttribute('aria-hidden', 'true')
  const cut = document.createElementNS(svg.namespaceURI, 'path')
  cut.setAttribute('d', seals[id])
  cut.setAttribute('stroke-width', '1.8')
  svg.append(cut)
  if (stamped) {
    for (const r of [23, 26]) {
      const arc = document.createElementNS(svg.namespaceURI, 'circle')
      arc.setAttribute('r', String(r))
      arc.setAttribute('cx', '24')
      arc.setAttribute('cy', '24')
      arc.setAttribute('stroke-width', r === 23 ? '2' : '1')
      if (r === 26) arc.setAttribute('stroke-dasharray', '3 3')
      svg.append(arc)
    }
  }
  return svg
}
export function listing({ directory, p, pin, go, make }) {
  const area = document.getElementById('tastingLeaves')
  const notes = palate()
  const count = document.getElementById('tasteCount')
  const entries = directory.search(p)
  count.textContent =
    notes.count === recipes.length ? 'Complete' : notes.count + ' / ' + recipes.length + ' tasted'
  document.getElementById('tastingGuide').textContent = notes.permanent
    ? 'Ask at the counter for the item below each name.'
    : 'Session only. Try the item listed below each name.'
  area.replaceChildren()
  let selected = null
  // The earnable mark fills with red ink. The reverse of each cut
  // gives directions before tasting, and the original address after.
  for (const r of recipes) {
    const shop = notes.at[r.index]
    let original = shop !== null ? directory.lookup(shop) : null
    const nearest = entries.find(({ r: item }) => counters[item.shop] & (1 << r.index))?.r
    if (!nearest) continue
    const maker = original || nearest
    const row = make('div', null, 'tasteItem' + (original ? ' tasted' : ''))
    const label = make('button', null, 'tasteOffer')
    const card = make('div', null, 'tasteDetails')
    const title = make('span')
    title.append(
      make('strong', r.name),
      make('small', original ? r.note : guilds[r.trade] + ' · ' + r.hint),
    )
    label.append(seal(r.index, !!original), title, make('span', '+'))
    if (original) label.setAttribute('aria-label', r.name + ' tasted. ' + r.note)
    label.setAttribute('aria-expanded', 'false')
    label.onclick = () => {
      if (selected && selected !== label) selected.click()
      card.hidden = !card.hidden
      label.setAttribute('aria-expanded', String(!card.hidden))
      label.lastElementChild.textContent = card.hidden ? '+' : '−'
      selected = card.hidden ? null : label
      if (selected) card.scrollIntoView({ block: 'nearest' })
    }
    card.hidden = true
    const text = make('div')
    text.append(
      make('small', original ? 'First tasted at' : 'Nearest counter'),
      make('span', maker.name + ' · ' + maker.address),
    )
    const mark = make('button', 'Pin'),
      visit = make('button', 'Visit')
    mark.onclick = () => pin(waypoint(maker))
    visit.onclick = () => go(waypoint(maker))
    card.append(text, mark, visit)
    row.append(label, card)
    area.append(row)
  }
  area.scrollTop = 0
}
