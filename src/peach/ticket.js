import { stunts } from './trapeze.js'
import { icon, choose, numeral, mast, room, rideLight } from './decals.js'
import { ringing } from './play.js'
import { stalls, toBooth } from './sites.js'
import { names } from './press.js'
import { controls } from '../controls.js'
import { common, grounds, wheel, roundabout, platform, tent } from './bearings.js'
import { rideState, rideView, rideAngle, rideTime, saveDial } from './riding.js'
import { art } from '../nocturne/console.js'
const { abs, round, max, hypot } = Math
const hold = icon('M8 5v14M16 5v14')
const run = icon('M7 4v16l12-8z')
const back = icon('M5 5v14M19 5 9 12l10 7Z')
const forward = icon('M19 5v14M5 5l10 7-10 7Z')
const center = icon('M5 12h3m8 0h3M12 5v3m0 8v3m-7-7a7 7 0 1 0 14 0 7 7 0 1 0-14 0')
const shot = icon('M3 7a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM15 10l6-4v12l-6-4')
export const titles = ['The Sun Wheel', 'Flying Mares', 'Violet Comet']
function panel(c) {
  const n = c.ride
  return (
    mast(
      titles[n],
      n === 2 ? 'Flying trapeze' : 'Peach Oaks  ·  ' + (n ? 'Horse' : 'Car') + ' ' + numeral(c.slot + 1),
    ) +
    room(n === 2 ? 'Leave show' : 'Leave ride') +
    '<div class="pk-rail">' +
    '<div id="pkMessage" aria-live="polite"></div><div class="pk-bar">' +
    '<section class="pk-motion">' +
    choose('Prev', n === 2 ? 'Previous trick' : 'Previous quarter', back, 'Q') +
    choose('Pause', n === 2 ? 'Pause show' : 'Pause ride', hold, 'Space') +
    choose('Next', n === 2 ? 'Next trick' : 'Next quarter', forward, 'E') +
    choose('Gear', n === 2 ? 'Show speed' : 'Ride speed', '1×', 'R') +
    '</section><section class="pk-views">' +
    choose('View', 'Change camera', shot + '<span>' + c.views[0] + '</span>', 'V') +
    choose('Center', 'Reset view', center, 'C') +
    choose('Photo', 'Save photograph', art.photo, 'K') +
    '</section></div></div>' +
    '<aside class="pk-position"><div><span id="pkTick"></span></div><b id="pkHeight"></b></aside>' +
    choose('Show', 'Show controls', art.show, 'H')
  )
}
export function rideAction(p) {
  if (
    p.mode !== 'walk' ||
    p.wet ||
    p.match ||
    p.pod ||
    p.pastime ||
    p.deck ||
    p.lift ||
    p.climb ||
    p.tram ||
    p.streetcar ||
    p.chimes ||
    p.derby ||
    p.yard ||
    p.scope ||
    p.cafeSeat ||
    p.tasting ||
    p.y > 115 ||
    !grounds(p.x, p.z)
  )
    return
  const x = p.x - common.x,
    z = p.z - common.z
  if (abs(z - tent.z) < 3.166 && x > tent.x + 6 && x < tent.x + 18.174) return action(2)
  if (z > 16.887 && z < 23.644) {
    const index = x < wheel.x ? 4 : 5
    const [u, v] = toBooth(stalls[index], x, z)
    if (abs(u) < 3.015 && v > 1.629 && v < 5.734) {
      const name = names[index]
      return { label: 'Play ' + name, sound: true, pastime: { name, index, launch: ringing } }
    }
  }
  const dx = abs(x - wheel.x),
    dz = z - wheel.z
  if ((dz > 1.68 && dz < 8.3 && dx < 11.547) || (dz > 7.7 && dz < 14.31 && dx < 4.912)) return action(0)
  if (hypot(x - roundabout.x, z - roundabout.z) < 11.732) return action(1)
}
export function action(index) {
  const label = index === 2 ? 'Watch trapeze' : index ? 'Ride carousel' : 'Ride wheel'
  return { label, sound: true, pastime: { launch: startRide, name: titles[index], index } }
}
export function startRide(env) {
  const { p, spot, input, root, $, text, savePrint, leave, reduced } = env
  const id = spot.index
  const c = rideState(id, rideTime(p, p.now, id), reduced)
  root.className = 'peach'
  root.innerHTML = panel(c)
  const sunset = rideLight(env)
  const tick = $('pkTick'),
    lens = $('pkView').querySelector('span'),
    pause = $('pkPause')
  const show = $('pkShow')
  show.hidden = true
  const coarse = matchMedia('(pointer: coarse)').matches
  let message = '',
    until = 0,
    before,
    shown
  const fingers = new Map()
  const hint = (m) => {
    message = m
    until = c.elapsed + 2.65
  }
  const showtime = id === 2
  const what = showtime ? 'show' : 'ride'
  if (c.paused) hint(showtime ? 'Show paused  ·  Play when ready' : 'Ride paused  ·  Play when ready')
  function update() {
    if (c.hidden) return
    sunset.update()
    if (before !== c.paused) {
      before = c.paused
      pause.innerHTML = c.paused ? run : hold
      pause.title = (c.paused ? 'Play' : 'Pause') + ' ' + what + ' (Space)'
      pause.setAttribute('aria-label', pause.title)
      pause.setAttribute('aria-pressed', String(c.paused))
    }
    if (shown !== c.view) {
      shown = c.view
      lens.textContent = c.views[c.view]
    }
    text('pkGear', (showtime ? ['1', '½', '¼', '⅛'][c.rate] : c.factor) + '×')
    const p = c.progress
    const height = id ? round(100 * p) : round(c.carriage.y - wheel.shoe - platform)
    text('pkHeight', showtime ? 'Act ' + numeral(c.carriage.number + 1) : height + (id ? '%' : ' m'))
    tick.style.transform = 'rotate(' + round(3600 * p) * 0.1 + 'deg)'
    const line =
      c.elapsed < until
        ? message
        : input.active
          ? 'A  Pause   ·   X  View   ·   Y  Speed   ·   B  Leave'
          : c.paused
            ? 'Paused   ·   Drag to look around'
            : showtime
              ? c.elapsed < 4
                ? 'Skip to a trick   ·   V  View   ·   R  Slow motion'
                : stunts[c.carriage.number]
              : c.elapsed < 9
                ? coarse
                  ? 'Drag to look   ·   Pinch to zoom'
                  : 'Drag to look   ·   V  View   ·   L  Lights   ·   K  Photo'
                : ''
    text('pkMessage', line)
  }
  function hidden() {
    c.hidden = !c.hidden
    root.classList.toggle('isQuiet', c.hidden)
    show.hidden = !c.hidden
    root.focus({ preventScroll: true })
  }
  function photo() {
    const n = savePrint($('game'), null, { name: titles[id], label: 'Peach Oaks · ' + c.views[c.view] })
    hint('Photograph ' + numeral(n) + '  ·  Saved to your album')
  }
  function view(i) {
    c.select(i)
    hint(c.views[c.view] + ' view')
  }
  function press(code) {
    if (code === 'Space' || code === 'Enter') {
      c.toggle()
      hint(c.paused ? 'Paused' : showtime ? 'Show resumed' : 'Ride resumed')
    } else if (code === 'KeyV') view(c.view + 1)
    else if (code === 'KeyC') {
      c.center()
      hint('Centred')
    } else if (code === 'KeyH') hidden()
    else if (code === 'KeyK') photo()
    else if (code === 'KeyL') sunset.toggle()
    else if (code === 'KeyQ' || code === 'KeyE') {
      c.advance(code === 'KeyQ' ? -1 : 1)
      if (showtime) hint(stunts[c.carriage.number])
    } else if (code === 'KeyR') {
      c.gear()
      hint('Speed  ·  ' + c.factor + '×')
    } else if (/^Digit[1-5]$/.test(code)) view(+code.at(-1) - 1)
    update()
  }
  const actions = {
    Prev: 'KeyQ',
    Next: 'KeyE',
    Gear: 'KeyR',
    Pause: 'Space',
    View: 'KeyV',
    Center: 'KeyC',
    Photo: 'KeyK',
    Hide: 'KeyH',
    Show: 'KeyH',
    Sun: 'KeyL',
  }
  for (let [id, code] of Object.entries(actions)) $('pk' + id).onclick = () => press(code)
  $('pkEnd').onclick = leave
  $('pkAudio').onclick = () => {
    $('audio').click()
    update()
  }
  const length = () => {
    const [a, b] = fingers.values()
    return a && b ? max(6, hypot(a.x - b.x, a.y - b.y)) : 0
  }
  root.onpointerdown = (e) => {
    if (e.target.closest('button') || e.button !== 0) return
    e.preventDefault()
    root.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    root.classList.add('holding')
  }
  const cancel = (e) => {
    fingers.delete(e.pointerId)
    if (!fingers.size) root.classList.remove('holding')
  }
  root.onpointerup = root.onpointercancel = root.onlostpointercapture = cancel
  root.onpointermove = (e) => {
    const p = fingers.get(e.pointerId)
    if (!p) return
    const l = length()
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    if (l) c.focus(Math.log(length() / l))
    else {
      const s = ((e.pointerType === 'touch' ? 0.00521 : 0.00326) * controls.look) / 100
      c.look(s * dx, (controls.inverted ? s : -s) * dy)
    }
  }
  root.onwheel = (e) => {
    e.preventDefault()
    c.focus(-0.00172 * e.deltaY * (e.deltaMode ? 16 : 1))
  }
  function step(dt) {
    c.tick(dt)
    const [x, y] = input.axis()
    const u = x + input.right[0],
      v = y + input.right[1]
    if (u || v) c.look(u * dt * 1.62, (controls.inverted ? v : -v) * dt * 1.231)
    const z =
      input.triggers[1] -
      input.triggers[0] +
      input.down('Equal', 'NumpadAdd') -
      input.down('Minus', 'NumpadSubtract')
    if (z) c.focus(z * dt * 1.629)
  }
  function clear() {
    fingers.clear()
    root.classList.remove('holding')
  }
  function stop() {
    saveDial(p, c)
    sunset.restore()
    root.onwheel = root.onlostpointercapture = null
    clear()
  }
  function camera(eye, cam) {
    rideAngle(rideView(c, cam.aspect), eye, cam)
  }
  return {
    fair: c,
    press,
    display: update,
    step,
    stop,
    camera,
    blur: clear,
    padButton(hit) {
      if (hit(10)) press('KeyK')
      else if (hit(11)) press('KeyC')
      else if (hit(8)) press('KeyH')
    },
  }
}
