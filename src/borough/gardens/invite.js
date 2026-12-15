import { playStation } from './pastimes.js'
import { bell } from '../../bell/survey.js'
import { measureAt, tones, loop } from './standards.js'
import { recordLoop } from './swing.js'
import { openBook, keyCaps, stages } from './setList.js'
import { keybed } from './keybed.js'
import { clamp } from '../../land.js'
const { abs, min, max, floor, round, sign, sin, hypot, atan2, PI } = Math
const views = [
  ['Bandstand', -0.322, 4.167, 1.782, -0.019, 0.601, 1.285, 57],
  ['Vibes', -0.207, 2.849, 1.526, -0.627, 0.646, 1.322, 42],
  ['Double bass', -1.416, 1.177, 1.611, -2.392, -0.672, 1.257, 47],
  ['Clarinet', 2.543, 2.606, 1.479, 1.326, 1.211, 1.426, 46],
  ['Drums', 0.227, 0.084, 1.427, 1.722, -1.326, 1.019, 44],
  ['Keys', 0, 4.402, 1.785, 0, 3.461, 1.22, 56],
  ['Backstage', -0.167, -3.684, 2.136, -0.032, 0.606, 1.446, 66],
]
function launch({ spot, input, leave, $, root, text, reduced }) {
  const { venue } = spot
  const live = openBook(venue),
    { song } = live
  const X = venue.x + bell.x,
    Z = venue.z + bell.z
  root.className = 'jam'
  root.innerHTML = keybed(song)
  const keys = [...root.querySelectorAll('[data-note]')],
    bars = [...root.querySelectorAll('[data-bar]')]
  const tracks = [...root.querySelectorAll('[data-channel]')]
  const lamps = [...$('jpLights').children]
  const roll = $('jpRoll'),
    ctx = roll.getContext('2d')
  let camera = 0,
    guide = true,
    manual = false,
    recording = false
  let lastStep = -1,
    lastBeat = -1,
    lastBar = -1,
    lastMask = -1,
    notice = '',
    hold = 0,
    dirty = true
  let active = true,
    saveTimer = 0,
    repeat = 0,
    cursor = -1,
    audible
  const light = (b, on) => b.setAttribute('aria-pressed', String(on))
  const act = (name, fn) => ($(name).onclick = fn)
  function say(line, d = 2.235) {
    notice = line
    hold = d
  }
  function updateGuide(chord) {
    const suggest = tones(chord)
    for (let i = 0; i < keys.length; i++)
      keys[i].classList.toggle('jp-tone', guide && suggest.includes(i % 12))
  }
  function paint() {
    const w = roll.width,
      h = roll.height
    ctx.clearRect(0, 0, w, h)
    for (let i = 0; i < song.beats; i++) {
      ctx.fillStyle = i % song.meter ? '#8fc5bc42' : '#e9ffcb9a'
      ctx.fillRect(round((i * w) / song.beats), 0, i % song.meter ? 1 : 2, h)
    }
    ctx.fillStyle = live.muted[4] ? '#9c9a7f' : '#ffd681'
    for (let e of live.take) {
      const x = (w * e.t) / song.length,
        y = round(h * 0.5 + (66 - e.key) * 1.574) - 2
      const d = max(4, (e.hold * w) / song.length - 1)
      ctx.fillRect(x, y, d, 5)
      if (x + d > w) ctx.fillRect(x - w, y, d, 5)
    }
    dirty = false
  }
  function mute(i) {
    live.switchPart(i)
    say(stages[i] + (live.muted[i] ? ' off' : ' on'))
    dirty = true
  }
  function octave(dir) {
    live.release()
    live.octave = clamp(live.octave + dir, -1, 1)
    text('jpPitch', 'C' + (4 + live.octave))
    $('jpLow').disabled = live.octave === -1
    $('jpHigh').disabled = live.octave === 1
  }
  function record() {
    live.capture(!live.recording)
    say(
      live.recording ? 'Recording this pass' : live.local ? 'Saved on this device' : 'Saved for this visit',
    )
  }
  function cameraNext() {
    camera = (camera + 1) % views.length
    text('jpCamera', views[camera][0])
  }
  function help() {
    manual = !manual
    live.capture(false)
    $('jpManual').hidden = !manual
    $('jpPanel').inert = manual
    root.querySelector('.jp-actions').inert = manual
    ;(manual ? $('jpReturn') : root).focus({ preventScroll: true })
  }
  function hit(token, k) {
    if (manual) return
    if (live.muted[4]) mute(4)
    const result = live.keydown(token, k)
    if (result) say(result)
    if (live.recording) dirty = true
    keys[k].classList.add('jp-touch')
  }
  function release(token) {
    live.lift(token)
    if (live.recording) dirty = true
  }
  for (let [i, el] of tracks.entries()) el.onclick = () => mute(i)
  // Touch, pen and mouse can each own their own glissando.
  const board = $('jpKeys')
  const fingers = new Map()
  function finger(e) {
    const node = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-note]')
    const k = node ? Number(node.dataset.note) : -1
    if (fingers.get(e.pointerId) === k) return
    release(e.pointerId)
    fingers.set(e.pointerId, k)
    if (k >= 0) hit(e.pointerId, k)
  }
  board.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    board.setPointerCapture(e.pointerId)
    finger(e)
  }
  board.onpointermove = (e) => {
    if (fingers.has(e.pointerId)) finger(e)
  }
  board.onpointerup =
    board.onpointercancel =
    board.onlostpointercapture =
      (e) => {
        if (!fingers.delete(e.pointerId)) return
        release(e.pointerId)
      }
  for (let [k, button] of keys.entries())
    button.onclick = (e) => {
      if (e.detail === 0) {
        const token = 'tap' + k
        hit(token, k)
        setTimeout(() => release(token), 210)
      }
    }
  act('jpHelp', help)
  act('jpReturn', help)
  act('jpLeave', leave)
  act('jpCamera', cameraNext)
  act('jpAudio', () => $('audio').click())
  act('jpLow', () => octave(-1))
  act('jpHigh', () => octave(1))
  act('jpRecord', record)
  act('jpUndo', () => {
    if (live.undo()) say('Previous take')
    dirty = true
  })
  act('jpClear', () => {
    live.erase()
    say('Piano cleared · Undo to restore')
    dirty = true
  })
  act('jpSnap', () => {
    live.snap = !live.snap
    live.dirty = true
    live.save()
    light($('jpSnap'), live.snap)
    say(live.snap ? 'Snap to sixteenths' : 'Free timing')
  })
  act('jpGuide', () => {
    guide = !guide
    light($('jpGuide'), guide)
    lastBar = -1
    say(guide ? 'Chord tones lit' : 'No key hints')
  })
  light($('jpSnap'), live.snap)
  light($('jpGuide'), guide)
  act('jpSave', async () => {
    if (recording) return
    live.capture(false)
    recording = true
    $('jpSave').disabled = true
    say('Mixing…', 7)
    try {
      const file = await recordLoop(
        venue.id,
        live.take.map((e) => ({ ...e })),
        [...live.muted],
      )
      if (!active) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(file)
      a.download = 'Meridian – ' + song.title + '.wav'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 45000)
      say('Stereo WAV ready')
    } catch {
      say('Audio export unavailable')
    } finally {
      recording = false
    }
  })
  function press(code) {
    if (code === 'Slash' || code === 'KeyI') return help()
    if (manual) return
    if (code === 'KeyV') return cameraNext()
    if (code === 'KeyR') return record()
    if (code === 'KeyZ' || code === 'KeyQ') return octave(-1)
    if (code === 'KeyC' || (code === 'KeyE' && !input.down(code))) return octave(1)
    if (code === 'Space' || code === 'Enter') {
      if (cursor < 0) cursor = 0
      return hit(code, cursor)
    }
    if (/^Digit[1-5]$/.test(code)) return mute(+code.at(-1) - 1)
    if (code === 'Backspace') return $('jpUndo').click()
    if (!code.startsWith('Key')) return
    const k = keyCaps.indexOf(code.slice(3))
    if (k >= 0) hit(code, k)
  }
  function step(dt) {
    live.t = live.audioTime ? live.audioTime() : live.t + dt
    hold -= dt
    repeat -= dt
    const x = input.pad[0] + input.down('ArrowRight') - input.down('ArrowLeft')
    if (abs(x) < 0.47) repeat = 0
    else if (repeat <= 0 && !manual) {
      cursor = cursor < 0 ? 0 : (cursor + keys.length + sign(x)) % keys.length
      repeat = 0.169
    }
    if (live.keys.has('Space') && !input.held && !input.down('Space')) release('Space')
    if ((saveTimer += dt) > 0.961) {
      saveTimer = 0
      live.save()
    }
  }
  function display() {
    const { time, beat, bar, chord, part, step } = measureAt(song, live.t)
    if (bar !== lastBar) {
      lastBar = bar
      for (let i = 0; i < bars.length; i++) bars[i].classList.toggle('current', bar === i)
      updateGuide(chord)
    }
    if (floor(beat) !== lastBeat) {
      lastBeat = floor(beat)
      lamps.forEach((e, i) => e.classList.toggle('lit', i === lastBeat % song.meter))
    }
    if (live.bits !== lastMask) {
      lastMask = live.bits
      tracks.forEach((b, i) => light(b, !live.muted[i]))
    }
    if (step !== lastStep || dirty) {
      lastStep = step
      text(
        'jpCount',
        'Bar ' + (bar + 1) + ' / 8 · ' + live.take.length + (live.take.length === 1 ? ' note' : ' notes'),
      )
    }
    if (dirty) paint()
    const audio = $('audio').getAttribute('aria-pressed') === 'true'
    if (audible !== audio) {
      audible = audio
      text('jpAudio', audio ? 'Sound on' : 'Sound off')
      light($('jpAudio'), audio)
    }
    const rec = live.recording
    if ($('jpRecord').getAttribute('aria-pressed') !== String(rec)) {
      light($('jpRecord'), rec)
      text('jpRecText', rec ? 'Finish' : 'Record')
    }
    $('jpSave').disabled = recording || live.muted.every((x, i) => x || (i === 4 && !live.take.length))
    $('jpUndo').disabled = !live.history.length
    $('jpClear').disabled = !live.take.length
    $('jpLine').style.left = (part * 12.5).toFixed(3) + '%'
    text(
      'jpStatus',
      hold > 0
        ? notice
        : rec
          ? 'Recording · R to finish'
          : !audio
            ? 'B for sound'
            : guide
              ? 'Follow the gold dots'
              : 'Play over the band',
    )
    text('jpCaption', rec ? 'Overdub' : live.take.length ? 'Piano loop' : 'R to record')
    const down = Array(13).fill(false),
      red = Array(13).fill(false)
    for (let { key } of live.keys.values()) down[key - 60 - live.octave * 12] = true
    if (!live.muted[4])
      for (let e of live.take) {
        if (loop(time - e.t, song.length) < e.hold) red[e.key - 60 - live.octave * 12] = true
      }
    for (let i = 0; i < keys.length; i++) {
      keys[i].classList.toggle('jp-touch', down[i])
      keys[i].classList.toggle('jp-playing', red[i])
      keys[i].classList.toggle('jp-cursor', cursor === i)
    }
  }
  function angle(eye, c) {
    let [, x, z, h, u, v, y, f] = views[camera]
    const a = c.aspect,
      rank = $('jpPanel').getBoundingClientRect().height / innerHeight
    const pan = reduced ? 0 : sin(live.t * 0.25) * 0.056
    x += pan
    const dx = u - x,
      dz = v - z
    if (a < 1.11) f = min(85, f * 1.274)
    const tint = innerHeight < 510
    const tilt = camera === 5 ? 0.741 : a < 0.91 ? 0.556 : camera === 0 ? 0.432 : 0.479
    if (tint && camera !== 5) f = min(89, f * 1.136)
    const adjust = clamp(rank * tilt - (tint ? 0.016 : 0), 0, 0.345)
    eye.set(X + x, venue.y + h, Z + z)
    c.fov = f
    c.rotation.set(atan2(y - h, hypot(dx, dz)) - (adjust * PI * f) / 180, -atan2(dx, -dz), 0, 'YXZ')
    c.updateProjectionMatrix()
  }
  return {
    jazz: live,
    step,
    camera: angle,
    display,
    press,
    release,
    blur() {
      fingers.clear()
      live.capture(false)
    },
    stop() {
      active = false
      live.capture(false)
    },
  }
}
export function sitIn(plan) {
  for (let venue of plan.venues) {
    const s = venue.s
    const call = (x, z, range) =>
      playStation(s, x, z, 'Sit in with the band', 'Piano session', s.p.name, launch, 0, { venue, range })
    call(0, 4.184, 3.154)
    call(0, 6.734, 2.573)
    for (let e of [-1, 1]) call(e * 2.411, 5.886, 2.381)
  }
}
