// A very fast swipe can leave an inertial scroll cancellation pending in
// a mobile browser. Its next button tap still has a complete touch pair
// but no compatibility click. Accept one clean, stationary tap directly.
// Leave actual scrolling, context menus and multitouch to the browser.
function panoramaButtons(root) {
  let tap = null
  root.addEventListener(
    'touchstart',
    (e) => {
      const button = e.target.closest?.('button')
      const first = e.changedTouches[0]
      tap =
        first && button && !button.disabled && e.touches.length === 1
          ? { button, id: first.identifier, x: first.clientX, y: first.clientY }
          : null
    },
    { passive: true },
  )
  root.addEventListener(
    'touchmove',
    (e) => {
      if (!tap) return
      const t = e.touches[0]
      if (
        e.touches.length !== 1 ||
        t.identifier !== tap.id ||
        Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 10
      )
        tap = null
    },
    { passive: true },
  )
  root.addEventListener(
    'touchcancel',
    () => {
      tap = null
    },
    { passive: true },
  )
  root.addEventListener('contextmenu', () => {
    tap = null
  })
  root.addEventListener(
    'touchend',
    (e) => {
      const start = tap
      tap = null
      if (!start || e.touches.length || !e.cancelable || e.defaultPrevented) return
      const t = e.changedTouches[0]
      if (!t || t.identifier !== start.id || Math.hypot(t.clientX - start.x, t.clientY - start.y) > 10)
        return
      if (!start.button.contains(document.elementFromPoint(t.clientX, t.clientY))) return
      e.preventDefault()
      start.button.click()
    },
    { passive: false },
  )
}
export { panoramaButtons }
