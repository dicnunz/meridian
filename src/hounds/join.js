import { playStation } from '../borough/gardens/pastimes.js'
import { installYards, waiting } from './yards.js'
import { takeAlong } from './stroll.js'
import { ribbon, icon } from './brass.js'
import { meet } from './fetch.js'
import { aimDots, view } from './view.js'
import { clamp } from '../land.js'
import { record } from './records.js'
const { abs, hypot } = Math
export function playFetch(plan) {
  installYards(plan, playStation, join)
}
function join({ spot, p, root, $, input, leave, text, savePrint, reduced }) {
  const s = spot.field
  const m = meet(s, p.now)
  const { d } = m
  const table = record(s)
  root.className = 'goodDog'
  root.innerHTML = ribbon(d, s.plot.name)
  text('pdMileage', table.mileage())
  const meter = $('pdMeter'),
    power = meter.querySelector('b'),
    line = $('pdLine')
  const toggle = $('pdKind'),
    serve = $('pdThrow')
  const opts = Array.from(root.querySelectorAll('[data-trick]'))
  function walk() {
    if (m.busy || m.phase !== 'home') return
    const dog = { ...d }
    leave()
    takeAlong(p, s, dog)
  }
  $('pdWalk').onclick = walk
  const legend = $('pdStatus')
  const coarse = matchMedia('(pointer:coarse)').matches
  const help = coarse ? 'Hold Throw, drag to aim and release' : 'Hold Space to throw  ·  A D to aim'
  let pointer = null,
    which = null,
    pad = false
  let message = '',
    before = 0,
    seen = '',
    stamp = '',
    sound = -1
  let stored = table.status()
  m.still = !!reduced
  function notify(note, dt = 1.981) {
    message = note
    before = m.time + dt
  }
  function look(x, y) {
    m.lookX = clamp((x / innerWidth) * 2 - 1, -1, 1)
    m.lookY = clamp((y / innerHeight) * 2 - 1, -1, 1)
  }
  function photo() {
    const n = savePrint($('game'), null, { name: d.name, label: d.type + ' · ' + s.plot.name })
    notify('Photograph ' + String(n).padStart(2, '0') + ' · I opens the album after play')
    m.events.push({ what: 'snap', x: d.x, y: d.y, z: d.z, strength: 1, t: m.time, id: s.shape })
  }
  function film() {
    m.still = !m.still
    $('pdCamera').setAttribute('aria-pressed', String(!m.still))
    notify(m.still ? 'Park view' : 'Tracking camera')
  }
  function hide() {
    const clean = root.classList.toggle('portrait')
    $('pdShow').hidden = !clean
    $('pdShow').tabIndex = clean ? 0 : -1
    line.hidden = clean
  }
  m.finish = (distance, air) => {
    const win = table.add(distance, air)
    stored = table.status()
    notify(
      (win ? 'New best' : air ? 'Caught in the air' : 'Brought it back') +
        ' · ' +
        distance.toFixed(1) +
        ' m',
    )
  }
  function display() {
    const state = m.phase
    const low = m.loft ? 'loft' : 'low'
    const hint =
      state === 'run'
        ? m.early
          ? 'Caught'
          : m.range.toFixed(1) + ' m'
        : state === 'take'
          ? 'Good find'
          : state === 'back'
            ? m.early
              ? 'Caught in the air'
              : 'Here comes ' + d.name
            : state === 'aim'
              ? coarse
                ? 'Drag across the grass · Release to throw'
                : 'A D to aim · Release to throw'
              : state === 'home'
                ? input.active
                  ? 'Hold A to throw  ·  Y paw  ·  Press left stick to walk'
                  : help
                : ''
    const word = m.time < before ? message : hint
    if (word !== seen) {
      seen = word
      legend.hidden = !word
      legend.textContent = word
    }
    const status = state + low
    if (status !== stamp) {
      stamp = status
      root.classList.toggle('pd-aim', state === 'aim')
      root.classList.toggle('pd-out', m.busy && state !== 'aim')
      root.classList.toggle('pd-greet', state === 'pet' || state === 'paw' || state === 'treat')
      toggle.innerHTML = icon(m.loft ? 'high' : 'toss') + '<span>' + (m.loft ? 'Lob' : 'Low') + '</span>'
      toggle.setAttribute('aria-pressed', String(m.loft))
      $('pdCamera').setAttribute('aria-pressed', String(!m.still))
      for (let el of opts) el.disabled = m.busy
      $('pdWalk').disabled = m.busy || m.phase !== 'home'
      toggle.disabled = serve.disabled = m.busy && state !== 'aim'
      serve.querySelector('span').textContent = state === 'aim' ? 'Release' : 'Throw'
      meter.hidden = state !== 'aim'
      text('pdStats', stored)
    }
    if (state === 'aim') {
      power.style.width = (m.power * 100).toFixed(1) + '%'
      meter.querySelector('output').textContent = m.preview().d.toFixed(1) + ' m'
    }
    const heard = $('audio').getAttribute('aria-pressed') === 'true'
    if (heard !== sound) {
      sound = heard
      $('pdSound').setAttribute('aria-pressed', String(heard))
      $('pdSound').innerHTML = icon(heard ? 'audio' : 'quiet')
    }
  }
  function choose(kind) {
    const success = m.command(kind)
    if (!success) return
    before = 0
    if (kind === 'loft') notify(m.loft ? 'Short lobs are easy to catch' : 'Low throw · Watch the bounce')
    display()
    return true
  }
  function press(k) {
    if (k === 'KeyJ') return walk()
    if (k === 'KeyH') return hide()
    if (k === 'KeyK') return photo()
    if (k === 'Space') {
      if (!which && choose('aim')) which = input.down('Space') ? 'keys' : 'pad'
      return
    }
    if (k === 'Enter') {
      if (!which && choose('aim')) choose('release')
      return
    }
    if (k === 'KeyV') return film()
    if (k === 'KeyL' || k === 'KeyQ') return choose('loft')
    if (k === 'KeyP' || k === 'KeyE') return choose('pet')
    if (k === 'KeyR') return choose('paw')
    if (k === 'KeyG') return choose('treat')
  }
  function release(code) {
    if (code === 'Space' && which === 'keys') {
      choose('release')
      which = null
    }
  }
  function step(dt) {
    const horizontal = input.axis()[0]
    if (abs(horizontal) > 0.06 && (m.phase === 'home' || m.phase === 'aim'))
      m.aim = clamp(m.aim + horizontal * dt * 1.536, -1.027, 1.027)
    if (which === 'pad' && !input.held) {
      choose('release')
      which = null
    }
    if (m.phase === 'home' && abs(input.right[0]) + abs(input.right[1]) > 0.04) {
      m.lookX = input.right[0]
      m.lookY = input.right[1]
    }
    m.advance(dt)
  }
  function down(e) {
    if (e.button !== 0 || which || pointer || m.phase !== 'home') return
    const el = e.target.closest('button')
    if (el && el !== serve) return
    e.preventDefault()
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, start: m.aim, el: el || root }
    pointer.el.setPointerCapture(e.pointerId)
    if (el === serve && choose('aim')) which = 'touch'
  }
  function aim(e) {
    if (e.pointerType === 'mouse') look(e.clientX, e.clientY)
    if (!pointer || e.pointerId !== pointer.id) return
    const a = e.clientX - pointer.x,
      b = e.clientY - pointer.y
    if (!which && hypot(a, b) > 9 && choose('aim')) {
      which = 'touch'
      pointer.start = (pointer.x / innerWidth - 0.5) * 1.811
    }
    if (which !== 'touch') return
    m.aim = clamp(pointer.start + (2.433 * a) / innerWidth, -1.027, 1.027)
    if (b < -24 || m.manual) {
      m.power = clamp(0.28 - (b * 1.653) / innerHeight)
      m.manual = true
    }
  }
  function lift(e) {
    if (e.pointerId !== pointer?.id) return
    if (which === 'touch') choose(e.type === 'pointercancel' ? 'cancel' : 'release')
    else if (e.type === 'pointerup') choose('pet')
    which = null
    pointer = null
  }
  function blur() {
    which = null
    pointer = null
    if (m.phase === 'aim') choose('cancel')
  }
  root.onpointerdown = down
  root.onpointermove = aim
  root.onpointercancel = root.onpointerup = lift
  serve.onclick = (e) => {
    if (!e.detail && !which) press('Enter')
  }
  $('pdRub').onclick = () => choose('pet')
  $('pdPaw').onclick = () => choose('paw')
  $('pdTreat').onclick = () => choose('treat')
  toggle.onclick = () => choose('loft')
  $('pdCamera').onclick = film
  $('pdShow').onclick = hide
  $('pdSound').onclick = () => $('audio').click()
  $('pdPhoto').onclick = photo
  $('pdLeave').onclick = leave
  function camera(eye, c) {
    view(m, eye, c, false)
    aimDots(line, m, eye, c)
  }
  function padButton(hit) {
    if (hit(10)) walk()
    else if (hit(11)) photo()
    else if (hit(7)) choose('treat')
  }
  return { fetch: m, sounds: m.events, step, camera, display, press, release, padButton, blur, stop: blur }
}
