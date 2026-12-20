import { panoramaButtons } from '../lookouts/taps.js'
import { margin, bearings } from '../lookouts/locations.js'
import { decodeCube } from '../lookouts/rays.js'
import { turn } from '../lookouts/turn.js'
import { spherePrint } from '../lookouts/contact.js'

// The frozen scene stays open behind this modal. Six square renderings
// share its exact eye, instant, lighting and photographic profile. The
// centre of the equirectangular print points where the visitor looked.
const $ = (id) => document.getElementById(id)
const frame = () => new Promise((done) => requestAnimationFrame(done))
const setupHint = 'Save a 360° JPEG or a page that opens in any modern browser.'
const direction = ['north', 'east', 'south', 'west', 'overhead', 'below']
const abort = new Error('Panorama cancelled')
function download(file, name) {
  const a = document.createElement('a')
  const url = URL.createObjectURL(file)
  a.href = url
  a.download = 'Meridian-360-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 45000)
}
export function sphereStudio(paint, restore) {
  const panel = $('wideStudio'),
    look = $('wideLook'),
    back = $('wideBack'),
    size = $('wideSize')
  panoramaButtons(panel)
  const status = $('wideAdvice'),
    shutter = $('wideStart'),
    cancel = $('wideCancel')
  const sheet = $('wideBackground'),
    meter = $('wideProgress'),
    strips = $('wideStrips')
  const heading = $('wideHeading')
  const origin = sheet.getContext('2d', { alpha: false })
  let view,
    controller,
    file,
    viewer,
    filename,
    changed = false,
    rolling = false,
    cancelled = false,
    leaving = false
  if (matchMedia('(pointer:coarse)').matches || navigator.deviceMemory <= 4) size.value = '2048'
  function display(state) {
    panel.dataset.mode = state
    for (const [id, mode] of [
      ['wideSetup', 'setup'],
      ['wideBusy', 'working'],
      ['wideLook', 'ready'],
      ['wideCompose', 'ready'],
      ['wideReticle', 'ready'],
      ['wideExports', 'ready'],
    ])
      $(id).hidden = state !== mode
    sheet.hidden = state === 'ready'
    $('wideScene').scrollTop = 0
    back.title = state === 'working' ? 'Cancel and go back (Esc)' : 'Back to Photo mode (Esc)'
  }
  function clear() {
    controller?.close()
    controller = viewer = file = null
    look.replaceChildren()
    strips.replaceChildren()
    $('wideHeading').textContent = ''
  }
  function dismiss() {
    if (rolling) {
      leaving = true
      stop()
      return
    }
    if (!panel.open) return
    clear()
    view = null
    panel.close()
    sheet.width = sheet.height = 1
    restore(changed)
  }
  function stop() {
    if (!rolling) return
    cancelled = true
    cancel.disabled = true
    $('wideAction').textContent = 'Stopping…'
  }
  function open(opt, canvas) {
    if (panel.open) return
    const place = $('place').textContent.trim() || 'Meridian'
    view = { place, yaw: opt.yaw, pitch: opt.pitch, angle: 77, margin }
    changed = leaving = false
    sheet.width = 640
    sheet.height = Math.max(1, Math.min(1200, Math.round((640 * canvas.height) / canvas.width)))
    origin.drawImage(canvas, 0, 0, sheet.width, sheet.height)
    $('wideCaption').textContent = place
    $('wideError').textContent = ''
    status.textContent = setupHint
    display('setup')
    panel.showModal()
    shutter.focus({ preventScroll: true })
  }
  function check() {
    if (cancelled || !panel.open) throw abort
  }
  async function update(percent, label) {
    meter.value = percent
    if (label) $('wideAction').textContent = label
    await frame()
    check()
  }
  function ready() {
    const cell = String(Date.now())
    filename = size.value + 'x' + +size.value / 2 + '-' + cell
    display('ready')
    const spin = $('wideSpin')
    controller = turn(viewer, look, view, ({ heading: bearing, spinning }) => {
      heading.textContent = bearing
      spin.textContent = spinning ? 'Pause' : 'Auto'
      spin.setAttribute('aria-pressed', String(spinning))
    })
    $('wideHome').onclick = () => controller.home()
    spin.onclick = () => controller.spin()
    status.textContent = 'Drag to turn. The viewer opens at the angle you choose here.'
    look.focus({ preventScroll: true })
  }
  shutter.onclick = async () => {
    if (rolling || !panel.open || panel.dataset.mode !== 'setup') return
    rolling = true
    cancelled = leaving = false
    cancel.disabled = false
    display('working')
    meter.value = 0
    $('wideAction').textContent = 'Locking the exposure…'
    status.textContent = 'The world will stay still while the camera turns.'
    cancel.focus({ preventScroll: true })
    const width = +size.value
    // Reserve 25 percent headroom over one quarter of the final width.
    // All faces carry real overlap past the 90° edges.
    const n = (width * 5) / 16
    const faces = [],
      images = [],
      thumbs = []
    const strip = document.createElement('canvas')
    strip.width = strip.height = n
    const ctx = strip.getContext('2d', { willReadFrequently: true, alpha: false })
    for (let i = 0; i < 6; i++) {
      const thumb = document.createElement('canvas')
      thumb.width = thumb.height = 84
      strips.appendChild(thumb)
      thumbs.push(thumb)
    }
    try {
      await frame()
      for (let i = 0; i < 6; i++) {
        await update(i * 10, 'Looking ' + direction[i] + ' · ' + (i + 1) + ' of 6')
        await frame()
        check()
        changed = true
        // WebGL's default canvas can be discarded at the next present.
        // Copy immediately, before yielding for any work on the CPU.
        const source = paint(n, bearings[i], margin)
        ctx.drawImage(source, 0, 0)
        const thumb = thumbs[i].getContext('2d')
        thumb.imageSmoothingQuality = 'high'
        thumb.drawImage(strip, 0, 0, 84, 84)
        faces.push(new Uint32Array(ctx.getImageData(0, 0, n, n).data.buffer))
        images.push(strip.toDataURL('image/webp', 0.952))
        if (images[i].length < 96) throw Error('Could not encode a face')
      }
      await update(60, 'Joining the six views…')
      viewer = decodeCube(null, { faces, n })
      file = await spherePrint(viewer, view, width, (k) =>
        update(60 + 37 * k, k === 1 ? 'Writing the panorama…' : null),
      )
      check()
      view.faces = images
      await update(100, 'Your panorama is ready')
      ready()
    } catch (error) {
      clear()
      if (error !== abort) {
        console.error(error)
        $('wideError').textContent = 'The camera ran out of room. Try a smaller image size.'
      } else $('wideError').textContent = ''
      if (!leaving) {
        display('setup')
        status.textContent = setupHint
        shutter.focus({ preventScroll: true })
      }
    } finally {
      strip.width = strip.height = 1
      rolling = false
      if (leaving) dismiss()
    }
  }
  $('wideJPG').onclick = () => {
    if (!file) return
    download(file, filename + '.jpg')
    status.textContent = 'The JPEG opens as a sphere in a 360° photo app.'
  }
  $('wideHTML').onclick = () => {
    if (!view?.faces || !controller) return
    const [w, h, f, yaw, pitch] = controller.pose()
    const angle = (2 * Math.atan(Math.max(w, h * 0.948) / (2 * f)) * 180) / Math.PI
    const data = JSON.stringify({ ...view, yaw, pitch, angle }).replaceAll('<', '\\u003c')
    const text = SPHERE_PAGE.replace('__PHOTOGRAPH__', () => data)
    download(new Blob([text], { type: 'text/html' }), filename + '.html')
    status.textContent = 'Open the saved HTML in a browser to look around offline.'
  }
  back.onclick = dismiss
  cancel.onclick = stop
  panel.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (rolling) stop()
    else dismiss()
  })
  panel.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (e.code === 'KeyP' && file) {
      e.preventDefault()
      $('wideJPG').click()
    }
  })
  return open
}
