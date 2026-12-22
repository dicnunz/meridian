import {permits} from './lanes/permits.js'
import {lanePacket} from './lanes/table.js'
import { ribbonPacket } from './ribbon/table.js'
import { roadPacket } from './roads/table.js'
import { receive } from './preparation.js'
import { unloadCargo } from './cargo.js'
export const workshopStats = {
  running: false,
  pending: 0,
  completed: 0,
  installed: 0,
  discarded: 0,
  transferred: 0,
  buildMs: 0,
  failure: null,
  supplies: [],
}
export function districtQueue(pixels, refresh) {
  const stat = workshopStats
  let worker,
    started = false,
    inFlight = null,
    link
  let wanted = new Map()
  const ready = new Map()
  function release() {
    if (link) URL.revokeObjectURL(link)
    link = null
  }
  function close(reason) {
    release()
    worker?.terminate()
    stat.failure = reason
    stat.running = false
    worker = null
    ready.clear()
    wanted.clear()
    stat.pending = 0
    refresh()
  }
  function send() {
    if (!worker || !started || inFlight !== null) return
    for (const [id, job] of wanted) {
      if (ready.has(id)) continue
      inFlight = id
      worker.postMessage(job)
      return
    }
  }
  if (
    typeof Worker === 'function' &&
    typeof WORKSHOP_SOURCE === 'string' &&
    !new URLSearchParams(location.search).has('foreground')
  ) {
    try {
      link = URL.createObjectURL(new Blob([WORKSHOP_SOURCE], { type: 'text/javascript' }))
      worker = new Worker(link, { name: 'Meridian districts' })
      worker.onerror = (event) => {
        event.preventDefault()
        close(event.message || 'Worker unavailable')
      }
      worker.onmessage = ({ data }) => {
        if (data.ready) {
          release()
          stat.running = true
          started = true
          send()
          return
        }
        if (data.supply) {
          if (data.supply === 'error') stat.preheatError = data.payload
          else {
            receive(data.supply, data.payload)
            stat.supplies.push(data.supply)
          }
          return
        }
        if (data.error || data.id !== inFlight) {
          close(data.error || 'Wrong district payload')
          return
        }
        stat.completed++
        stat.transferred += data.bytes
        stat.buildMs += data.elapsed
        if (wanted.has(data.id)) {
          ready.set(data.id, data.shipment)
          refresh()
        } else stat.discarded++
        inFlight = null
        send()
      }
      // Keep the renderable height texture in this context.
      worker.postMessage({
        field: pixels,
        roads: roadPacket,
        ribbon: ribbonPacket,
        lanes:lanePacket,
        licenses:permits,
        supplies: (navigator.deviceMemory || 8) > 2 ? furnitureData : null,
      })
    } catch (error) {
      close(String(error))
    }
  }
  return {
    active: () => !!worker,
    take(id) {
      if (!ready.has(id)) return null
      const data = ready.get(id)
      ready.delete(id)
      stat.installed++
      return unloadCargo(data)
    },
    replace(jobs) {
      wanted = new Map(jobs.sort((a, b) => a.priority - b.priority).map((job) => [job.id, job]))
      for (const id of ready.keys())
        if (!wanted.has(id)) {
          ready.delete(id)
          stat.discarded++
        }
      stat.pending = wanted.size
      send()
    },
  }
}
