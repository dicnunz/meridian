import * as T from 'three'
import { camera } from './render.js'
import { clamp } from './land.js'
import { courtX, courtZ, endMatch, changeAim, strike, surface, timeToHit } from './tennis.js'
const $ = (id) => document.getElementById(id)
const write = (id, v) => {
  const q = $(id)
  if (q.textContent !== String(v)) q.textContent = v
}
const pt = new T.Vector3()
function position(p, node, x, y, z) {
  const lot = p.match.lot
  const alpha = (courtX(lot, x, z) - p.x) / 15000
  pt.set(
    (15000 - y) * Math.sin(alpha),
    y - p.y + (15000 - y) * (1 - Math.cos(alpha)),
    courtZ(lot, x, z) - p.z,
  )
  pt.project(camera)
  node.hidden = Math.max(Math.abs(pt.x), Math.abs(pt.y)) > 1 || pt.z > 1
  node.style.left = 50 + 50 * pt.x + '%'
  node.style.top = 50 - 50 * pt.y + '%'
}
export function installMatch(p) {
  $('endMatch').onclick = () => endMatch(p)
  $('stroke').onpointerdown = (e) => {
    e.preventDefault()
    if (p.match) strike(p.match)
  }
  $('stroke').onclick = (e) => {
    if (p.match && e.detail === 0) strike(p.match)
  }
  let finger = null
  const pad = $('rallyPad')
  const point = (e) => {
    if (!p.match) return
    const r = pad.getBoundingClientRect()
    const a = ((e.clientX - r.left) / r.width) * 2 - 1
    const z = ((e.clientY - r.top) / r.height) * 2 - 1
    changeAim(p.match, a * 1.17, -z * 1.4)
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    finger = e.pointerId
    point(e)
  }
  pad.onpointermove = (e) => {
    if (finger === e.pointerId) point(e)
  }
  pad.onlostpointercapture = () => (finger = null)
}
export function matchHUD(p) {
  const a = p.match,
    h = $('courtHUD')
  if (h.hidden === !!a) {
    h.hidden = !a
    document.body.classList.toggle('atcourt', !!a)
  }
  if (!a) return
  const f = a.flight,
    ready = a.phase === 'ready',
    over = a.phase === 'finish',
    point = a.phase === 'point'
  const playing = a.phase === 'rally'
  const receiving = playing && f.sign < 0 && a.swing === null
  const service = ready || a.phase === 'serve'
  const before = timeToHit(a)
  const window = receiving && Math.abs(before) < a.window
  const coarse = matchMedia('(pointer:coarse)').matches
  const control = $('stroke')
  const pad = $('rallyPad')
  pad.hidden = over || point
  pad.style.setProperty('--aim', (a.aim * 0.354 + 0.5) * 100 + '%')
  pad.style.setProperty('--power', (0.5 - a.intent * 0.342) * 100 + '%')
  write('leftScore', a.score[0])
  write('rightScore', a.score[1])
  write(
    'matchKind',
    over
      ? 'Final'
      : a.shots > 1
        ? 'Rally  /  ' + a.shots
        : a.lot.civic
          ? a.lot.clay
            ? 'Clay · First to 5'
            : 'Grass · First to 5'
          : 'First to 5',
  )
  $('leftScore').parentElement.classList.toggle('serving', a.server < 0 && !over)
  $('rightScore').parentElement.classList.toggle('serving', a.server > 0 && !over)
  const active = over
    ? a.timer > 0.69
    : point
      ? a.timer > 0.418
      : ready
        ? a.server < 0
        : receiving && a.timer > 0.226
  control.classList.toggle('playable', active)
  control.classList.toggle('onTime', window)
  control.setAttribute('aria-disabled', String(!active))
  write(
    'strokeLabel',
    over ? 'Play again' : point ? 'Next point' : ready && a.server < 0 ? 'Serve' : 'Return',
  )
  const bracket = $('courtHint')
  const status = over
    ? a.score[0] > a.score[1]
      ? 'You win'
      : 'Opponent wins'
    : point
      ? a.shotWinner < 0
        ? 'Your point'
        : 'Opponent’s point'
      : ready && a.server < 0
        ? 'Your serve'
        : service
          ? 'Serving'
          : window
            ? 'Hit now'
            : receiving
              ? before < 0
                ? 'Too late'
                : 'Get ready'
              : a.swing !== null
                ? 'Swing'
                : 'In play'
  write('courtStatus', status)
  const help = over
    ? 'Longest rally · ' + a.best
    : point
      ? a.result
      : coarse
        ? 'Drag to aim  ·  Tap on gold'
        : 'A / D aim  ·  W drive  ·  S lob  ·  Space on gold'
  write('courtHelp', help)
  bracket.hidden = playing && !receiving
  bracket.classList.toggle('onTime', window)
  const track = $('rallyTime')
  track.hidden = !receiving
  track.style.setProperty('--time', clamp((0.82 - before) / 1.13) * 100 + '%')
  track.style.setProperty('--reach', (a.window / 1.13) * 100 + '%')
  const mark = $('courtSpot')
  mark.hidden = true
  const strokeAim = a.aim * 3.861
  const serving = service && a.server === -1
  if (!over && !point && (receiving || serving)) {
    const x = serving ? 5.75 : 8.39 + a.intent * 1.25
    const z = serving ? -Math.sign(a.toss.z) * 2.039 + a.aim * 1.7 : strokeAim
    position(p, mark, x, surface(a.lot, x, z) + 0.026, z)
  }
  const dot = $('matchBall')
  dot.hidden = true
  if (!over && !point && !ready) {
    position(p, dot, a.ball.x, a.ball.y, a.ball.z)
    dot.classList.toggle('onTime', window)
  }
}
