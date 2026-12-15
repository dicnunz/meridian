import { markCourse } from './timing.js'
import { clock, number, difference, names } from './courses.js'
const $ = (id) => document.getElementById(id)
const put = (id, text) => {
  const el = $(id)
  if (el.textContent !== text) el.textContent = text
}
export function rallyHud(p, club, show) {
  const dash = $('rcTrial')
  const coarse = matchMedia('(pointer:coarse)').matches
  const meter = dash.querySelector('.rcBar div')
  const strip = $('rcLanes')
  const detail = $('rcPace')
  const split = $('rcSplit')
  $('rcStage').onclick = () => show({ panel: 'rally', index: p.trial?.course.index })
  $('rcRetry').onclick = () => {
    club.restart()
    $('rcRetry').blur()
  }
  function close() {
    if (dash.hidden) return
    dash.hidden = true
    for (let b of strip.children) b.classList.remove('rcGoal')
  }
  function draw(a) {
    if (dash.hidden) dash.hidden = false
    const { course, ghost, last, next, errors } = a
    put('rcStage', number(course.index) + '  ·  ' + course.name)
    put('rcTime', clock(a.time))
    const { gate, ready, countdown, turn, next: after, here, watch, leg, armed } = markCourse(p)
    const approaching = turn && after?.exit
    const direct = p.directSteer
    let focus = gate?.lane
    let order = names[focus]
    if (ready) order = coarse ? 'Push up to start' : 'W to start'
    else if (!gate) order = 'Finish'
    else if (gate.lane === 5) {
      order = 'Finish'
      focus = -1
    } else if (here) {
      if (armed) order = 'Exit ' + gate.code + ' set'
      else if (direct) order = 'Turn off at ' + gate.code
      else order = coarse ? 'Hold right' : 'Hold D for ' + gate.code
    } else if (watch) order = 'Next exit ' + gate.code
    else if (approaching) order = direct ? 'Keep right' : 'Hold right'
    else if (turn) order = direct ? 'On ramp' : 'Follow bend'
    else order += ' lane'
    let note = ready
      ? direct
        ? 'Direct steering'
        : coarse
          ? 'Tap a lane to steer'
          : 'A / D lanes · Shift boost'
      : gate
        ? 'Gate ' + number(gate.i) + ' / ' + course.gates.length
        : ''
    const state = here ? 'exit' : turn ? 'ramp' : ready ? 'start' : 'go'
    if (dash.dataset.state !== state) dash.dataset.state = state
    if (last?.delta != null) {
      detail.className = last.delta <= 0 ? 'rcGain' : 'rcLoss'
      put('rcPace', difference(last.delta))
    } else {
      detail.className = ''
      put('rcPace', ghost ? 'PB ' + clock(ghost.time, 1) : errors ? '+' + 3 * errors + ' s' : '')
    }
    if (!ready) {
      if (a.elapsed - a.change < 1.38 && last)
        note = last.hit
          ? 'Gate ' + number(next - 1) + '   ✓    ' + clock(last.time)
          : 'Gate ' + number(next - 1) + ' missed · +3 s'
      else if (here && !armed && gate.code) note = direct ? 'Use the slip road' : 'Take exit ' + gate.code
      else if (turn) note = approaching ? 'Then exit ' + after.exit : 'Return to the right lane'
      else if (watch) note = 'Keep to the right lane'
      else if (a.elapsed < 2.7) note = coarse ? 'Hold » for boost' : 'Hold Shift for boost'
    }
    split.classList.toggle('rcCost', !last?.hit && a.elapsed - a.change < 1.38)
    put('rcDemand', order)
    put(
      'rcDistance',
      ready
        ? number(course.gates.length - 1) + ' gates'
        : gate
          ? Math.max(0, Math.round(countdown)) + ' m'
          : '',
    )
    put('rcSplit', note)
    for (let i = 0; i < 4; i++) strip.children[i].classList.toggle('rcGoal', i === focus)
    meter.style.transform = 'scaleX(' + Math.max(0, a.at / course.plan.distance).toFixed(4) + ')'
  }
  return { draw, close }
}
