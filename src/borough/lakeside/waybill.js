import { recordPage } from './duty.js'
import { depotBook } from './practice.js'
import { bell } from '../../bell/survey.js'
import { platforms, tramAt } from '../line.js'
import { step } from '../axis.js'
import { punched, impressions, cardFor } from './punch.js'
import { keepTicket } from './ticket.js'
import { localPrint, faceplates } from './plates.js'
import { boarding, departureBoard, durationTo, lineTime, journeyStart } from './conductor.js'
import { boardAt, callFor, jumpLine, lineAction } from './passage.js'
const { max, atan2, ceil, sin } = Math
const $ = (id) => document.getElementById(id)
const pad = (n) => String(n).padStart(2, '0')
const length = (t) => Math.floor(ceil(t) / 60) + ':' + pad(ceil(t) % 60)
const notices = [
  'Cross under the iron arches to the orrery fountain. Find the grand piano, the parcel counter and the darkroom in the Exchange.',
  'Through the north doors, follow the rails into the Palm Court. The clock hangs directly over the fountain.',
  'Leave the island for the shop windows along the esplanade. Inside, look down at the counters for things to try.',
  'The road to the lake cuts across the old district here. Look back toward the towers on the climb to the Exchange.',
  'At the western turn, the city meets the fields by the water. Look through the tall windows as the car follows the curve.',
  'The southbound curve opens onto a long straight stretch through the brick workshops beside the lake.',
  'The car climbs the long slope on the way back to the Exchange. Try the view over the controls in the front cab.',
  'One stop to Central. Take the express lift from the Exchange to the Dawn Garden for a view over the whole district.',
]
export const stopPins = platforms.map((stop) => {
  const [u, v] = step(stop.p, stop.v, -8.028, 2.459)
  return {
    name: stop.name,
    kind: 'Lakeside Line',
    x: bell.x + u,
    z: bell.z + v,
    yaw: atan2(stop.v[0], -stop.v[1]) - 0.314,
    pitch: -0.024,
    stop: stop.index,
  }
})
export function lineMenu({ p, U, settings, go, pin, say }) {
  const list = $('stopList'),
    menu = $('menu')
  const ride = $('rideLine'),
    skip = $('skipLine'),
    save = $('saveTicket')
  const sheet = () => U.linePlates.value.image
  const buttons = platforms.map((d) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.innerHTML =
      '<span class="stopDot">' +
      pad(d.index + 1) +
      '</span><span class="name">' +
      d.name +
      '<small>' +
      d.nearby +
      '</small></span><em></em>'
    b.onclick = () => select(d)
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        const next =
          e.key === 'ArrowDown'
            ? b.nextElementSibling || list.firstChild
            : b.previousElementSibling || list.lastChild
        next.click()
        next.focus()
      }
    })
    return b
  })
  function hide(text) {
    menu.close()
    if (text) say(text)
  }
  const log = recordPage(p, say, hide)
  function nextStop(mode) {
    const d = chosen
    if (p.streetcar?.training?.active) {
      if (mode) return hide('Arrived at ' + jumpLine(p, d.index))
      const note = lineAction(p).use()
      if (d === origin && standing) return hide(note)
      return hide(callFor(p, d.index))
    }
    if (!origin) {
      if (!mode) {
        hide()
        return go(stopPins[d.index])
      }
      return
    }
    const here = d === origin && standing
    if (p.streetcar?.transfer) return hide()
    if (!p.streetcar) {
      if (here) return hide(boardAt(p))
      const text = boardAt(p, d.index)
      if (!mode || !p.streetcar) return hide(text)
    } else {
      if (here) return hide(lineAction(p).use())
      const set = p.streetcar.ticket === d.index
      if (!mode) return hide(callFor(p, d.index))
      if (!set) callFor(p, d.index)
    }
    hide('Arrived at ' + jumpLine(p, d.index))
  }
  ride.onclick = () => nextStop(false)
  skip.onclick = () => nextStop(true)
  $('logSave').onclick = () =>
    keepTicket(
      sheet(),
      cardFor(p),
      settings.hour,
      $('lithograph'),
      () => {
        $('logSave').textContent = 'Card ready'
      },
      depotBook(p),
    )
  $('pinStop').onclick = () => {
    hide()
    pin(stopPins[chosen.index])
  }
  save.onclick = () =>
    keepTicket(sheet(), cardFor(p), settings.hour, $('lithograph'), () => {
      save.querySelector('span').textContent = 'Pass ready'
    })
  let origin, chosen, standing, times, waiting
  function select(d) {
    chosen = d
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(d.index === i)))
    const poster = localPrint[d.index]
    const graphic = $('lithograph').getContext('2d')
    const extra = poster - faceplates.length
    if (extra < 0) graphic.drawImage(sheet(), ...faceplates[poster], 0, 0, 384, 576)
    else graphic.drawImage(U.lithos.value.image, extra * 384, 0, 384, 576, 0, 0, 384, 576)
    save.title = 'Save a PNG pass with the ' + d.name + ' print'
    save.querySelector('span').textContent = 'Keep pass'
    $('printedNumber').textContent = 'Stop ' + pad(d.index + 1) + '  /  ' + d.nearby
    $('stopName').textContent = d.name
    $('stopNotes').textContent = notices[d.index]
    const here = origin === d && standing
    const trip = times[d.index]
    $('stopTime').textContent = here
      ? waiting > 0
        ? 'Next car in ' + length(waiting)
        : 'Car at platform'
      : origin
        ? 'Arrive in ' + length(trip)
        : 'Line 1 · Stop ' + pad(d.index + 1)
    const on = p.streetcar
    ride.disabled = skip.disabled = !!on?.transfer
    skip.hidden = !origin || here
    ride.textContent = on?.transfer
      ? 'Back to trip'
      : !origin
        ? 'Visit platform'
        : here
          ? on
            ? 'Step off'
            : waiting > 0
              ? 'Wait for car'
              : 'Board'
          : on?.ticket === d.index
            ? 'Stay aboard'
            : 'Ride here'
    if (on?.training?.active) ride.textContent = here ? 'Hand back' : 'Ride along'
    skip.textContent = on?.training?.active ? 'End & skip' : 'Skip ahead'
    const record = log.select(d)
    $('timesLabel').textContent = record ? 'Best' : origin ? 'Time' : 'Stop'
    const book = record ? depotBook(p) : null
    for (let [i, b] of buttons.entries()) {
      const at = standing && i === origin?.index
      const value = book?.best[i]
      b.querySelector('em').textContent = record
        ? value
          ? (value >= 80 ? '✓ ' : '') + value
          : '–'
        : at
          ? 'Here'
          : origin
            ? length(times[i])
            : '›'
    }
    $('pinStop').title = 'Pin ' + d.name
  }
  return function open(initial) {
    const q = p.streetcar
    const d = departureBoard(p)
    const card = cardFor(p)
    origin = q?.event.here ?? d?.stop
    standing = !q || boarding(q.event)
    waiting = d && !d.ready ? max(0.01, d.seconds + journeyStart) : 0
    const from = q?.event || (d ? tramAt(lineTime(p) + waiting, d.id) : null)
    log.reset(() => select(chosen))
    const selected = platforms[initial] || platforms[q?.ticket] || from?.next || platforms[0]
    const first = origin ? (origin.index + Number(!standing)) % 8 : 0
    const stamps = impressions(card)
    $('originPoint').textContent = q
      ? 'Car ' + (151 + q.id) + '  /  ' + (q.event.dwell ? 'At stop' : 'Running')
      : d
        ? 'From ' + d.stop.name
        : 'Choose a platform'
    $('timesLabel').textContent = origin ? 'Time' : 'Stop'
    save.querySelector('span').textContent = 'Keep pass'
    $('punchCount').textContent = stamps === 8 ? 'Full circuit · 8 of 8' : stamps + ' of 8 stops punched'
    $('journeyHint').textContent =
      stamps === 8
        ? 'All eight marks. Your pass records ' +
          card.rides +
          ' rides and ' +
          (card.metres / 1000).toFixed(2) +
          ' km on the line.'
        : 'Board or step off at each stop to punch your pass. Keep a copy with the line map and your travel record.'
    $('receipts').replaceChildren(
      ...platforms.map((d, i) => {
        const dot = document.createElement('i')
        dot.textContent = pad(i + 1)
        const collected = punched(card, i)
        dot.title = d.name + (collected ? ' · Punched' : '')
        dot.setAttribute('aria-label', dot.title)
        dot.className = collected ? 'redeemed' : ''
        dot.style.setProperty('--skew', Math.round(18 * sin(i * 4.91 + 1.152)) + 'deg')
        return dot
      }),
    )
    times = platforms.map((d) => (from ? waiting + durationTo(from, d) : 0))
    list.replaceChildren()
    platforms.forEach((_, i) => {
      const j = (first + i) % platforms.length
      const b = buttons[j],
        at = standing && j === origin?.index
      b.classList.toggle('onPass', punched(card, j))
      b.classList.toggle('arrived', at)
      list.append(b)
    })
    select(selected)
  }
}
export function lineHUD(p, text) {
  const q = p.streetcar
  const d = q ? null : departureBoard(p)
  const visible = !!(q || d)
  $('lineOptions').hidden = !visible
  if (!visible) return
  const key = $('lineQ')
  key.disabled = !!q?.transfer
  const t = d ? (d.ready ? d.departure : d.seconds) : q.event.dwell ? q.event.departure : q.event.eta
  text(
    'carETA',
    d
      ? d.ready
        ? 'Board · ' + Math.ceil(max(0, t - 1.71)) + 's'
        : t <= 0.24
          ? 'Arriving'
          : Math.ceil(t) + 's'
      : q.ticket != null
        ? '→ ' + pad(q.ticket + 1)
        : '',
  )
  $('carETA').hidden = !d && q.ticket == null
  const stamp = p.punched
  const recent = stamp && p.now >= stamp.at && p.now - stamp.at < 3.15
  text('lineQword', recent ? stamp.total + ' / 8' : 'Line guide')
}
