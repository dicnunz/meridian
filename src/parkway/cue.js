import { offerRamp, joinRamp } from './turns.js'
import { rallyHud } from './club/navigator.js'
import { clamp } from '../land.js'
import { ink, projection } from './mapInk.js'
import { lengthText } from './drives.js'
import { engageHighway, skipAhead } from './pilot.js'
import { nextChange, ticket } from './windowSeat.js'
import { plateFor } from './wayfinder.js'
const $ = (id) => document.getElementById(id)
const { abs, min, max, round } = Math
const turnDistance = (d) => (d < 9 ? 'Now' : lengthText(d > 200 ? round(d / 10) * 10 : d))
const put = (id, word) => {
  const el = $(id)
  if (el.textContent !== word) el.textContent = word
}

export function nextTourMark(data) {
  if (!data?.auto || data.c.bicycle || data.c.finished || !data.goal) return null
  const c = data.c
  let stop = null
  for (let m of data.kit.spans) {
    if (m.metres - m.c.span * 0.5 - m.c.wing < c.travel + 455) continue
    stop = m
    break
  }
  const exit = data.kit.itinerary.find(
    (i) => i.at + i.length - max(0, min(1370, i.length * 0.667)) > c.travel + 172,
  )
  if (stop && (!exit || stop.metres < exit.at + exit.length)) {
    return { kind: 'span', title: stop.c.name, step: stop }
  }
  if (exit) return { kind: 'change', title: exit.until }
  return { kind: 'finish', title: data.goal }
}
export function advanceToMark(p, net, mark) {
  if (!mark || !p.cruise?.motorway) return ''
  if (mark.kind !== 'span') return nextChange(p)
  const { c, index, at } = mark.step
  const yaw = p.yaw - p.heading,
    pitch = p.pitch
  if (!skipAhead(p, index, max(0, at - c.span * 0.5 - c.wing - 338))) return ''
  net.traffic?.reset()
  p.yaw = p.heading + yaw
  p.pitch = pitch
  p.steer = 0
  p.v = p.cruise.passenger ? 19.3 : 24.62
  p.braking = false
  p.lastLook = p.now
  return 'Approaching ' + c.name
}
function cancel(p) {
  p.highwayGoal = null
  if (p.cruise?.motorway) {
    p.cruise = null
    engageHighway(p)
  }
}
export function roadCue({ net, p, say, finder, show, ledger, walk, club }) {
  const rally = rallyHud(p, club, show)
  const panel = $('roadCue')
  const button = $('rcRoute')
  const byHand = $('rcTurn')
  const clear = $('rcClear')
  const shift = $('rcForward')
  const lanes = $('rcLanes')
  const laneButtons = Array.from(lanes.children)
  const branch = $('rcBranch')
  const district = $('rcDistrict'),
    join = $('rcJoin')
  const choices = Array.from(district.children)
  choices.forEach((button, i) => {
    button.onclick = () => {
      const t = p.assist?.turn
      if (t?.open && !t.entry) t.select = i - 1
      button.blur()
    }
  })
  join.onclick = () => {
    const t = p.assist?.turn
    if (t?.entry && t.open) t.cancel = true
    else joinRamp(p, net)
    join.blur()
  }
  laneButtons.forEach((el, lane) => {
    el.onclick = () => {
      if (p.assist) p.assist.select = lane
      el.blur()
    }
  })
  function selection(a) {
    lanes.hidden = !a
    if (!a) return
    for (let i = 0; i < 4; i++) {
      const active = String(a.wish === i)
      if (laneButtons[i].getAttribute('aria-pressed') !== active)
        laneButtons[i].setAttribute('aria-pressed', active)
    }
    lanes.classList.toggle('waiting', a.waiting)
    branch.hidden = !a.open && a.lane !== 3
    if (!branch.hidden && branch.lastElementChild.textContent !== a.exitLabel)
      branch.lastElementChild.textContent = a.exitLabel
  }
  const coarse = window.matchMedia('(pointer: coarse)')
  const gauge = $('rcProgress')
  const map = $('rcTrack'),
    g = map.getContext('2d', { alpha: false })
  g.scale(2, 2)
  button.onclick = () => show({ panel: 'plan', here: true })
  byHand.onclick = () => {
    if (finder.divert(p)) say('Taking the next exit · Steer to take over')
    else say('Too close to change lanes')
  }
  clear.onclick = () => {
    cancel(p)
    say('Directions cleared')
  }
  shift.onclick = () => {
    const data = finder.read(p)
    if (!data) return
    if (data.first) return walk()
    const target = nextTourMark(data)
    const note = advanceToMark(p, net, target)
    if (note) {
      say(note)
      ledger.reset()
      timer = -Infinity
    }
  }
  let timer = -Infinity,
    oldCode = -1,
    progress = -1
  function diagram(v) {
    const t = p.now
    if (abs(t - timer) < 0.059) return
    timer = t
    const remaining = v.left
    const s = clamp(49 / (remaining + 46), 0.097, 0.41)
    const angle = v.axis
    const view = projection(p.x, p.z, s, 94, 76, angle, 0.746)
    g.fillStyle = '#153342'
    g.fillRect(0, 0, 94, 76)
    g.fillStyle = '#335460'
    for (let k = 4; k < 94; k += 8) for (let j = 5; j < 76; j += 8) g.fillRect(k, j, 0.78, 0.78)
    const plan = v.c?.plan
    ink(g, net, view, { style: 'dial', plan, metres: v.c?.travel || 0, player: p, turning: v.turning })
  }
  function hide() {
    if (!panel.hidden) panel.hidden = true
    timer = -Infinity
  }
  function landing(turn, requested) {
    const {
      at: { c, side, info },
      go,
      entry,
      remaining,
      open,
    } = turn
    const progress = remaining ?? 0
    const compass = (dir) => (c.axis ? (dir > 0 ? 'South' : 'North') : dir > 0 ? 'East' : 'West')
    const title = entry ? info.via : go ? c.name + ' · ' + compass(side * go) : c.name
    const verb = go < 0 ? 'Left' : go > 0 ? 'Right' : 'Ahead'
    const prompt = turn.waiting
      ? 'Yielding to traffic'
      : entry
        ? requested
          ? 'Hold throttle · ' + info.dir
          : 'X · Take ramp ' + info.dir
        : open
          ? coarse.matches
            ? 'Tap a direction'
            : 'A / D · Choose a turn'
          : go
            ? 'Joining district road'
            : 'Through to ' + info.via
    byHand.hidden = clear.hidden = shift.hidden = true
    panel.hidden = false
    selection(null)
    gauge.hidden = true
    button.classList.toggle('rcNow', progress < 53)
    const road = info.course
    if (oldCode !== road.key) {
      oldCode = road.key
      $('rcNumber').style.backgroundColor = road.codeColour
    }
    put('rcNumber', road.code)
    put('rcMetres', verb + (progress > 9 ? ' · ' + turnDistance(progress) : ''))
    put('rcNext', title)
    put('rcInstruction', prompt)
    if (entry) {
      if (!district.hidden) district.hidden = true
      join.hidden = requested && !open
      join.classList.toggle('active', requested)
      if (!join.hidden) {
        const label = requested ? 'Cancel turn' : 'Turn ' + verb.toLowerCase() + ' · ' + road.code
        if (join.lastElementChild.textContent !== label) join.lastElementChild.textContent = label
      }
    } else {
      if (!join.hidden) join.hidden = true
      district.hidden = !open
    }
    if (!entry && open) {
      const l = choices[0].lastElementChild,
        r = choices[2].firstElementChild
      if (l.textContent !== compass(-side)) l.textContent = compass(-side)
      if (r.textContent !== compass(side)) r.textContent = compass(side)
      for (let i = 0; i < 3; i++) {
        const state = String(go === i - 1)
        if (choices[i].getAttribute('aria-pressed') !== state)
          choices[i].setAttribute('aria-pressed', state)
      }
    }
    diagram({ left: max(0, progress), axis: p.heading, turning: turn })
  }
  function draw(data, suppressed = false) {
    if (p.trial && !suppressed) {
      district.hidden = join.hidden = true
      panel.hidden = false
      button.hidden = byHand.hidden = clear.hidden = shift.hidden = true
      selection(p.assist?.id < 4 && p.assist)
      rally.draw(p.trial)
      return
    }
    if (button.hidden) button.hidden = false
    rally.close()
    if (suppressed || $('navigation').value === 'off') return hide()
    const offer = p.assist?.turn || offerRamp(p, net)
    if (offer && p.mode === 'drive' && !p.directSteer) return landing(offer, offer === p.assist?.turn)
    if (!district.hidden) district.hidden = true
    if (!join.hidden) join.hidden = true
    if (!data) return hide()
    if (p.mode === 'walk' || (p.mode === 'bike' && $('navigation').value !== 'on')) return hide()
    if (panel.hidden) panel.hidden = false
    const { goal, c, first, kind, q, l, exit, left, auto, drive, remaining, upcoming, bearing, suggest } =
      data
    const road = kind === 'merge' ? bearing.course : plateFor(q),
      passenger = c?.passenger
    if (oldCode !== road.key) {
      oldCode = road.key
      $('rcNumber').style.backgroundColor = road.codeColour
    }
    const nearby = kind === 'continue' && !drive
    const label = first ? 'Arrived' : kind === 'land' ? 'Leave' : kind === 'merge' ? 'Join' : exit
    const number = road.code
    const wheel = !auto && q.r.closed && p.assist?.id === q.r.id && p.mode === 'drive' && p.assist
    selection(wheel)
    const hint =
      wheel &&
      (wheel.waiting
        ? 'Waiting for a gap'
        : wheel.lane === 3
          ? 'Taking exit ' + wheel.exitLabel
          : wheel.open
            ? 'Hold right for exit ' + wheel.exitLabel
            : !goal
              ? 'Tap a lane or steer'
              : null)
    const info =
      hint ||
      suggest ||
      (first
        ? passenger
          ? 'R to get off'
          : 'End of route'
        : passenger
          ? 'Coach ' +
            passenger.service +
            ' · ' +
            (passenger.standing ? 'Aisle' : ticket(passenger.seat)) +
            ' · ' +
            lengthText(remaining)
          : goal
            ? goal === upcoming
              ? lengthText(remaining) + ' remaining'
              : goal + ' · ' + lengthText(remaining)
            : nearby
              ? (auto ? 'Cruise' : 'Next exit') + ' · ' + road.name
              : kind === 'merge'
                ? 'Merge with traffic'
                : 'District junction')
    put('rcNumber', number)
    put('rcMetres', label + (first ? '' : ' · ' + turnDistance(left)))
    put('rcNext', first ? goal : l ? (kind === 'merge' ? bearing.via : upcoming) : road.name)
    put('rcInstruction', info)
    button.classList.toggle('rcNow', drive && left < 419 && !first)
    gauge.hidden = !goal
    if (goal) {
      const f = round((1000 * c.travel) / c.plan.distance)
      if (progress !== f) {
        gauge.firstElementChild.style.transform = 'scaleX(' + clamp(f / 1000) + ')'
        progress = f
      }
    }
    byHand.hidden = !data.action
    clear.hidden = !goal || first || !!passenger || kind === 'land'
    const next = nextTourMark(data)
    shift.hidden = !next && !first
    if (!shift.hidden) {
      const text = first
        ? 'Get off'
        : next.kind === 'span'
          ? 'Next bridge'
          : next.kind === 'change'
            ? 'Next exit'
            : 'Arrive'
      const hint = first ? 'Continue on foot' : 'Skip to ' + next.title
      if (shift.lastElementChild.textContent !== text) shift.lastElementChild.textContent = text
      if (shift.title !== hint) shift.title = hint
    }
    diagram(data)
  }
  return { draw, hide, visible: () => !panel.hidden }
}
