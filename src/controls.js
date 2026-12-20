// The mouse follows the hand directly. Only binary keys need a short
// run-up. Integrate the velocity analytically, so a brief tap covers the
// same angle whether the renderer ran one 40 ms step or five 8 ms steps.
export function turnAxis() {
  let velocity = 0
  return function advance(desired, dt, tau) {
    if (!tau || dt <= 0) {
      velocity = 0
      return desired * Math.max(0, dt)
    }
    const old = velocity
    velocity = desired + (old - desired) * Math.exp(-dt / tau)
    if (Math.abs(velocity - desired) < 0.00012) velocity = desired
    return desired * dt + (old - velocity) * tau
  }
}
export function controlDefaults(reduced = false) {
  return {
    look: 100,
    inverted: false,
    drift: 13,
    steps: reduced ? 'quiet' : 'full',
    response: reduced ? 'direct' : 'ease',
  }
}
const integer = (x, a, b, fallback) => (Number.isInteger(x) && x >= a && x <= b ? x : fallback)
export function readControls(serial, reduced = false) {
  const d = controlDefaults(reduced)
  try {
    const v = JSON.parse(serial)
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      d.look = integer(v.look, 25, 220, d.look)
      d.inverted = v.inverted === true
      d.drift = integer(v.drift, 4, 36, d.drift)
      if (['full', 'light', 'quiet'].includes(v.steps)) d.steps = v.steps
      if (['direct', 'ease', 'pan'].includes(v.response)) d.response = v.response
    }
  } catch {}
  return d
}
export const controls = controlDefaults()
export const stepAmount = (k) => (k === 'light' ? 0.38 : k === 'quiet' ? 0 : 1)
const turnX = turnAxis(),
  turnY = turnAxis()
let lens = null

export function releaseView() {
  turnX(0, 0, 0)
  turnY(0, 0, 0)
  lens = null
}

export function stepView(look, p, x, y, stick, dt) {
  const tau = controls.response === 'pan' ? 0.118 : controls.response === 'ease' ? 0.042 : 0
  const gain = controls.look / 100
  const horiz = turnX(x, dt, tau) * 490 + stick.turn * dt * 846
  const vert = turnY(y, dt, tau) * 400 + stick.tilt * dt * (controls.inverted ? -627 : 627)
  look(horiz * gain, vert * gain)
  if (!lens) return
  // A trigger, rangefinder or mode transition can take control of the
  // zoom independently. Never restore a scroll target after that handoff.
  if (p.zoom !== lens.shown || p.scope !== lens.scope || p.mode !== lens.mode) {
    lens = null
    return
  }
  const left = (Math.log(p.zoom) - lens.focal) * Math.exp(-dt / Math.max(0.015, 0.97 * tau))
  if (Math.abs(left) < 0.00045 || !tau) {
    p.zoom = Math.exp(lens.focal)
    lens = null
  } else p.zoom = lens.shown = Math.exp(lens.focal + left)
}

export function wheelView(p, delta, units = 0, height = 800) {
  const distance = delta * (units === 1 ? 16 : units === 2 ? height : 1)
  if (!Number.isFinite(distance) || !distance) return
  const origin = Math.log(p.zoom)
  const current =
    lens && p.zoom === lens.shown && p.scope === lens.scope && p.mode === lens.mode ? lens.focal : origin
  const limit = p.scope ? 16 : 4
  const focal = Math.max(0, Math.min(Math.log(limit), current - distance * 0.0013))
  if (controls.response === 'direct' || p.scope || p.pod || p.tram || p.match || p.pastime) {
    p.zoom = focal >= Math.log(limit) ? limit : Math.exp(focal)
    lens = null
    return
  }
  // Begin the movement on this input even when it landed between draws.
  // Retain the sum of high-frequency trackpad events as the destination.
  p.zoom = Math.exp(origin + 0.193 * (focal - origin))
  lens = { focal, shown: p.zoom, scope: p.scope, mode: p.mode }
}

const key = 'meridian.v2.camera'
export function fitControls(root, live, reduced, say) {
  const byId = (id) => root.getElementById(id)
  const stored = () => {
    if (!live) return ''
    try {
      return localStorage.getItem(key)
    } catch {
      return ''
    }
  }
  Object.assign(controls, readControls(stored(), reduced))
  const entries = [
    ['look', 'lookRate', 'number'],
    ['inverted', 'invertView', 'bool'],
    ['drift', 'stickFloor', 'number'],
    ['steps', 'headStep'],
    ['response', 'turnFeel'],
  ]
  function paint() {
    for (const [name, id, kind] of entries) {
      if (kind === 'bool') byId(id).checked = controls[name]
      else byId(id).value = controls[name]
    }
    byId('lookValue').textContent = controls.look + '%'
    byId('stickValue').textContent = controls.drift + '%'
    const line =
      controls.response === 'pan'
        ? 'Long, fluid turns for filming.'
        : controls.response === 'ease'
          ? 'The arrow keys and scroll wheel ease to a stop.'
          : 'The arrow keys and scroll wheel stop immediately.'
    byId('turnNote').textContent = line + ' Dragging always follows your hand.'
  }
  function apply() {
    releaseView()
    paint()
    if (live) {
      try {
        localStorage.setItem(key, JSON.stringify(controls))
      } catch {
        byId('viewMemory').textContent = 'For this visit only'
      }
    }
  }
  for (const [name, id, kind] of entries) {
    const input = byId(id)
    input.addEventListener(kind === 'number' ? 'input' : 'change', () => {
      controls[name] = kind === 'number' ? +input.value : kind === 'bool' ? input.checked : input.value
      apply()
    })
  }
  byId('restoreView').onclick = () => {
    Object.assign(controls, controlDefaults(reduced))
    apply()
    say('Camera controls restored')
  }
  if (live) {
    try {
      localStorage.getItem(key)
    } catch {
      byId('viewMemory').textContent = 'For this visit only'
    }
  }
  paint()
}
