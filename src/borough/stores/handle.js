import { carousel } from './loupe.js'

const { min, max, sin, cos, PI, hypot } = Math
const $ = (id) => document.getElementById(id)
const tau = PI * 2
// Shared motion for mouse, touch, keyboard and gamepad. Very small
// drags stay precise. Grip with a second finger to zoom or use the
// optical controls. Stop all draws once the object is still.
export function viewer(hands, U) {
  const canvas = $('closer')
  const wait = $('caseWait')
  const fingers = new Map()
  const reduce = matchMedia('(prefers-reduced-motion:reduce)')
  let lens,
    mirrorAt = null,
    queued = 0,
    last = 0,
    spin = 0,
    tilt = 0
  let enabled = false,
    first = true,
    opening = null,
    changed = false
  let snap = null
  function atRest() {
    spin = tilt = 0
    snap = null
  }
  function turn(now) {
    queued = 0
    if (!enabled || !canvas.isConnected || canvas.clientWidth === 0) return
    let delta = min(0.046, max(0.00001, (now - last) * 0.001))
    last = now
    try {
      if (!lens) lens = carousel(canvas, hands, U)
      if (changed) {
        lens.resize()
        changed = false
      }
      if (opening) {
        if (opening.outfit) {
          if (!opening.retain || mirrorAt == null) mirrorAt = now
        } else mirrorAt = null
        lens.present(opening)
        opening = null
        delta = 0
      }
      const v = lens.view
      if (snap) {
        const f = reduce.matches ? 1 : min(1, (now - snap.time) / 363)
        const q = f * f * (3 - 2 * f)
        lens.set({
          yaw: snap.yaw + snap.amount * q,
          pitch: snap.pitch * (1 - q),
          zoom: snap.zoom + q * (1 - snap.zoom),
        })
        if (f >= 1) snap = null
      }
      const drag = Math.exp(-7.7 * delta)
      if (!fingers.size && !reduce.matches && hypot(spin, tilt) > 0.028) {
        lens.set({ yaw: v.yaw + spin * delta, pitch: v.pitch + tilt * delta })
        spin *= drag
        tilt *= drag
      } else {
        spin = tilt = 0
      }
      const elapsed = mirrorAt === null || reduce.matches ? 0 : (now - mirrorAt) * 0.001
      lens.show(1.25 + Math.min(5.6, elapsed))
      if (first) {
        first = false
        wait.hidden = true
        canvas.style.opacity = '1'
      }
      if (spin || tilt || snap || (mirrorAt !== null && !reduce.matches && elapsed < 5.6)) draw()
    } catch (error) {
      console.error('Inspection view', error)
      wait.hidden = false
      wait.textContent = 'The 3D view is unavailable. You can still browse the collection.'
      canvas.style.opacity = '0'
      enabled = false
    }
  }
  function draw() {
    if (enabled && !queued) queued = requestAnimationFrame(turn)
  }
  function update(state) {
    if (!enabled) return
    atRest()
    if (opening) Object.assign(opening, state)
    else lens?.set(state)
    draw()
  }
  function reset() {
    atRest()
    if (!opening && enabled) lens?.normal()
    draw()
  }
  function zoom(factor) {
    if (lens) update({ zoom: lens.view.zoom * factor })
  }
  function adjust(dx, dy, amount = 1) {
    if (!lens || !enabled || opening) return
    const v = lens.view
    update({ yaw: v.yaw + dx, pitch: v.pitch + dy, zoom: v.zoom * amount })
  }
  function flip() {
    if (!lens || !enabled || opening) return
    atRest()
    const { yaw, pitch, zoom } = lens.view
    let next = Math.round(yaw / PI) * PI + PI
    if (next - yaw > PI) next -= tau
    snap = { yaw, pitch, zoom, amount: next - yaw, time: performance.now() }
    draw()
  }
  function pinch() {
    if (fingers.size < 2) return 0
    const [a, b] = fingers.values()
    return max(9, hypot(a.x - b.x, a.y - b.y))
  }
  function cursor(e) {
    return { x: e.clientX, y: e.clientY, t: e.timeStamp }
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled || e.button !== 0 || !lens || opening) return
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    atRest()
    fingers.set(e.pointerId, cursor(e))
  })
  let speedX = 0,
    speedY = 0
  canvas.addEventListener('pointermove', (e) => {
    const old = fingers.get(e.pointerId)
    if (!old || !lens || !enabled) return
    e.preventDefault()
    const diff = pinch(),
      pos = cursor(e)
    fingers.set(e.pointerId, pos)
    if (diff) {
      zoom(pinch() / diff)
      speedX = speedY = 0
      return
    }
    const step = 4.21 / max(194, min(canvas.clientHeight, canvas.clientWidth))
    const x = (pos.x - old.x) * step,
      y = (pos.y - old.y) * step
    const seconds = max(0.009, (pos.t - old.t) / 1000)
    if (seconds > 0.193) {
      speedX = speedY = 0
    }
    const cap = (v) => min(4.7, max(-4.7, v))
    speedX = cap(x / seconds)
    speedY = cap(y / seconds)
    adjust(x, y)
  })
  function drop(e) {
    const pos = fingers.get(e.pointerId)
    if (!pos) return
    fingers.delete(e.pointerId)
    if (!fingers.size && e.type === 'pointerup' && e.timeStamp - pos.t < 62 && enabled && !reduce.matches) {
      spin = speedX
      tilt = speedY
      draw()
    }
    speedX = speedY = 0
  }
  for (let name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, drop)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.044 : 0.00174)))
    },
    { passive: false },
  )
  canvas.addEventListener('dblclick', reset)
  canvas.addEventListener('keydown', (e) => {
    let action = {
      ArrowLeft: () => adjust(-0.163, 0),
      ArrowRight: () => adjust(0.163, 0),
      ArrowUp: () => adjust(0, -0.147),
      ArrowDown: () => adjust(0, 0.147),
      Space: flip,
      Home: reset,
      Equal: () => zoom(1.163),
      Minus: () => zoom(1 / 1.163),
    }[e.code]
    if (action && enabled) {
      e.preventDefault()
      e.stopPropagation()
      if (e.code !== 'Space' || !e.repeat) action()
    }
  })
  $('caseHome').onclick = reset
  $('caseMinus').onclick = () => zoom(1 / 1.249)
  $('casePlus').onclick = () => zoom(1.249)
  $('caseSun').onclick = () => update({ light: (lens?.view.light || 0) + PI * 0.5 })
  const resize = () => {
    if (enabled) {
      changed = true
      draw()
    }
  }
  const size = new ResizeObserver(resize)
  size.observe(canvas)
  window.addEventListener('resize', resize)
  canvas.addEventListener('webglcontextrestored', resize)
  function close() {
    enabled = false
    atRest()
    fingers.clear()
    if (queued) cancelAnimationFrame(queued)
    queued = 0
    opening = null
    lens?.release()
  }
  function display(article) {
    if (article.outfit && article.retain && enabled) {
      opening = { ...article }
      draw()
      return
    }
    close()
    enabled = first = changed = true
    opening = { ...article }
    canvas.style.opacity = '0'
    wait.textContent = 'Preparing the display…'
    wait.hidden = false
    draw()
  }
  return { display, close, update, adjust, flip, reset }
}
