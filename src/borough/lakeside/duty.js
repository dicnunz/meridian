// A continuous linear signal strip. The distances shown are surveyed rail
// lengths, so the gold and red sectors still work around the blind bends.
import { depotBook, qualified, advice, stopLine, callDistance, lastSignal } from './practice.js'
import { drivingTurn } from './passage.js'
const { min, max, round, ceil } = Math
const $ = (id) => document.getElementById(id)
let touchDisplay
const coarse = () => (touchDisplay ??= matchMedia('(pointer:coarse)')).matches
const held = new Map()
export function clearHandles(p) {
  held.clear()
  if (p.streetcar?.training) p.streetcar.training.command = 0
}
function turn(p, say) {
  clearHandles(p)
  const text = drivingTurn(p)
  if (!p.streetcar?.training?.active && text) say(text)
  else if (p.streetcar?.training?.active) {
    $('toast').classList.remove('show')
    if (document.pointerLockElement) document.exitPointerLock()
  }
}
export function installHandles(p, say) {
  $('takeCar').onclick = () => turn(p, say)
  for (let [id, f] of [
    ['closeValve', -1],
    ['openPower', 1],
  ]) {
    const b = $(id)
    function input() {
      const u = p.streetcar?.training
      if (!u?.active) return
      u.command = held.has(-1) ? -1 : held.has(1) ? 1 : 0
    }
    b.onpointerdown = (event) => {
      if (event.button !== 0 || !p.streetcar?.training?.active) return
      event.preventDefault()
      b.setPointerCapture(event.pointerId)
      held.set(f, event.pointerId)
      input()
    }
    b.onlostpointercapture =
      b.onpointercancel =
      b.onpointerup =
        (event) => {
          if (held.get(f) === event.pointerId) held.delete(f)
          input()
        }
    b.oncontextmenu = (event) => event.preventDefault()
  }
}
let lastSignalState, lastActive, currentLeg
function mark(node, attr, left) {
  const css = (left * 100).toFixed(2) + '%'
  if (node.style[attr] !== css) node.style[attr] = css
}
function cue(p, u, e, phone) {
  const d = ceil(e.departure)
  const r = u.report
  if (e.dwell && e.departure > 0.02) {
    if (r && e.departure > 2.2) {
      const lead = !r.full ? 'Warm-up' : r.score >= 80 ? 'Qualified' : 'Arrived'
      const total = qualified(depotBook(p))
      return [
        lead + ' · ' + r.score + '/100',
        d + ' s',
        !r.full
          ? 'Next trip counts toward your card'
          : (r.newBest ? 'New best  /  ' : '') + total + ' of 8 qualified',
      ]
    }
    return [e.door > 0.17 ? 'Boarding' : 'Doors closing', d + ' s', 'Next  /  ' + e.next.name]
  }
  const dist = u.remaining
  const hint = dist < 10 ? dist.toFixed(1) + ' m' : ceil(dist) + ' m'
  let note = u.advice || advice(e, u)
  const bell = u.lastBell != null && p.now - u.lastBell < 0.94
  const keys = phone ? 'Power   /   Coast   /   Brake' : 'W  Power     ·     S  Brake'
  let line = keys
  if (u.protected) line = 'Automatic crossing'
  else if (note === 'Ease in') line = 'Landing assist'
  else if (note === 'Sound bell') line = phone ? 'Tap Bell on approach' : 'Space  /  Ring on approach'
  else if (note === 'Brake') line = phone ? 'Ease off to roll in' : 'Hold S  /  Ease off to roll in'
  else if (note === 'Ready for power' || note === 'Brake hold')
    line = phone ? 'Hold Power to move' : 'Hold W to move'
  else if (u.remaining < lastSignal && u.bellTime == null) line = 'Bell missed   /   Ease in'
  else if (u.bellTime != null && u.approach)
    line = 'Bell ✓   /   ' + (phone ? 'Brake at red' : 'S  Brake at red')
  else if (u.late > 3.7 && u.velocity > 1.2)
    line = ceil(u.late) + ' s late   /   ' + (phone ? 'Power to accelerate' : 'W  Power   ·   S  Brake')
  if (bell && note !== 'Brake') {
    note = u.bellTime != null ? 'Bell sounded' : 'Bell'
    line =
      u.bellTime != null
        ? 'Approach signal given'
        : u.remaining < lastSignal
          ? 'Past the marker'
          : 'Signal in the gold section'
  }
  return [note, hint, line]
}
export function cabHUD(p, text) {
  const q = p.streetcar,
    u = q?.training,
    active = !!u?.active
  if (lastActive !== active) {
    document.body.classList.toggle('workingLine', active)
    $('meterRail').hidden = $('traction').hidden = !active
    lastActive = active
    if (!active) {
      currentLeg = null
      held.clear()
    }
  }
  const b = $('takeCar')
  b.hidden = !q || active
  b.disabled = !!(q?.transfer || q?.sit)
  if (!active) return
  const e = q.event,
    phone = coarse()
  const [note, dist, hint] = cue(p, u, e, phone)
  const span = u.leg.span
  if (currentLeg !== u.leg) {
    currentLeg = u.leg
    mark($('ringMark'), 'right', lastSignal / span)
    mark($('ringMark'), 'width', (callDistance(u.leg) - lastSignal) / span)
  }
  const dark = e.dwell && e.departure > 0.022
  const signal = dark
    ? 'dwell'
    : u.protected
      ? 'guard'
      : note === 'Brake'
        ? 'brake'
        : u.bellTime != null
          ? 'rang'
          : note === 'Sound bell'
            ? 'bell'
            : 'ready'
  if (signal !== lastSignalState) {
    $('meterRail').dataset.signal = lastSignalState = signal
    $('tramSeat').classList.toggle('bellCue', signal === 'bell')
  }
  $('openPower').classList.toggle('held', u.control > 0.13 && !dark && !u.protected)
  $('closeValve').classList.toggle('held', u.control < -0.13 && !dark && !u.protected)
  mark($('runMark'), 'left', max(0, min(1, u.s / span)))
  mark($('brakeMark'), 'width', min(1, stopLine(u.velocity) / span))
  text('orderNote', note)
  text('dialSpeed', round(u.velocity * 3.6))
  text('orderSpan', dist)
  text('orderGuide', hint)
  text('sector', 'LINE 1   /   ' + (u.complete ? 'DRIVING TURN' : 'WARM-UP'))
  text('place', dark ? e.here.name : e.next.name)
  text('alt', 'Car ' + (151 + q.id))
  text('coords', max(0, ceil(u.late - 3.7)) ? ceil(u.late) + ' s late' : 'On time')
  text('climate', dark ? 'To ' + e.next.name : u.bellTime != null ? 'Signalled' : 'From ' + e.here.name)
}
export function recordPage(p, say, hide) {
  const card = $('cabLog'),
    log = $('lineGuide').querySelector('.cabBook'),
    trip = $('lineGuide').querySelector('.tripCard')
  const take = $('logTake')
  let open = false,
    update
  take.onclick = () => {
    hide()
    turn(p, say)
  }
  card.onclick = () => {
    open = !open
    update()
  }
  function write(d) {
    const book = depotBook(p)
    const n = qualified(book),
      value = book.best[d.index]
    const q = p.streetcar
    const r = q?.training?.report
    $('ratingTitle').textContent = n === 8 ? 'All stops qualified' : 'Driver’s card   /   ' + n + ' of 8'
    $('ratingScore').textContent = value ? 'Best · ' + value : ''
    $('ratingName').textContent = d.name
    $('ratingText').textContent =
      (value >= 80 ? 'Qualified. ' : value ? 'Personal best of ' + value + '. ' : '') +
      'Drive a whole leg into this stop for a score. Earn 80 of 100 to qualify.'
    $('driveTip').textContent = coarse()
      ? 'Hold Power or Brake. Use Bell on approach. Hand back to ride as a passenger.'
      : 'W power  ·  S brake  ·  Space bell  ·  X hand back'
    $('logSave').hidden = !book.count
    $('logSave').textContent = 'Keep card'
    take.hidden = !q
    take.disabled = !!(q?.sit || q?.transfer)
    take.textContent = q?.training?.active ? 'Hand back and ride' : 'Take the controls'
    let tally = book.count
      ? 'Logged ' +
        (book.distance / 1000).toFixed(2) +
        ' km over ' +
        book.count +
        ' ' +
        (book.count === 1 ? 'trip.' : 'trips.')
      : ''
    if (r)
      tally =
        (r.full ? r.name : 'Warm-up') +
        ' · ' +
        r.score +
        ' points. Time ' +
        r.onTime +
        ' / Bell ' +
        r.signal +
        ' / Brake ' +
        r.touch +
        ' / Ride ' +
        r.steady +
        '.'
    else if (!q) tally = 'Board a car to take the controls. ' + tally
    $('logTotal').textContent = tally
  }
  return {
    reset(onToggle) {
      open = !!p.streetcar?.training?.active
      update = onToggle
    },
    select(d) {
      log.hidden = !open
      trip.hidden = open
      card.setAttribute('aria-pressed', String(open))
      card.textContent = open ? 'Stops & pass' : 'Driver’s card'
      if (open) write(d)
      return open
    },
  }
}
