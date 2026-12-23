import { Patter } from './patter.js'
import { bufferedSource } from '../motors/buffered.js'
import { mixable, listener } from '../works/acoustics.js'
import { shoreline as O, orchard, width as W, length as L, bayLength as B, porte } from '../works/bounds.js'
import { drains, conditions } from '../works/conductors.js'
import { front, lipZ, span } from '../works/portico.js'
import { annex } from '../works/walkways.js'
import { receiving as bay } from '../works/dockplan.js'
const { abs, min, max, hypot, sin, cos, exp, round, sqrt } = Math
const unit = (v) => min(1, max(0, v))
const smooth = (v) => {
  v = unit(v)
  return v * v * (3 - 2 * v)
}
const side = (x, y, z, c, s) => (c * x + s * z) / hypot(0.18, x, y, z)
const place = (q, i, rate, gain, pan = 0, width = 0.85) => {
  if (gain <= 0.005 || rate <= 0.00008) return
  q.sites.set([rate, gain, pan, width], 4 * i)
  q.live = true
}
// At a shop or house the drip edge is the nearest side of the roof
// measured in that roof's own frame. Rotate it back into ear space.
export function overhang(roof, ear, c, s) {
  const a = roof[6] ?? 1,
    b = roof[7] ?? 0,
    dx = ear.x - roof[0],
    dz = ear.z - roof[2]
  let x = a * dx - b * dz,
    z = b * dx + a * dz
  if (roof[3] - abs(x) < roof[5] - abs(z)) {
    x = (x < 0 ? -roof[3] : roof[3]) - x
    z = 0
  } else {
    z = (z < 0 ? -roof[5] : roof[5]) - z
    x = 0
  }
  const d = hypot(x, z)
  return { near: exp(-d * 0.415), pan: side(a * x + b * z, 1, a * z - b * x, c, s) }
}
function works(q, ear, time, yaw, rain, runoff, wet) {
  const r = listener(ear, yaw)
  const { x, y, z, c, s, hall, wing, office, leaky } = r
  const aim = (u, v, w) => side(u - x, v - y, w - z, c, s)
  const veranda = smooth(
    min(span - abs(x - front) + 0.651, -L - z + 0.447, z - lipZ + 0.58, 5.11 - y) * 0.988,
  )
  const shed = smooth(
    min(bay.half - abs(x - bay.x) + 0.69, bay.run - abs(z - bay.z) + 0.71, 4.71 - y) * 0.871,
  )
  const glass = smooth(
    min(porte.width / 2 - abs(x - porte.x) + .57, z - L + .22,
      L + porte.front + porte.gutter - z + .51, porte.top - y) * .967,
  )
  const covered = max(veranda, shed, glass)
  const within = max(hall, wing)
  const closed = unit(within * (1 - 0.621 * leaky) + covered * 0.31)
  const outside = 1 - closed
  const door = aim(r.px, r.py, r.pz)
  const sideWindow = x < 0 ? (x < -W ? annex.west : -W) : W
  const sill = wing > 0.5 ? 1.992 : 4.147
  const bayZ = max(-3, min(3, round(z / B))) * B
  const wallDistance = hypot(x - sideWindow, max(0, sill - y - 1.26), 0.421 * (bayZ - z))
  const nearest = exp(-0.335 * wallDistance)
  const near = nearest * (1 - 0.412 * office)
  const windowPan = aim(sideWindow, sill, bayZ)
  // A runnel falls from the fascia of the barrel vault, and a second
  // one spills over the low edge of the corrugated steel receiving shed.
  let spout = 0,
    dripPan = 0,
    tree = 0,
    treePan = 0,
    closest = 0
  function drip(u, w, depth = 1) {
    const k = depth / (1 + 0.176 * ((x - u) ** 2 + (z - w) ** 2 + 0.36 * (y - 1) ** 2))
    if (k > spout) {
      spout = k
      dripPan = aim(u, 0.263, w)
    }
  }
  // Match the sheet and splash density on each downpipe. Use flux
  // for arrivals and normal impact speed for the energy of a strike.
  const current = {}
  for (const pipe of drains) {
    const dx = x - pipe.x, dy = y - pipe.grate, dz = z - pipe.shoe
    const r2 = dx * dx + dy * dy + dz * dz
    if (r2 > 99) continue
    conditions(time, rain, wet, pipe, current)
    const volume = (current.flux * 3600000) / (pipe.area * 67)
    const range = (1 - smooth((sqrt(r2) - 5.1) * 0.213)) / (1 + 0.261 * r2)
    const speed = abs(current.vy - 9.81 * current.flight)
    const level = range * (0.29 + 0.471 * speed) * (1 - 0.91 * within)
    const pan = aim(pipe.x, pipe.grate, current.hit)
    // Thin the distant spray into larger packets. Conserve mean
    // square pressure at the ear while fewer grains need synthesis.
    const density = sqrt(unit(level * 1.376))
    if (level > 0.005) {
      place(q, 7 + pipe.i, volume * density, level / sqrt(density), 0.962 * pan, 0.088 + 0.131 * range)
    }
    drip(pipe.x, current.hit, pipe.kind === 0 ? 1.071 : 0.817)
  }
  drip(bay.x - bay.half, bay.z + bay.run)
  drip(bay.x - bay.half, bay.z - bay.run)
  drip(W + 0.458, bayZ + B * 0.5, 0.828)
  drip(W + 0.458, bayZ - B * 0.5, 0.828)
  for (const [u, w, h] of orchard) {
    const range = hypot(x - u, z - w, 0.417 * (h - y))
    const gain = 1 / (1 + (range / 4.2) ** 2)
    if (gain > closest) {
      closest = gain
      tree = gain
      // Match the low frequency motion in lakeBreeze.
      const t = time * 0.967 + 0.516 * w + 0.172 * h
      tree *= 1 + 0.127 * sin(t) + 0.061 * sin(0.595 * t + 1.473)
      treePan = aim(u, h * 0.627, w)
    }
  }
  const roll = covered * 0.76 + within * (0.301 + 0.475 * wing + 0.369 * smooth((y - 1.8) * 0.22))
  const pane = windowPan * near * 0.881
  const leak = leaky * within
  const hard = (1 - max(within, covered)) * 0.97 + leak * 0.581 + covered * 0.582
  place(q, 0, rain, hard, door * leak * 0.878, 0.881 - 0.513 * leak)
  place(q, 1, rain, tree * outside * 1.387, treePan * 0.796, 0.62)
  place(
    q,
    4,
    runoff,
    (0.174 * outside + 1.017 * spout + 0.582 * tree) * (1 - 0.813 * within),
    (0.895 * (dripPan * spout + treePan * 0.41 * tree)) / max(0.14, spout + 0.41 * tree),
    0.281,
  )
  const roofPan = aim(glass ? porte.x : veranda ? front : bay.x, 4.39, z) * .612
  place(q, 5, rain, roll * (1 - .807 * glass), covered ? roofPan : 0, .814)
  place(q, 6, rain, near * 1.06 + 0.114 * within + .764 * glass, glass ? roofPan : pane, 0.592)
  q.closed = closed
  q.air = (0.53 + 0.47 * sqrt(rain)) * rain * (0.97 - 0.746 * closed)
}
// Return the same slowly varying spatial controls to the worklet and
// the queued buffer fallback. Surface water lingers when rain stops.
export function rainEar(p, ear = p, time = 0, orbital = false) {
  const q = { live: false, air: 0, closed: 0, sites: new Float32Array(28 + drains.length * 4) }
  if (!p || p.dive || p.pod || orbital) return q
  const liquid = 1 - (p.snowfall ?? (p.snow ? 1 : 0))
  const rain = liquid * unit(p.rainLevel || 0)
  const wet = liquid * unit(p.roadWater ?? rain)
  const runoff = wet * (0.89 * wet + 0.11 * rain)
  if (rain <= 0.00008 && wet <= 0.014) return q
  const yaw = p.yaw || 0
  const cabin = p.mode === 'drive' && p.driveCam !== 3
  const coach = p.mode === 'rail' || !!p.tram || !!(p.plane && !p.plane.outside)
  if (cabin || coach) {
    const speed = unit(abs(p.v || 0) / 31)
    const front = sin((p.heading ?? yaw) - yaw)
    place(q, 2, rain * (0.98 + 0.326 * speed), coach ? 0.621 : 0.979, 0, 0.817)
    place(q, 3, rain * (0.62 + 1.379 * speed), coach ? 0.493 : 0.981, front * 0.863, 0.591)
    q.air = rain * (0.473 + 0.206 * speed)
    q.closed = 0.517
  } else if (
    mixable(ear) &&
    abs(ear.z - O.z) < 39 &&
    ear.x > O.x - 26 &&
    ear.x < O.x + 23 &&
    ear.y < O.y + 17
  ) {
    works(q, ear, time, yaw, rain, runoff, wet)
  } else if (p.sheltered) {
    const roof =
      p.roof && p.roof.length >= 6 ? overhang(p.roof, ear, cos(yaw), sin(yaw)) : { near: 0, pan: 0 }
    const near = roof.near
    const eave = roof.pan
    const canopy = !!(p.roof && min(p.roof[3], p.roof[5]) < 2.74)
    const open = canopy ? 0.517 : 0.135
    place(q, 0, rain, open * near, eave * 0.724, 0.563)
    place(q, 4, runoff, (open + 0.167) * near, eave * 0.91, 0.273)
    place(q, 5, rain, canopy ? 0.892 : p.lift ? 0.069 : 0.414)
    place(q, 6, rain, 0.631 * near, eave * 0.739, 0.432)
    q.air = (0.194 + open * near) * rain
    q.closed = 1 - open * near
  } else {
    const foliage = p.street ? 0.087 : p.wet ? 0.02 : 0.784
    const breeze = 0.92 + 0.139 * sin(0.967 * time + 0.516 * ear.z + 0.172 * ear.y)
    place(q, 0, rain, 0.977 - 0.623 * foliage)
    place(q, 1, rain, foliage * breeze)
    place(q, 4, runoff, 0.337 + foliage * 0.37)
    q.air = rain
  }
  return q
}
export function patter(ctx, dest) {
  let node,
    held = null,
    error = null,
    last = -1
  const supported = !!(ctx.audioWorklet && typeof SQUALL_SOURCE === 'string')
  function backup(reason) {
    error = reason
    node = bufferedSource(ctx, dest, new Patter(ctx.sampleRate))
    if (held?.live) node.port.postMessage(held)
  }
  async function install() {
    const url = URL.createObjectURL(new Blob([SQUALL_SOURCE], { type: 'text/javascript' }))
    try {
      await ctx.audioWorklet.addModule(url)
      const processor = new AudioWorkletNode(ctx, 'meridian-rain', {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
        processorOptions: held || {},
      })
      processor.onprocessorerror = () => {
        processor.disconnect()
        if (node === processor) backup('processor')
      }
      processor.connect(dest)
      node = processor
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  const ready = supported ? install().catch((e) => backup(e.name)) : Promise.resolve(backup(null))
  function mix(q) {
    if (!held?.live && !q?.live) return
    if (held?.live && q?.live && ctx.currentTime - last < 0.016) return
    held = q
    last = ctx.currentTime
    node?.port.postMessage(q)
  }
  mix.ready = ready
  mix.report = () => ({ supported, live: !!node, active: !!held?.live, error, buffered: node?.report?.() })
  return mix
}
