import { bell } from '../../bell/survey.js'
import { clamp } from '../../land.js'
import { conservation, paintedEnough } from './conservation.js'
import { liftView } from './cradle.js'
import { liftBrush, refreshBrush, conservationBook as book } from './wall.js'

const { hypot, atan2, atan, min, max, PI, floor } = Math
const ease = (t) => t * t * (3 - 2 * t)
const forward = [0, 1, 2, 3, 4, 5].flatMap((i) => {
  const x = (i + 0.5) / 6
  return [
    [x, i % 2],
    [x, 1 - (i % 2)],
  ]
})

export function repaint({ spot, input, leave, $, root, text, reduced }) {
  const { wall, print } = spot
  const { i, w } = wall
  const X = wall.x + bell.x,
    Z = wall.z + bell.z,
    Y = wall.y
  const press = () => {
    leave()
    print(i)
  }
  root.className = 'scaffold'
  root.innerHTML = liftView(wall)
  const hand = $('gsBeam'),
    dots = $('gsMissed')
  const points = Array.from({ length: 64 }, (_, j) => {
    const p = document.createElement('b')
    p.style.left = ((j % 8) + 0.5) * 12.5 + '%'
    p.style.bottom = (floor(j / 8) + 0.5) * 12.5 + '%'
    dots.append(p)
    return p
  })
  const sounds = []
  let done = !!book.stamps[i],
    again = false
  let panel = book.boards[i],
    ink = conservation(panel)
  let progress = ink.amount()
  let moved = false,
    touched = false,
    hold = false
  let x = 0.108,
    y = 0.08,
    width = 0,
    height = 0,
    dim = 0
  let pointer = null,
    dirty = false,
    checkpoint = 0,
    grit = 0
  let rise = reduced ? 1 : 0,
    ready = false,
    t = 0,
    finished = 0
  let sweep = -1,
    last = -1
  const fx = (sound, strength = 0) => {
    if (sounds.length < 8) sounds.push([sound, strength])
  }
  function position() {
    hand.style.left = x * 100 + '%'
    hand.style.top = y * 100 + '%'
    hand.style.setProperty('--roll', Math.round(64 * y * 4) + '%')
    hand.classList.toggle('flip', y > 0.784)
  }
  function align() {
    width = root.clientWidth || innerWidth
    height = root.clientHeight || innerHeight
    const horizontal = height < 504 && width >= height + 347
    root.classList.toggle('gst-film', horizontal)
    const margin = horizontal ? 30 : height < 551 ? 143 : height < 720 ? 172 : 208
    dim = max(100, min(width - 42, height - margin))
    root.style.setProperty('--panel-width', dim + 'px')
  }
  function persist() {
    if (!again && !done && moved) book.save(i)
    checkpoint = t
    moved = false
  }
  function mark() {
    text('gsScore', done ? '100%' : floor(progress * 100) + '%')
    $('gsTrack').style.transform = 'scaleX(' + (done ? 1 : progress) + ')'
    dots.hidden = !ready || done || progress < 0.732
    if (!dots.hidden) {
      for (let j = 0; j < points.length; j++) points[j].hidden = ink.totals[j] > 548
    }
  }
  function refresh() {
    root.classList.toggle('gst-complete', done)
    root.classList.toggle('gst-up', ready)
    hand.hidden = done || !ready
    $('gsReturn').hidden = !done || !ready
    $('gsRetrace').hidden = !done || !ready
    $('gsPrize').hidden = !done || !ready
    $('gsSweep').hidden = done || !ready
    $('gsSweep').setAttribute('aria-pressed', String(sweep >= 0))
    text('gsSweep', sweep < 0 ? 'Sweep' : 'Pause')
    let notice = ''
    if (!ready) notice = 'Rising to the wall'
    else if (done)
      notice = book.durable()
        ? 'Print unlocked   ·   ' + book.count() + ' of 16 signs'
        : 'Restored for this session'
    else if (sweep >= 0) notice = 'Sweep in progress'
    else if (progress >= 0.732) notice = 'Cover the last marked patches'
    else if (!touched)
      notice = matchMedia('(pointer: coarse)').matches
        ? 'Drag over the faded paint'
        : 'Drag to paint or hold Space and steer with WASD'
    else notice = !book.durable() ? 'Session only' : again ? 'A fresh coat of paint' : wall.address
    text('gsNote', notice)
    mark()
  }
  function complete() {
    book.finish(i)
    done = true
    finished = t
    progress = 1
    pointer = null
    hold = moved = dirty = false
    sweep = -1
    refreshBrush(i)
    fx('gold')
    refresh()
  }
  function stamp(a, b, c = a, d = b) {
    if (done || !ready) return
    if (ink.paint(a, b, c, d)) {
      moved = dirty = true
      const was = progress >= 0.732
      progress = ink.amount()
      if (progress >= paintedEnough) return complete()
      if (!touched || (!was && progress >= 0.732)) {
        touched = true
        refresh()
      }
    }
    if (t >= grit || !hold) {
      fx('roll', clamp(0.31 + 9 * hypot(c - a, d - b)))
      grit = t + 0.066
    }
  }
  function start() {
    if (!done) return
    done = false
    again = true
    progress = 0
    touched = false
    x = 0.108
    y = 0.08
    panel = new Uint8Array(panel.length)
    ink = conservation(panel)
    refreshBrush(i, panel)
    position()
    refresh()
    fx('lower')
  }
  function cancel() {
    hold = false
    pointer = null
    if (sweep >= 0) {
      sweep = -1
      refresh()
    }
    persist()
  }
  function guide() {
    if (done || !ready) return
    if (sweep >= 0) return cancel()
    pointer = null
    hold = false
    sweep = 0
    refresh()
  }
  function brushAt(e, dab = false) {
    const a = x,
      b = y
    x = clamp((e.clientX - 0.5 * width) / dim + 0.5)
    y = clamp((e.clientY - 0.5 * height) / dim + 0.5)
    if (dab) stamp(x, y)
    else if (pointer != null) stamp(a, b, x, y)
    position()
  }
  root.onpointerdown = (e) => {
    if (done || pointer != null || e.button !== 0 || e.target.closest('button')) return
    if (
      Math.abs(e.clientX - 0.5 * width) > dim * 0.5 + 24 ||
      Math.abs(e.clientY - 0.5 * height) > dim * 0.5 + 24
    )
      return
    e.preventDefault()
    if (!ready) advance()
    if (sweep >= 0) cancel()
    root.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    brushAt(e, true)
    hold = true
  }
  root.onpointermove = (e) => {
    if (ready && !done && sweep < 0 && (pointer == null || pointer === e.pointerId)) {
      if (pointer != null && e.getCoalescedEvents) {
        for (let sample of e.getCoalescedEvents()) brushAt(sample)
      }
      if (pointer != null || e.pointerType !== 'touch') brushAt(e)
    }
  }
  root.onpointerup = root.onpointercancel = (e) => {
    if (e.pointerId !== pointer) return
    if (e.type !== 'pointercancel') brushAt(e)
    cancel()
  }
  const lost = (e) => {
    if (e.pointerId === pointer) cancel()
  }
  root.addEventListener('lostpointercapture', lost)
  $('gsStop').onclick = $('gsReturn').onclick = leave
  $('gsRetrace').onclick = start
  $('gsSweep').onclick = guide
  $('gsPrize').onclick = press
  function key(code) {
    if (!ready) advance()
    if (code === 'KeyP' && done) return press()
    if (code === 'KeyR') return guide()
    if (code === 'KeyV' && done) return start()
    if (done && (code === 'Enter' || code === 'Space') && t - finished > 0.32) return press()
    if ((code === 'Enter' || code === 'Space') && !done && sweep < 0) stamp(x, y)
  }
  function advance() {
    rise = 1
    ready = true
    fx('lower')
    refresh()
  }
  function step(dt) {
    t += dt
    if (!ready) {
      rise = min(1, rise + dt * 1.044)
      if (rise === 1) advance()
    }
    if (done || !ready) return
    const [a, b] = input.axis()
    if (a || b) {
      if (sweep >= 0) cancel()
      const u = x,
        v = y
      x = clamp(x + a * dt * 0.865)
      y = clamp(y + b * dt * 0.865)
      if (input.action() || input.triggers[1] > 0.2) stamp(u, v, x, y)
      position()
    }
    if (sweep >= 0) {
      if (sweep < forward.length) {
        const [u, v] = forward[sweep]
        const dx = u - x,
          dy = v - y
        const k = min(1, (0.849 * dt) / max(0.00001, hypot(dx, dy)))
        const sx = x,
          sy = y
        x += dx * k
        y += dy * k
        if (k >= 0.9999) sweep++
        stamp(sx, sy, x, y)
        position()
      } else cancel()
    }
    if (pointer === null) hold = input.action() || sweep >= 0
    if (moved && t - checkpoint > 1.1) persist()
  }
  function display() {
    if (dirty) {
      refreshBrush(i, panel)
      dirty = false
      mark()
    }
    const phase = hold && !done
    if (last !== phase) {
      last = phase
      hand.classList.toggle('engaged', phase)
    }
  }
  function camera(eye, c) {
    // Upload queued pointer strokes before the first frame that can see them.
    if (dirty) display()
    if (innerWidth !== width || innerHeight !== height) align()
    // End square to the wall. The CSS brush and the projected paint
    // use the same physical width on all display densities.
    const high = ease(rise)
    const reach = w * (width < height ? 1.137 : 0.797)
    const fov = (2 * atan((0.5 * height * w) / (dim * reach)) * 180) / PI
    const angle = atan2(wall.dx, wall.dz)
    const low = spot.y
    const dx = (1 - high) * (spot.x - X) + high * wall.dx * reach
    const dz = (1 - high) * (spot.z - Z) + high * wall.dz * reach
    const dy = (1 - high) * (low - Y)
    eye.set(X + dx, Y + dy, Z + dz)
    c.fov = (1 - high) * 58 + high * fov
    c.rotation.set(atan2(-dy, hypot(dx, dz)), ready ? angle : atan2(dx, dz), 0, 'YXZ')
    c.updateProjectionMatrix()
    liftBrush(i, high)
  }
  function stop() {
    cancel()
    root.removeEventListener('lostpointercapture', lost)
    liftBrush()
    refreshBrush(i)
    root.style.removeProperty('--panel-width')
  }
  align()
  position()
  refresh()
  if (reduced) advance()
  else fx('lift')
  return { mural: wall, sounds, press: key, camera, step, display, blur: cancel, stop }
}
