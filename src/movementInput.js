// Integrate changes that occurred while a frame was being drawn. If a
// 170 ms frame ends with an 18 ms steering tap, the rack should not turn
// for the entire frame. Preserve at least one short step for each tap.
// The hands (keys and stick) always show the latest state to the UI.
const motion = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'Space',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ControlLeft',
  'ControlRight',
  'ShiftLeft',
  'ShiftRight',
])
const length = 96
const limit = (x, n) => Math.max(0, Math.min(n, x))
export function movementInput(keys, stick) {
  const pending = new Map()
  const held = new Set()
  let count = 0
  let epoch = 0
  function clear() {
    pending.clear()
    held.clear()
    count = 0
    epoch++
  }
  function record(key, at, before, value) {
    if (count >= length || !Number.isFinite(at)) {
      // A controller change or an extremely long interruption can produce
      // a burst of events. Stay bounded and retain only the recent ones.
      pending.clear()
      count = 0
      if (!Number.isFinite(at)) return
    }
    let chain = pending.get(key)
    if (!chain) {
      chain = { key, before, edges: [], next: 0 }
      pending.set(key, chain)
    }
    chain.edges.push({ at, value, step: 0 })
    count++
  }
  function press(code, at) {
    if (!motion.has(code) || held.has(code)) return
    held.add(code)
    record(code, at, false, true)
  }
  function lift(code, at) {
    if (held.delete(code) && keys.has(code)) record(code, at, true, false)
    keys.delete(code)
  }
  function point(x, y, at) {
    if (stick.x === x && stick.y === y) return
    record(null, at, { x: stick.x, y: stick.y }, { x, y })
    stick.x = x
    stick.y = y
  }
  function apply(code, value) {
    if (code === null) {
      stick.x = value.x
      stick.y = value.y
    } else if (value) keys.add(code)
    else keys.delete(code)
  }
  function prepare(chain, end, seconds, n) {
    const { key, edges } = chain
    const target = edges[edges.length - 1].value
    const axis = key === null
    // A mode switch can deliberately release the controls before
    // the next simulation step. Never put the old grip back.
    chain.skip = axis ? target.x !== stick.x || target.y !== stick.y : keys.has(key) !== target
    if (chain.skip) return
    apply(key, chain.before)
    let earliest = 0,
      release = 0
    for (const edge of edges) {
      const on = axis ? edge.value.x !== 0 || edge.value.y !== 0 : edge.value
      // On displays that can show every change, keep the original direct
      // response. Only divide the frame when there are enough substeps.
      const step = n <= 2 ? 0 : Math.round(n * (1 - (end - edge.at) / (1000 * seconds)))
      edge.step = limit(Math.max(step, earliest, on ? 0 : release), on ? n - 1 : n)
      // A light tap can start and finish before the next frame.
      if (on && (!axis || !release)) release = edge.step + (n > 2 ? 2 : 1)
      if (!on) release = 0
      earliest = edge.step
    }
  }
  function advance(end, seconds, move) {
    const frames = Math.ceil(seconds / 0.015)
    if (frames <= 0) return
    if (!count) {
      const dt = seconds / frames
      for (let i = 0; i < frames; i++) move(dt)
      return
    }
    // A late edge can split a control step in quarters. Only split at
    // the transition, so a held control keeps the normal physics cost.
    const quarter = frames > 2 ? 4 : 1
    const n = frames * quarter
    const dt = seconds / n
    const start = epoch
    for (const chain of pending.values()) prepare(chain, end, seconds, n)
    try {
      for (let i = 0; i < n;) {
        let stop = Math.min(n, i + quarter)
        for (const chain of pending.values()) {
          if (chain.skip) continue
          const { key, edges } = chain
          while (chain.next < edges.length && edges[chain.next].step <= i)
            apply(key, edges[chain.next++].value)
          if (chain.next < edges.length) stop = Math.min(stop, edges[chain.next].step)
        }
        move(dt * (stop - i))
        i = stop
      }
    } finally {
      if (epoch === start) {
        for (const { key, edges, skip } of pending.values())
          if (!skip) apply(key, edges[edges.length - 1].value)
        pending.clear()
        count = 0
      }
    }
  }
  return { clear, press, lift, point, advance }
}
