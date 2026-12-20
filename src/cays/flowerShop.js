import { turntable, glass, frameHead, hitFlower, slots } from './floristLens.js'
import {
  petals,
  vases,
  stems,
  letters,
  glazes,
  copyFlowers,
  flowerScore,
  journal,
  offer,
  deliver,
  mod,
  fileGarden,
  atCounter,
  flowerAt,
} from './floristry.js'
import { florist } from './calls.js'
import { rideLight, numeral } from '../peach/decals.js'
import { tissue, rosette, hex } from './seedPackets.js'
import { sendCard } from './flowerPost.js'
const { min, max, hypot, log, round } = Math
const code = [
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'Digit8',
  'Digit9',
  'Digit0',
  'Minus',
  'Equal',
]
function shop(site, label) {
  return {
    label,
    sound: true,
    pastime: { name: site.name || letters[site.i].garden, site, launch: flowerShop },
  }
}
export function flowerAction(x, z) {
  const here = atCounter(x, z)
  if (here) return shop(here, 'Arrange flowers')
  const q = flowerAt(x, z)
  if (!q) return
  if (q.i === journal.parcel) return shop(q, 'Place flowers for ' + letters[q.i].who)
  if (journal.gifts[q.i]) return shop(q, 'Read the garden note')
  if (journal.parcel == null) return { label: 'Find the flower shop', pin: florist }
}
function completed() {
  return journal.gifts.filter(Boolean).length
}
export function flowerShop(env) {
  const { root, spot, input, $, text, settings, leave, reduced, savePrint, guide } = env
  const v = spot.site
  const stand = !!v.stall
  const accepted = !stand && deliver(v.i)
  if (accepted) {
    fileGarden(journal)
    env.paper?.(true)
  }
  const c = turntable(v, stand ? journal.draft : journal.gifts[v.i], reduced)
  root.className = 'stationer' + (stand ? ' arranging' : ' visiting')
  root.innerHTML = tissue(c)
  const light = rideLight(env)
  const isTouch = matchMedia('(pointer:coarse)').matches
  const marker = $('fpMarker')
  const windowSlot = $('fpMail')
  const show = $('pkShow')
  show.hidden = true
  const controls = [...root.children].filter((n) => n !== windowSlot && n !== show)
  const clicks = new Map()
  let mail = false,
    id = journal.parcel ?? journal.request,
    trace,
    updated = true,
    drag,
    caption,
    until = 0,
    arranged = false
  const button = (k, fn) => {
    const elem = $('pk' + k)
    if (elem)
      elem.onclick = () => {
        fn()
        display()
      }
  }
  const feedback = (s, t = 2.7) => {
    caption = s
    until = c.t + t
  }
  function home() {
    root.focus({ preventScroll: true })
  }
  function toggle() {
    c.hidden = !c.hidden
    c.revision = (c.revision || 0) + 1
    root.classList.toggle('fpQuiet', c.hidden)
    for (const q of controls) q.hidden = c.hidden
    show.hidden = !c.hidden
    home()
    updated = true
  }
  function refresh() {
    if (!stand) {
      const { i } = v,
        who = letters[i].who
      const complete = flowerScore(c.q, i) === 2
      const note = complete
        ? letters[i].reply
        : 'These belong here. When the jets come on the petals catch all the light.'
      text('fpStatus', (complete ? '✦   ' : '') + who + '   /   ' + completed() + ' of 7 gardens')
      text('fpReply', '“' + note + '”')
      return
    }
    for (let i = 0; i < 4; i++)
      $('pkBand' + i).setAttribute('aria-pressed', String(c.single == null && c.group === i))
    for (let i = 0; i < petals.length; i++)
      $('pkStem' + i).setAttribute('aria-pressed', String(c.active === i))
    $('pkUndo').disabled = !c.undo.length
    $('pkVessel').lastElementChild.textContent = vases[c.q.vase]
    $('pkVessel').title = vases[c.q.vase] + ' · Change vase (F)'
    $('pkVessel').setAttribute('aria-label', $('pkVessel').title)
    const glaze = glazes[c.q.glaze]
    $('pkGlaze').firstElementChild.style.background = hex(glaze[1])
    $('pkGlaze').title = glaze[0] + ' · Change glaze (C)'
    $('pkGlaze').setAttribute('aria-label', $('pkGlaze').title)
    $('pkPost').lastElementChild.textContent = 'Letters   ' + completed() + '/7'
    const spec = c.single == null ? slots[c.group] : 'Stem ' + numeral(c.single + 1)
    const colors = stems.filter((k) => c.includes(k)).map((k) => c.q.flowers[k.i])
    const kind = colors.every((i) => i === c.active) ? petals[c.active].name : 'Mixed flowers'
    text('fpKind', spec + '  ·  ' + kind)
    if (!mail) return
    const request = letters[id]
    const { who, garden, a, b, story, island } = request
    text('fpIndex', numeral(id + 1) + ' / 07   ·   ' + island)
    text('fpGarden', garden)
    text('fpLetter', '“' + story + '”   — ' + who)
    for (const [i, k] of [a, b].entries()) {
      const n = $('fpNeeds').children[i],
        has = c.q.flowers.includes(k)
      n.classList.toggle('chosen', has)
      n.innerHTML = rosette(k) + '<strong>' + petals[k].name + '</strong>' + (has ? '✓' : '')
    }
    const match = flowerScore(c.q, id) === 2
    const parcel = journal.parcel
    const note = journal.gifts[id]
      ? 'Replace the flowers here? '
      : parcel != null && parcel !== id
        ? 'Switch deliveries? '
        : ''
    text(
      'fpCall',
      note +
        (match
          ? 'Both favourites included. Place them at the fountain with X.'
          : 'Add both favourites for a personal reply, or bring your own design.'),
    )
  }
  function display() {
    if (!env.p.pastime) return
    if (updated) {
      refresh()
      updated = false
    }
    light.update()
    if (c.hidden) return
    let label = c.t < until ? caption : ''
    if (!label && c.t < 14 && !mail) {
      if (input.active)
        label = stand
          ? 'A   Change flower    ·    LB / RB   Ring    ·    Start   Letters'
          : 'Left stick   Turn    ·    X   Change view'
      else if (isTouch)
        label = stand ? 'Tap a flower to edit it   ·   Drag to turn' : 'Drag to turn   ·   Pinch to zoom'
      else
        label = stand
          ? 'Click a flower   ·   Drag to turn   ·   V   View   ·   G   Letters'
          : 'Drag to turn   ·   V   View   ·   J   Postcard'
    }
    text('fpTip', label)
    if (c.single == null || !trace || mail) marker.hidden = true
    else {
      const a = frameHead(c, trace, stems[c.single])
      const d = round(max(32, 2.214 * a.r))
      marker.hidden = false
      marker.style.width = marker.style.height = d + 'px'
      marker.style.transform =
        'translate(' + (a.x - d * 0.5).toFixed(2) + 'px,' + (a.y - d * 0.5).toFixed(2) + 'px)'
    }
  }
  function lettersPanel(on = true) {
    clean()
    if (c.hidden) toggle()
    mail = on
    windowSlot.hidden = !on
    root.classList.toggle('writing', on)
    for (const child of controls) child.inert = on
    if (on) $('pkBack').focus({ preventScroll: true })
    else home()
    updated = true
  }
  function cycle(n) {
    id = mod(id + n, letters.length)
    updated = true
  }
  function finish(travel) {
    const call = offer(c.q, id)
    env.paper?.(false)
    fileGarden(journal)
    arranged = true
    leave()
    guide(call, travel, 'Flowers for ' + letters[id].who + '  ·  X by the fountain')
  }
  function goBack() {
    leave()
    guide(florist, true, 'Tulip  ·  X to arrange flowers')
  }
  function replace(ok) {
    updated = true
    if (ok) {
      c.revision = (c.revision || 0) + 1
      env.stemSound?.(c.active)
    }
  }
  function pickBand(group) {
    c.choose(group)
    updated = true
  }
  function press(k) {
    if (mail) {
      if (k === 'KeyG' || k === 'Backspace') lettersPanel(false)
      else if (k === 'KeyQ' || k === 'ArrowLeft') cycle(-1)
      else if (k === 'KeyE' || k === 'ArrowRight') cycle(1)
      else if (k === 'KeyR') replace(c.mix(id, true))
      else if (k === 'KeyT') return finish(false)
      else if (k === 'Space' || k === 'Enter') return finish(true)
      display()
      return
    }
    if (k === 'KeyH') toggle()
    else if (k === 'KeyL') light.toggle()
    else if (k === 'KeyJ') {
      sendCard(c, $('game'), settings.hour, trace)
      feedback('Postcard prepared   ·   PNG')
    } else if (k === 'KeyK') {
      const n = savePrint($('game'), null, { name: spot.name, label: spot.name + ' · Lantern Islands' })
      feedback('Photo ' + numeral(n) + ' saved to your album')
    } else if (k === 'KeyG' || k === 'Enter') {
      if (!stand) return goBack()
      lettersPanel()
    } else if (k === 'KeyV') {
      c.style(c.view + 1)
      feedback(['Portrait', 'Overhead', 'Close detail'][c.view], 1.18)
    } else if (stand) {
      const i = code.indexOf(k)
      if (k === 'KeyQ' || k === 'KeyE') pickBand(c.group + (k === 'KeyE' ? 1 : -1))
      else if (k === 'KeyF') replace(c.pot())
      else if (k === 'KeyC') {
        replace(c.colour())
        feedback(glazes[c.q.glaze][0], 1.22)
      } else if (k === 'KeyR') replace(c.mix(id))
      else if (k === 'KeyZ' || k === 'Backspace') replace(c.back())
      else if (k === 'Space') replace(c.insert(c.active + 1))
      else if (k === 'BracketLeft' || k === 'BracketRight') {
        c.pick(mod(c.focus + (k === 'BracketLeft' ? -1 : 1), stems.length), true)
        updated = true
      } else if (i >= 0) replace(c.insert(i))
    }
    display()
  }
  for (let [k, val] of Object.entries({
    Hide: 'KeyH',
    Show: 'KeyH',
    Sun: 'KeyL',
    Look: 'KeyV',
    Shutter: 'KeyK',
    Card: 'KeyJ',
    Undo: 'KeyZ',
    Glaze: 'KeyC',
    Vessel: 'KeyF',
    Mix: 'KeyR',
    Post: 'KeyG',
    Later: 'KeyE',
    Earlier: 'KeyQ',
    Bring: 'KeyT',
    Go: 'Space',
    Help: 'KeyR',
    Back: 'KeyG',
    Edit: 'KeyG',
    BackTo: 'KeyG',
  }))
    button(k, () => press(val))
  button('End', leave)
  button('Stay', leave)
  button('Audio', () => $('audio').click())
  for (const { id } of petals) button('Stem' + id, () => replace(c.insert(id)))
  for (let k = 0; k < 4; k++) button('Band' + k, () => pickBand(k))
  const zoomPair = () => {
    const [a, b] = clicks.values()
    return b ? max(6, hypot(a.x - b.x, a.y - b.y)) : 0
  }
  function clean() {
    clicks.clear()
    drag = null
  }
  root.onpointerdown = (e) => {
    if (e.button || mail || e.target.closest('button,#fpTray,#fpThanks') || clicks.size > 1) return
    e.preventDefault()
    root.setPointerCapture(e.pointerId)
    const v = { x: e.clientX, y: e.clientY }
    clicks.set(e.pointerId, v)
    drag = clicks.size === 1 ? { ...v } : null
  }
  root.onpointermove = (e) => {
    const prev = clicks.get(e.pointerId)
    if (!prev) return
    let x = e.clientX,
      y = e.clientY
    const k = zoomPair()
    clicks.set(e.pointerId, { x, y })
    if (k) c.zoomBy(log(zoomPair() / k))
    else {
      if (drag && hypot(x - drag.x, y - drag.y) > 6) drag = null
      const r = 2.887 / min(innerHeight, innerWidth)
      c.spinBy((x - prev.x) * r, (y - prev.y) * r)
    }
  }
  root.onpointerup = (e) => {
    if (!clicks.delete(e.pointerId)) return
    if (drag && !clicks.size && trace && stand && !c.hidden) {
      const i = hitFlower(c, trace, e.clientX, e.clientY)
      if (i != null) {
        c.pick(i)
        feedback('Stem ' + numeral(i + 1) + '  ·  Choose a flower', 1.47)
      } else c.choose(c.group)
      updated = true
      display()
    }
    drag = null
  }
  root.onpointercancel = root.onlostpointercapture = (e) => {
    clicks.delete(e.pointerId)
    drag = null
  }
  root.onwheel = (e) => {
    if (mail) return
    e.preventDefault()
    c.zoomBy(-e.deltaY * (e.deltaMode ? 0.031 : 0.00151))
  }
  return {
    kind: 'flowers',
    petal: c,
    display,
    press,
    step(dt) {
      if (!mail) {
        const axis = input.axis()
        c.spinBy((axis[0] + input.right[0]) * dt * 1.92, (axis[1] + input.right[1]) * dt * 1.17)
        c.zoomBy((input.triggers[1] - input.triggers[0]) * dt * 1.631)
      }
      c.step(dt)
    },
    padMenu(hit) {
      if (!mail) return false
      if (hit(1)) press('KeyG')
      else if (hit(2)) press('KeyT')
      else if (hit(4) || hit(14)) press('KeyQ')
      else if (hit(5) || hit(15)) press('KeyE')
      else if (hit(3)) press('KeyR')
      else if (hit(0)) press('Space')
      return true
    },
    padButton(hit) {
      if (hit(8)) press('KeyH')
      if (hit(10)) press('KeyK')
      if (hit(11)) press('KeyC')
    },
    native(e) {
      if (mail && (e.code === 'Escape' || e.code === 'KeyX')) {
        e.preventDefault()
        lettersPanel(false)
        display()
        return true
      }
      return false
    },
    get macroPlane() {
      return trace?.focus || 0
    },
    get iris() {
      return 0.0227
    },
    camera(eye, camera) {
      trace = glass(c, camera.aspect, innerWidth, innerHeight)
      eye.set(trace.x, trace.y, trace.z)
      camera.rotation.set(-trace.pitch, trace.a, 0, 'YXZ')
      camera.fov = trace.fov
      camera.updateProjectionMatrix()
      display()
    },
    stop() {
      if (stand && !arranged && journal.parcel == null) {
        journal.draft = copyFlowers(c.q)
        journal.request = id
        fileGarden(journal)
      }
      light.restore()
      clean()
      root.onlostpointercapture = root.onwheel = null
    },
    blur: clean,
  }
}
