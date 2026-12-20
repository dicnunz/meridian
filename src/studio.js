import * as T from 'three'
import { filmNames, lensCase } from './filmstock.js'
import { sphereStudio } from './photosphere.js'
import { mountedPrint } from './photoTags.js'
import {
  stops,
  fieldAngle,
  focalLength,
  plateSize,
  focusLabel,
  focusScale,
  focusFrom,
  sliderLens,
  scaleLens,
} from './photography.js'
import { clamp } from './land.js'
import { renderer, lens, camera } from './render.js'
import { holdAudio } from './sound.js'
import { holdVideo } from './television.js'

const $ = (id) => document.getElementById(id)
const sign = (n) => (n > 0 ? '+' : '')
const frameInterval = () => new Promise((ok) => requestAnimationFrame(ok))
export function photoStudio(p, redraw, resume, record, resetKeys) {
  const shell = $('studio'),
    stage = $('studioStage'),
    glass = $('groundGlass')
  const canvas = $('contactPrint'),
    mark = $('meterMark')
  const picture = canvas.getContext('2d', { alpha: false })
  const plate = lens.still,
    source = renderer.domElement
  const save = $('takePhoto'),
    returnButton = $('returnWorld')
  const frame = $('filmFormat'),
    size = $('filmSize')
  const travel = lensCase()
  for (let name of filmNames.slice(4)) $('emulsion').add(new Option(name))
  const pointers = new Map()
  const preset = { f: 4, ev: 0, wb: 5500, grain: false, roll: 0, profile: 0, focus: 100, format: 0 }
  let base,
    initial,
    opt,
    manualFocus = false,
    timer,
    focusTimer,
    lastSample = null
  let renderId = 0,
    renderNeeded = false,
    busy = false,
    tap = null,
    aspect = 1,
    session = 0
  const ready = () => shell.open && !busy
  function status(text) {
    clearTimeout(timer)
    $('photoStatus').textContent = text
    timer = setTimeout(() => {
      $('photoStatus').textContent = ''
    }, 4520)
  }
  function processing(text) {
    $('processing').hidden = !text
    if (text) $('photoWork').textContent = text
  }
  function readouts() {
    $('focalOut').textContent = Math.round(opt.mm) + ' mm'
    $('stopOut').textContent = opt.f ? 'f/' + opt.f : 'Deep focus'
    $('focusOut').textContent = focusLabel(opt.focus)
    $('rollOut').textContent = sign(opt.roll) + opt.roll + '°'
    $('evOut').textContent = sign(opt.ev) + opt.ev.toFixed(1) + ' EV'
    $('tempOut').textContent = opt.wb + ' K'
    for (const [id, key] of [
      ['focalLength', 'focalOut'],
      ['fStop', 'stopOut'],
      ['filmFocus', 'focusOut'],
      ['filmEV', 'evOut'],
      ['filmTemp', 'tempOut'],
      ['rollFilm', 'rollOut'],
    ]) {
      $(id).setAttribute('aria-valuetext', $(key).textContent)
    }
    $('filmFocus').value = focusScale(opt.focus)
    $('focalLength').value = scaleLens(opt.mm)
  }
  function cameraPose() {
    camera.fov = fieldAngle(opt.mm, aspect)
    camera.aspect = aspect
    camera.rotation.set(opt.pitch, -opt.yaw, base.z + (opt.roll * Math.PI) / 180, 'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function dimensions() {
    const inset = innerWidth < 770 ? 9 : 17
    const maxWidth = Math.max(16, stage.clientWidth - 2 * inset),
      maxHeight = Math.max(16, stage.clientHeight - inset)
    const h = Math.min(maxHeight, maxWidth / aspect)
    glass.style.width = Math.round(h * aspect) + 'px'
    glass.style.height = Math.round(h) + 'px'
    return [Math.max(1, Math.round(h * aspect)), Math.max(1, Math.round(h))]
  }
  function formats() {
    aspect = opt.format || initial.aspect
    for (const option of size.options) {
      const [w, h] = plateSize(aspect, +option.value)
      option.textContent = w + ' × ' + h
    }
    $('filmCounter').textContent = size.selectedOptions[0].textContent + ' px'
    dimensions()
  }
  function focus(u, v, fixed) {
    opt.focus = plate.read(u, v)
    manualFocus = fixed
    if (fixed) {
      clearTimeout(focusTimer)
      mark.style.left = u * 100 + '%'
      mark.style.top = v * 100 + '%'
      mark.hidden = false
      focusTimer = setTimeout(() => {
        mark.hidden = true
      }, 1128)
    }
    readouts()
  }
  function paint(high) {
    let [w, h] = dimensions()
    // Render the world once per change of composition. A tap on a subject
    // or a color adjustment needs only the depth and display buffers.
    const moving = pointers.size > 0
    const maxSide = Math.max(
      622,
      Math.min(1680, Math.round(Math.max(w, h) * Math.min(1.45, devicePixelRatio))),
    )
    const [x, y] = plateSize(aspect, high ? +size.value : moving ? Math.min(maxSide, 821) : maxSide)
    if (high || renderNeeded || !lastSample) {
      camera.aspect = initial.aspect
      camera.fov = initial.fov
      camera.updateProjectionMatrix()
      renderer.setSize(x, y, false)
      redraw(cameraPose)
      if (renderer.getContext().isContextLost()) throw Error('The graphics context was lost')
      if (!manualFocus && !high) focus(0.5, 0.5, false)
      lastSample = { x, y }
      renderNeeded = false
    }
    plate.develop(opt, high)
    if (canvas.width !== source.width || canvas.height !== source.height) {
      canvas.width = source.width
      canvas.height = source.height
    }
    picture.drawImage(source, 0, 0)
    shell.dataset.ready = 'true'
  }
  function request(reframe = false) {
    if (!ready()) return
    renderNeeded = renderNeeded || reframe
    shell.dataset.ready = 'false'
    if (renderId) return
    renderId = requestAnimationFrame(() => {
      renderId = 0
      if (!ready()) return
      try {
        paint(false)
      } catch (err) {
        console.error(err)
        status('Could not render. Try a smaller frame.')
      } finally {
        processing('')
      }
    })
  }
  function reset(loaded = false) {
    if (busy || !shell.open) return
    if (!loaded) travel.empty()
    opt = {
      ...preset,
      mm: clamp(focalLength(initial.fov, initial.aspect), 8, 280),
      pitch: base.x,
      yaw: -base.y,
      ...travel.setup(),
    }
    manualFocus = false
    mark.hidden = true
    $('fStop').value = stops.indexOf(opt.f)
    $('filmTemp').value = opt.wb
    $('filmEV').value = opt.ev
    $('rollFilm').value = opt.roll
    $('filmGrain').checked = opt.grain
    $('emulsion').selectedIndex = opt.profile
    frame.value = String(opt.format)
    $('freezeLocation').textContent = [opt.model, $('place').textContent].filter(Boolean).join(' · ')
    $('studioReset').title = travel.name()
      ? 'Remove saved lens and film and reset the view'
      : 'Reset lens, focus and colour'
    $('filmGrid').checked = false
    $('thirds').hidden = true
    formats()
    readouts()
    request(true)
  }
  function open(fitted = false) {
    if (shell.open || !window.ready) return
    resetKeys()
    if (document.pointerLockElement) document.exitPointerLock()
    if ($('menu').open) $('menu').close()
    initial = { fov: camera.fov, aspect: camera.aspect }
    base = new T.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
    lastSample = null
    busy = false
    holdAudio(true)
    holdVideo(true)
    plate.active = true
    plate.cockpit(p.mode === 'drive' && p.driveCam === 0)
    $('photoStatus').textContent = ''
    shell.showModal()
    session++
    processing('Preparing the frame…')
    reset(true)
    if (fitted && travel.name())
      status(travel.name() + (travel.saved ? ' · Kept until Reset' : ' · This session'))
    canvas.focus({ preventScroll: true })
  }
  function dismiss() {
    if (!ready()) return
    cancelAnimationFrame(renderId)
    renderId = 0
    pointers.clear()
    tap = null
    processing('')
    shell.close()
    resetKeys()
    plate.release()
    camera.rotation.copy(base)
    holdAudio(false)
    holdVideo(false)
    resume()
  }
  shell.addEventListener('cancel', (e) => {
    e.preventDefault()
    dismiss()
  })
  returnButton.onclick = dismiss
  $('studioReset').onclick = () => reset()
  $('composePhoto').onclick = () => open()
  shell.addEventListener('mountCamera', (e) => {
    if (!shell.open && travel.install(e.detail)) open(true)
  })
  function lock(yes) {
    busy = yes
    save.disabled = returnButton.disabled = $('wholeSky').disabled = yes
    $('cameraTools').inert = yes
    shell.setAttribute('aria-busy', String(yes))
  }
  const captureAll = sphereStudio(
    (n, [yaw, pitch], margin) => {
      camera.aspect = initial.aspect
      camera.fov = initial.fov
      camera.updateProjectionMatrix()
      renderer.setSize(n, n, false)
      plate.spherical = true
      try {
        redraw(() => {
          camera.aspect = 1
          camera.fov = (2 * Math.atan(margin) * 180) / Math.PI
          camera.rotation.set(pitch, -yaw, 0, 'YXZ')
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
        })
        plate.develop({ ...opt, f: 0, grain: false }, true)
        if (renderer.getContext().isContextLost()) throw Error('Lost graphics context')
        return source
      } finally {
        plate.spherical = false
      }
    },
    (changed) => {
      if (changed) lastSample = null
      lock(false)
      dimensions()
      request(true)
      $('wholeSky').focus({ preventScroll: true })
    },
  )
  $('wholeSky').onclick = () => {
    if (!ready()) return
    cancelAnimationFrame(renderId)
    renderId = 0
    pointers.clear()
    tap = null
    if (!lastSample || renderNeeded) {
      try {
        paint(false)
      } catch (err) {
        processing('')
        status('Could not render. Try a smaller frame.')
        return
      }
    }
    processing('')
    lock(true)
    captureAll(opt, canvas)
  }
  save.onclick = async () => {
    if (!ready()) return
    cancelAnimationFrame(renderId)
    renderId = 0
    const id = session
    lock(true)
    processing('Rendering ' + size.selectedOptions[0].textContent + '…')
    try {
      await frameInterval()
      await frameInterval()
      if (!shell.open || id !== session) return
      if (renderNeeded || !lastSample) paint(false)
      paint(true)
      const [w, h] = [canvas.width, canvas.height]
      const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.969))
      if (!blob || blob.size < 96) throw Error('Image encoding failed')
      const file = await mountedPrint(blob, opt, w, h)
      const url = URL.createObjectURL(file)
      const a = document.createElement('a')
      a.href = url
      a.download = 'Meridian-' + w + 'x' + h + '-' + Date.now() + '.jpg'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 45000)
      const number = record(canvas, opt)
      status('Gallery 0' + number + '  ·  ' + w + ' × ' + h + ' px')
    } catch (err) {
      console.error(err)
      status('Could not save. Choose a smaller image size.')
    } finally {
      processing('')
      lock(false)
    }
  }
  function range(id, key, apply, refresh = false) {
    $(id).oninput = (e) => {
      if (!ready()) return
      opt[key] = apply(+e.target.value)
      if (key === 'focus') {
        manualFocus = true
        mark.hidden = true
      }
      readouts()
      request(refresh)
    }
  }
  range('filmFocus', 'focus', focusFrom)
  range('fStop', 'f', (i) => stops[i])
  range('filmEV', 'ev', Number)
  range('filmTemp', 'wb', Number)
  range('rollFilm', 'roll', Number, true)
  range('focalLength', 'mm', sliderLens, true)
  frame.onchange = () => {
    opt.format = +frame.value
    formats()
    request(true)
  }
  size.onchange = formats
  $('filmGrid').onchange = (e) => {
    $('thirds').hidden = !e.target.checked
  }
  $('emulsion').onchange = (e) => {
    opt.profile = e.target.selectedIndex
    request()
  }
  $('filmGrain').onchange = (e) => {
    opt.grain = e.target.checked
    request()
  }
  const zoom = (k) => {
    opt.mm = Math.round(clamp(k * opt.mm, 8, 280) * 10) / 10
    readouts()
    request(true)
  }
  const rotate = (dx, dy) => {
    const sensitivity =
      (2 * Math.tan((0.5 * fieldAngle(opt.mm, aspect) * Math.PI) / 180)) / Math.max(8, canvas.clientHeight)
    opt.yaw -= dx * sensitivity
    opt.pitch = clamp(opt.pitch + dy * sensitivity, -1.562, 1.562)
    mark.hidden = true
    request(true)
  }
  const pinch = () => {
    const [a, b] = pointers.values()
    return Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))
  }
  canvas.onpointerdown = (e) => {
    if (!ready()) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    tap = pointers.size === 1 ? { x: e.clientX, y: e.clientY } : null
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    const point = pointers.get(e.pointerId)
    if (!point || !ready()) return
    const dx = e.clientX - point.x,
      dy = e.clientY - point.y
    const old = pointers.size === 2 ? pinch() : 0
    if (tap && Math.hypot(tap.x - e.clientX, tap.y - e.clientY) < 4) return
    tap = null
    point.x = e.clientX
    point.y = e.clientY
    if (old) zoom(pinch() / old)
    else if (pointers.size === 1) rotate(dx, dy)
  }
  canvas.onpointerup = (e) => {
    if (pointers.delete(e.pointerId) && ready()) {
      if (tap && lastSample) {
        const r = canvas.getBoundingClientRect()
        focus(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height), true)
        request()
      } else if (!pointers.size) request(true)
    }
    tap = null
  }
  canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId)
    tap = null
  }
  canvas.onwheel = (e) => {
    if (!ready()) return
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.00141))
  }
  shell.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (e.code === 'Tab' || e.code === 'Escape') return
    if (busy) {
      e.preventDefault()
      return
    }
    if (e.code === 'KeyO') {
      e.preventDefault()
      if (!e.repeat) $('wholeSky').click()
      return
    }
    if (e.code === 'KeyP') {
      e.preventDefault()
      if (!e.repeat) e.shiftKey ? dismiss() : save.click()
      return
    }
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return
    if (e.code === 'KeyG' && !e.repeat) $('filmGrid').click()
    if (e.code === 'KeyR' && !e.repeat) reset()
    if (e.code.startsWith('Arrow')) {
      e.preventDefault()
      const d = e.shiftKey ? 31 : 11
      rotate(
        e.code === 'ArrowRight' ? -d : e.code === 'ArrowLeft' ? d : 0,
        e.code === 'ArrowUp' ? d : e.code === 'ArrowDown' ? -d : 0,
      )
    }
  })
  window.addEventListener('resize', () => {
    if (ready()) {
      dimensions()
      request(true)
    }
  })
  return {
    open,
    get active() {
      return shell.open
    },
  }
}
