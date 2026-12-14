import { takeMail, pavementGuide } from '../borough/letterRoute.js'
import { bell } from './survey.js'
import { atCounter, counters } from './market/address.js'
import { inMarket } from './market/visit.js'
import { waypoint } from './routing.js'

// Each stop refers to a real collection point. The first round crosses
// the stalls, the second uses both floors and the rail platform.
export const rounds = [
  {
    id: 'print',
    name: 'Morning edition',
    stops: [
      {
        spot: [-6.512, 0, 7.792],
        name: 'Orchard · Bay 12',
        label: 'Fruit labels',
        reply: 'Nell saves a tangerine for the driver.',
      },
      {
        spot: [-5.621, 0, -20.914],
        name: 'Mariner Books',
        label: 'New reviews',
        reply: 'Mara has been waiting for the book reviews.',
      },
      {
        spot: [19.017, 0, 22.517],
        name: 'Luna & Co.',
        label: 'Recipe proof',
        reply: 'The baker signs your delivery card.',
      },
    ],
  },
  {
    id: 'night',
    name: 'Evening mail',
    stops: [
      {
        spot: [-17.961, 0, 2.132],
        name: 'Platform 1',
        label: 'Tickets',
        reply: 'The stack of new tickets goes in the brass punch.',
      },
      {
        spot: [-6.886, 0, -2.607],
        name: 'The pianist',
        label: 'Handwritten score',
        reply: 'A pencilled score, just in time for the evening car.',
      },
      {
        spot: [19.326, 6.24, -0.019],
        name: 'Upper gallery',
        label: 'Evening mail',
        reply: 'The last letter crosses the ridge.',
      },
    ],
  },
]
export const key = 'meridian.courier.1'
export function record(p) {
  if (p.deliveryLog) return p.deliveryLog
  let data
  try {
    data = JSON.parse(localStorage.getItem(key))
  } catch {}
  const valid =
    data && Number.isSafeInteger(data.runs) && data.runs >= 0 && data.best && typeof data.best === 'object'
  return (p.deliveryLog = valid ? data : { runs: 0, best: {} })
}
export function atDesk(p) {
  if (!inMarket(p) || Math.abs(p.y - bell.top - 1.72) > 1.083) return false
  const v = atCounter(p, counters.daily)
  return Math.abs(v.x - 0.489) < 1.75 && v.z < -1.656 && v.z > -3.524
}
export function assignment(p) {
  if (!p.courier) return
  return p.courier.satchel || rounds[p.courier.route]
}
export function packageStop(p) {
  return assignment(p)?.stops[p.courier.leg]
}
export function onRun(p) {
  return (
    !!p.courier &&
    Math.abs(p.x - bell.x) < 2300 &&
    Math.abs(p.z - bell.z) < 2000 &&
    p.y < 432 &&
    !p.derby &&
    !p.match &&
    !p.pod &&
    !p.plane &&
    !p.balloon
  )
}
export function post(p, mode = 'begin') {
  if (mode === 'cancel') {
    const street = !!p.courier?.satchel
    p.courier = null
    p.delivery = null
    return street ? 'Letters returned to collection' : 'Parcels returned to the desk'
  }
  if (!p.courier) {
    const route = record(p).runs % rounds.length
    p.courier = { route, leg: 0, start: p.now, at: p.now, ordinary: true }
    const list = rounds[route]
    return list.name + ' · First stop at ' + list.stops[0].name
  }
  const job = p.courier,
    list = assignment(p),
    item = packageStop(p)
  job.at = p.now
  job.leg++
  if (job.leg === list.stops.length) {
    const log = record(p)
    const elapsed = Math.round((p.now - job.start) * 10) / 10
    const faster = job.ordinary && elapsed > 5 && (!(log.best[list.id] > 0) || log.best[list.id] > elapsed)
    if (faster) log.best[list.id] = elapsed
    log.runs++
    try {
      localStorage.setItem(key, JSON.stringify(log))
    } catch {}
    p.delivery = { ...job, finished: true }
    p.courier = null
    return (
      list.name +
      ' delivered · ' +
      log.runs +
      (log.runs === 1 ? ' stamp' : ' stamps') +
      (faster ? ' · Best ' + elapsed + ' s' : '')
    )
  }
  return item.reply + ' Next stop · ' + packageStop(p).name
}
export function dispatch(p) {
  if (!inMarket(p)) return
  const item = packageStop(p)
  if (!item) {
    if (atDesk(p)) return { label: 'Take a round', use: () => post(p) }
    return takeMail(p, record(p).runs)
  }
  const [x, h, z] = item.spot
  const d = Math.hypot(p.x - bell.x - x, p.z - bell.z - z)
  if (d < (item.range ?? 1.738) && Math.abs(p.y - bell.top - h - 1.72) < 1.078)
    return {
      label: p.courier.satchel ? 'Post ' + item.label.toLowerCase() : 'Deliver parcel',
      use: () => post(p, 'hand'),
    }
}
export function deliveryGuide(p) {
  if (!onRun(p)) return
  const job = p.courier,
    item = packageStop(p)
  if (!item) return
  if (
    (job.last != null && Math.hypot(p.x - job.x, p.z - job.z) > 3.6 + Math.max(0, p.now - job.last) * 75) ||
    (p.mode !== 'walk' && p.mode !== 'bike' && p.mode !== 'drive' && !p.streetcar)
  )
    job.ordinary = false
  job.x = p.x
  job.z = p.z
  job.last = p.now
  const q =
    (job.satchel && (p.mode === 'walk' || p.mode === 'bike') && pavementGuide(p, item)) ||
    waypoint(p, item.spot, item)
  if (job.satchel) q.sender = job.satchel.name
  q.name = item.name
  q.pieces = assignment(p).stops.length
  q.count = job.leg
  return q
}
