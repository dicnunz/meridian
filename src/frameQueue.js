// On an overloaded GPU a second frame can already be a whole turn behind
// the player's hand before it even begins drawing. Check the *last* frame
// without waiting in JS. Use a single outstanding frame only while the
// queue is slow. Leave fast machines free to pipeline normally.
//
// This is a queue limit, independent of resolution. It never reads back
// pixels and never sleeps, e.g. a key release or a menu can still run.
export function frameQueue(gl, software = false, forced = false) {
  let limited = software || forced
  let debt = 0,
    recover = 0,
    cool = 0
  let ticket = null,
    issued = 0,
    firstPoll = -1
  function abandon() {
    ticket = null
    limited = false
    recover = debt = 0
    cool = 300
  }
  gl.canvas?.addEventListener('webglcontextlost', abandon)
  function ready(t) {
    if (!ticket) return true
    if (gl.isContextLost()) {
      abandon()
      return true
    }
    const result = gl.clientWaitSync(ticket, 0, 0)
    const age = t - issued
    // A first draw in a new district can spend seconds inside driver
    // compilation even before the fence is created. Start the guard
    // at its first actual poll, after returning to the browser.
    if (result === gl.TIMEOUT_EXPIRED) {
      if (firstPoll < 0) firstPoll = t
      if (t >= firstPoll && t - firstPoll < 5500) return false
    }
    gl.deleteSync(ticket)
    ticket = null
    if (result === gl.WAIT_FAILED || result === gl.TIMEOUT_EXPIRED) {
      abandon()
      return true
    }
    // Not all browsers publish the fence on the next tick. Let a fast
    // renderer recover from either one or two refresh periods per frame.
    recover = age < 43 ? recover + 1 : 0
    if (recover >= 5 && !forced) {
      limited = false
      debt = recover = 0
      cool = 24
    }
    return true
  }
  function sent(t, dt, active) {
    if (cool > 0) {
      cool--
      return
    }
    if (!limited) {
      debt = active && dt > 0.052 ? Math.min(4, debt + 1) : Math.max(0, debt - 2)
      if (debt < 3) return
      limited = true
    }
    if (ticket || gl.isContextLost()) return
    issued = t
    firstPoll = -1
    ticket = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!ticket) abandon()
    // The end of the rAF callback submits all WebGL work, including
    // this fence. No explicit blocking flush or finish.
  }
  return { ready, sent }
}
