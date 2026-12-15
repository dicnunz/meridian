import { shift, workShift, yardNames, docks, gap, drift, floorLevel } from './hoist.js'
import { playStation } from './pastimes.js'
import { bell } from '../../bell/survey.js'
const { PI, max, min, floor, round, atan } = Math
const panel = `
<div class="winch-print">
  <div class="winch-tab">
    <svg viewBox="0 0 36 32" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.1" d="M4 31V2h28v29M1 30h7m20 0h7M1 6h34M13 6v4h10V6M18 10v6m-4 2h8l3 4v5H11v-5l3-4Z"/></svg>
    <div><em id="winchHouse"></em><strong>Gantry shift</strong></div>
  </div>
  <div class="winch-rail"><em>Deliveries</em><div id="winchPads"></div></div>
  <div class="winch-score"><em>Points</em><b id="winchScore">0</b></div>
  <div class="winch-time"><em>Time</em><b id="winchTime">00:00</b></div>
</div>
<div class="winch-side">
  <button id="winchEye" title="Change view (V)" aria-label="Change view">
   <svg viewBox="0 0 28 24" aria-hidden="true"><path d="M6 6h3l2-3h6l2 3h4a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z"/><circle cx="14" cy="13" r="4.7"/></svg>
  </button>
  <button id="winchExit" aria-label="Leave shift" title="Leave shift (X)">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>
  </button>
</div>
<div class="winch-desk" id="winchDesk">
  <div id="hoistStick" aria-label="Drag to steer the trolley" role="group">
    <svg viewBox="0 0 100 100" aria-hidden="true"><path d="m45 12 5-6 5 6m-10 76 5 6 5-6M12 45l-6 5 6 5m76-10 6 5-6 5"/></svg>
    <i></i>
  </div>
  <div class="winch-dial">
    <canvas width="344" height="246" id="gantryPlan" role="img" aria-label="Overhead alignment of suspended load and target"></canvas>
    <div><em id="winchTask">Bay 1</em><strong id="winchMetres"></strong><b id="winchTip" role="status"></b>
      <div class="winch-tape"><i id="winchLevel"></i></div>
    </div>
  </div>
  <button id="winchDown" aria-label="Hold to lower" data-hold><span>Lower<small>Hold</small></span></button>
</div>
<div id="winchHelp"><b>WASD</b> Move over the green pad <i></i> <b>Space</b> Hold to lower</div>
<div id="winchReport" hidden role="status">
  <em>Freight office &nbsp; • &nbsp; Shift card</em>
  <h2>Six delivered</h2>
  <div class="winch-line"><strong id="winchFinal"></strong><span> / 600 pts</span></div>
  <div id="winchResults"></div>
  <div id="winchRecord"></div>
  <div class="winch-end"><button id="winchLeave">Walk away</button><button id="winchReplay">New shift</button></div>
</div>`
const pad = (n) => String(n).padStart(2, '0')
const time = (t) => pad(floor(t / 60)) + ':' + pad(floor(t) % 60)
function logo(g, q) {
  g.clearRect(0, 0, 344, 246)
  for (let x = 16; x < 344; x += 21)
    for (let y = 16; y < 246; y += 21) {
      g.fillStyle = '#4e615d'
      g.fillRect(x, y, 2, 2)
    }
  // Axes are in metres from the gantry centre.
  const x = (v) => 172 + 28 * v,
    y = (v) => 123 + 19.3 * v
  for (let i = 0; i < 6; i++) {
    const [a, b] = docks[i],
      on = i === q.dock
    g.fillStyle = on ? '#34785b' : '#293c38'
    g.strokeStyle = on ? '#7ffabd' : '#768178'
    g.lineWidth = on ? 4 : 2
    g.fillRect(x(a) - 31, y(b) - 23, 62, 46)
    g.strokeRect(x(a) - 31, y(b) - 23, 62, 46)
    if (on) {
      g.strokeStyle = '#bbffcf'
      g.beginPath()
      g.moveTo(x(a) - 12, y(b))
      g.lineTo(x(a) + 12, y(b))
      g.moveTo(x(a), y(b) - 12)
      g.lineTo(x(a), y(b) + 12)
      g.stroke()
    }
  }
  g.fillStyle = '#a9b6a575'
  g.fillRect(21, y(q.z) - 1, 302, 3)
  g.fillRect(x(q.x) - 1, 12, 3, 222)
  g.beginPath()
  g.arc(x(q.x), y(q.z), 7, 0, PI * 2)
  g.fillStyle = '#d2d8ca'
  g.fill()
  g.strokeStyle = '#ffb854'
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(x(q.x), y(q.z))
  g.lineTo(x(q.u), y(q.v))
  g.stroke()
  g.beginPath()
  g.arc(x(q.u), y(q.v), 14, 0, PI * 2)
  g.fillStyle = gap(q) < 0.614 ? '#b6ffb0' : '#ffd885'
  g.fill()
  g.lineWidth = 3
  g.strokeStyle = '#0f1311'
  g.stroke()
}
export function loadmaster({ p, spot, root, input, leave, reload, $, text }) {
  const { rig } = spot
  const { i } = rig
  const q = (p.hoist = shift(i))
  const storeKey = 'meridian.freight.2.' + i
  let bird = false,
    best = null,
    posted = false
  try {
    best = JSON.parse(localStorage.getItem(storeKey))
  } catch {}
  if (!best || !(best.points >= 0 && best.points <= 600) || !Number.isFinite(best.t)) best = null
  root.className = 'freight'
  root.innerHTML = panel
  text('winchHouse', yardNames[i])
  const lights = []
  for (let i = 0; i < 6; i++) lights.push($('winchPads').appendChild(document.createElement('i')))
  const g = $('gantryPlan').getContext('2d')
  const paintStick = input.stick($('hoistStick'), $('hoistStick').querySelector('i'))
  input.switch($('winchDown'))
  $('winchDown').onclick = (e) => {
    if (!e.detail) root.focus({ preventScroll: true })
  }
  $('winchEye').onclick = () => {
    bird = !bird
    root.focus({ preventScroll: true })
  }
  $('winchExit').onclick = $('winchLeave').onclick = leave
  $('winchReplay').onclick = reload
  function post() {
    const fresh = !best || q.total > best.points || (q.total === best.points && q.clock < best.t)
    if (fresh) {
      best = { points: q.total, t: q.clock }
      try {
        localStorage.setItem(storeKey, JSON.stringify(best))
      } catch {}
    }
    text('winchFinal', q.total)
    const results = $('winchResults')
    for (let item of q.marks) {
      const el = document.createElement('div')
      for (let field of ['Bay ' + pad(item.dock + 1), round(item.err * 100) + ' cm', item.value + ' pt']) {
        const part = document.createElement('span')
        part.textContent = field
        el.append(part)
      }
      results.append(el)
    }
    text(
      'winchRecord',
      time(q.clock) + '  ·  ' + (fresh ? 'New personal best' : 'Best ' + best.points + ' pts'),
    )
    $('winchReport').hidden = false
    $('winchDesk').hidden = $('winchHelp').hidden = true
    posted = true
  }
  const press = (key) => {
    if (key === 'KeyV') bird = !bird
    if (key === 'KeyR' || (q.finished && ['Space', 'Enter'].includes(key))) reload()
  }
  return {
    press,
    step(dt) {
      workShift(q, dt, input.axis(), input.action())
    },
    camera(eye, camera) {
      const actual = camera.aspect
      const selfie = bird || actual < 0.81
      let x = 0,
        z = 5.45,
        y = 10.818,
        tilt = -0.931,
        fov = 79
      if (selfie) {
        x = q.u * 0.449
        z = q.v * 0.449
        y = 10.293
        tilt = -PI * 0.5
        fov = min(132, max(78, (360 * atan(0.681 / actual)) / PI))
        if (actual < 0.81 && bird) {
          tilt = -1.143
          z = 4.416
          fov = 119
        }
      } else if (actual < 1.316) fov = min(106, (360 * atan(1.202 / actual)) / PI)
      camera.fov = fov
      camera.updateProjectionMatrix()
      eye.set(rig.x + bell.x + x, rig.y + y, rig.z + bell.z + z)
      camera.rotation.set(tilt, 0.0, 0, 'YXZ')
    },
    display() {
      text('winchTime', time(q.clock))
      text('winchScore', q.total)
      for (let i = 0; i < 6; i++) lights[i].className = i < q.stage ? 'lit' : i === q.stage ? 'next' : ''
      if (q.finished) {
        if (!posted) post()
        return
      }
      paintStick()
      logo(g, q)
      const r = gap(q),
        eager = drift(q)
      const ready = r <= 0.614 && eager <= 0.715
      const tip =
        q.hold > 0
          ? q.tip + '  +' + q.marks.at(-1).value
          : q.fail > 0
            ? q.tip
            : q.release
              ? 'Release to lift'
              : input.action()
                ? 'Lowering'
                : ready
                  ? 'Hold to lower'
                  : r < 0.664
                    ? 'Steady…'
                    : 'Offset'
      text('winchTip', tip)
      text('winchMetres', r.toFixed(2) + ' m')
      text('winchTask', 'Bay ' + pad(q.dock + 1))
      $('winchLevel').style.transform = 'scaleX(' + max(0, (q.y - floorLevel) / (4.46 - floorLevel)) + ')'
      root.classList.toggle('align', ready || q.hold > 0)
      $('winchDown').classList.toggle('pushing', input.action())
      $('winchDown').setAttribute('aria-pressed', String(input.action()))
    },
    stop() {
      p.hoist = null
    },
  }
}
export function rigging(plan) {
  for (let rig of plan.cranes) {
    const { s } = rig
    playStation(s, 0, 7.917, 'Drive crane', 'Gantry shift', yardNames[rig.i], loadmaster, 0, {
      rig,
      range: 2.616,
    })
  }
}
