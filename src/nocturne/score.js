import { phrase } from '../borough/gardens/swing.js'
import { decode, maxNotes, music, order, padTone, strip, location } from './music.js'
const { min, max, floor } = Math
const local = new Map()
function memory(id, length, storage) {
  const address = 'meridian.nocturne.' + id + '.1'
  let saved = [],
    persistent = true
  try {
    const raw = storage().getItem(address)
    if (raw) {
      try {
        saved = decode(raw, length)
      } catch {}
    }
  } catch {
    persistent = false
  }
  if (local.has(address)) saved = decode(local.get(address), length)
  return {
    saved,
    persistent,
    put(notes) {
      const content = JSON.stringify(strip(notes))
      local.set(address, content)
      try {
        storage().setItem(address, content)
        return true
      } catch {
        return false
      }
    },
  }
}
export function playRound(id, start = 0, storage = () => localStorage) {
  const chart = music(id)
  const { length } = chart
  const record = memory(id, length, storage)
  const cues = Array.from({ length: 8 }, (_, i) => [location(id, i), -8, 0, padTone(i)])
  const last = new Float64Array(8).fill(-2)
  let previous = null
  let marker = -0.00001
  let edited = false
  const s = {
    id,
    start,
    chart,
    cues,
    last,
    time: start,
    elapsed: 0,
    persistent: record.persistent,
    take: record.saved,
    theme: record.saved.length === 0,
    recording: false,
    armed: false,
    began: 0,
    version: 0,
    saved: record.saved.length,
    note: '',
    until: 0,
    play: null,
    audioClock: null,
    stopped: false,
  }
  function say(note, seconds = 2.92) {
    s.note = note
    s.until = s.elapsed + seconds
  }
  function light(event, at, own = false) {
    const key = event.key
    last[key] = at
    const q = cues[key]
    q[1] = start + at
    q[2] = (own ? 1 : 0.82) * event.weight
  }
  function save() {
    s.persistent = record.put(s.take)
    s.saved = s.take.length
    edited = false
  }
  function finish() {
    s.recording = s.armed = false
    if (!edited) {
      say('Recording cancelled')
      return
    }
    save()
    say(s.persistent ? 'Loop saved here' : 'Loop held for this visit')
  }
  function update(dt = 0) {
    if (s.stopped) return
    const age = max(s.elapsed, s.audioClock?.() ?? s.elapsed + dt)
    s.elapsed = age
    s.time = start + age
    const until = age + 0.000001
    if (until > marker) {
      const from = max(marker, age - 2.5)
      if (s.theme) phrase(chart.lead, length, from, until, (item, at) => light(item, at))
      phrase(s.take, length, from, until, (item, at) => light(item, at, true))
      marker = until
    }
    if (s.recording && age >= s.began + length) finish()
  }
  function arm() {
    update()
    if (s.armed || s.recording) return finish()
    if (s.take.length >= maxNotes) return say('Loop full · Clear to start again')
    s.armed = true
    s.until = -1
  }
  function strike(key, pressure = 1) {
    if (s.stopped || !Number.isInteger(key) || key < 0 || key > 7) return
    update()
    if (s.theme) {
      s.theme = false
      s.version++
    }
    if (s.armed) {
      s.recording = true
      s.armed = false
      s.began = s.elapsed
      previous = null
      edited = false
    }
    const weight = min(1, max(0.36, pressure))
    const event = { t: s.elapsed % length, key, weight, after: s.elapsed + 0.051 }
    s.play?.(event)
    light(event, s.elapsed, true)
    if (s.recording) {
      s.take.push(event)
      s.take.sort(order)
      edited = true
      if (s.take.length === maxNotes) finish()
    }
  }
  function demo() {
    if (s.recording || s.armed) finish()
    s.theme = !s.theme
    s.version++
    say(s.theme ? 'Melody on' : s.take.length ? 'Melody off · Your loop is playing' : 'Accompaniment only')
  }
  function clear() {
    s.recording = s.armed = false
    if (s.take.length) {
      previous = s.take
      s.take = []
      say('Loop cleared · Undo to restore')
    } else if (previous?.length) {
      s.take = previous
      previous = null
      say('Loop restored')
    } else return say('No recording yet')
    s.version++
    save()
  }
  function stop() {
    if (s.recording || s.armed) finish()
    s.stopped = true
    s.play = s.audioClock = null
  }
  return Object.assign(s, {
    arm,
    strike,
    clear,
    update,
    stop,
    say,
    demo,
    canUndo: () => !!previous?.length && !s.take.length,
    progress: () => (s.recording ? min(1, (s.elapsed - s.began) / length) : (s.elapsed % length) / length),
    beat: () => floor(s.elapsed / chart.beat) % 16,
  })
}
