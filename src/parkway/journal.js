// Record only the portion of a lane actually traversed, both on the
// ring and on its ramps. The habitat seam is a normal stretch of road.
// A teleport, camera trip, jumping to the next interchange or loading
// a saved seat cannot earn a crossing by flying through its triggers.
import { crossings, landmark } from './crossings.js'
import { playerOnRoad } from './drives.js'
import { wrap } from '../land.js'

const key = 'meridian.touring.2'
const grain = 50
const { floor, ceil, max, min, abs } = Math
const good = (v) => Number.isFinite(v) && v >= 0
const type = (p) =>
  p.mode === 'bike'
    ? 'Cycle'
    : p.mode === 'walk'
      ? 'Walk'
      : p.cruise?.passenger
        ? 'Coach'
        : p.cruise
          ? 'Cruise'
          : 'Drive'
const validType = new Set(['Cycle', 'Walk', 'Coach', 'Cruise', 'Drive'])
export const passed = (flags, n) => !!(flags[n >> 3] & (1 << (n & 7)))

function setFlag(flags, n) {
  const k = n >> 3,
    b = 1 << (n & 7)
  if (flags[k] & b) return false
  flags[k] |= b
  return true
}
const encode = (flags) => Array.from(flags, (x) => x.toString(16).padStart(2, '0')).join('')
function decode(flags, text) {
  if (typeof text !== 'string' || text.length !== flags.length * 2 || !/^[a-f0-9]+$/.test(text)) return
  for (let i = 0; i < flags.length; i++) flags[i] = parseInt(text.slice(2 * i, 2 * i + 2), 16)
}
const directions = (r, d) => (d > r.len * 0.5 ? d - r.len : d < -r.len * 0.5 ? d + r.len : d)

export function journal(net, report = () => {}, storage = () => localStorage) {
  const measure = net.lanes.map((r) => {
    const cells = max(1, Math.round(r.len / grain))
    return { cells, bytes: new Uint8Array(ceil(cells / 8)), step: r.len / cells, metres: 0 }
  })
  const archive = new Array(crossings.length).fill(null)
  const districts = new Uint8Array(net.interchanges.length)
  let moving,
    prev,
    marker,
    saveDue = 0
  let count = 0,
    entries = 0,
    through = 0,
    all = 0,
    track = 0,
    pending = false,
    persistent = true
  const total = net.lanes.reduce((length, r) => length + r.len, 0)
  try {
    const read = JSON.parse(storage().getItem(key))
    if (read?.version === 2) {
      for (let [i, leg] of measure.entries()) {
        decode(leg.bytes, read.flags?.[i])
        for (let k = 0; k < leg.cells; k++) if (passed(leg.bytes, k)) leg.metres += leg.step
        through += leg.metres
      }
      decode(districts, read.stops)
      for (let i of districts) if (i > 0) entries++
      if (good(read.all)) all = read.all
      if (good(read.track)) track = read.track
      for (let c of crossings) {
        let stamp = read.crossings?.[c.id]
        if (!stamp || !validType.has(stamp.mode) || ![1, -1].includes(stamp.side)) continue
        const { mode, side, visits, hour, sky, when, altitude } = stamp
        if (![visits, hour, sky, when, altitude].every(good) || !visits || hour >= 24 || sky > 5) continue
        archive[c.id] = { mode, side, visits, hour, sky, when, altitude }
        count++
      }
    }
  } catch {
    persistent = false
  }

  function save() {
    if (!pending) return
    try {
      storage().setItem(
        key,
        JSON.stringify({
          version: 2,
          flags: measure.map((v) => encode(v.bytes)),
          stops: encode(districts),
          crossings: archive,
          all,
          track,
        }),
      )
      persistent = true
    } catch {
      persistent = false
    }
    pending = false
    saveDue = 0
  }
  function label(p, info, side, site, settings) {
    const old = archive[site.id]
    if (!old) {
      count++
      archive[site.id] = {
        mode: type(p),
        side,
        visits: 1,
        hour: settings.hour,
        sky: settings.weather,
        when: Math.floor(all),
        altitude: Math.round(info.y),
      }
      report(
        site.name + '   ·   ' + count + ' of ' + archive.length + ' bridges   ·   7 for your print',
        site,
      )
    } else old.visits++
    pending = true
    save()
  }
  function recordSpan(q, from, to, p, settings) {
    const bridge = landmark(q.r, q.s, 34)
    if (!bridge) {
      marker = null
      return
    }
    const a = bridge.s - bridge.span * 0.5,
      b = bridge.s + bridge.span * 0.5
    if (from <= a && to > a) marker = { bridge, side: 1 }
    if (from >= b && to < b) marker = { bridge, side: -1 }
    if (!marker || marker.bridge !== bridge) return
    if (marker.side === 1 ? to >= b : to <= a) {
      label(p, q, marker.side, bridge, settings)
      marker = null
    } else if (marker.side === 1 ? to < a : to > b) marker = null
  }
  function travelled(r, a, b) {
    const leg = measure[r.id]
    const lo = Math.ceil(min(a, b) / leg.step - 0.5),
      hi = floor(max(a, b) / leg.step - 0.5)
    for (let i = lo; i <= hi; i++) {
      let k = i
      if (r.closed) k = (i + leg.cells) % leg.cells
      if (k >= 0 && k < leg.cells && setFlag(leg.bytes, k)) {
        through += leg.step
        leg.metres += leg.step
      }
    }
  }

  function district(p, q, prior) {
    const r = q.r
    if (r.link?.kind !== 'diamond') return
    const k = r.link.node.i
    const line = r.link.from ? r.len - 38 : 38
    if (q.s >= line && prior < line) {
      const bit = r.link.from ? 1 : 2
      if (!districts[k]) entries++
      if (!(districts[k] & bit)) {
        districts[k] |= bit
        pending = true
        save()
      }
      if (bit === 1 && p.highwayGoal === k && !p.cruise?.motorway) {
        p.highwayGoal = null
        report('Arriving at ' + r.link.node.name)
      }
    }
  }
  function reset() {
    prev = moving = marker = null
  }
  function advance(p, settings, dt) {
    if (!dt || dt > 0.51) {
      reset()
      return
    }
    const q = playerOnRoad(p)
    if (!q) {
      if (prev) reset()
      return
    }
    if (prev?.r === q.r) {
      const ds = q.r.closed ? directions(q.r, q.s - prev.s) : q.s - prev.s
      const d = Math.hypot(wrap(p.x - moving.x), p.z - moving.z, q.y - prev.y)
      if (d <= dt * 125 + 0.64 && abs(ds) <= d * 1.427 + 0.41) {
        if (abs(ds) > 0.00001) {
          all += d
          if (p.mode === 'drive' && !p.cruise) track += d
          pending = true
          travelled(q.r, prev.s, prev.s + ds)
          if (q.r.closed) recordSpan(q, prev.s, prev.s + ds, p, settings)
          else district(p, q, prev.s)
          if ((saveDue += dt) >= 23) save()
        }
      } else marker = null
    } else marker = null
    prev = q
    if (!moving) moving = {}
    moving.x = p.x
    moving.z = p.z
  }

  return {
    advance,
    reset,
    save,
    measure,
    archive,
    districts,
    total,
    get coverage() {
      return through
    },
    get entries() {
      return entries
    },
    get count() {
      return count
    },
    get distance() {
      return all
    },
    get manual() {
      return track
    },
    get durable() {
      return persistent
    },
  }
}
