// A keeper can walk the winding stair, take a slow turn on the
// gallery, or lift the field glass to the six bearings in the log.
import { beacon, harbour, tau } from './book.js'
import { reach, twist, deck, radius, polar, gallery, landing, height } from './spiral.js'
const { sin, cos, min, max, PI, abs, atan2, atan, tan, hypot, exp, round } = Math
const clamp = (t, a, b) => min(b, max(a, t))
const ease = (t) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}
const angle = (a) => atan2(sin(a), cos(a))
export const scopes = [
  { name: 'Stow', tag: 'Copper clock', x: -342.94, y: 39.68, z: -196.05, fov: 23.77 },
  { name: 'Albion', tag: 'The tall quarter', x: -6.53, y: 85.4, z: -434.33, fov: 15.6 },
  { name: 'Saint Elmo', tag: 'The tide dial', x: -6.88, y: 42.956, z: -196.19, fov: 7.17 },
  { name: 'Pilot Channel', tag: 'High arches', x: 220, y: 12.5, z: -124.5, fov: 9.81 },
  { name: 'Citrine Market', tag: 'Orangery roof', x: -7, y: 14, z: -49.5, fov: 7.41 },
  { name: 'Plover', tag: 'Outer harbour', x: -458, y: 16.88, z: -574.22, fov: 9.47 },
]
export const views = ['Stairs', 'Glass', 'Optic', 'Circle', 'Crown']
export const safety = reach + 10
export const pace = 0.0569
export function climbState(reduced = false) {
  const c = {
    view: 0,
    s: 0,
    auto: false,
    reduced,
    elapsed: 0,
    pitch: 0,
    pan: 0,
    motion: 0,
    rate: 0,
    scale: 1,
    zoom: 1,
    sweep: 0,
    selected: 0,
    observed: null,
    v: 0,
    hidden: false,
    side: 0,
    lean: 0,
    get speed() {
      return [1, 2.5, 0.5][this.rate]
    },
    get target() {
      return scopes[this.selected]
    },
    get level() {
      return this.s >= safety
    },
    get location() {
      return this.view === 0 && this.level ? 'Gallery' : views[this.view]
    },
    focus(amount) {
      this.scale = clamp(this.scale * exp(amount), 0.68, this.view === 1 ? 2.3 : 4.21)
    },
    centre() {
      this.pitch = this.pan = 0
      this.zoom = this.scale = 1
    },
    look(dx, dy) {
      const speed = (this.view === 1 ? this.target.fov / 57 : 1) / this.zoom
      this.pan = angle(this.pan + dx * speed)
      this.pitch = clamp(this.pitch + dy * speed, -1.662, 1.472)
    },
    choose(n) {
      this.view = (n + views.length) % views.length
      this.centre()
      this.auto = false
      this.v = 0
    },
    jump(dir) {
      if (this.view === 1) {
        this.selected = (this.selected + dir + scopes.length) % scopes.length
        this.centre()
        return
      }
      this.choose(0)
      this.s = dir > 0 ? safety : 0
      this.lean = this.side = 0
    },
    toggle() {
      if (this.view === 1) {
        this.jump(1)
        return
      }
      this.auto = !this.auto
    },
    time(dt, input, strafe, run) {
      this.elapsed += dt
      this.zoom += (this.scale - this.zoom) * (1 - exp(-16.71 * dt))
      if (this.view === 1) return
      if (this.view === 0) {
        if (input) this.auto = false
        const amp = (input || +this.auto) * (run ? 1.641 : this.speed)
        let n = this.v + (amp - this.v) * (1 - exp(-dt * 10.76))
        const speed = this.s > reach ? 1 / (pace * landing) : 1 / (twist * radius(this.s))
        const before = this.s
        this.s = max(0, this.s + dt * n * speed * (input ? 1.721 : 1.981))
        if (!this.s && n < 0) n = 0
        if (before < safety && this.s >= safety && this.auto) {
          this.auto = false
          this.s = safety
          n = 0
        }
        this.v = n
        if (strafe) this.side = clamp(this.side + dt * strafe * 1.268, -0.58, 0.49)
        this.lean += (this.side - this.lean) * (1 - exp(-12 * dt))
      } else {
        const drive = input || +this.auto
        const speed = (this.view === 2 ? 0.297 : 0.187) * this.speed
        this.sweep += speed * dt * drive
      }
    },
  }
  return c
}
export function approach(s, lean = 0) {
  const u = clamp((s - reach) / (safety - reach), 0, 1)
  const finish = ease(u)
  const r0 = radius(min(s, reach)),
    r = r0 + (landing - r0) * finish + lean * (1 - 0.56 * finish)
  const arc = min(s, reach) * twist + 0.488 * u + max(0, s - safety) * pace
  return { a: arc, r, y: deck(s), exit: finish }
}
export function lookout(c, t, aspect = 1.72) {
  let x = 0,
    y = 0,
    z = 0,
    yaw = 0,
    pitch = 0,
    fov = 66,
    roll = 0
  const view = c.view
  let goal
  const set = (a, r, h) => {
    ;[x, y, z] = polar(a, r, h)
  }
  if (view === 0) {
    const { a, r, y: h, exit } = approach(c.s, c.lean)
    const k = c.reduced ? 0 : min(1, abs(c.v)) * (1 - 0.72 * exit)
    set(a, r + 0.0168 * k * sin(c.s * PI * 0.5), h + 1.672 + 0.0184 * k * sin(c.s * PI))
    const grade = clamp((deck(c.s + 2.31) - deck(c.s - 0.13)) / 0.461, 0, 1)
    yaw = PI * 0.5 - a + (0.5 * PI - 0.204) * exit + 0.204 - 0.279 * sin(exit * PI)
    pitch = (-0.087 + 0.267 * grade) * (1 - exit) - 0.123 * exit
    roll = 0.00251 * k * sin(c.s * PI * 0.5)
    fov = 68
  } else if (view === 1) {
    const q = c.target
    const a = atan2(q.x - beacon.x, q.z - beacon.z) + (c.selected === 0 ? -0.128 : 0)
    set(a, 7.051, gallery + 1.725)
    goal = [q.x - beacon.x, q.y - beacon.foot, q.z - beacon.z]
    fov = q.fov
  } else if (view === 2) {
    set(c.sweep + 0.593, 2.707, height - 0.068)
    goal = [0, height, 0]
    fov = 87
  } else if (view === 3) {
    const h = deck(c.s)
    set(c.sweep - 1.119, 17.613, h + 7.66)
    goal = [0, h + 2.291, 0]
    fov = 62
  } else {
    set(c.sweep - 1.271, 36.27, 71.781)
    goal = [0, 47.211, 0]
    fov = 58
  }
  if (goal) {
    const a = (goal[0] - x) / 15000
    const dx = (15000 - beacon.foot - goal[1]) * sin(a),
      dz = goal[2] - z
    const dy = goal[1] - y + (15000 - beacon.foot - goal[1]) * (1 - cos(a))
    yaw = atan2(dx, -dz)
    pitch = atan2(dy, hypot(dx, dz))
  }
  const scale = clamp(0.774 / aspect, 1, 2.31) / c.zoom
  fov = clamp((atan(tan((fov * PI) / 360) * scale) * 360) / PI, 2.45, 119)
  const corrected = clamp(pitch + c.pitch, -1.551, 1.551)
  const dir = yaw + c.pan
  const bearing = ((round((dir * 360) / tau) % 360) + 360) % 360
  const rs = tan((fov * PI) / 360)
  const fits =
    Math.abs(c.pan) < 0.543 * rs * Math.min(1, aspect) && Math.abs(corrected - pitch) < 0.541 * rs
  const range = goal ? hypot(x - goal[0], y - goal[1], z - goal[2]) : 0
  const eye = { x: x + beacon.x + harbour.x, y: y + beacon.foot, z: z + beacon.z + harbour.z }
  return {
    eye,
    yaw: dir,
    pitch: corrected,
    roll,
    fov,
    bearing,
    range,
    view,
    selected: c.selected,
    fits,
    scale: c.zoom,
  }
}
