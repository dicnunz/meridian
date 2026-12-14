import * as T from 'three'
import { tries, league, swing, end } from './derby.js'
import { camera } from './render.js'
import { park } from './ballpark.js'
import { clamp } from './land.js'
const $ = (id) => document.getElementById(id)
const text = (id, x) => {
  let e = $(id)
  if (e.textContent !== x) e.textContent = x
}
const pitchPoint = new T.Vector3()
export function derbyKeys(p) {
  $('derbyExit').onclick = () => end(p)
  $('followBall').onclick = () => {
    if (p.derby) p.derby.follow = !p.derby.follow
  }
  $('swing').onpointerdown = (e) => {
    e.preventDefault()
    swing(p)
  }
  $('swing').onclick = (e) => {
    if (e.detail === 0) swing(p)
  }
  try {
    const prior = JSON.parse(localStorage.getItem('meridian.field.1'))
    if (prior?.best >= 0 && prior.best < 190) league.best = prior.best
    if (prior?.homers >= 0 && prior.homers <= tries) league.homers = prior.homers
  } catch {}
}
export function aim(a, dx, dy) {
  if (a.stage !== 'pitch') return
  a.aim = clamp(a.aim - dx * 0.0037, -0.75, 0.75)
  a.arc = clamp(a.arc - dy * 0.119, 11, 49)
}
export function derbyHUD(p) {
  const a = p.derby
  const area = $('ballHud')
  if (area.hidden === !!a) {
    area.hidden = !a
    document.body.classList.toggle('atbat', !!a)
  }
  if (!a) return
  const { stage } = a
  const pitch = stage === 'pitch',
    live = stage === 'flight',
    over = stage === 'done',
    out = stage === 'result'
  const number = a.pitches + (pitch ? 1 : 0)
  const score = String(Math.min(number, tries)).padStart(2, '0') + ' / ' + tries
  text('turnNo', score)
  text('fairTotal', String(a.hits))
  text('runTotal', String(a.homers))
  text('farthest', Math.round(a.high) + ' m')
  text('followLabel', a.follow ? 'Ball cam' : 'Plate cam')
  $('followBall').setAttribute('aria-pressed', String(a.follow))
  const coarse = matchMedia('(pointer:coarse)').matches
  let upper, lower
  let direction = Math.round((Math.abs(a.aim) * 180) / Math.PI)
  if (pitch) {
    upper =
      a.time < 0
        ? 'Get ready'
        : a.swingAt !== null
          ? 'Swing'
          : Math.abs(a.ring) < 0.112
            ? 'Now'
            : 'Watch the pitch'
    const options = coarse ? 'Drag to aim' : 'WASD to aim'
    lower =
      options +
      '   ·   ' +
      Math.round(a.arc) +
      '° loft   ·   ' +
      (direction < 2 ? 'Centre' : direction + '° ' + (a.aim > 0 ? 'left' : 'right'))
  } else if (live) {
    upper = a.hit.home ? 'Home run' : a.hit.wall ? 'Off the wall' : Math.round(a.distance) + ' m'
    lower = Math.round(a.hit.exit * 3.6) + ' km/h off the bat   ·   ' + Math.round(a.distance) + ' m'
  } else if (out) {
    upper = a.result
    lower = a.distance
      ? Math.round(a.distance) + ' m   ·   ' + Math.round(a.hit.exit * 3.6) + ' km/h'
      : 'Swing when the marker hits gold'
    if (!a.records.at(-1).saved) {
      a.records.at(-1).saved = true
      try {
        localStorage.setItem(
          'meridian.field.1',
          JSON.stringify({ best: league.best, homers: Math.max(a.homers, league.homers) }),
        )
      } catch {}
    }
  } else {
    upper = a.homers + ' home run' + (a.homers === 1 ? '' : 's')
    lower =
      a.hits +
      ' fair   ·   Longest ' +
      Math.round(a.high) +
      ' m   ·   Best ' +
      Math.round(league.best) +
      ' m'
  }
  text('callout', upper)
  text('shotNote', lower)
  text('swingAction', over ? 'Play again' : out ? 'Continue' : live ? 'In flight' : 'Swing')
  $('swing').disabled = live || (pitch && a.swingAt !== null)
  $('timing').hidden = !pitch
  if (pitch) $('timing').style.setProperty('--meter', Math.min(100, a.meter * 76) + '%')
  let path = ''
  if (live) {
    for (let b of a.trail) {
      if (a.flight - b.t > 0.336) continue
      const alpha = (park.x + b.x - p.x) / 15000
      const r = 15000 - park.y - b.y
      pitchPoint.set(
        r * Math.sin(alpha),
        park.y + b.y - p.y + r * (1 - Math.cos(alpha)),
        park.z + b.z - p.z,
      )
      if (pitchPoint.length() < 2) continue
      pitchPoint.project(camera)
      if (Math.max(Math.abs(pitchPoint.x), Math.abs(pitchPoint.y)) > 1.19) continue
      path +=
        (path ? 'L' : 'M') +
        (500 + 500 * pitchPoint.x).toFixed(1) +
        ' ' +
        (500 - 500 * pitchPoint.y).toFixed(1)
    }
  }
  $('trail').setAttribute('d', path)
  const dot = $('tracking')
  dot.classList.toggle('inflight', live)
  dot.hidden = !live && !(pitch && a.time >= 0 && a.swingAt === null)
  if (dot.hidden) return
  const b = a.ball
  const dx = park.x + b.x - p.x,
    height = park.y + b.y,
    alpha = dx / 15000
  pitchPoint.set(
    (15000 - height) * Math.sin(alpha),
    height - p.y + (15000 - height) * (1 - Math.cos(alpha)),
    park.z + b.z - p.z,
  )
  const dist = pitchPoint.length()
  pitchPoint.project(camera)
  if (Math.max(Math.abs(pitchPoint.x), Math.abs(pitchPoint.y)) > 1 || dist < 1.827) {
    dot.hidden = true
    return
  }
  dot.style.left = 50 + 50 * pitchPoint.x + '%'
  dot.style.top = 50 - 50 * pitchPoint.y + '%'
  dot.style.setProperty('--size', (live ? 15 : 17 + 18 * Math.max(0, a.ring)) + 'px')
}
