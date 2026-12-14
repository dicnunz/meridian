import { setList, strike, concert, request } from './score.js'
import { atPerformance } from './venue.js'
import { clamp } from '../../land.js'
const keys = 'ASDFGHJK',
  notes = ['G4', 'A4', 'B4', 'D5', 'E5', 'G5', 'A5', 'B5']
const $ = (id) => document.getElementById(id)
export function duet(p, resetInputs) {
  const panel = $('duet'),
    recorder = $('tapeLoop'),
    buttons = []
  const loop = { mode: 'idle', hits: [], start: null, length: 0, cursor: 0 }
  const time = () => setList.clock?.() ?? performance.now() / 1000
  let prior = null,
    zoom = 1
  function mode(name, label) {
    loop.mode = name
    recorder.textContent = label
    recorder.className = name
  }
  function stop() {
    loop.hits.length = 0
    loop.start = null
    mode('idle', 'Record')
  }
  function play(i, live = true) {
    if (!p.chimes) return
    const button = buttons[i]
    button.classList.add('sounding')
    // Restart even if the note came in before the last release.
    for (const animation of button.getAnimations()) animation.currentTime = 0
    strike(i, p.now)
    if (live && loop.mode === 'record') {
      if (loop.start == null) loop.start = time()
      loop.hits.push([time() - loop.start, i])
      if (loop.hits.length >= 96) capture()
    }
  }
  function capture() {
    if (loop.mode === 'record') {
      if (!loop.hits.length) return stop()
      loop.length = clamp(time() - loop.start, 0.57, 18)
      loop.start = time()
      loop.cursor = 0
      mode('play', 'End loop')
    } else if (loop.mode === 'play') stop()
    else {
      stop()
      mode('record', 'Loop')
    }
  }
  function leave() {
    if (!p.chimes) return
    stop()
    setList.playing = p.chimes = false
    panel.hidden = true
    p.zoom = zoom
    document.body.classList.remove('duet')
    resetInputs()
  }
  function join() {
    resetInputs()
    if (document.pointerLockElement) document.exitPointerLock()
    setList.playing = p.chimes = true
    if (p.footView) p.hiker = null
    zoom = p.zoom
    p.zoom = 1
    p.v = p.vx = p.vy = p.vz = 0
    prior = null
    panel.hidden = false
    document.body.classList.add('duet')
    display()
  }
  function display() {
    if (!p.chimes) return
    if (!atPerformance(p)?.keys) return leave()
    const now = time(),
      { song, position } = concert(p.now)
    if (prior !== song) {
      prior = song
      $('piece').textContent = song.title
    }
    let phase = clamp(position / song.end)
    if (loop.mode === 'record') {
      phase = loop.start == null ? 0 : clamp((now - loop.start) / 18)
      if (phase >= 1) capture()
    } else if (loop.mode === 'play') {
      let dt = now - loop.start
      if (dt > loop.length * 2) {
        loop.start = now
        dt = loop.cursor = 0
      }
      for (let guard = 0; guard < 2; guard++) {
        while (loop.cursor < loop.hits.length && loop.hits[loop.cursor][0] <= dt) {
          let hit = loop.hits[loop.cursor++]
          if (dt - hit[0] < 0.212) play(hit[1], false)
        }
        if (dt < loop.length) break
        loop.start += loop.length
        dt -= loop.length
        loop.cursor = 0
      }
      phase = dt / loop.length
    }
    $('lap').style.transform = 'scaleX(' + phase.toFixed(4) + ')'
  }
  function type(e) {
    if (!p.chimes) return false
    if (e.code === 'Tab' || e.code === 'Enter') return false
    e.preventDefault()
    if (e.repeat) return true
    const i = keys.indexOf(e.code.slice(3))
    if (e.code.startsWith('Key') && i >= 0) play(i)
    else if (e.code === 'KeyX' || e.code === 'Escape') leave()
    else if (e.code === 'KeyR') request(p.now)
    else if (e.code === 'Space') capture()
    return true
  }
  function pad(hit) {
    if (hit(1) || hit(9)) return leave()
    if (hit(8)) capture()
    if (hit(3)) request(p.now)
    const mapping = [14, 12, 13, 15, 4, 0, 2, 5]
    for (let i = 0; i < 8; i++) if (hit(mapping[i])) play(i)
  }
  const down = new Map()
  for (let i = 0; i < 8; i++) {
    const button = document.createElement('button')
    button.setAttribute('aria-label', notes[i] + ' (' + keys[i] + ')')
    button.id = 'tine' + i
    const label = document.createElement('em')
    label.textContent = notes[i]
    button.append(keys[i], label)
    button.onpointerdown = (e) => {
      if (e.button !== 0) return
      e.preventDefault()
      button.setPointerCapture(e.pointerId)
      down.set(e.pointerId, i)
      play(i)
    }
    button.onpointermove = (e) => {
      if (!down.has(e.pointerId)) return
      const j = buttons.indexOf(document.elementFromPoint(e.clientX, e.clientY)?.closest('button'))
      if (j >= 0 && down.get(e.pointerId) !== j) {
        down.set(e.pointerId, j)
        play(j)
      }
    }
    button.onlostpointercapture = (e) => down.delete(e.pointerId)
    button.onclick = (e) => {
      if (!e.detail) play(i)
    }
    button.onanimationend = () => button.classList.remove('sounding')
    $('bars').append(button)
    buttons.push(button)
  }
  $('nextSong').onclick = () => {
    request(p.now)
    display()
  }
  recorder.onclick = capture
  $('leaveDuet').onclick = leave
  return { type, join, leave, display, pad }
}
