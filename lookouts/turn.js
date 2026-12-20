// A shared, CPU-only viewer for the studio proof and its single-file print.
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))
const rad = Math.PI / 180
export function turn(box, host, initial, report = () => {}) {
  const { layer } = box,
    margin = initial.margin
  host.replaceChildren(layer)
  const hook = new AbortController()
  const bind = (on, name, cb) => on.addEventListener(name, cb, { signal: hook.signal, passive: false })
  const touches = new Map()
  let yaw = initial.yaw,
    pitch = initial.pitch,
    angle = initial.angle,
    render = 0,
    refine = 0,
    spinning = false,
    last = 0,
    fading = false
  function pose() {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight)
    // Prevent a portrait crop from turning into an extreme fisheye.
    const f = Math.max(w, h * 0.948) / (2 * Math.tan(angle * rad * 0.5))
    return [w, h, f, yaw, pitch, margin]
  }
  function tick(t) {
    render = 0
    if (spinning) {
      if (last) yaw += Math.min(96, t - last) * 0.000101
      last = t
    }
    box.project(...pose(), fading || spinning)
    const direction = ((Math.round(yaw / rad) % 360) + 360) % 360
    report({ heading: String(direction).padStart(3, '0') + '°', spinning, pitch, angle, yaw })
    if (spinning) render = requestAnimationFrame(tick)
  }
  function move(moving = true) {
    clearTimeout(refine)
    pitch = clamp(pitch, -Math.PI / 2, Math.PI / 2)
    angle = clamp(angle, 27, 106)
    fading = moving
    if (moving) refine = setTimeout(() => move(false), 123)
    if (!render) render = requestAnimationFrame(tick)
  }
  function stop() {
    spinning = false
    last = 0
  }
  function spin() {
    if (spinning) stop()
    else spinning = true
    move(false)
  }
  function home() {
    stop()
    yaw = initial.yaw
    pitch = initial.pitch
    angle = initial.angle
    move(false)
  }
  function zoom(k) {
    stop()
    angle = (2 * Math.atan(Math.tan(angle * 0.5 * rad) * k)) / rad
    move()
  }
  const distance = () => {
    const [a, b] = touches.values()
    return Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))
  }
  bind(host, 'pointerdown', (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    stop()
    host.focus({ preventScroll: true })
    host.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    move()
  })
  bind(host, 'pointermove', (e) => {
    const a = touches.get(e.pointerId)
    if (!a) return
    const old = touches.size === 2 ? distance() : 0
    const dx = e.clientX - a.x,
      dy = e.clientY - a.y
    a.x = e.clientX
    a.y = e.clientY
    if (old) zoom(old / distance())
    else if (touches.size === 1) {
      const f = pose()[2]
      yaw -= Math.atan(dx / f)
      pitch += Math.atan(dy / f)
      move()
    }
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    bind(host, name, (e) => {
      if (touches.delete(e.pointerId)) move(false)
    })
  bind(host, 'wheel', (e) => {
    if (e.ctrlKey || e.metaKey) return
    e.preventDefault()
    zoom(Math.exp(clamp(e.deltaY * (e.deltaMode === 1 ? 18 : 1), -280, 280) * 0.0012))
  })
  bind(host, 'dblclick', home)
  bind(host, 'keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const step = angle * (e.shiftKey ? 0.18 : 0.052) * rad
    if (e.code.startsWith('Arrow')) {
      stop()
      yaw += e.code === 'ArrowRight' ? step : e.code === 'ArrowLeft' ? -step : 0
      pitch += e.code === 'ArrowUp' ? step : e.code === 'ArrowDown' ? -step : 0
      move()
    } else if (e.code === 'Space') {
      if (!e.repeat) spin()
    } else if (e.code === 'Home' || e.code === 'KeyR') home()
    else if (e.key === '+' || e.key === '=') zoom(0.86)
    else if (e.key === '-') zoom(1 / 0.86)
    else return
    e.preventDefault()
    e.stopPropagation()
  })
  const observer = new ResizeObserver(() => move())
  observer.observe(host)
  move(false)
  return {
    home,
    spin,
    zoom,
    pose,
    print: () => box.project(...pose(), false, true),
    close() {
      hook.abort()
      observer.disconnect()
      clearTimeout(refine)
      cancelAnimationFrame(render)
      touches.clear()
      layer.remove()
      layer.width = layer.height = 1
    },
  }
}
