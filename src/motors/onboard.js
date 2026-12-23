import { bufferedDrive } from './buffered.js'
import { marineSensors, marineID } from '../valley/audio/propeller.js'
import { revs, gearbox } from '../powertrain.js'

const { abs, max, min, sin, cos, floor, PI } = Math
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const ease = (x, a, b) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

// Convert steering, spin and the actual impulse on the player car to
// audio controls. Contact normals alone do not distinguish glancing
// blows from head-on impacts. Keep lateral velocity for the scrape.
export function sensors() {
  let on = false,
    previous = 0,
    lastShock = -9,
    lastWipe = -1,
    boatWipe = -1,
    lastGear = 0,
    lastClash,
    marker,
    lastId = 0
  const blank = {}
  return (p, time, rainy, muted = false) => {
    const enabled = !!(p?.mode === 'drive' && !p.cruise?.passenger)
    if (p?.mode === 'boat' && p.boat) {
      const sample = marineSensors(p, time)
      const n = p.boat.strokes ?? 0
      if (on && lastId === marineID && boatWipe >= 0 && n > boatWipe)
        sample.reverseWiper = p.boat.returning ? -1 : 1
      boatWipe = n
      on = true
      lastId = marineID
      lastGear = previous = 0
      lastWipe = -1
      return sample
    }
    if (on && lastId === marineID && !enabled) {
      on = false
      return marineSensors(null, time)
    }
    if (!on && !enabled) return null
    const id = enabled ? p.model : lastId
    const w = (enabled && !p.cruise && p.dynamics) || blank
    const gear = enabled ? (w.dir < 0 ? -1 : gearbox(p)) : lastGear
    const entering = enabled && (!on || id !== lastId)
    const speed = enabled ? p.v : 0
    const s = abs(speed)
    const drive = ease(s, 2.65, 13)
    const grain = clamp(w.rough || 0)
    const wet = enabled ? clamp(p.roadWater ?? p.rainLevel ?? 0) : 0
    const slip = max(abs(w.slipFront || 0), abs(w.slipRear || 0))
    const turn = ease(slip, 0.056, 0.243) * drive
    const rotation = clamp(w.wheelSlip || 0)
    const brake = clamp(w.brake || 0)
    const rubber = max(turn, ease(rotation, 0.049, 0.53) * (0.43 + 0.57 * drive), brake * drive * 0.364)
    const stress = rubber * (1 - grain * 0.954) * (1 - wet * 0.57)
    const pan = clamp((w.ay || 0) * -0.022, -0.24, 0.24)
    const delta = (w.springSpeed || 0) - previous
    let shock = 0,
      contact = null,
      brush = null
    if (enabled) {
      if (!entering && time - lastShock > 0.137 && abs(delta) > 0.365 && s > 1.32) {
        shock = clamp((abs(delta) - 0.325) * 0.754)
        lastShock = time
      }
      const c = p.rub
      if (c && lastClash !== c && abs(p.now - c.at) < 0.318) {
        const angle = p.heading - p.yaw
        const at = (c.side || 0) * cos(angle) + (c.forward || 0) * sin(angle)
        contact = { energy: c.energy ?? c.force, slide: c.slide || 0, pan: clamp(0.632 * at, -0.8, 0.8) }
      }
      if (p.markerTap && p.markerTap !== marker && abs(p.now - p.markerTap.at) < 0.154) {
        marker = p.markerTap
        const angle = p.heading - p.yaw
        const at = marker.side * cos(angle) + marker.forward * sin(angle)
        brush = { speed: marker.speed, pan: clamp(at * 0.669, -0.78, 0.78) }
      }
      lastClash = c
    }
    const cabin = enabled && p.driveCam !== 3
    const measured = cabin && p.driveCam === 0 && Number.isFinite(p.bladePhase)
    const wiping = cabin && (measured ? p.bladeRate > 0.001 : rainy)
    const phase = measured ? p.bladePhase : time * 6.23
    const flip = wiping ? floor(phase / PI) : -1
    const frame = {
      id,
      enabled,
      cabin,
      gear,
      reverse: gear < 0,
      rpm: enabled ? revs(p) : 764,
      speed,
      gas: enabled ? (w.gas ?? clamp(s * 0.018)) : 0,
      cut: w.shifting > 0 && w.shiftTime > 0 ? sin((PI * w.shifting) / w.shiftTime) : 0,
      wet,
      grain,
      stress,
      pan,
      rattle: clamp(abs(w.springSpeed || 0) * 2.619) * drive,
      drag: clamp(brake * 0.857 + max(0, slip - 0.038) * 2.37) * drive,
      wipe: wiping ? abs(sin(phase)) : 0,
      reverseWiper: flip >= 0 && lastWipe >= 0 && flip !== lastWipe ? (flip % 2 ? 1 : -1) : 0,
      close: !muted && (enabled !== on || entering),
      gearChange: enabled && !entering && gear !== lastGear,
      shock,
      contact,
      brush,
    }
    lastId = id
    lastGear = gear
    previous = w.springSpeed || 0
    on = enabled
    lastWipe = flip
    return frame
  }
}

// Fetching or compiling a module can fail on a restricted host. Use
// the regular Web Audio motor mix until the stereo source is connected.
export function onboard(ctx, dest) {
  const read = sensors()
  let processor = null,
    held = null,
    active = false,
    error = null
  const supported = ctx.audioWorklet && typeof IGNITION_SOURCE === 'string'
  function backup(reason) {
    error = reason
    processor = bufferedDrive(ctx, dest)
    if (held?.enabled) processor.port.postMessage(held)
  }
  async function install() {
    const url = URL.createObjectURL(new Blob([IGNITION_SOURCE], { type: 'text/javascript' }))
    try {
      await ctx.audioWorklet.addModule(url)
      const node = new AudioWorkletNode(ctx, 'meridian-power', {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: held || {},
      })
      node.onprocessorerror = () => {
        node.disconnect()
        backup('processor')
      }
      node.connect(dest)
      processor = node
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  const ready = supported ? install().catch((e) => backup(e.name)) : Promise.resolve(backup(null))
  function mix(p, time, rainy, muted = false) {
    const state = read(p, time, rainy, muted)
    if (state) {
      if (!processor && held?.close && state.enabled && !state.marine) state.close = true
      held = state
      active = state.enabled
      processor?.port.postMessage(state)
    }
    return active && !!processor
  }
  mix.connected = () => !!processor && active
  mix.ready = ready
  mix.report = () => ({
    supported: !!supported,
    live: !!processor,
    active,
    error,
    buffered: processor?.report?.(),
  })
  return mix
}
