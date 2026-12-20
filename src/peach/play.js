import { art } from '../nocturne/console.js'
import { choose, icon, mast, room, rideLight, numeral } from './decals.js'
import { names } from './press.js'
import { round } from './results.js'
import { initialAim, bench } from './table.js'
import { rideAngle } from './riding.js'
import { gunsight } from './sight.js'
import { stalls } from './sites.js'
import { coupon, takeTicket, prizeName } from './prize.js'
const retry = icon('M3 4v6h6M3.5 9.5a9 9 0 1 1-.1 5')
const help = icon(
  'M12 6v2m0 8v2m-6-6h2m8 0h2m-4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 0a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
)
const collect = icon('M3 5h18v5a2 2 0 1 0 0 4v5H3v-5a2 2 0 1 0 0-4ZM15.6 5v2m0 3v4m0 3v2M9 9v6m-3-3h6')
function board(c) {
  const title = names[c.index]
  return (
    '<canvas id="pkAim" aria-hidden="true"></canvas>' +
    mast(
      '<span id="pkPoints"></span><span id="pkTurn"></span>',
      title + '  ·  Best <span id="pkBest">00</span>',
    ) +
    room('Leave game') +
    '<aside id="pkWon" hidden><canvas id="pkPaper" role="img"></canvas>' +
    '<span id="pkResult" role="status"></span></aside>' +
    '<div class="pk-rail"><div id="pkGauge">' +
    '<div class="pk-band"><b></b><i id="pkPower"></i></div></div>' +
    '<div id="pkMessage" aria-live="polite"></div>' +
    '<div class="pk-bar"><section>' +
    choose('Assist', 'Aim assist', help + '<span>Assist</span>', 'V') +
    choose('Toss', c.star ? 'Throw dart' : 'Throw ring', c.star ? 'Throw dart' : 'Hold to toss', 'Space') +
    choose('Replay', 'Play again', retry + '<span>Again</span>', 'R') +
    '</section><section>' +
    choose('Ticket', 'Save prize ticket', collect, 'W') +
    choose('Photo', 'Save photograph', art.photo, 'K') +
    '</section></div></div>' +
    choose('Show', 'Show controls', art.show, 'H')
  )
}
export function ringing(env) {
  const { root, p, input, spot, text, $, savePrint, leave, reduced } = env
  const id = spot.index
  const q = stalls[id]
  const c = round(id, p.now, reduced)
  const name = names[id]
  root.className = 'peach pk-game'
  root.innerHTML = board(c)
  const light = rideLight(env)
  const toss = $('pkToss'),
    ticket = $('pkTicket'),
    help = $('pkAssist')
  const show = $('pkShow'),
    panel = $('pkWon'),
    paper = $('pkPaper')
  const gauge = $('pkGauge'),
    power = $('pkPower')
  toss.setAttribute('data-hold', 'true')
  const drawTarget = gunsight($('pkAim'))
  const coarse = matchMedia('(pointer: coarse)').matches
  let view,
    ratio,
    hidden = false,
    aiming = null,
    didWin = false
  let fireButton = null
  let triggers = false
  show.hidden = true
  const stock = () => (c.done ? c.points : c.best)
  function getCamera(aspect = innerWidth / innerHeight) {
    if (!view || ratio !== aspect || q.y !== view.y) {
      view = bench(c.star, q, aspect)
      ratio = aspect
    }
    return view
  }
  function guidance() {
    if (c.done) return ''
    if (c.now < c.until) return c.say
    if (c.moving) return ''
    if (!c.left) return ''
    if (c.holding != null) {
      if (c.star || c.assist) return 'Line up your shot  ·  Release to throw'
      return 'Release when the needle reaches gold'
    }
    const pad = input.active
    if (c.assist)
      return (
        (pad ? 'Aim  ·  A to throw' : coarse ? 'Tap a target' : 'Aim  ·  Click or Space') +
        '  ·  Gold scores 3'
      )
    if (c.star)
      return (
        (pad ? 'Aim  ·  A to throw' : coarse ? 'Tap a balloon' : 'Aim  ·  Click or Space') +
        '  ·  Lead the gold balloons'
      )
    return (pad ? 'Hold A' : coarse ? 'Hold a bottle' : 'Hold click or Space') + '  ·  Release on gold'
  }
  function display() {
    if (hidden) return
    light.update()
    drawTarget(c, getCamera())
    const live = c.holding != null
    const charging = live && !c.assist && !c.star
    gauge.hidden = c.done || c.star || c.assist
    if (!gauge.hidden) {
      const amt = live ? c.current : 0.5
      power.style.left = amt * 100 + '%'
      power.classList.toggle('charging', charging)
      power.classList.toggle('gold', charging && amt > 0.414 && amt < 0.586)
    }
    text('pkPoints', c.points + (c.points === 1 ? ' pt' : ' pts'))
    text('pkTurn', c.done ? 'Finish' : c.left + ' ' + c.which + (c.left === 1 ? '' : 's'))
    text('pkBest', numeral(c.best))
    text('pkMessage', guidance())
    text('pkToss', live ? 'Release' : c.star ? 'Throw dart' : c.assist ? 'Toss ring' : 'Hold to toss')
    help.setAttribute('aria-pressed', String(c.assist))
    if (c.done !== didWin) {
      didWin = c.done
      root.classList.toggle('pk-end', c.done)
      if (c.done) {
        coupon(paper, c.star, c.points, c.assisted)
        const label =
          (c.newest ? 'New best  ·  ' : '') +
          (c.points ? 'You won ' + prizeName(c.star, c.points) : 'No points this round')
        text('pkResult', label)
        paper.setAttribute('aria-label', name + ', ' + c.points + ' points. ' + label)
        // Move focus off the throw button before hiding it.
        if (root.contains(document.activeElement)) root.focus({ preventScroll: true })
      }
    }
    toss.hidden = help.hidden = c.done
    ticket.hidden = !c.done && !c.best
    panel.hidden = !c.done
  }
  function hide() {
    hidden = !hidden
    panel.hidden = hidden || !c.done
    root.classList.toggle('isQuiet', hidden)
    show.hidden = !hidden
    panel.hidden = hidden || !c.done
    root.focus({ preventScroll: true })
  }
  function repeat() {
    if (c.holding != null) return
    c.reset()
    aiming = fireButton = null
    if (hidden) hide()
    display()
  }
  function souvenir() {
    if (!c.done && !c.best) {
      c.hint('Finish a round to earn a ticket')
      return
    }
    takeTicket(c, paper, stock(), c.assisted)
    if (!c.done) c.hint('Saving your best ticket')
  }
  function nudge(sign) {
    if (!c.canThrow) return
    let j = 0,
      d = Infinity
    for (let m of c.list) {
      const gap = Math.hypot(m.x - c.aim.x, m.y - c.aim.y, m.z - c.aim.z)
      if (gap < d) {
        d = gap
        j = m.id
      }
    }
    for (let i = 0; i < c.list.length; i++) {
      j = (j + sign + c.list.length) % c.list.length
      if (c.star && c.list[j].hits) continue
      const { x, y, z } = c.list[j]
      c.aimAt({ x, y, z })
      break
    }
  }
  function press(code) {
    if (code === 'KeyH') hide()
    else if (code === 'KeyL') light.toggle()
    else if (code === 'KeyC' && c.canThrow) c.aimAt(initialAim(c.star))
    else if (code === 'KeyW') souvenir()
    else if (code === 'KeyK') {
      const n = savePrint($('game'), null, { name, label: name + ' · Peach Oaks' })
      c.hint('Photograph ' + numeral(n) + '  ·  Saved to your album')
    } else if (code === 'KeyV' && c.toggle()) c.hint(c.assist ? 'Assist on  ·  Tap to throw' : 'Open play')
    else if (code === 'KeyQ' || code === 'KeyE') nudge(code === 'KeyQ' ? -1 : 1)
    else if (code === 'KeyR') repeat()
    else if (code === 'Enter' || code === 'Space') {
      if (c.done) return repeat()
      const pad = !input.down(code)
      const source = pad ? 'pad' : code
      if (c.begin(source) && pad && code === 'Enter') c.fire(source)
    }
    display()
  }
  function release(code) {
    if (c.holding === code) c.fire(code)
  }
  $('pkEnd').onclick = leave
  $('pkAudio').onclick = () => {
    $('audio').click()
    display()
  }
  for (let [id, code] of Object.entries({
    Sun: 'KeyL',
    Hide: 'KeyH',
    Show: 'KeyH',
    Assist: 'KeyV',
    Ticket: 'KeyW',
    Replay: 'KeyR',
    Photo: 'KeyK',
  }))
    $('pk' + id).onclick = () => press(code)
  function point(e) {
    if (hidden || !c.canThrow || e.target.closest?.('button')) return
    c.aimAt(getCamera().pick(e.clientX / innerWidth, e.clientY / innerHeight))
  }
  root.onpointerdown = (e) => {
    if (e.button !== 0 || e.target.closest('button') || hidden || aiming != null || c.done) return
    e.preventDefault()
    root.focus({ preventScroll: true })
    root.setPointerCapture(e.pointerId)
    aiming = e.pointerId
    point(e)
    c.begin(e.pointerId)
    display()
  }
  root.onpointermove = (e) => {
    if (e.pointerId === aiming || (aiming == null && e.pointerType === 'mouse' && c.holding === null))
      point(e)
  }
  root.onpointerup = (e) => {
    if (e.pointerId !== aiming) return
    point(e)
    if (c.holding === aiming) c.fire(aiming)
    aiming = null
    display()
  }
  root.onpointercancel = root.onlostpointercapture = (e) => {
    if (e.pointerId !== aiming) return
    aiming = null
    if (c.holding === e.pointerId) c.cancel()
  }
  toss.onpointerdown = (e) => {
    if (e.button !== 0 || fireButton != null || !c.begin('button')) return
    toss.setPointerCapture((fireButton = e.pointerId))
    e.preventDefault()
    display()
  }
  toss.onpointerup = (e) => {
    if (e.pointerId === fireButton) {
      fireButton = null
      if (c.holding === 'button') c.fire('button')
    }
  }
  toss.onpointercancel = toss.onlostpointercapture = (e) => {
    if (e.pointerId !== fireButton) return
    fireButton = null
    if (c.holding === 'button') c.cancel()
  }
  function step(dt) {
    if (c.holding === 'pad' && !input.held) c.fire('pad')
    const trigger = input.triggers[1] > 0.368
    if (trigger && !triggers) c.begin('trigger')
    if (!trigger && triggers && c.holding === 'trigger') c.fire('trigger')
    triggers = trigger
    if (c.canThrow) {
      const [a, b] = input.axis()
      const x = a + input.right[0],
        y = b + input.right[1]
      const fine = input.down('ShiftLeft', 'ShiftRight') || input.triggers[0] > 0.28
      const distance = dt * (fine ? 0.493 : 1.752)
      if (x || y) c.adjust(x * distance, y * distance * (c.star ? 0.691 : 1.12))
    }
    c.advance(dt)
  }
  function blur() {
    c.cancel()
    aiming = fireButton = null
    triggers = false
  }
  function stop() {
    blur()
    root.onlostpointercapture = null
    light.restore()
  }
  function camera(eye, cam) {
    rideAngle(getCamera(cam.aspect).view, eye, cam)
  }
  return {
    throwing: c,
    sounds: c.sounds,
    press,
    release,
    step,
    stop,
    blur,
    camera,
    display,
    padButton(hit) {
      if (hit(10)) press('KeyK')
      else if (hit(11)) press('KeyC')
      else if (hit(8)) press('KeyW')
    },
  }
}
