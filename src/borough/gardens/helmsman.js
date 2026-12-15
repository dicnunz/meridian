// Radio sailors never leave their stand on the bank. The chase and
// foredeck shots follow the actual hull and its moving tack.
import { playStation } from './pastimes.js'
import { podiums } from './basin.js'
import {
  boatRace,
  lastMark,
  leagues,
  windAt,
  windForce,
  raceStep,
  racePlace,
  waterLine,
  targetAt,
  sheetAngle,
  degrees,
  wrap,
} from './channel.js'
import { elapsed, flags, finishText, chart, rose } from './scorecard.js'
import { recordPassage } from './launch.js'
import { bell } from '../../bell/survey.js'
const { atan, max, min, abs, PI, sin, cos, hypot, tan, round, ceil, floor, exp } = Math
const clamp = (v, a, b) => max(a, min(b, v))
const storeKey = (n) => 'meridian.rc.v1.' + n
function best(i) {
  try {
    const log = JSON.parse(localStorage.getItem(storeKey(i)))
    if (
      log &&
      log.time > 2 &&
      Number.isFinite(log.time) &&
      Array.isArray(log.path) &&
      log.path.length <= 9602 &&
      log.path.every(Number.isFinite)
    )
      return log
  } catch {}
}
function save(i, t, line, splits) {
  const record = { time: t, path: line, splits: splits.slice() }
  try {
    localStorage.setItem(storeKey(i), JSON.stringify(record))
  } catch {}
  return record
}
let chosen = 0
function atTheRaces({ p, spot, input, root, $, text, leave, reduced }) {
  const { s } = spot
  root.className = 'regatta'
  root.innerHTML = flags
  const X = bell.x + s.x,
    Y = s.y + waterLine,
    Z = bell.z + s.z
  const wind = $('rcWind').getContext('2d'),
    map = $('rcMap').getContext('2d')
  const buttons = [...$('rcCourses').children],
    card = $('rcCard'),
    action = $('rcAction')
  const aim = $('rcAim'),
    needle = $('rcGauge').querySelector('em')
  const bestTrim = $('rcGauge').querySelector('i')
  const stick = input.stick($('rcTiller'), $('rcKnob'))
  let r,
    q,
    phase,
    mode = 0,
    count = 0,
    auto = true,
    manual = 0.61,
    record = null,
    fresh = false,
    ghost = true,
    message = '',
    until = 0
  let helm = 0,
    follow = 0,
    tracking = 0,
    route = [],
    paused = false
  // UI state remains with the local user. A fall back to memory-only
  // timings keeps the transmitter usable when browser storage is off.
  const book = leagues.map((_, i) => best(i))
  function show(name) {
    phase = name
    const play = phase === 'race'
    card.hidden = play
    action.hidden = !play
    $('rcSelect').hidden = phase !== 'choose'
    $('rcResults').hidden = phase !== 'results'
    $('rcReset').hidden = $('rcCamera').hidden = !play
    root.classList.toggle('underway', play)
    root.focus({ preventScroll: true })
  }
  function reset(i) {
    chosen = (i + leagues.length) % leagues.length
    record = book[chosen]
    r = p.sailing = boatRace(chosen)
    r.noises = []
    q = r.fleet[0]
    for (let f of r.fleet) {
      f.wind = windAt(r.rules, 0, f.x, f.z)
      f.gust = windForce(r.rules, 0, f.x, f.z)
      f.sheet = f.need = sheetAngle(f.wind)
      f.boom = -Math.tanh(f.wind * 4.7) * f.sheet
      f.heel = -0.061 * sin(f.wind)
    }
    buttons.forEach((btn, j) => btn.setAttribute('aria-pressed', String(j === chosen)))
    text('rcCourse', r.rules.name)
    text('rcBrief', r.rules.brief)
    text('rcRecord', record ? 'Personal best   ' + elapsed(record.time) : 'Your boat is Saffron · No. 17')
    route = [round(q.x * 100), round(q.z * 100)]
    show('choose')
    recordPassage(r)
    input.clear()
    paused = false
    count = 3
    follow = 0
    helm = 0
    tracking = 0
    fresh = false
    message = ''
    until = 0
    auto = true
    mode = 0
    manual = q.sheet
  }
  const cue = (e) => {
    if (r.noises.length < 18) r.noises.push(e)
  }
  const tell = (s, span = 1.731) => {
    message = s
    until = r.t + span
  }
  function start() {
    if (phase === 'results') reset(chosen)
    if (phase !== 'choose') return
    show('race')
    cue('count')
  }
  function recordTime() {
    fresh = !record || q.finish < record.time
    if (fresh) record = book[chosen] = save(chosen, q.finish, route, q.marks)
    cue(racePlace(r, q) === 1 ? 'win' : 'finish')
    show('results')
    finishText(r, record, fresh, $, text)
    input.clear()
  }
  function shift() {
    mode = (mode + 1) % 3
    follow = q.a
    tell(['Chase', 'Foredeck', 'Overhead'][mode], 1.116)
  }
  function trim() {
    auto = !auto
    manual = q.sheet
    tell(auto ? 'Auto trim' : 'Match the green band')
  }
  function compare() {
    if (!record) {
      tell('No best run yet')
      return
    }
    ghost = !ghost
    tell(ghost ? 'Best run on chart' : 'Best run hidden')
  }
  function press(key) {
    if (key === 'KeyR') {
      reset(chosen)
      return
    }
    if (phase !== 'race') {
      if (key === 'Enter' || key === 'Space') start()
      else if (['KeyA', 'KeyQ', 'ArrowLeft', 'ArrowUp'].includes(key)) reset(chosen - 1)
      else if (['KeyD', 'KeyE', 'ArrowRight', 'ArrowDown'].includes(key)) reset(chosen + 1)
      else if (['Digit1', 'Digit2', 'Digit3'].includes(key)) reset(+key.at(-1) - 1)
    } else if (key === 'KeyV') shift()
    else if (key === 'KeyT' || key === 'KeyE') trim()
    else if (key === 'KeyG' || key === 'KeyQ') compare()
    else if (key === 'KeyP' || key === 'Enter') paused = !paused
  }
  for (let [i, b] of buttons.entries()) b.onclick = () => reset(i)
  $('rcStart').onclick = $('rcAgain').onclick = start
  $('rcReset').onclick = $('rcChange').onclick = () => reset(chosen)
  $('rcLeave').onclick = leave
  $('rcCamera').onclick = shift
  $('rcSheet').onclick = trim
  $('rcChart').onclick = compare
  $('rcCount').onclick = () => {
    paused = false
    root.focus()
  }
  input.switch($('rcPilot'), () => {
    if (paused) paused = false
  })
  reset(chosen)
  function step(dt) {
    if (phase === 'choose' || paused) return
    if (phase === 'results' && r.fleet.every((b) => b.finish && b.speed < 0.037)) return
    if (count > 0) {
      const was = ceil(count)
      count = max(0, count - dt)
      if (was !== ceil(count)) cue(count ? 'count' : 'start')
      return
    }
    const moving = phase === 'race'
    const [u, v] = input.axis()
    const hand = input.action() && moving
    if (moving) {
      if (abs(v) > 0.183 && !hand) {
        if (auto) {
          auto = false
          manual = q.sheet
          tell('Match the green band')
        }
        manual = clamp(manual + dt * 1.13 * v, 0.072, 1.508)
      }
    }
    r.pilot = hand
    raceStep(r, dt, u, auto || hand ? null : manual, hand)
    recordPassage(r)
    if (moving && r.t * 10 >= route.length && route.length <= 9598)
      route.push(round(q.x * 100), round(q.z * 100))
    const direct = wrap(q.a - follow)
    follow = wrap(follow + direct * (1 - exp(-dt * (reduced ? 8.1 : 6.771))))
    helm += (q.rate - helm) * (1 - exp(-dt * 4.79))
    for (let e of r.events) {
      if (e.type === 'finish' && !e.i) recordTime()
      else if (e.type === 'lap' && !e.i) {
        tell('Lap complete')
        cue('bell')
      } else if (e.type === 'mark' && !e.i) {
        const i = q.marks.length - 1
        const bestMark = record?.splits?.[i]
        const dt = q.marks[i] - bestMark
        const margin =
          Number.isFinite(dt) && ghost ? '   ' + (dt < 0 ? '−' : '+') + abs(dt).toFixed(2) + ' s' : ''
        tell(
          lastMark(r, q)
            ? 'Head for the blue gate'
            : 'Buoy ' + ((i % r.rules.course.length) + 1) + ' cleared' + margin,
          1.27,
        )
        cue('mark')
      } else if (e.type === 'touch') {
        tell(e.name + ' contact', 0.83)
        cue('knock')
      } else if (e.type === 'miss') {
        tell('Turn back to cross the line')
        cue('knock')
      }
    }
    r.events.length = 0
  }
  function point(camera, x, y, z, head, tilt) {
    if (phase !== 'race') return
    const [a, b] = targetAt(r, q)
    const dx = a - x,
      dz = b - z,
      dy = 0.841 - y
    const sn = sin(head),
      cs = cos(head)
    const along = sn * dx - cs * dz,
      side = cs * dx + sn * dz
    const f = along * cos(tilt) + dy * sin(tilt)
    const rise = dy * cos(tilt) - along * sin(tilt)
    const scale = tan((camera.fov * PI) / 360)
    const px = f <= 0.02 ? (side < 0 ? -1 : 2) : 0.5 + (0.5 * side) / (f * scale * camera.aspect)
    const py = f <= 0.02 ? 0.442 : 0.5 - (0.5 * rise) / (f * scale)
    const left = px < 0.12,
      right = px > 0.88
    aim.classList.toggle('port', left)
    aim.classList.toggle('starboard', right)
    aim.style.left = (clamp(px, 0.12, 0.88) * 100).toFixed(3) + '%'
    aim.style.top = (clamp(py, 0.316, 0.682) * 100).toFixed(3) + '%'
    text('rcDistance', round(hypot(a - q.x, b - q.z)) + ' m')
  }
  function camera(eye, camera) {
    const aspect = camera.aspect,
      vertical = aspect < 0.84
    let x, z, y, yaw, pitch, fov
    if (phase === 'choose') {
      const wide = aspect > 1.1
      yaw = wide ? -1.184 : -0.928
      const offset = wide ? 0.84 : 0
      x = q.x + 4.731 - offset
      z = q.z + 3.536 - offset
      y = 1.412
      pitch = -0.041
      fov = vertical ? 64 : 45
    } else if (phase === 'results') {
      // Ease away from the line as the remaining boats come home.
      x = -6.291
      z = 35.289
      y = 2.603
      yaw = 0.534
      pitch = -0.152
      fov = 51
    } else if (mode === 2) {
      x = q.x * 0.576
      z = q.z * 0.769
      y = 19.137
      yaw = 0
      pitch = -PI * 0.5
      fov = vertical ? clamp(2 * degrees * atan(0.622 / aspect), 83, 124) : 78
    } else if (mode === 1) {
      yaw = q.a
      x = q.x + 0.391 * cos(yaw) + 0.339 * sin(yaw)
      z = q.z + 0.391 * sin(yaw) - 0.339 * cos(yaw)
      y = 0.672 + q.heel * 0.137 + (reduced ? 0 : 0.018 * cos(r.t * 3.631))
      pitch = -0.094
      fov = vertical ? 92 : 71
    } else {
      yaw = follow
      let dist = vertical ? 5.61 : 6.246
      const local = vertical ? 0.32 : 0.739
      x = q.x - dist * sin(yaw) + local * cos(yaw)
      z = q.z + dist * cos(yaw) + local * sin(yaw)
      y = vertical ? 3.687 : 3.375
      // Lift over the poolside transmitter and lanterns. The clubhouse
      // is north of the pool, beyond maximum chase-camera travel.
      y += 0.135 * abs(helm)
      pitch = vertical ? -0.291 : -0.223
      fov = vertical ? min(79, max(66, 2 * degrees * atan(0.371 / aspect))) : 57
    }
    camera.fov = fov
    camera.updateProjectionMatrix()
    eye.set(X + x, Y + y, Z + z)
    camera.rotation.set(
      pitch,
      -yaw,
      mode === 1 && phase === 'race' && !reduced ? -q.heel * 0.186 : 0,
      'YXZ',
    )
    point(camera, x, y, z, yaw, pitch)
  }
  function display() {
    if (phase === 'choose') return
    if (phase === 'results') {
      if (tracking !== r.order.length + 1) {
        tracking = r.order.length + 1
        finishText(r, record, fresh, $, text)
      }
      return
    }
    stick()
    const n = r.rules.course.length
    const gate = lastMark(r, q)
    text('rcTime', elapsed(r.t))
    text('rcRank', racePlace(r, q))
    text('rcLap', r.rules.laps ? 'Lap ' + (1 + floor(q.target / n)) + ' / ' + r.rules.laps : 'Marks')
    text('rcBuoys', q.target + ' / ' + r.highest)
    text(
      'rcLabel',
      q.returning
        ? 'Go back'
        : gate
          ? q.target === r.highest - 1
            ? 'Finish'
            : 'Lap gate'
          : 'Buoy ' + (1 + (q.target % n)),
    )
    text('rcSpeed', (q.gust * 1.94384).toFixed(1) + ' kn')
    text('rcMotion', (q.speed * 1.94384).toFixed(1))
    text('rcControl', r.pilot ? 'Piloted' : abs(wrap(q.wind - q.a)) < 0.488 ? 'Headwind' : 'Saffron')
    text('rcTrim', (auto || r.pilot ? 'Auto ' : '') + round(q.sheet * degrees) + '°')
    const countText = paused ? 'Resume' : count ? String(ceil(count)) : r.t < 0.816 ? 'Go' : ''
    text('rcCount', countText)
    $('rcCount').hidden = !countText
    $('rcEvent').hidden = r.t > until || count > 0 || !message || paused
    text('rcEvent', message)
    $('rcLearn').hidden = r.t > 10 || paused
    $('rcPilot').setAttribute('aria-pressed', String(!!r.pilot || input.action()))
    $('rcSheet').setAttribute('aria-pressed', String(auto))
    needle.style.left = q.sheet * 65.79 + '%'
    bestTrim.style.left = q.need * 65.79 + '%'
    chart(map, r, record, ghost)
    rose(wind, q)
  }
  return {
    press,
    step,
    camera,
    display,
    get state() {
      return { phase, mode, paused, count, auto, manual, record }
    },
    stop() {
      p.sailing = null
    },
    blur() {
      if (phase === 'race') paused = true
    },
  }
}
export function sailHere(plan) {
  for (let [x, z, a] of podiums)
    playStation(
      plan.basin,
      x + sin(a) * 1.627,
      z + cos(a) * 1.627,
      'Race sailboats',
      'Model regatta',
      'Rowing Basin',
      atTheRaces,
      a,
      { range: 2.791 },
    )
}
