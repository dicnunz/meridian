// Outdoor games borrow the camera and controls while the rest of
// the city keeps running. A trip can return a new landing on exit.
import { bell, pin } from '../../bell/survey.js'
const { max, abs, hypot } = Math
const stations = []
const $ = (id) => document.getElementById(id)
export function playStation(s, x, z, label, kind, name, launch, a = 0, options = {}) {
  const [u, v] = s.world(x, z)
  const at = pin(name, kind, u, v, -s.a - a, -0.087)
  const spot = {
    s,
    x: u + bell.x,
    y: s.y + s.surface(x, z) + 1.71,
    z: v + bell.z,
    label,
    kind,
    name,
    launch,
    at,
    ...options,
  }
  stations.push(spot)
  return spot
}
export const stationList = () => stations
export function nearestGame(p) {
  if (
    p.mode !== 'walk' ||
    p.match ||
    p.derby ||
    p.deck ||
    p.climb ||
    p.streetcar ||
    p.wet ||
    p.scope ||
    p.tasting ||
    p.cafeSeat ||
    p.tram ||
    p.pod ||
    p.lift ||
    p.spill ||
    p.yard ||
    p.chimes ||
    p.pastime
  )
    return
  let choice,
    distance = Infinity
  for (let s of stations) {
    if (abs(s.y - p.y) > 1.61 || abs(s.x - p.x) > 7 || abs(s.z - p.z) > 7) continue
    const r = hypot(s.x - p.x, s.z - p.z)
    if (r < (s.range ?? 2.183) && r < distance && (!s.available || s.available(p))) {
      choice = s
      distance = r
    }
  }
  return choice && { label: choice.label, pastime: choice, sound: true }
}
// The two lower controls on the remote are analogue, with keyboard,
// controller and on-screen input. A pressed button belongs to its
// pointer even when a second finger is moving the joystick.
export function controls(panel) {
  const keys = new Set(),
    buffers = new Set()
  const input = {
    touch: [0, 0],
    pad: [0, 0],
    right: [0, 0],
    held: false,
    triggers: [0, 0],
    center: 0,
    heldButton: false,
    active: false,
    down: (...names) => names.some((k) => keys.has(k) || buffers.has(k)),
    pressed: (...names) => names.some((k) => buffers.has(k)),
    key: (k) => {
      keys.add(k)
      buffers.add(k)
    },
    up: (k) => keys.delete(k),
    clear() {
      keys.clear()
      buffers.clear()
      input.pad = [0, 0]
      input.touch = [0, 0]
      input.right = [0, 0]
      input.triggers = [0, 0]
      input.held = input.heldButton = false
      input.handle = null
      input.active = false
    },
    axis() {
      const a =
        input.touch[0] + input.pad[0] + input.down('KeyD', 'ArrowRight') - input.down('KeyA', 'ArrowLeft')
      const b =
        input.touch[1] + input.pad[1] + input.down('KeyS', 'ArrowDown') - input.down('KeyW', 'ArrowUp')
      const dist = max(1, hypot(a, b))
      return [a / dist, b / dist]
    },
    action: () => input.held || input.heldButton || input.down('Space', 'Enter'),
    flush() {
      buffers.clear()
    },
    stick(base, nub) {
      const push = (e) => {
        if (input.handle !== e.pointerId) return
        const b = base.getBoundingClientRect()
        const dx = e.clientX - b.left - 0.5 * b.width,
          dy = e.clientY - b.top - 0.5 * b.height
        const cap = max(1, hypot(dx, dy), 0.304 * b.width)
        input.touch = [dx / cap, dy / cap]
      }
      base.onpointerdown = (e) => {
        if (input.handle != null || e.button !== 0) return
        e.preventDefault()
        base.setPointerCapture(e.pointerId)
        input.handle = e.pointerId
        push(e)
      }
      base.onpointermove = push
      base.onpointerup =
        base.onpointercancel =
        base.onlostpointercapture =
          (e) => {
            if (input.handle !== e.pointerId) return
            input.touch = [0, 0]
            input.handle = null
          }
      return () => {
        const [x, y] = input.axis()
        nub.style.transform = 'translate(' + x * 65 + '%,' + y * 65 + '%)'
        base.classList.toggle('powered', !!(x || y))
      }
    },
    switch(btn, fn = () => {}) {
      let target
      btn.onpointerdown = (e) => {
        if (target != null || e.button !== 0) return
        target = e.pointerId
        btn.setPointerCapture(target)
        input.heldButton = true
        buffers.add('Space')
        fn(true)
        e.preventDefault()
      }
      btn.onpointerup =
        btn.onpointercancel =
        btn.onlostpointercapture =
          (e) => {
            if (target !== e.pointerId) return
            target = null
            input.heldButton = false
            fn(false)
          }
    },
  }
  return input
}
export function galleryGames(p, reset, savePrint, extra) {
  const root = $('pastime'),
    input = controls(root)
  let earlier
  const clear = () => {
    input.clear()
    p.pastime?.blur?.()
  }
  function leave() {
    const q = p.pastime
    if (!q) return
    q.stop?.()
    Object.assign(p, earlier, q.exitShore)
    p.pastime = null
    document.body.classList.remove('inPastime')
    root.hidden = true
    root.replaceChildren()
    root.className = ''
    root.onpointerdown = root.onpointermove = root.onpointerup = root.onpointercancel = null
    clear()
    reset()
  }
  function join(spot) {
    if (p.pastime) leave()
    if (document.pointerLockElement) document.exitPointerLock()
    clear()
    reset()
    p.hiker = null
    p.v = p.vx = p.vy = p.vz = 0
    earlier = { zoom: p.zoom, footView: p.footView, yaw: p.yaw, pitch: p.pitch, bob: p.bob }
    p.zoom = 1
    p.footView = false
    p.bob = 0
    root.hidden = false
    root.setAttribute('aria-label', spot.name)
    document.body.classList.add('inPastime')
    const env = {
      ...extra,
      p,
      spot,
      $,
      input,
      leave,
      savePrint,
      root,
      text: (id, v) => {
        const el = $(id)
        if (el && el.textContent !== String(v)) el.textContent = v
      },
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      reload: () => join(spot),
    }
    const q = (p.pastime = spot.launch(env))
    const simulate = q.step
    q.step = (dt) => {
      simulate?.(dt)
      input.flush()
    }
    q.pad = (hit, hold, lx, ly, rx, ry, lt, rt) => {
      input.active = !!hold
      if (!hold) {
        input.pad = [0, 0]
        input.right = [0, 0]
        input.triggers = [0, 0]
        input.held = false
        return
      }
      if (q.padMenu?.(hit, hold, lx, ly)) return
      if (hit(1)) return leave()
      const x = lx + hold(15) - hold(14),
        y = ly + hold(13) - hold(12)
      input.pad = [x, y]
      input.right = [rx, ry]
      input.triggers = [lt, rt]
      if (!input.held && hold(0)) q.press?.('Space')
      input.held = hold(0)
      if (hit(2)) q.press?.('KeyV')
      else if (hit(3)) q.press?.('KeyR')
      else if (hit(9)) q.press?.('Enter')
      else if (hit(4)) q.press?.('KeyQ')
      else if (hit(5)) q.press?.('KeyE')
      else q.padButton?.(hit)
    }
    q.display?.()
    root.focus({ preventScroll: true })
  }
  function type(e) {
    if (!p.pastime) return false
    if (p.pastime.native?.(e) || e.code === 'Tab') return true
    if (e.code === 'Enter' && e.target.closest?.('#pastime button') && !e.target.hasAttribute('data-hold'))
      return true
    e.preventDefault()
    if (e.repeat) return true
    if (e.code === 'Escape' || e.code === 'KeyX') {
      leave()
      return true
    }
    if (e.code === 'KeyB') {
      $('audio').click()
      return true
    }
    input.key(e.code)
    p.pastime.press?.(e.code)
    return true
  }
  window.addEventListener('keyup', (e) => {
    input.up(e.code)
    p.pastime?.release?.(e.code)
  })
  window.addEventListener('blur', clear)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear()
  })
  return { join, leave, type }
}
