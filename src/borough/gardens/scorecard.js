import { boats, leagues, wrap, lastMark, racePlace } from './channel.js'
const { min, floor, round, PI, sin, cos } = Math
const tau = PI * 2
export const elapsed = (t) => {
  const hundredths = floor(t * 100 + 0.0001)
  const two = (v) => String(v).padStart(2, '0')
  return (
    two(floor(hundredths / 6000)) + ':' + two(floor(hundredths / 100) % 60) + '.' + two(hundredths % 100)
  )
}
const close = '<path d="m6 6 12 12M18 6 6 18"/>'
const camera = '<path d="M8 6l2-3h4l2 3h5v14H3V6Z"/><circle cx="12" cy="13" r="4"/>'
const turn = '<path d="M4 9a8.5 8.5 0 1 1-.2 5M4 3v6h6"/>'
const compass = '<circle cx="12" cy="12" r="9"/><path d="m9.5 14.5 6-6-1.5 5.5Z"/>'
const icon = (s) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + s + '</svg>'
const sail = `<svg viewBox="0 0 62 48" aria-hidden="true" width="66" height="48"><path fill="#df4326" d="M29 0C28 12 15 25 3 33l26-2Z"/><path fill="currentColor" d="M33 7c6 14 15 19 23 23l-23 1Zm-31 30 58-4-10 8-39 3Z"/></svg>`
export const flags = `
<div class="rc-side">
 <button id="rcCamera" aria-label="Switch camera" title="Switch camera (V)">${icon(camera)}</button>
 <button id="rcReset" aria-label="Return to the start" title="Return to start (R)">${icon(turn)}</button>
 <button id="rcLeave" aria-label="Leave the basin" title="Leave (X)">${icon(close)}</button>
</div>
<div class="rc-paper" id="rcCard">
 <div class="rc-ribbon"><span>Meridian</span>${sail}<span>Rowing Club</span></div>
 <div id="rcSelect">
   <h2>Model regatta</h2>
   <div class="rc-choose"><span class="rc-small">Choose a course</span>
   <div id="rcCourses">${leagues.map((c, i) => '<button data-course="' + i + '"><b>0' + (i + 1) + '</b><span>' + c.name + '<small>' + c.weather + '</small></span><i></i></button>').join('')}</div></div>
   <p id="rcBrief"></p>
   <div class="rc-guide"><span><b>A D</b> Steer</span><span><b>W S</b> Trim</span><span><b>Space</b> Pilot</span></div>
   <p class="rc-coarse">Steer with the stick. Hold Pilot for a guided run.</p>
   <button class="rc-go" id="rcStart">Start race <kbd>↵</kbd></button>
   <strong id="rcRecord"></strong>
 </div>
 <div id="rcResults" hidden>
    <h2 id="rcTitle"></h2>
    <div class="rc-small" id="rcRoute"></div>
    <div id="rcBoard"></div>
    <div id="rcRecordLine"></div>
    <button class="rc-go" id="rcAgain">Race again <kbd>↵</kbd></button>
    <button id="rcChange">Choose course</button>
 </div>
</div>
<div id="rcAction" hidden>
 <div class="rc-head">
    <div id="rcPlace"><b id="rcRank">1</b><span>/ 4</span></div>
    <div><small id="rcCourse"></small><strong id="rcTime"></strong></div>
    <div><small id="rcLap"></small><strong id="rcBuoys"></strong></div>
 </div>
 <div id="rcAim"><span id="rcLabel"></span><span id="rcDistance"></span><i></i></div>
 <div id="rcCount"></div>
 <div id="rcEvent" role="status"></div>
 <div class="rc-wind">
   <canvas width="236" height="236" id="rcWind" aria-label="Wind angle relative to your bow"></canvas>
   <div><span class="rc-small">Wind</span><small id="rcSpeed"></small></div>
 </div>
 <button id="rcChart" aria-label="Toggle best run on chart" title="Toggle best run (G)"><canvas id="rcMap" width="204" height="458"></canvas></button>
 <div class="rc-touch" id="rcTiller"><span id="rcKnob"></span><b>Steer</b></div>
 <div class="rc-foot">
    <div class="rc-measure"><div><b id="rcMotion"></b> <small>kn</small></div><span id="rcControl"></span></div>
    <div class="rc-sheet">
      <button id="rcSheet" title="Switch trim mode (T)"><span>Sheet</span> <strong id="rcTrim"></strong></button>
      <span id="rcGauge"><i></i><em></em></span>
    </div>
    <button id="rcPilot" data-hold>
      ${icon(compass)}<b>Pilot</b><small>Hold <kbd>Space</kbd></small>
    </button>
 </div>
 <div id="rcLearn">Steer with A / D &nbsp; · &nbsp; W / S trim &nbsp; · &nbsp; T auto trim</div>
</div>`
function stroke(ctx, color, width, points, fill = false) {
  ctx.beginPath()
  for (let [x, y] of points) ctx.lineTo(x, y)
  if (fill) {
    ctx.fillStyle = color
    ctx.closePath()
    ctx.fill()
  } else {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
}
function spot(ctx, x, y, r, fill, edge, width = 1) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = width
    ctx.stroke()
  }
}
function ship(g, x, z, A, c, scale, strokeC) {
  g.save()
  g.translate(x, z)
  g.rotate(A)
  g.scale(scale, scale)
  g.beginPath()
  g.moveTo(0, -2.56)
  g.quadraticCurveTo(1.744, -0.68, 0.869, 1.866)
  g.lineTo(-0.869, 1.866)
  g.quadraticCurveTo(-1.744, -0.68, 0, -2.56)
  g.fillStyle = c
  g.fill()
  g.lineWidth = 0.358
  g.strokeStyle = strokeC
  g.stroke()
  g.restore()
}
export function chart(g, r, record, ghost) {
  const p = r.fleet[0],
    end = lastMark(r, p),
    leg = p.target % r.rules.course.length
  const a = r.rules.course
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.clearRect(0, 0, 204, 458)
  g.setTransform(5.37, 0, 0, 5.37, 102, 229)
  g.beginPath()
  g.roundRect(-12.46, -37.596, 24.92, 75.192, 6.39)
  g.fillStyle = '#0c384bda'
  g.fill()
  g.strokeStyle = '#e6dfc9'
  g.lineWidth = 0.46
  g.stroke()
  if (ghost && record?.path?.length) {
    const n = record.path.length
    g.beginPath()
    for (let i = 0; i < n; i += 2) g.lineTo(record.path[i] * 0.01, record.path[i + 1] * 0.01)
    g.lineWidth = 0.31
    g.strokeStyle = '#96dfceb2'
    g.stroke()
    const i = min(n - 2, floor(r.t * 5) * 2)
    spot(g, 0.01 * record.path[i], 0.01 * record.path[i + 1], 0.991, '#85ffd9', '#0a2235', 0.247)
  }
  g.lineCap = 'round'
  stroke(g, end ? '#ffe33c' : '#ecebe6', 0.643, [
    [-8.3, 26.62],
    [8.3, 26.62],
  ])
  g.setLineDash([0.061, 1.654])
  stroke(g, '#f6e4a8', 0.544, [[p.x, p.z], ...a.slice(leg)])
  g.setLineDash([])
  for (let i = 0; i < r.marks.length; i++) {
    const [x, z] = r.marks[i]
    const gate = i >= a.length - 1
    const live = gate ? end : leg === i
    if (live) spot(g, x, z, 2.184, null, '#ffdc35', 0.392)
    spot(g, x, z, 0.784, live ? '#ffdc36' : gate ? '#eef8fc' : i < leg ? '#377b79' : '#fbb684')
  }
  for (let q of [r.fleet[3], r.fleet[2], r.fleet[1], p]) {
    const c = boats[q.i][1]
    if (!q.i) spot(g, q.x, q.z, 2.535, '#0d2634aa', '#ffe8c873', 0.337)
    ship(g, q.x, q.z, q.a, c, q.i ? 0.663 : 0.976, q.i ? '#040e18' : '#fff1ca')
  }
}
export function rose(g, q) {
  g.setTransform(1, 0, 0, 1, 118, 118)
  g.clearRect(-118, -118, 236, 236)
  const wind = wrap(q.wind - q.a)
  const sky = '#f6f0df',
    lime = '#e0ed85',
    mango = '#f8a95f'
  const v = (r, a) => [sin(a) * r, -cos(a) * r]
  spot(g, 0, 0, 107, '#112b3bdc', '#fffaecab', 2.5)
  g.save()
  g.rotate(wind)
  g.beginPath()
  g.moveTo(0, 0)
  g.arc(0, 0, 96, -PI * 0.5 - 0.612, -PI * 0.5 + 0.612)
  g.fillStyle = '#db4a3280'
  g.fill()
  g.strokeStyle = '#ff9175cd'
  g.lineWidth = 2
  g.stroke()
  stroke(
    g,
    lime,
    1,
    [
      [0, -47],
      [-11, -81],
      [-1, -76],
      [10, -81],
    ],
    true,
  )
  g.restore()
  for (let j = 0; j < 36; j++) {
    const a = (j * PI) / 18
    stroke(g, j % 9 === 0 ? sky : '#efe8dca3', j % 9 === 0 ? 4 : 2, [v(99, a), v(j % 9 === 0 ? 84 : 93, a)])
  }
  ship(g, 0, 0, 0, '#d94b29', 17, sky)
  stroke(g, sky, 5, [[0, -16], [0, -12], v(61, PI - q.boom)])
  spot(g, 0, -12, 6, '#172d3e', sky, 3)
}
export function finishText(r, record, fresh, $, text) {
  const q = r.fleet[0],
    i = racePlace(r, q)
  text('rcTitle', ['', 'First place', 'Second place', 'Third place', 'Fourth place'][i])
  text('rcRoute', r.rules.name + '  ·  ' + q.marks.length + ' marks')
  const list = [...r.fleet].sort((a, b) => racePlace(r, a) - racePlace(r, b))
  $('rcBoard').innerHTML = list
    .map((s, j) => {
      const [name, c] = boats[s.i]
      return (
        '<div class="' +
        (!s.i ? 'ours' : '') +
        '"><i style="background:' +
        c +
        '"></i><span>' +
        name +
        (s.i ? '' : ' · You') +
        '</span><b>' +
        (s.finish ? elapsed(s.finish) : s.target + ' / ' + r.highest) +
        '</b></div>'
      )
    })
    .join('')
  text('rcRecordLine', fresh ? 'New personal best' : record ? 'Best  ' + elapsed(record.time) : '')
}
