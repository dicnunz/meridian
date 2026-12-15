import { playStation } from './pastimes.js'
import { clamp, smooth } from '../../land.js'
import {
  advanceShot,
  callShot,
  attempt,
  boxTime,
  intended,
  opposition,
  anticipate,
  spotLine,
} from './penalty.js'

const { abs, sin, cos, PI, max, atan2, atan, tan, hypot, round } = Math
const name = 'meridian-common-shootout-1'
const dots = () => '<i></i>'.repeat(5)
const kickSheet = `
<div id="tally">
 <div id="fcLine">
  <div id="clubNames">
    <div class="club" id="fcHome"><b></b><span id="fcTeam">West</span><em id="fcOurs">0</em><span id="ours">${dots()}</span></div>
    <div class="club" id="fcAway"><b></b><span id="fcRival">East</span><em id="fcTheirs">0</em><span id="theirs">${dots()}</span></div>
  </div>
  <div id="fcTurn"></div>
 </div>
 <div id="fcCaption">Penalty kicks</div>
</div>
<div id="fcEnd">
  <button id="fcPause" title="Pause (P)" aria-label="Pause"><i></i></button><button id="fcExit" title="Leave pitch (X)">Exit</button>
</div>
<div id="fcMark"></div>
<div id="fcPath"></div>
<div id="fcNote" aria-live="polite"></div>
<div id="fcLegend"><strong id="fcWhat"></strong><small id="fcHint"></small></div>
<div id="fcDeck">
 <div id="fcSpin">
   <button id="fcLeft" title="Bend left (Q)" aria-label="Bend left">↶</button>
   <span id="fcCurve"></span>
   <button id="fcRight" title="Bend right (E)" aria-label="Bend right">↷</button>
 </div>
 <div id="fcForce"><div><b id="fcPower"></b><i></i></div><span id="fcPace"></span></div>
 <button data-hold id="fcGo">Shoot</button>
</div>
<div id="fcResult">
 <div id="fcVerdict"></div>
 <div id="fcDetail"></div>
 <div id="fcOptions"><button id="fcReplay" title="Slow motion (R)">Replay</button><button id="fcContinue" title="Advance (Space)">Continue</button></div>
</div>
<div id="fcStop"><button id="fcResume">Resume</button></div>
`
function start(env) {
  const { root, text, input, leave, spot, $, reduced } = env
  const { end, field } = spot
  const e = end.e,
    r = Math.random
  root.className = 'shootout'
  root.innerHTML = kickSheet
  root.classList.toggle('west', e < 0)
  const home = e > 0 ? 'East' : 'West',
    visiting = e > 0 ? 'West' : 'East'
  text('fcTeam', home)
  text('fcRival', visiting)
  const fc = { end, shot: null, behind: false }
  const sounds = []
  let best = 0,
    victories = 0
  try {
    const b = JSON.parse(localStorage.getItem(name))
    best = clamp(+b?.best || 0, 0, 10)
    victories = clamp(+b?.wins || 0, 0, 1e7)
  } catch {}
  const controlled = $('fcGo')
  const events = []
  let mode,
    aim,
    guard,
    turn,
    flight,
    original,
    paused = false
  let charge = 0,
    hold = false,
    waiting = false,
    startClock = 0,
    timer = 0
  let handle, projection
  const record = (i) => events.filter((v, k) => k % 2 === i && v.goal).length
  const call = (kind, strength = 1) => sounds.push({ kind, strength })
  function begin() {
    events.length = 0
    startTurn()
  }
  function startTurn() {
    turn = events.length
    guard = turn % 2 === 1
    aim = { x: 0, y: -0.063, power: 0.607, bend: 0 }
    mode = 'ready'
    paused = hold = false
    charge = timer = 0
    waiting = input.action()
    original = null
    const play = guard ? opposition(r) : aim
    fc.end = guard ? field.ends[e > 0 ? 0 : 1] : end
    fc.shot = attempt(fc.end, play, { x: 0, y: 0, start: 99 }, timer)
    fc.behind = guard
    text('fcContinue', 'Next kick')
    call('ref')
    scoreline()
  }
  function scoreline() {
    text('fcOurs', record(0))
    text('fcTheirs', record(1))
    for (let i = 0; i < 2; i++) {
      const dots = $(i ? 'theirs' : 'ours').children
      for (let j = 0; j < 5; j++) {
        const k = 2 * j + i
        dots[j].className = k < events.length ? (events[k].goal ? 'in' : 'miss') : k === turn ? 'now' : ''
      }
    }
  }
  function shoot() {
    if (mode !== 'ready') return
    timer = 0
    if (!guard) {
      if (charge < 0.119) aim.power = 0.589
      fc.shot = attempt(end, aim, anticipate(aim, r), startClock)
    }
    const q = fc.shot
    q.time = startClock
    flight = q.t
    mode = 'flight'
    hold = false
    waiting = true
  }
  function dive() {
    if (mode !== 'flight' || !guard || fc.shot.dive.start < 90) return
    const start = clamp(flight, -0.113, 0.297)
    fc.shot.dive = { x: -aim.x, y: aim.y, start }
    call('dive', 0.741)
  }
  function adjust(direction) {
    if (!paused && !guard && mode === 'ready') {
      aim.bend = clamp(aim.bend + 0.5 * direction, -1, 1)
      call('stud', 0.66)
    }
  }
  function finish() {
    if (mode !== 'flight') return
    original = fc.shot
    mode = 'result'
    timer = 0
    waiting = true
    events.push(original)
    scoreline()
    const tally = record(0) + 5 - record(1)
    if (events.length === 10) {
      if (tally > 5) victories++
      best = max(tally, best)
      try {
        localStorage.setItem(name, JSON.stringify({ best, wins: victories }))
      } catch {}
      call('end')
    }
  }
  function next() {
    if (mode === 'replay') {
      fc.shot = original
      fc.behind = guard
      mode = 'result'
      timer = 0
    } else if (mode === 'result' && timer > 0.053) {
      if (events.length === 10) begin()
      else startTurn()
    }
  }
  function replay() {
    if (mode === 'replay') {
      next()
      return
    }
    if (mode !== 'result') return
    mode = 'replay'
    timer = 0
    fc.shot = attempt(fc.end, original.aim, original.dive, original.time)
    flight = -0.539
    fc.shot.t = flight
    fc.behind = false
  }
  function go() {
    if (paused) {
      pause()
      return
    }
    if (mode === 'ready') {
      if (guard) shoot()
      else {
        hold = true
        charge = 0
      }
    } else if (mode === 'flight') dive()
    else next()
  }
  function pause() {
    paused = !paused
    hold = false
    charge = 0
    waiting = input.action()
    handle = null
    display()
  }
  $('fcPause').onclick = $('fcResume').onclick = pause
  $('fcExit').onclick = leave
  $('fcContinue').onclick = next
  $('fcReplay').onclick = replay
  $('fcLeft').onclick = () => adjust(-1)
  $('fcRight').onclick = () => adjust(1)
  input.switch(controlled)
  function press(key) {
    if (key === 'KeyP' || (paused && (key === 'Enter' || key === 'Space'))) {
      pause()
      return
    }
    if (paused) return
    if (key === 'KeyR') replay()
    if (key === 'KeyQ' || key === 'KeyE') adjust(key === 'KeyQ' ? -1 : 1)
    if (key === 'Enter' && input.held === false && !input.down('Enter')) {
      if (!guard && mode === 'ready') {
        charge = 0
        shoot()
      } else go()
    }
  }
  function aiming() {
    return mode === 'ready' || (guard && mode === 'flight' && fc.shot.dive.start > 90 && flight < 0.297)
  }
  function aimAt(evt) {
    if (!projection || !aiming() || handle !== evt.pointerId || paused) return
    const { l, r, t, b } = projection
    aim.x = clamp((2 * (evt.clientX - l)) / (r - l) - 1, -1, 1)
    aim.y = clamp(1 - (2 * (evt.clientY - t)) / (b - t), -1, 1)
  }
  root.onpointerdown = (evt) => {
    if (evt.button || paused || !aiming() || evt.target.closest('button') || handle != null) return
    evt.preventDefault()
    handle = evt.pointerId
    root.setPointerCapture(handle)
    aimAt(evt)
  }
  root.onpointermove = aimAt
  root.onpointerup = root.onpointercancel = (evt) => {
    if (evt.pointerId !== handle) return
    if (evt.type === 'pointerup') {
      aimAt(evt)
      if (guard && flight > -0.698) dive()
    }
    handle = null
  }
  function step(dt) {
    if (paused) return
    const hit = input.action()
    if (waiting && !hit) waiting = false
    if (aiming()) {
      const [x, y] = input.axis()
      const boost = input.down('ShiftLeft', 'ShiftRight') ? 0.533 : 1
      aim.x = clamp(aim.x + x * dt * 1.326 * boost, -1, 1)
      aim.y = clamp(aim.y - y * dt * 2.269 * boost, -1, 1)
    }
    if (!waiting && hit && !hold) {
      go()
      waiting = true
    }
    startClock += dt
    timer += dt
    const q = fc.shot
    if (mode === 'ready') {
      q.time = startClock
      if (!guard) {
        q.aim.x = aim.x
        if (hold) {
          charge += dt
          const k = max(0, charge - 0.12)
          aim.power = k <= 0.993 ? 0.154 + (0.846 * k) / 0.993 : 1 - 0.373 * smooth(0.993, 1.421, k)
          if (!hit) shoot()
        }
      }
    } else if (mode === 'flight' || mode === 'replay') {
      const slow = mode === 'replay',
        rate = slow
          ? flight < -0.168
            ? 0.563
            : flight < 0.854
              ? 0.258
              : 0.63
          : guard
            ? flight < -0.641
              ? 0.944
              : flight < 0.557
                ? 0.413
                : 0.958
            : flight < -0.043 || flight > 0.745
              ? 1
              : 0.718
      flight += dt * rate
      advanceShot(q, flight)
      while (q.sound < q.events.length) {
        const { kind, strength } = q.events[q.sound++]
        call(kind, strength * (slow ? 0.551 : 1))
      }
      if (flight > (slow ? 1.491 : 1.393)) {
        if (slow) next()
        else finish()
      }
    } else if (mode === 'result') {
      advanceShot(q, q.t + dt)
      q.rest = max(0, timer - (boxTime - 1.4))
    }
  }
  // Every camera is a physical viewpoint in the park. For touch input
  // project the same goalposts into CSS pixels, even in portrait.
  function camera(eye, c) {
    const { end } = fc,
      e = end.e
    const a = c.aspect,
      tall = a < 0.948
    const q = fc.shot
    let u,
      v,
      h,
      tu = 0,
      tv = 11,
      th = 1.056,
      fov
    const action = mode !== 'ready' && !reduced
    const time = q.t
    const approach = action ? smooth(0, 0.967, time) : 0
    if (mode === 'replay') {
      const b = q.ball
      const travel = smooth(-0.151, 0.618, time)
      const side = q.aim.x > 0 ? -1 : 1
      u = side * (tall ? 15.7 : 8.56)
      v = 7.932 + travel * 2.184
      h = 1.044 + 0.629 * travel
      tu = b.u * 0.746
      tv = clamp(b.v, 0, 11.6)
      th = clamp(0.586 * b.h + 0.434, 0.731, 1.862)
      fov = tall ? 49 : 43
    } else if (guard) {
      v = 11 + (tall ? 12.61 : 6.817)
      u = 0
      h = tall ? 5.804 : 4.217
      th = (tall ? 1.203 : 1.576) - 0.299 * approach
      fov = max(43, (360 / PI) * atan(4.434 / (v - 11) / max(0.288, a)))
    } else {
      v = (tall ? -9.567 : -7.282) + 2.734 * approach
      u = tall ? -0.369 + 1.353 * approach : 1.806 - 0.992 * approach
      h = (tall ? 2.988 : 2.351) + 0.246 * approach
      tu = 0.017 + q.ball.u * 0.22 * approach
      tv = 11
      th = (tall ? 0.314 : -0.21) + (tall ? 0.641 : 1.149) * approach
      fov = max(tall ? 40 : 34.211, (360 / PI) * atan(4.642 / (11 - v) / max(0.281, a)))
    }
    const yaw = atan2(e * (tv - v), -e * (tu - u))
    const pitch = atan2(th - h, hypot(tv - v, tu - u))
    c.fov = fov
    c.updateProjectionMatrix()
    c.rotation.set(pitch, -yaw, 0, 'YXZ')
    eye.set(field.X + e * (spotLine + v), field.ground + end.y + h, field.Z + e * u)
    const scale = tan((fov * PI) / 360)
    const project = (x, y) => {
      const pos = intended({ x: guard ? -x : x, y })
      const dx = e * (11 - v),
        dz = e * (pos.u - u),
        dy = pos.h - h
      const along = sin(yaw) * dx - cos(yaw) * dz
      const d = along * cos(pitch) + dy * sin(pitch)
      return [
        (0.5 + (0.5 * (cos(yaw) * dx + sin(yaw) * dz)) / (d * scale * a)) * innerWidth,
        (0.5 - (0.5 * (dy * cos(pitch) - along * sin(pitch))) / (d * scale)) * innerHeight,
      ]
    }
    const show = (id, x, y, ok) => {
      const tag = $(id)
      tag.hidden = !ok
      if (!ok) return
      const p = project(x, y)
      tag.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0)'
    }
    const [l, t] = project(-1, 1),
      [right, b] = project(1, -1)
    projection = { l, t, r: right, b }
    show('fcMark', aim.x, aim.y, aiming())
    show(
      'fcPath',
      -q.aim.x,
      q.aim.y,
      guard && mode === 'flight' && time > -0.698 && time < 0.199 && q.dive.start > 90,
    )
  }
  function showResult() {
    const done = events.length === 10
    const q = original
    const points = record(0) + 5 - record(1)
    const line = callShot(q)
    const ending = points === 5 ? 'Draw' : (points > 5 ? home : visiting) + ' win'
    text('fcVerdict', done ? ending : line)
    text(
      'fcDetail',
      done
        ? line + '  ·  Best ' + best + ' / 10  ·  ' + victories + ' won'
        : round(3.6 * q.speed) +
            ' km/h  ·  ' +
            (guard ? visiting : home) +
            '  ·  ' +
            (guard ? 'Next up, shoot' : 'Next up, defend'),
    )
    text('fcContinue', done ? 'Play again' : guard ? 'Take a kick' : 'Go in goal')
  }
  function display() {
    const ready = mode === 'ready',
      result = mode === 'result',
      reel = mode === 'replay'
    const hint = guard && mode === 'flight' && aiming()
    $('fcDeck').hidden = paused || (!ready && !hint)
    $('fcLegend').hidden = paused || (!ready && !hint)
    $('fcDeck').classList.toggle('guard', guard)
    $('fcResult').hidden = paused || !result
    $('fcStop').hidden = !paused
    $('fcPause').hidden = paused || result
    $('fcEnd').hidden = paused
    $('fcNote').hidden = paused || !reel
    $('fcSpin').hidden = $('fcForce').hidden = guard
    const cue = hint && flight > -0.23
    controlled.classList.toggle('now', cue)
    text('fcTurn', events.length === 10 ? 'FT' : 1 + Math.floor(turn / 2) + ' / 5')
    text(
      'fcCaption',
      reel
        ? 'Replay   ·   Slow motion'
        : result
          ? 'North Common'
          : guard
            ? home + ' in goal'
            : home + ' to kick',
    )
    text('fcNote', 'Space to skip')
    if (result) showResult()
    if (ready || hint) {
      text(
        'fcWhat',
        guard
          ? hint
            ? cue
              ? 'Dive now'
              : 'Track the amber ring'
            : 'Your turn in goal'
          : hold
            ? 'Release to kick'
            : 'Your penalty',
      )
      text(
        'fcHint',
        guard
          ? hint
            ? 'Arrows to aim   ·   Space or tap to dive'
            : 'Ready up   ·   Aim for the amber ring'
          : 'Aim with arrows or touch   ·   Hold Space or tap',
      )
      text('fcGo', guard ? (hint ? 'Dive' : 'Ready') : hold ? 'Release' : 'Shoot')
      if (!guard) {
        const b = aim.bend
        text('fcCurve', b ? (b > 0 ? 'R ' : 'L ') + round(abs(b) * 100) : 'Bend')
        const power = hold ? aim.power : 0.589
        $('fcPower').style.transform = 'scaleX(' + power + ')'
        text('fcPace', round((17.531 + 16.094 * power) * 3.6) + ' km/h')
      }
    }
  }
  begin()
  return {
    step,
    press,
    display,
    camera,
    football: fc,
    sounds,
    get state() {
      return {
        guard,
        mode,
        paused,
        aim,
        hold,
        turn,
        score: [record(0), record(1)],
        best,
        victories,
        projection,
      }
    },
    blur() {
      if (mode === 'flight' || mode === 'replay') paused = true
      hold = false
      handle = null
      waiting = true
    },
  }
}

export function fixtures(field) {
  for (let end of field.ends) {
    const e = end.e
    const post = (x, z, r, a) =>
      playStation(end.s, x, z, 'Play football', 'Penalty kicks', 'North Common', start, a, {
        end,
        field,
        range: r,
      })
    post(e * 31.18, 0, 5.674, (-e * PI) / 2)
    post(e * 12.608, -23.991, 3.742, 0)
  }
}
