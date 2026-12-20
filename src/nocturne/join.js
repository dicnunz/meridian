import { art, consolePanel } from './console.js'
import { playRound } from './score.js'
import { gallery, operate, views } from './seat.js'
import { pressGlass } from './voices.js'
const { exp, min, max, floor } = Math
const fit = (v, a, b) => min(b, max(a, v))
export function startConcert({
  p,
  spot,
  settings,
  lightOrgan,
  input,
  root,
  $,
  text,
  savePrint,
  leave,
  reduced,
}) {
  const { venue } = spot
  const id = venue.id
  const { weather, hour, cycle } = settings
  const before = { hour, weather, cycle }
  Object.assign(settings, { hour: venue.hour, weather: 0, cycle: 0 })
  const c = playRound(id, p.now + venue.shift)
  const { chart } = c
  root.className = 'skies' + (id ? ' selene' : '')
  root.innerHTML = consolePanel(venue, chart)
  const bed = $('otKeys'),
    keys = Array.from(bed.children)
  const bars = Array.from($('otBeat').children)
  const sound = $('otAudio'),
    record = $('otRecord'),
    erase = $('otErase'),
    lead = $('otTheme'),
    show = $('otShow'),
    needle = $('otNeedle')
  const viewName = $('otLens').querySelector('span')
  let lastMuted, lastClear, lastRecord, lastLead, lastLine, lastBeat
  let selected = 3,
    pad = false,
    repeating = 0,
    direction = 0,
    view = 0
  let drag = null,
    turn = 0,
    rise = 0,
    hidden = false
  const fingers = new Map()
  const coarse = matchMedia('(pointer: coarse)').matches
  const label = () => (view === 0 && id ? 'Steps' : views[view])
  function key(i, velocity = 1) {
    selected = i
    c.strike(i, velocity)
    display()
  }
  function dial(sign) {
    selected = (selected + 8 + sign) % 8
    pad = true
  }
  function change() {
    view = (view + 1) % views.length
    turn = rise = 0
    drag = null
    viewName.textContent = label()
    c.say(label() + ' view', 1.42)
  }
  function hide() {
    hidden = !hidden
    root.classList.toggle('clean', hidden)
    show.hidden = !hidden
    root.focus({ preventScroll: true })
  }
  function photo() {
    const n = savePrint($('game'), null, {
      name: venue.name,
      label: 'Sky organ · ' + label(),
      weatherName: 'Clear',
    })
    c.say('Photograph ' + String(n).padStart(2, '0') + ' · I opens the album after play')
  }
  async function download() {
    if (c.recording || c.armed) c.arm()
    const button = $('otSave')
    if (button.disabled) return
    button.disabled = true
    c.say('Mixing four bars…', 10)
    try {
      const blob = await pressGlass(c)
      if (c.stopped) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = venue.name + ' — Sky organ.wav'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 45000)
      c.say('Stereo loop ready · ' + chart.length + ' seconds')
    } catch {
      c.say('Could not create the WAV on this device')
    } finally {
      button.disabled = false
    }
  }
  function voiceHint() {
    if (c.armed) return (coarse ? 'Tap' : 'Play') + ' a key to record four bars'
    if (c.recording)
      return 'Recording · ' + max(1, Math.ceil(chart.length - c.elapsed + c.began)) + ' s left'
    if (c.elapsed < c.until) return c.note
    if (pad) return 'LB  RB   Choose   ·   A  Play   ·   Y  Record   ·   X  View'
    if (c.take.length)
      return (
        c.take.length +
        ' ' +
        (c.take.length === 1 ? 'note' : 'notes') +
        ' looping  ·  Record to add a layer'
      )
    if (c.elapsed > 19 && !c.theme) return 'Record a four-bar loop'
    return coarse ? 'Slide across the keys to play' : 'Play 1–8   ·   Drag to look'
  }
  function display() {
    if (hidden || c.stopped) return
    const muted = $('audio').getAttribute('aria-pressed') !== 'true'
    if (muted !== lastMuted) {
      sound.innerHTML = muted ? art.quiet : art.sound
      sound.setAttribute('aria-pressed', String(!muted))
      lastMuted = muted
    }
    const suffix = c.canUndo()
    if (suffix !== lastClear) {
      erase.innerHTML = (suffix ? art.undo : art.clear) + '<span>' + (suffix ? 'Undo' : 'Clear') + '</span>'
      erase.title = suffix ? 'Restore loop (C)' : 'Clear loop (C)'
      erase.setAttribute('aria-label', erase.title)
      lastClear = suffix
    }
    erase.disabled = !suffix && !c.take.length
    const mode = c.recording ? 2 : c.armed ? 1 : 0
    if (lastRecord !== mode) {
      lastRecord = mode
      record.setAttribute('aria-pressed', String(mode !== 0))
      record.innerHTML =
        (mode ? art.stop : art.record) + '<span>' + ['Record', 'Cancel', 'Stop'][mode] + '</span>'
      record.title = ['Record four bars (R)', 'Cancel recording (R)', 'End recording (R)'][mode]
      record.setAttribute('aria-label', record.title)
      root.classList.toggle('recording', mode !== 0)
    }
    if (lastLead !== c.theme) {
      lastLead = c.theme
      lead.setAttribute('aria-pressed', String(c.theme))
    }
    const progress = c.progress()
    const beat = fit(floor(progress * 16), 0, 15)
    if (beat !== lastBeat) {
      lastBeat = beat
      for (let i = 0; i < 16; i++) bars[i].classList.toggle('now', i === beat)
    }
    needle.style.left = (reduced ? beat * 6.25 : progress * 100).toFixed(2) + '%'
    for (let i = 0; i < 8; i++) {
      keys[i].classList.toggle('lit', c.elapsed - c.last[i] < 0.324)
      keys[i].classList.toggle('chosen', pad && i === selected)
    }
    const line = voiceHint()
    if (line !== lastLine) text('otMessage', (lastLine = line))
  }
  function use(id, fn) {
    $('ot' + id).onclick = () => {
      pad = false
      fn()
      display()
    }
  }
  use('Audio', () => $('audio').click())
  use('Lens', change)
  use('Photo', photo)
  use('Theme', c.demo)
  use('Record', c.arm)
  use('Erase', c.clear)
  use('Save', download)
  use('Hide', hide)
  use('Show', hide)
  use('Leave', leave)
  for (let i = 0; i < keys.length; i++)
    keys[i].onclick = (e) => {
      if (e.detail === 0) key(i)
    }
  // Pointer capture is per finger. Interpolate any skipped keys when a
  // fast glissando crosses several panes between browser samples.
  function slide(e) {
    const finger = fingers.get(e.pointerId)
    if (!finger) return
    const rect = bed.getBoundingClientRect()
    if (
      e.clientY < rect.top - 31 ||
      e.clientY > rect.bottom + 31 ||
      e.clientX < rect.left - 14 ||
      e.clientX > rect.right + 14
    ) {
      finger.cell = null
      return
    }
    const i = fit(floor(((e.clientX - rect.left) * 8) / rect.width), 0, 7)
    if (i === finger.cell) return
    const old = finger.cell
    finger.cell = i
    const strength = e.pointerType === 'pen' ? fit(0.48 + e.pressure, 0.45, 1) : 1
    if (old != null) {
      const jump = old < i ? 1 : -1
      for (let j = old + jump; j !== i; j += jump) key(j, 0.81 * strength)
    }
    key(i, strength)
  }
  bed.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    pad = false
    bed.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { cell: null })
    slide(e)
  }
  bed.onpointermove = slide
  bed.onpointerup = bed.onpointercancel = bed.onlostpointercapture = (e) => fingers.delete(e.pointerId)
  root.onpointerdown = (e) => {
    if (e.target !== root || e.button !== 0 || drag) return
    if (hidden && e.pointerType !== 'mouse') return hide()
    root.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: turn, p: rise }
  }
  root.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    turn = fit(drag.t + (1.234 * (drag.x - e.clientX)) / innerWidth, -0.813, 0.813)
    rise = fit(drag.p + (1.182 * (e.clientY - drag.y)) / innerHeight, -0.665, 0.665)
  }
  root.onpointerup = root.onpointercancel = (e) => {
    if (e.pointerId === drag?.id) drag = null
  }
  function blur() {
    fingers.clear()
    drag = null
    direction = 0
    turn = rise = 0
  }
  function step(dt) {
    c.update(dt)
    const x = input.active ? input.pad[0] : 0
    const axis = x > 0.48 ? 1 : x < -0.48 ? -1 : 0
    repeating -= dt
    if (axis && (direction !== axis || repeating <= 0)) {
      dial(axis)
      repeating = direction === axis ? 0.161 : 0.34
    }
    direction = axis
    if (!drag) {
      const look = input.active ? input.right : [0, 0]
      const u = look[0] + input.down('KeyD') - input.down('KeyA')
      const v = -look[1] + input.down('ArrowUp') - input.down('ArrowDown')
      const damping = exp(-dt * 3.4)
      turn = fit(u ? turn + dt * u : turn * damping, -0.813, 0.813)
      rise = fit(v ? rise + dt * v : rise * damping, -0.665, 0.665)
    }
  }
  function press(code) {
    const digit = /^(?:Digit|Numpad)([1-8])$/.exec(code)
    if (digit) {
      pad = false
      return key(Number(digit[1]) - 1)
    }
    if (code === 'KeyE' || code === 'ArrowRight') dial(1)
    if (code === 'KeyQ' || code === 'ArrowLeft') dial(-1)
    if (code === 'Space') key(selected)
    if (code === 'KeyV') change()
    if (code === 'KeyR') c.arm()
    if (code === 'KeyC') c.clear()
    if (code === 'KeyW') download()
    if (code === 'KeyK') photo()
    if (code === 'KeyM' || code === 'Enter') c.demo()
    if (code === 'KeyH') hide()
    display()
  }
  c.update()
  lightOrgan(c)
  return {
    concert: c,
    step,
    display,
    press,
    blur,
    padButton(hit) {
      if (hit(12)) press('KeyK')
      if (hit(13)) press('KeyH')
      if (hit(8)) press('KeyM')
    },
    camera(eye, camera) {
      const scene = gallery(
        venue,
        venue.sample(c.time),
        c.elapsed,
        view,
        camera.aspect,
        innerHeight < 541,
        reduced,
        hidden,
      )
      scene.yaw += turn
      scene.pitch = fit(scene.pitch + rise, -1.556, 1.556)
      operate(eye, camera, scene)
    },
    stop() {
      c.stop()
      venue.leave(c, p.now)
      lightOrgan(null)
      blur()
      Object.assign(settings, before)
    },
  }
}
