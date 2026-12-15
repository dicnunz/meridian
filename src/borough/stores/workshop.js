import { fabricate } from './fabricate.js'
// Two hot addresses and at most one queued address. Turning around at
// the door should not make the same joinery twice. If blob workers are
// unavailable, use the same geometry directly in the main VM.
export function storesWorkshop(service = 'store', run = fabricate) {
  let worker,
    disabled =
      typeof Worker !== 'function' ||
      typeof WORKSHOP_SOURCE !== 'string' ||
      (typeof location !== 'undefined' && new URLSearchParams(location.search).has('foreground'))
  let busy = null,
    waiting = null,
    serial = 0
  function fallback() {
    disabled = true
    worker?.terminate()
    worker = null
    if (busy) direct(busy)
  }
  function install() {
    if (worker || disabled) return
    let url
    try {
      url = URL.createObjectURL(new Blob([WORKSHOP_SOURCE], { type: 'text/javascript' }))
      worker = new Worker(url, { name: 'Meridian shopfitter' })
      worker.onmessage = ({ data }) => {
        if (!busy || data.id !== busy.id) return
        if (!data.packet) {
          fallback()
          return
        }
        finish(data.packet)
      }
      worker.onerror = (e) => {
        e.preventDefault()
        fallback()
      }
    } catch {
      disabled = true
    } finally {
      if (url) URL.revokeObjectURL(url)
    }
  }
  function finish(packet, error) {
    const done = busy
    busy = null
    if (error) done.reject(error)
    else done.resolve(packet)
    if (waiting) {
      let job = waiting
      waiting = null
      start(job)
    }
  }
  function direct(job) {
    setTimeout(() => {
      if (job !== busy) return
      try {
        finish(run(job.room).packet)
      } catch (error) {
        finish(null, error)
      }
    }, 0)
  }
  function start(job) {
    busy = job
    install()
    if (worker) {
      try {
        worker.postMessage({ landmark: service, manifest: job.room, id: job.id })
      } catch {
        fallback()
      }
    } else direct(job)
  }
  function order(room) {
    if (busy?.room.id === room.id) {
      if (waiting) {
        waiting.resolve(null)
        waiting = null
      }
      return busy.future
    }
    if (waiting?.room.id === room.id) return waiting.future
    const job = { id: ++serial, room }
    job.future = new Promise((resolve, reject) => {
      job.resolve = resolve
      job.reject = reject
    })
    if (!busy) start(job)
    else {
      waiting?.resolve(null)
      waiting = job
    }
    return job.future
  }
  return {
    order,
    install,
    dispose() {
      worker?.terminate()
      worker = null
    },
    get threaded() {
      return !disabled
    },
  }
}
