// The guest can overdub from any beat. Keep an interval in unrolled
// time for the duration even if its beginning and end span a bar line.
import { noteFor } from './swing.js'
import { chart, loop } from './standards.js'
const { round, min, max, abs } = Math
const indexName = 'meridian-bandstand-'
const store = new Map()
const byTime = (a, b) => a.t - b.t
const ceiling = 296
export const keyCaps = 'AWSEDFTGYHUJK'
export const keyNames = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B', 'C']
export const natural = [0, 2, 4, 5, 7, 9, 11, 12]
export const stages = ['Vibes', 'Bass', 'Clarinet', 'Drums', 'My piano']
function valid(list, length) {
  const take = []
  if (!Array.isArray(list)) return take
  for (let row of list.slice(0, ceiling)) {
    if (!Array.isArray(row)) continue
    const [k, t, h] = row
    if (
      Number.isInteger(k) &&
      k >= 48 &&
      k <= 84 &&
      Number.isFinite(t) &&
      t >= 0 &&
      t < length &&
      Number.isFinite(h) &&
      h > 0.02 &&
      h <= 3.587
    )
      take.push(noteFor(k, t, h))
  }
  return take.sort(byTime)
}
export function openBook(venue) {
  const id = venue.id,
    song = chart(id, true),
    length = song.length
  const name = indexName + id
  let last = store.get(name)
  try {
    last = JSON.parse(localStorage.getItem(name)) ?? last
  } catch {}
  const state = {
    venue,
    t: 0,
    song,
    take: valid(last?.notes, length),
    audioTime: null,
    strike: null,
    octave: 0,
    recording: false,
    snap: last?.snap !== false,
    revision: 0,
    bits: Number.isInteger(last?.bits) ? last.bits & 31 : 0,
    muted: [false, false, false, false, false],
    keys: new Map(),
    history: [],
    dirty: false,
    local: true,
  }
  state.muted = stages.map((_, i) => !!(state.bits & (1 << i)))
  function save() {
    if (!state.dirty) return state.local
    const item = { notes: state.take.map((e) => [e.key, e.t, e.hold]), snap: state.snap, bits: state.bits }
    store.set(name, item)
    state.dirty = false
    try {
      localStorage.setItem(name, JSON.stringify(item))
      state.local = true
    } catch {
      state.local = false
    }
    return state.local
  }
  function switchPart(i) {
    state.bits ^= 1 << i
    state.muted[i] = !state.muted[i]
    state.dirty = true
    save()
  }
  const now = () => (state.audioTime ? state.audioTime() : state.t)
  function checkpoint() {
    state.history.push(state.take.map((e) => noteFor(e.key, e.t, e.hold)))
    if (state.history.length > 8) state.history.shift()
  }
  let started = false
  function lift(token) {
    const k = state.keys.get(token)
    if (!k) return
    state.keys.delete(token)
    if (k.end) k.end()
    if (k.note) {
      k.note.hold = max(0.071, min(3.587, now() - k.at))
      state.dirty = true
    }
  }
  function keydown(token, index) {
    if (state.keys.has(token)) lift(token)
    const key = 60 + index + 12 * state.octave
    const at = now(),
      end = state.strike?.(key)
    const held = { key, at, end }
    state.keys.set(token, held)
    if (!state.recording) return
    if (state.take.length >= ceiling) return 'Loop full'
    if (!started) {
      checkpoint()
      started = true
    }
    const snap = state.snap ? song.sec / 4 : 0
    const beat = snap ? round(at / snap) * snap : at
    const t = loop(beat, length),
      note = noteFor(key, t)
    note.after = at + 0.271
    held.note = note
    // Replace a unison on this exact subdivision to avoid a double
    // attack on the next pass. Neighbouring notes remain polyphonic.
    const i = state.take.findIndex((e) => e.key === key && abs(e.t - t) < 0.029)
    if (i >= 0) state.take.splice(i, 1)
    state.take.push(note)
    state.take.sort(byTime)
    state.dirty = true
  }
  function release() {
    for (let id of state.keys.keys()) lift(id)
    save()
  }
  function capture(on) {
    release()
    state.recording = on
    started = false
    if (on && state.muted[4]) switchPart(4)
  }
  function undo() {
    capture(false)
    if (state.history.length === 0) return false
    state.take = state.history.pop()
    state.revision++
    state.dirty = true
    save()
    return true
  }
  function erase() {
    capture(false)
    if (!state.take.length) return
    checkpoint()
    state.take = []
    state.revision++
    state.dirty = true
    save()
  }
  return Object.assign(state, { save, switchPart, lift, keydown, capture, release, erase, undo, now })
}
