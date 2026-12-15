// Each range has six labels on each side. Between them the visitor
// remains on foot and sees exactly the same plants, fish and insects.
import { fieldLayout, tableOfContents } from './fieldbook.js'
import { playStation } from './pastimes.js'
import { herbarium, collections } from './taxonomy.js'
import { register, tally, develop, latestPrint, proofSheet, saveCanvas } from './pressed.js'
import { flightOf } from './lepidoptera.js'
const { min, max, cos, sin, PI, atan, hypot, sqrt, exp } = Math
const clamp = (x, l, h) => min(h, max(l, x))
const stops = [
  ['ƒ/2.8', 0.034],
  ['ƒ/5.6', 0.019],
  ['ƒ/11', 0.009],
  ['Deep', 0],
]
const homeZoom = 2.55
const defaults = () => ({ zoom: homeZoom, az: 0.169, el: 0.843 })
export function naturalists(plan) {
  for (let { s, id, crops } of plan.ranges)
    for (let bed of crops) {
      const { species: k, e, card } = bed
      const subject = herbarium[k][0]
      const spot = playStation(
        s,
        e * 0.814,
        card.z,
        'Photograph ' + subject.toLowerCase(),
        'Camera club',
        subject,
        launch,
        -e * PI * 0.5,
        { bed, range: 2.59 },
      )
      spot.at.pitch = -0.294
      spot.at.kind = collections[id][0]
    }
}
// Perspective is set from magnification, holding the short side on
// portrait screens. Keep the near plane in front of the closest wing.
export function macroPose(perch, now, cam, follow, aspect) {
  const b = flightOf(perch, now)
  const x = b.x - b.xMove * (1 - follow)
  const y = b.y - (b.yMove - 0.017 * perch.size) * (1 - follow) + 0.006
  const z = b.z - b.zMove * (1 - follow)
  const angle = perch.angle + cam.az,
    tilt = cam.el
  const scale = homeZoom / cam.zoom
  const d = clamp(0.347 * sqrt(scale), 0.244, 0.688)
  const k = d * cos(tilt)
  const fov = clamp((360 / PI) * atan((0.109 * scale) / (d * clamp(aspect, 0.426, 1))), 17, 104)
  const facing = sin(angle) * b.xMove + cos(angle) * b.zMove
  const offset = cos(tilt) * facing + sin(tilt) * (b.yMove - 0.017 * perch.size)
  return {
    x: x + k * sin(angle),
    y: y + d * sin(tilt),
    z: z + k * cos(angle),
    fov,
    tilt,
    angle,
    d,
    air: b.air > 0.23 && follow > 0.918,
    offset,
  }
}
function launch(env) {
  const { p, spot, root, input, leave, text, $, savePrint, reduced } = env
  const { bed } = spot
  const { perch, species: k } = bed
  const book = register()
  root.className = 'mb'
  root.innerHTML = fieldLayout(bed)
  const finder = root.querySelector('.mb-finder')
  const latest = root.querySelector('.mb-latest')
  const lastImage = $('mbLast').querySelector('img')
  const pages = tableOfContents(env, book)
  const touches = new Map()
  const sounds = []
  const sound = (code) => {
    if (sounds.length < 6) sounds.push([code, bed.id])
  }
  const goal = defaults()
  const current = defaults()
  let stop = 1,
    track = !reduced,
    follow = +track
  let panel = '',
    hidden = false,
    busy = false,
    gone = false
  let notice = 0,
    flash = 0,
    hold = '',
    heldFor = 0,
    pose
  const hint = (s) => {
    text('mbNotice', s)
    $('mbNotice').hidden = false
    notice = 2.43
  }
  function clean() {
    touches.clear()
    heldFor = 0
    hold = ''
  }
  function live() {
    clean()
    root.focus({ preventScroll: true })
  }
  function overlay(which = '', index = k) {
    show(false)
    panel = which
    $('mbManual').hidden = panel !== 'help'
    $('mbAlbum').hidden = panel !== 'album'
    if (panel === 'album') pages.page(index)
    root.classList.toggle('mb-open', !!panel)
    for (let a of finder.children) if (!a.classList.contains('mb-modal')) a.inert = !!panel
    if (panel) {
      $('mbNotice').hidden = true
      notice = 0
    }
    sound('switch')
    live()
  }
  function show(hide) {
    hidden = hide
    finder.hidden = hidden
    $('mbReveal').hidden = !hidden
    live()
  }
  function stats() {
    const { total } = tally(book)
    text('mbTotal', total + '/12')
    text('mbStop', stops[stop][0])
    text('mbFollowLabel', track ? 'Follow' : 'Plant')
    $('mbFollow').setAttribute('aria-pressed', String(track))
    const shot = latestPrint()
    latest.hidden = !shot
    if (shot) lastImage.src = shot.photo
  }
  function setZoom(v) {
    goal.zoom = clamp(v, 0.81, 6.35)
  }
  function rotate(x, y) {
    goal.az += x
    goal.el = clamp(goal.el + y, -0.113, 1.489)
  }
  function recenter() {
    Object.assign(goal, defaults())
    track = true
    stats()
    sound('switch')
  }
  function lock() {
    track = !track
    stats()
    sound('focus')
    hint(track ? 'Following the butterfly' : 'Focus locked on the plant')
  }
  function aperture() {
    stop = (stop + 1) % stops.length
    stats()
    sound('tick')
  }
  function shutter() {
    if (!pose || flash > 0 || panel) return
    const source = $('game')
    const { air } = pose
    const q = develop(source, book, k, air)
    let edition = savePrint?.(source, null, {
      name: herbarium[k][0],
      label: 'East Meadow   ·   Macro   ·   ' + stops[stop][0],
    })
    const success = q.newFlight && q.master
    sound(success ? 'rare' : q.newFlight ? 'record' : 'shutter')
    const msg = success
      ? 'All twelve in flight'
      : q.newFlight
        ? '✦   In flight'
        : q.finished && q.fresh
          ? 'Album complete'
          : 'Photograph ' + String(edition || q.total).padStart(2, '0')
    hint(msg + (q.written ? '   ·   Lightwell Gallery' : '   ·   Session only'))
    flash = 0.156
    if (!reduced) $('mbFlash').hidden = false
    stats()
  }
  async function download(mode) {
    if (busy) return
    busy = true
    try {
      let target, title
      if (mode === 'all') {
        target = await proofSheet(book)
        title = 'A glasshouse album'
      } else {
        const recent = latestPrint()
        const i = mode === 'last' ? recent?.index : pages.index
        if (i == null || !book[i]) return
        title = herbarium[i][0]
        if (recent?.index === i) target = recent.large
        else {
          const a = document.createElement('a')
          a.download = 'Meridian - ' + title + ' - print.jpg'
          a.href = book[i].photo
          document.body.appendChild(a)
          a.click()
          a.remove()
          hint('Print ready')
          return
        }
      }
      const ok = await saveCanvas(target, title)
      if (!gone) hint(ok ? 'Photograph ready' : 'Could not save the photograph')
    } finally {
      busy = false
    }
  }
  function display() {
    if (!hidden && !panel && pose) {
      text('mbFlight', pose.air ? '✦   In flight' : track ? 'At rest' : 'Plant focus')
      text('mbZoom', current.zoom.toFixed(1) + '×')
    }
  }
  function step(dt) {
    if (flash > 0 && (flash -= dt) <= 0) $('mbFlash').hidden = true
    if (notice > 0 && (notice -= dt) <= 0) $('mbNotice').hidden = true
    if (!panel) {
      if (hold) heldFor += dt
      const [x, y] = input.axis()
      const h = input.down('KeyE', 'Equal') - input.down('KeyQ', 'Minus')
      const zoom =
        h +
        input.triggers[1] -
        input.triggers[0] -
        input.right[1] +
        (heldFor > 0.196 ? (hold === 'plus' ? 1 : -1) : 0)
      if (zoom) setZoom(goal.zoom * exp(zoom * dt * 1.311))
      if (x || y || input.right[0]) rotate((x + input.right[0]) * dt * 1.349, -y * dt * 0.971)
    }
    const q = reduced ? 1 : 1 - exp(-dt * (touches.size ? 32 : 17.5))
    for (let key of ['el', 'az', 'zoom']) current[key] += (goal[key] - current[key]) * q
    follow += (Number(track) - follow) * (reduced ? 1 : 1 - exp(-dt * 9.743))
  }
  function press(code) {
    if (panel) {
      if (panel === 'album') {
        if (['ArrowRight', 'KeyD', 'KeyE'].includes(code)) return pages.turn(1)
        if (['ArrowLeft', 'KeyA', 'KeyQ'].includes(code)) return pages.turn(-1)
        if (['ArrowDown', 'KeyS'].includes(code)) return pages.turn(3)
        if (['ArrowUp', 'KeyW'].includes(code)) return pages.turn(-3)
        if (code === 'KeyP') return download('page')
      }
      if (['Enter', 'Space', 'KeyN', 'KeyV', 'KeyR', 'Slash', 'Escape'].includes(code)) overlay()
      return
    }
    if (code === 'Slash') overlay('help')
    if (code === 'KeyN' || code === 'Enter') overlay('album')
    if (code === 'KeyH') show(!hidden)
    if (code === 'KeyF') aperture()
    if (code === 'KeyR') recenter()
    if (code === 'KeyV') lock()
    if (code === 'KeyP') {
      if (latestPrint()) download('last')
      else hint('Take a photograph first')
    }
    if (code === 'Space') shutter()
    if (['KeyE', 'KeyQ'].includes(code)) setZoom(goal.zoom * (code === 'KeyE' ? 1.082 : 1 / 1.082))
  }
  function button(id, fn) {
    $(id).onclick = () => {
      live()
      fn()
    }
  }
  button('mbHelp', () => overlay('help'))
  button('mbReady', () => overlay())
  button('mbExit', leave)
  button('mbBook', () => overlay('album'))
  button('mbBack', () => overlay())
  button('mbReturn', () => overlay())
  button('mbSave', () => download('last'))
  button('mbLast', () => overlay('album', latestPrint()?.index))
  button('mbSheet', () => download('all'))
  button('mbCopy', () => download('page'))
  button('mbFollow', lock)
  button('mbTake', shutter)
  button('mbIris', aperture)
  button('mbReset', recenter)
  button('mbHide', () => show(true))
  button('mbReveal', () => show(false))
  for (let [id, key, d] of [
    ['mbOut', 'minus', -1],
    ['mbIn', 'plus', 1],
  ]) {
    const pad = $(id)
    pad.onpointerdown = (e) => {
      e.preventDefault()
      pad.setPointerCapture(e.pointerId)
      hold = key
      heldFor = 0
      setZoom(goal.zoom * exp(d * 0.157))
    }
    pad.onpointerup =
      pad.onlostpointercapture =
      pad.onpointercancel =
        () => {
          if (hold === key) hold = ''
        }
    pad.onclick = (e) => {
      if (!e.detail) setZoom(goal.zoom * exp(d * 0.157))
    }
  }
  root.onpointerdown = (e) => {
    if (panel || e.target.closest('button') || e.button !== 0) return
    root.setPointerCapture(e.pointerId)
    touches.set(e.pointerId, [e.clientX, e.clientY])
    e.preventDefault()
  }
  root.onpointermove = (e) => {
    const prev = touches.get(e.pointerId)
    if (!prev) return
    const x = e.clientX,
      y = e.clientY
    if (touches.size === 1) {
      const m = 2.19 / min(innerWidth, innerHeight)
      rotate((prev[0] - x) * m, (y - prev[1]) * m)
    } else {
      for (let [id, q] of touches.entries())
        if (id !== e.pointerId) {
          const before = hypot(q[0] - prev[0], q[1] - prev[1])
          const after = hypot(q[0] - x, q[1] - y)
          if (before > 8) setZoom((goal.zoom * after) / before)
          break
        }
    }
    touches.set(e.pointerId, [x, y])
  }
  root.onpointerup = root.onpointercancel = root.onlostpointercapture = (e) => touches.delete(e.pointerId)
  function wheel(e) {
    if (panel) return
    e.stopPropagation()
    e.preventDefault()
    setZoom(goal.zoom * exp(-clamp(e.deltaY * (e.deltaMode ? 14 : 1) * 0.00174, -0.373, 0.373)))
  }
  root.addEventListener('wheel', wheel, { passive: false })
  stats()
  return {
    sounds,
    naturalist: {
      book,
      k,
      goal,
      current,
      perch,
      get pose() {
        return pose
      },
    },
    display,
    step,
    press,
    native(e) {
      if (e.code === 'Escape' && panel) {
        e.preventDefault()
        overlay()
        return true
      }
      return false
    },
    get macroPlane() {
      return pose?.d || 0
    },
    get iris() {
      return stops[stop][1]
    },
    camera(eye, cam) {
      pose = macroPose(perch, p.now, current, follow, cam.aspect)
      const a = pose
      eye.set(a.x, a.y, a.z)
      cam.rotation.set(-a.tilt, a.angle, 0, 'YXZ')
      cam.fov = a.fov
      cam.updateProjectionMatrix()
      display()
    },
    blur: clean,
    stop() {
      gone = true
      clean()
      root.onlostpointercapture = null
      root.removeEventListener('wheel', wheel)
      root.style.removeProperty('--ink')
    },
  }
}
