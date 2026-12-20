import { lines, stepsNear, platform } from './piers.js'
import { rideBoat, remaining, interchange, cabins, knot, onDeck } from './cruise.js'
import { rideAngle } from '../peach/riding.js'
import { choose, numeral, icon } from '../peach/decals.js'
import { marine, mast, buttons, left, right, go, halt } from './marine.js'
const { abs, ceil, floor, round } = Math
const way = icon(
  'M6 4h15M6 12h11M6 20h15M4 6v4m0 4v4M2 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M2 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M2 20a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
)
const horn = icon('M2 10h4l10-5v14L6 14H2zm3 4 2 6h3l-2-5m11-6q2 3 0 6m2-9q4 6 0 12')
const swap = icon('M3 8h17l-5-5m6 13H4l5 5')
const close = icon('M6 6l12 12M18 6 6 18')
const arrow = icon('M3 12h17l-6-6m6 6-6 6')
const duration = (t) => numeral(floor(ceil(t) / 60)) + ':' + numeral(ceil(t) % 60)
function pointer() {
  return '<div class="fc-dial"><span id="fcDial"></span></div>'
}
function layout() {
  return (
    mast('Citrine', 'Island Line', true) +
    buttons(
      'Go ashore',
      choose('Prev', 'Previous stop', left, 'Q') +
        choose('Pause', 'Pause', halt, 'Space') +
        choose('Next', 'Next stop', right, 'E') +
        choose('Gear', 'Speed', '1×', 'R'),
    ) +
    '<section id="fcBar">' +
    choose('Stops', 'Sailing list', way + '<span>Stops</span>', 'G') +
    choose('Horn', 'Sound the whistle', horn, 'F') +
    '</section>' +
    '<div id="fcWalk" data-stick aria-hidden="true"><div id="fcNub"></div></div>' +
    '<section id="fcLeaf" role="dialog" aria-label="Choose a landing" aria-modal="true" hidden><div id="fcCard">' +
    '<div class="fc-head"><div><small id="fcHome"></small><h2 id="fcTitle"></h2></div>' +
    choose('Dismiss', 'Close sailing list', close, 'G') +
    '</div>' +
    '<div id="fcTimetable"><p id="seaStopCall"></p><div id="fcPorts"></div>' +
    '<div class="fc-foot">' +
    choose('Transfer', 'Change lines at Citrine', swap + '<span></span>' + arrow, 'T') +
    '<p id="fcHelp">Choose a stop to sail there. The ferry will pause when you arrive.</p></div></div></div></section>'
  )
}
export function ferryAction(x, y, z) {
  if (y < 2.66 || y > 5.586) return
  const port = stepsNear(x, z)
  if (!port) return
  const u = port.id ? x - port.x : z - port.z
  if (abs(y - 1.72 - platform(u)) > 0.683) return
  return { label: 'Board ' + port.name, sound: true, pastime: { name: port.name, launch: openFerry, port } }
}
export function openFerry(env) {
  const { p, spot, $, root, input, text, reduced } = env
  const c = rideBoat(spot.port, p, reduced)
  root.className = 'peach mariner ferry'
  root.innerHTML = layout()
  const stops = $('fcPorts'),
    leaf = $('fcLeaf'),
    stick = $('fcWalk'),
    hornBtn = $('pkHorn')
  const nub = input.stick(stick, $('fcNub'))
  const dial = $('pkTick')
  const header = root.querySelector('.pk-seal')
  header.insertAdjacentHTML('beforeend', pointer())
  const stopButton = $('pkStops')
  const play = $('pkPause')
  const controls = [...root.children].filter((b) => b !== leaf)
  const interactive = $('pkTransfer')
  let former,
    was,
    selected = 0,
    shown,
    voice,
    vertical = 0,
    again = 0
  function title(b, label, key) {
    const s = label + ' (' + key + ')'
    if (b.title === s) return
    b.title = s
    b.setAttribute('aria-label', s)
  }
  function setOpen(open) {
    if (open && c.hidden) api.press('KeyH')
    c.table = open
    leaf.hidden = !open
    root.classList.toggle('fc-sheet', open)
    for (let b of controls) b.inert = open
    stopButton.setAttribute('aria-expanded', String(open))
    if (open) {
      selected = (c.goal || c.destination).index
      renderRows()
      $('fcTimetable').scrollTop = 0
      mark(selected)
      vertical = 0
    } else root.focus({ preventScroll: true })
    input.clear()
  }
  function rowAction(port, skip) {
    if (port === c.arrival && c.boat.docked && !skip) return env.leave()
    setOpen(false)
    if (skip) c.to(port)
    else c.request(port)
    shown = null
    api.display()
  }
  function mark(index) {
    const n = c.line.stops.length
    selected = (index + n) % n
    const b = $('fcRide' + selected)
    b.focus({ preventScroll: true })
    b.scrollIntoView({ block: 'nearest' })
  }
  function renderRows() {
    const q = c.boat
    const list = c.line.stops
    text('fcTitle', c.line.name)
    text('fcHome', 'M.V. ' + c.aboard + '  /  ' + c.sense + 'bound')
    text(
      'seaStopCall',
      q.docked
        ? 'Alongside at ' + q.port.title
        : 'Next landing   ·   ' + q.next.title + '   ·   ' + duration(q.eta),
    )
    stops.replaceChildren()
    const times = list.map((port) => [port, remaining(q, port)])
    for (let [pt, t] of times) {
      const index = pt.index,
        here = !t,
        transfer = pt === interchange[c.id],
        booked = pt === c.goal
      const li = document.createElement('div')
      li.className =
        'fc-row' + (here ? ' here' : '') + (transfer ? ' transfer' : '') + (booked ? ' requested' : '')
      const reason = here ? 'Go ashore' : booked ? 'Cancel' : duration(t)
      const action = here ? 'Go ashore at ' : booked ? 'Cancel request for ' : 'Sail to '
      li.innerHTML =
        choose(
          'Landing' + index,
          action + pt.title,
          '<i></i><b>' + pt.title + '</b><small>' + reason + '</small>',
        ) + choose('Jump' + index, 'Skip to ' + pt.title, 'Skip')
      const [sail, skip] = li.querySelectorAll('button')
      sail.id = 'fcRide' + index
      sail.onclick = () => rowAction(pt, false)
      sail.onfocus = () => {
        selected = index
      }
      skip.onclick = () => rowAction(pt, true)
      skip.hidden = here
      if (here) sail.setAttribute('aria-current', 'location')
      else sail.setAttribute('aria-pressed', String(booked))
      stops.append(li)
    }
    interactive.querySelector('span').textContent = 'Change to ' + lines[1 - c.id].name + ' at Citrine'
  }
  function refresh(pad, coarse) {
    if (c.table)
      text(
        'fcHelp',
        pad
          ? 'A  Sail or go ashore   ·   Y  Skip   ·   X  Change lines   ·   B  Back'
          : 'Choose a stop to sail there. The ferry will pause when you arrive.',
      )
    const ship = c.boat,
      now = ship.docked
    const next = ship.next
    const target = c.arrival
    const arrival = ceil(now ? ship.departure : ship.eta)
    const sig = [c.id, c.view, ship.trip, now, c.auto, arrival, c.goal?.index, c.rate, c.stops].join('/')
    if (sig !== shown) {
      shown = sig
      root.classList.toggle('fc-blue', c.id === 1)
      text('seaDistrict', c.line.name + '   /   ' + c.sense)
      text('seaTitle', target.title + (now ? '' : '  ·  ' + duration(arrival)))
      text('pkGear', c.speed + '×')
      title($('pkEnd'), 'Go ashore at ' + target.title, 'X')
      title(play, c.auto ? 'Pause' : 'Sail', 'Space')
      if (was !== c.auto) {
        was = c.auto
        play.innerHTML = c.auto ? halt : go
        play.setAttribute('aria-pressed', String(!c.auto))
      }
      stopButton.querySelector('span').textContent = 'Stops'
      stick.hidden = !(coarse && c.view === 2)
    }
    if (!stick.hidden) nub()
    const v = round(ship.velocity * knot * 10) * 0.1
    text('pkHeight', v.toFixed(1) + ' kn')
    const turn = now ? ship.elapsed / ship.dwell : ship.done
    dial.style.transform = 'rotate(' + round(turn * 360) + 'deg)'
    $('fcDial').style.transform = 'scaleX(' + turn.toFixed(4) + ')'
    hornBtn.classList.toggle('pressed', !!c.whistles && c.elapsed - c.lastHorn < 0.847)
    const arrived = former != null && former !== c.stops
    if (arrived) voice = c.elapsed + 3.1
    former = c.stops
    if (!c.auto && now)
      return coarse
        ? 'Exit to ' + target.title + '   ·   Play to sail'
        : pad
          ? 'B   Go ashore   ·   A   Sail'
          : 'X   Go ashore at ' + target.title + '   ·   Space   Sail'
    if (!c.auto) return coarse ? 'Paused   ·   Play to sail' : 'Paused   ·   Space to sail'
    if (c.view === 2 && c.elapsed < c.sub + 6.612)
      return coarse
        ? 'Use the stick to walk the aisle'
        : pad
          ? 'Left stick  Walk   ·   Right stick  Look'
          : 'W A S D   Walk the aisle   ·   Drag to look'
    if (c.goal) return 'Stopping at ' + c.goal.title + '   ·   ' + duration(remaining(ship, c.goal))
    if (pad) return 'A   Pause   ·   X   View   ·   Menu   Stops   ·   L3   Whistle'
    if (now) {
      if (c.hasChange && c.elapsed > 3.5)
        return (coarse ? 'Stops' : 'G') + '   Change at Citrine   ·   Sail in ' + arrival + ' s'
      return 'To ' + next.title + '    ·    Sailing in ' + arrival + ' s'
    }
    if (ship.eta < 9)
      return 'Arriving at ' + next.title + '    ·    ' + (coarse ? 'Exit to land' : 'X   Go ashore')
    if (c.view === 1 && c.elapsed < c.sub + 7.32)
      return 'M.V. ' + c.aboard + '   ·   ' + v.toFixed(1) + ' knots'
    if (c.elapsed < 18 || c.elapsed < voice)
      return coarse
        ? 'Drag to look   ·   Tap Stops to pick a landing'
        : 'V   View   ·   G   Choose a landing   ·   F   Whistle'
    return ''
  }
  function press(k, message) {
    if (k === 'KeyG') return setOpen(!c.table)
    if (k === 'KeyT') {
      setOpen(false)
      c.change()
      message('Citrine   ·   ' + c.line.name)
      return
    }
    if (c.table) {
      if (k === 'KeyE' || k === 'ArrowDown' || k === 'KeyS') mark(selected + 1)
      else if (k === 'KeyQ' || k === 'ArrowUp' || k === 'KeyW') mark(selected - 1)
      else if (k === 'Enter' || k === 'Space') rowAction(c.line.stops[selected], false)
      else if (k === 'KeyR') rowAction(c.line.stops[selected], true)
      return
    }
    if (k === 'Space' || k === 'Enter') c.auto = !c.auto
    else if (k === 'KeyQ' || k === 'KeyE') c.skip(k === 'KeyQ' ? -1 : 1)
    else if (k === 'KeyR') c.rate = (c.rate + 1) % 4
    else if (k === 'KeyF' && (!c.whistles || c.elapsed - c.lastHorn > 1.416)) {
      if ($('audio').getAttribute('aria-pressed') !== 'true') $('audio').click()
      c.whistles++
      c.lastHorn = c.elapsed
      message('M.V. ' + c.aboard + '   ·   Whistle', 1.183)
    }
  }
  const api = marine(env, c, {
    kind: 'ferry',
    count: cabins.length,
    keys: { Stops: 'KeyG', Dismiss: 'KeyG', Transfer: 'KeyT', Horn: 'KeyF' },
    refresh,
    press,
    view() {
      c.sub = c.elapsed
    },
    time(dt, x, y) {
      c.frame(dt, x, y)
      if (c.view === 2 || c.table) return [0, 0]
    },
    camera(eye, camera) {
      c.observed = onDeck(c, p.now, p.storm || 0, camera.aspect)
      rideAngle(c.observed, eye, camera)
    },
    frame() {
      return { name: 'M.V. ' + c.aboard, label: c.line.name + ' · ' + c.location }
    },
    end() {
      return c.stop()
    },
  })
  api.native = (e) => {
    if (!c.table) return false
    if (e.code === 'Tab') {
      const first = $('pkDismiss')
      if (e.shiftKey && document.activeElement === first) {
        interactive.focus()
        e.preventDefault()
      }
      if (!e.shiftKey && document.activeElement === interactive) {
        first.focus()
        e.preventDefault()
      }
      return true
    }
    if ((e.code === 'Enter' || e.code === 'Space') && e.target.closest?.('button')) return true
    e.preventDefault()
    if (!e.repeat) {
      if (e.code === 'Escape' || e.code === 'KeyX') setOpen(false)
      else press(e.code, () => {})
    }
    return true
  }
  api.padMenu = (hit, hold, lx, ly) => {
    if (!c.table) {
      if (hit(9)) {
        api.press('KeyG')
        return true
      }
      if (hit(10)) {
        api.press('KeyF')
        return true
      }
      return false
    }
    const way = hold(13) || ly > 0.473 ? 1 : hold(12) || ly < -0.473 ? -1 : 0
    if (hit(9) || hit(1)) setOpen(false)
    else if (hit(2)) api.press('KeyT')
    else if (hit(3) || hit(0)) rowAction(c.line.stops[selected], hit(3))
    else if (hit(4) || hit(5)) mark(selected + (hit(5) ? 1 : -1))
    else if (way && (vertical !== way || c.elapsed > again)) {
      mark(selected + way)
      again = c.elapsed + (way === vertical ? 0.164 : 0.389)
    }
    vertical = way
    input.held = hold(0)
    return true
  }
  return api
}
