import { playStation } from './pastimes.js'
import { planetDay, planetYear } from './ephemeris.js'
import { observatoryLens } from './objective.js'
import {
  entries,
  plate,
  bounds,
  readPlates,
  takePlate,
  exposure,
  trim,
  standing,
  advancePlate,
  focusRings,
} from './plateSurvey.js'
import { reticle, glyph, params } from './reticle.js'
import { mountedLens, allPlates, downloadExposure } from './folio.js'
const { min, max, exp, hypot, round } = Math
let cabinet
export function opticsAt(plan) {
  if (plan.observatory)
    playStation(
      plan.observatory,
      0,
      6.85,
      'Aim telescope',
      'Optical relay',
      'Observatory Park',
      launch,
      0,
      { range: 2.71, index: 2 },
    )
  for (let s of plan.sites) {
    if (s.type !== 'planet') continue
    playStation(
      s,
      0,
      3.84,
      'Observe ' + entries[s.data].name,
      'Solar Walk',
      'Observatory Park',
      launch,
      0,
      { range: 2.41, index: s.data },
    )
  }
}
function numbers(body) {
  const dt = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'
  const year = body.index === 8
  return (
    dt('Diameter', body.diameter) +
    dt('Gravity', body.gravity + ' m/s²') +
    dt(year ? 'Rotation' : 'Sidereal day', planetDay(body)) +
    (year ? dt('Class', 'G2 V') : dt('Sidereal year', planetYear(body)))
  )
}
function launch({ spot, $, input, leave, root, text, reduced }) {
  root.className = 'relay'
  root.innerHTML = reticle
  const lens = observatoryLens(),
    plateFrame = $('optFrame'),
    sky = $('optSky')
  const targets = Array.from($('optTargets').children)
  const book = (cabinet ??= readPlates())
  let index = spot.index,
    current,
    modal = '',
    proof = null
  let mode = 'live',
    width = 0,
    height = 0,
    sensor = 1,
    box
  let flash = 0,
    notice = 0,
    dirty = true,
    busy = false,
    disposed = false
  let holding = false
  const savedMotion = entries.map((d) => ({ ...plate(d.index), running: !reduced }))
  const sounds = []
  const sound = (name) => {
    if (sounds.length < 6) sounds.push([name, index])
  }
  const locked = (id) => id === 8 && standing(book).complete < 8
  const reading = (id, v) => text('opt' + id, v)
  const button = (id, fn) => {
    $('opt' + id).onclick = (e) => {
      fn(e)
      if (!disposed && modal === '' && !e.currentTarget.hasAttribute('data-remember'))
        root.focus({ preventScroll: true })
    }
  }
  const sticks = new Map()
  const drop = () => {
    sticks.clear()
    holding = false
  }
  function info(message) {
    reading('Notice', message)
    $('optNotice').hidden = false
    notice = 2.41
  }
  function achievements() {
    const { complete, master } = standing(book)
    reading('Count', complete + ' / 8')
    reading(
      'Brief',
      complete < 8
        ? 'Score 90 or more on each planet to unlock the Sun.'
        : master < 8
          ? 'Solar filter open   ·   ' + master + ' of 8 special assignments'
          : 'Complete survey   ·   All eight special assignments',
    )
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i]
      t.classList.toggle('taken', !!book[i]?.pass)
      t.classList.toggle('expert', !!book[i]?.master)
      t.classList.toggle('locked', locked(i))
      t.setAttribute('aria-pressed', i === index ? 'true' : 'false')
      if (i === 8) t.title = locked(i) ? 'Photograph all eight planets to open the solar filter' : 'Sun (9)'
    }
  }
  function context() {
    const d = entries[index]
    reading('Name', d.name)
    reading('World', d.name)
    reading('Fact', d.desc)
    reading('Explain', d.desc)
    $('optMeasures').innerHTML = $('optTable').innerHTML = numbers(d)
    const v = $('optVariant')
    v.hidden = ![1, 2, 4].includes(index)
    v.textContent = index === 1 ? 'Radar' : index === 2 ? 'Moon' : 'Moons'
    v.setAttribute('aria-pressed', current.special ? 'true' : 'false')
    $('optHold').innerHTML = current.running ? glyph('pause') + 'Pause' : glyph('play') + 'Play'
    $('optHold').setAttribute('aria-pressed', String(!current.running))
    achievements()
    dirty = true
  }
  function hover() {
    if (!current) return
    const { score, pass, note, master, name, challenge } = exposure(current)
    reading('Aim', note)
    reading('Score', score)
    reading('Secret', (master ? '✓ ' : '') + name)
    reading('Mission', challenge)
    $('optChallenge').classList.toggle('ready', master)
    $('optScore').parentNode.classList.toggle('hit', pass)
    for (let [key] of params) {
      const slider = $('op' + key)
      let n =
        key === 'zoom'
          ? round(current.zoom * 100)
          : key === 'spin'
            ? round(current.spin * 360)
            : key === 'ev'
              ? round(current.ev * 20) / 20
              : round(current[key])
      if (+slider.value !== n) slider.value = String(n)
      const fill = (((n - slider.min) / (slider.max - slider.min)) * 100).toFixed(3) + '%'
      if (slider.style.getPropertyValue('--fill') !== fill) slider.style.setProperty('--fill', fill)
      text(
        'du' + key,
        key === 'zoom'
          ? current.zoom.toFixed(2) + '×'
          : key === 'ev'
            ? (n > 0 ? '+' : '') + n.toFixed(2)
            : n + (key === 'focus' ? '' : '°'),
      )
    }
  }
  function lay() {
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth
      height = innerHeight
      dirty = true
    }
    if (!dirty) return
    const d = plateFrame.getBoundingClientRect()
    sensor = max(1, d.height)
    box = { x: (d.left + d.width / 2) / width, y: (d.top + d.height / 2) / height, height: sensor / height }
    dirty = false
  }
  function close() {
    if (!modal) return
    modal = ''
    $('optModal').hidden = true
    for (let el of root.children) el.inert = false
    root.focus({ preventScroll: true })
  }
  function show(id) {
    if (id < 0 || id >= entries.length) return
    if (locked(id)) {
      info('Score 90 or more on all eight planets to open the solar filter.')
      return
    }
    close()
    drop()
    proof = null
    mode = 'live'
    $('optNotice').hidden = $('optReview').hidden = true
    root.classList.remove('review')
    index = id
    current = savedMotion[index]
    context()
    hover()
    sound('switch')
  }
  function next(step) {
    const n = locked(8) ? 8 : 9
    show((index + step + n) % n)
  }
  function align() {
    if (mode !== 'live') return
    current.x = current.y = current.ev = 0
    current.focus = focusRings[index]
    current.zoom = 1
    hover()
    sound('focus')
  }
  function toggle() {
    if (mode !== 'live') return
    current.running = !current.running
    context()
    sound('switch')
  }
  function variant() {
    if (mode !== 'live' || ![1, 2, 4].includes(index)) return
    current.special = !current.special
    if (current.special && index !== 1) {
      current.transit = index === 4 ? 0.497 : 0.485
      current.phase = index === 4 ? 17 : 22
      current.running = !reduced
    }
    context()
    hover()
    sound('focus')
  }
  function album() {
    const count = standing(book)
    reading(
      'Progress',
      count.complete +
        ' of 8 planets   ·   ' +
        count.master +
        ' special assignments   ·   ' +
        (count.complete === 8 ? 'Solar filter open' : 'Score 90 or more on each planet to unlock the Sun.'),
    )
    const panel = $('optNegatives')
    panel.replaceChildren()
    $('optSet').disabled = !book.some(Boolean)
    reading('Best', 'Choose a plate to see it again. An empty mount takes you to that world.')
    for (let i = 0; i < 9; i++) {
      const t = document.createElement('button')
      const d = entries[i]
      const best = book[i]
      const shot = best || plate(i, true)
      const picture = lens.print(shot, 342, 228)
      if (picture) t.appendChild(picture)
      t.className = best ? '' : 'empty'
      const label = document.createElement('span')
      label.innerHTML =
        d.name +
        '<b>' +
        (best ? (best.master ? '✧ ' : '') + best.score + '/100' : locked(i) ? 'Locked' : 'Aim') +
        '</b>'
      t.appendChild(label)
      t.onclick = () => {
        if (locked(i)) return info('Collect eight sharp plates to open the solar filter.')
        show(i)
        if (best) review(best, null)
      }
      panel.appendChild(t)
    }
  }
  function panel(name) {
    if (modal === name) return close()
    drop()
    modal = name
    $('optHow').hidden = modal !== 'help'
    $('optCollection').hidden = modal !== 'album'
    if (modal === 'album') album()
    for (let el of root.children) el.inert = el.id !== 'optModal' && el.id !== 'optNotice'
    $('optModal').hidden = false
    $('optPage').scrollTop = 0
    $('optDismiss').focus({ preventScroll: true })
  }
  function review(frame, receipt) {
    proof = frame
    mode = 'review'
    root.classList.add('review')
    $('optReview').hidden = false
    let title = frame.master && index < 8 ? 'Special assignment' : frame.pass ? 'Plate accepted' : 'Study'
    if (!receipt) title = 'Best plate'
    else if (receipt.written === false) title += ' · This session'
    else if (receipt.fresh && !frame.pass) title += ' · Best so far'
    else if (!receipt.fresh) title += ' · Best retained'
    reading('Result', title)
    reading('Points', entries[index].name + '   /   ' + frame.score + ' points')
    reading(
      'AdviceLine',
      frame.master
        ? index === 8
          ? 'Solar filter'
          : '✧  ' + frame.name
        : frame.pass
          ? 'Special  ·  ' + frame.name
          : frame.note + ' for a sharper plate.',
    )
    achievements()
    dirty = true
  }
  function expose() {
    if (modal) return
    if (mode === 'review') return show(index)
    const status = takePlate(book, current)
    drop()
    const flashScreen = $('optFlash')
    flashScreen.hidden = false
    flash = 0.289
    sound(status.frame.master ? 'rare' : status.frame.pass ? 'record' : 'shutter')
    review(status.frame, status)
  }
  function save(kind) {
    if (busy || !lens.ready()) return
    busy = true
    const done = (ok) => {
      busy = false
      if (!disposed) info(ok ? 'Photograph ready' : 'This browser could not make the print.')
    }
    try {
      const atlas = kind === 'book'
      const name = atlas
        ? 'The Solar Walk'
        : entries[proof.id].name + (kind === 'print' ? ' - Mounted plate' : '')
      const image = atlas
        ? allPlates(book, lens)
        : kind === 'print'
          ? mountedLens(proof, lens)
          : lens.print(proof)
      downloadExposure(image, name, done)
    } catch {
      done(false)
    }
  }
  button('Leave', leave)
  button('Info', () => panel('help'))
  button('Atlas', () => panel('album'))
  button('Dismiss', close)
  button('Set', () => save('book'))
  button('Retry', () => show(index))
  button('Image', () => save('image'))
  button('Print', () => save('print'))
  button('Hold', toggle)
  button('Variant', variant)
  button('Align', align)
  button('Next', () => next(1))
  button('Reset', () => {
    savedMotion[index] = { ...plate(index), running: !reduced }
    show(index)
  })
  button('Shoot', expose)
  $('optModal').onclick = (e) => {
    if (e.target.id === 'optModal') close()
  }
  targets.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        show(i)
        root.focus({ preventScroll: true })
      }),
  )
  for (let [key] of params) {
    const slider = $('op' + key)
    slider.onpointerdown = () => {
      holding = true
    }
    slider.onpointerup =
      slider.onpointercancel =
      slider.onlostpointercapture =
        () => {
          holding = false
        }
    slider.onchange = () => sound('tick')
    slider.oninput = () => {
      const v = +slider.value
      current[key] = key === 'zoom' ? v / 100 : key === 'spin' ? v / 360 : v
      if (key === 'spin' && current.running) toggle()
      hover()
    }
  }
  const state = () => ({
    mode,
    index,
    modal,
    current: { ...current },
    proof,
    standing: standing(book),
    score: exposure(current),
    box,
    sensor,
  })
  function press(k) {
    if (modal) {
      if (['KeyI', 'KeyG', 'Enter', 'Space'].includes(k)) close()
      return
    }
    if (k === 'KeyI') return panel('help')
    if (k === 'KeyG') return panel('album')
    if (k === 'KeyQ' || k === 'KeyE') return next(k === 'KeyQ' ? -1 : 1)
    if (/^Digit[1-9]$/.test(k)) return show(+k[5] - 1)
    if (k === 'Enter' || k === 'Space') return expose()
    if (mode !== 'live') return
    if (k === 'KeyR' || k === 'KeyF') align()
    if (k === 'KeyP') toggle()
    if (k === 'KeyV') variant()
    if (k === 'Equal' || k === 'NumpadAdd') current.zoom *= 1.1
    if (k === 'Minus' || k === 'NumpadSubtract') current.zoom /= 1.1
    bounds(current)
  }
  function native(e) {
    if (e.code === 'Escape' && (mode === 'review' || modal)) {
      e.preventDefault()
      if (modal) close()
      else show(index)
      return true
    }
    if (
      e.target.tagName === 'INPUT' &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(
        e.code,
      )
    )
      return true
    if (modal && e.code === 'Space' && e.target.tagName === 'BUTTON') return true
    return false
  }
  const handles = () => {
    const [a, b] = sticks.values()
    if (!a) return { x: 0, y: 0 }
    if (!b) return { x: a.x, y: a.y }
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: max(6, hypot(a.x - b.x, a.y - b.y)) }
  }
  sky.onpointerdown = (e) => {
    if (modal || mode !== 'live' || e.button !== 0 || sticks.size >= 2) return
    e.preventDefault()
    sky.setPointerCapture(e.pointerId)
    root.focus({ preventScroll: true })
    sticks.set(e.pointerId, { x: e.clientX, y: e.clientY })
    lay()
  }
  sky.onpointermove = (e) => {
    if (!sticks.has(e.pointerId)) return
    const before = handles()
    sticks.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const after = handles()
    current.x += (after.x - before.x) / sensor
    current.y += (after.y - before.y) / sensor
    if (after.d) current.zoom *= after.d / before.d
    bounds(current)
    hover()
  }
  sky.onpointerup = sky.onpointercancel = sky.onlostpointercapture = (e) => sticks.delete(e.pointerId)
  sky.onwheel = (e) => {
    e.preventDefault()
    if (!modal && mode === 'live') {
      current.zoom *= exp(trim(-e.deltaY * (e.deltaMode === 1 ? 0.045 : 0.001441), -0.25, 0.25))
      bounds(current)
      hover()
    }
  }
  sky.ondblclick = () => {
    if (mode === 'live') align()
  }
  let minPreviews = 0
  const optical = (renderer, U) => {
    if (!lens.ready()) lens.set(renderer, U)
    lay()
    // The previews come from the live instrument. Schedule the
    // little readbacks over the first few frames of observation.
    const stop = min(9, minPreviews + 3)
    for (; minPreviews < stop; minPreviews++) {
      const icon = lens.miniature(minPreviews)
      if (icon) targets[minPreviews].firstElementChild.appendChild(icon)
    }
    lens.live(proof || current, box)
  }
  function step(dt) {
    if (flash > 0 && (flash -= dt) <= 0) $('optFlash').hidden = true
    if (notice > 0 && (notice -= dt) <= 0) $('optNotice').hidden = true
    if (mode !== 'live' || modal || holding) return
    if (!sticks.size) {
      const [x, y] = input.axis(),
        [r, v] = input.right
      current.x += x * dt * 0.369
      current.y += y * dt * 0.369
      current.angle -= v * dt * 54
      current.phase += r * dt * 63
      current.zoom *= exp((input.triggers[1] - input.triggers[0]) * dt * 0.914)
      if (input.down('BracketLeft')) current.focus -= dt * 34
      if (input.down('BracketRight')) current.focus += dt * 34
      advancePlate(current, dt)
      bounds(current)
    }
  }
  function stop() {
    disposed = true
    drop()
    lens.dispose()
  }
  show(index)
  return {
    step,
    display: () => {
      if (!modal && mode === 'live') hover()
    },
    optical,
    press,
    native,
    stop,
    blur: drop,
    sounds,
    get state() {
      return state()
    },
  }
}
