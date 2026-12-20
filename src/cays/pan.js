import { controls } from '../controls.js'
// A small focal wheel remains usable independently of the gamepad
// and WASD. Two fingers can pan the view as well as change the lens.
export function handLens(root, c) {
  const points = new Map()
  function metric() {
    const [a, b] = points.values()
    return b
      ? { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, s: Math.max(8, Math.hypot(b.x - a.x, b.y - a.y)) }
      : a
  }
  function clear() {
    points.clear()
    root.classList.remove('holding')
  }
  function cancel(e) {
    points.delete(e.pointerId)
    if (!points.size) clear()
  }
  root.onpointerup = root.onpointercancel = root.onlostpointercapture = cancel
  root.onpointerdown = (e) => {
    if (
      c.table ||
      e.button !== 0 ||
      points.size >= 2 ||
      e.target.closest('button,[data-stick],[role="dialog"]')
    )
      return
    e.preventDefault()
    root.setPointerCapture(e.pointerId)
    points.set(e.pointerId, { x: e.clientX, y: e.clientY, s: 0 })
    root.classList.add('holding')
  }
  root.onpointermove = (e) => {
    if (c.table || !points.has(e.pointerId)) return
    const before = metric()
    points.set(e.pointerId, { x: e.clientX, y: e.clientY, s: 0 })
    const after = metric()
    if (before.s) c.focus(Math.log(after.s / before.s))
    const k = controls.look * (e.pointerType === 'touch' ? 0.00517 : 0.00319) * 0.01
    c.look((after.x - before.x) * k, (after.y - before.y) * k * (controls.inverted ? 1 : -1))
  }
  root.onwheel = (e) => {
    if (c.table || e.target.closest?.('[role="dialog"]')) return
    e.preventDefault()
    c.focus(-0.001584 * e.deltaY * (e.deltaMode ? 16 : 1))
  }
  function step(dt, input, u = 0, v = 0) {
    if (c.table) return
    const x = input.right[0] + u,
      y = input.right[1] + v
    if (x || y) c.look(x * dt * 1.651, (controls.inverted ? y : -y) * dt * 1.319)
    const z =
      input.triggers[1] -
      input.triggers[0] +
      input.down('Equal', 'NumpadAdd') -
      input.down('Minus', 'NumpadSubtract')
    if (z) c.focus(z * dt * 1.551)
  }
  function stop() {
    clear()
    root.onwheel = root.onlostpointercapture = null
  }
  return { stop, clear, step }
}
