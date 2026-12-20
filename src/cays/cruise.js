// A ride owns the passage clock until the passenger goes ashore.
// The simulation, camera, billboard, pilots and gates all sample the
// same phase, including while a passenger is choosing a connection.
import { lines, across } from './piers.js'
import { boarding, sailing, berthPose, programme, fleetPeriod } from './crossing.js'
import { attitude, quayPoint, passengerDeck } from './commute.js'
import { locate, passageTime } from './passage.js'
import { harbour } from './book.js'
const { min, max, hypot, abs, exp, PI, atan2, sin, cos, atan, tan } = Math
const clamp = (v, a, b) => max(a, min(b, v))
const turn = (a) => atan2(sin(a), cos(a))
export const cabins = ['Bow', 'Helm', 'Saloon', 'Chase', 'Above', 'Wake']
export const names = ['Firecrest', 'Kingfisher']
export const knot = 1.94384449
export const interchange = lines.map((line) => line.stops.find((q) => q.title === 'Citrine'))
function relative(boat, n) {
  const { legs, period } = programme[boat.id]
  const j = boat.leg.index
  let edge = legs[(j + n + legs.length) % legs.length]
  return (
    edge.start - boat.leg.start - (j + n < 0 ? period : j + n >= legs.length ? -period : 0) - boat.elapsed
  )
}
// Time until the first arrival at a named jetty. At a terminus
// the clock already points toward the following departure.
export function remaining(boat, port) {
  if (port === boat.port && boat.docked) return 0
  let least = Infinity
  for (let leg of programme[boat.id].legs) {
    if (leg.from === port) {
      const d = leg.start - boat.at
      least = min(least, d > 0 ? d : d + programme[boat.id].period)
    }
  }
  return least
}
function standingPoint(c) {
  const q = berthPose(c.port, -12.071, 0.003)
  // Face up the ramp. A half-turn takes the passenger straight back
  // to the ferry. All the shore furniture shares this survey.
  return { x: q.x + harbour.x, z: q.z + harbour.z, y: q.y, yaw: c.id ? 1.571 : PI, pitch: 0.016 }
}
export function rideBoat(port, p, reduced = false) {
  const onboard = boarding(port, passageTime(p))
  const id = port.id
  const boat = sailing(id, onboard.time)
  const c = {
    id,
    boat,
    reduced,
    hidden: false,
    table: false,
    rate: 0,
    auto: true,
    view: 0,
    elapsed: 0,
    timecode: onboard.time,
    goal: null,
    observed: null,
    pan: 0,
    pitch: 0,
    zoom: 1,
    scale: 1,
    whistles: 0,
    deckU: 0,
    deckV: 0,
    xVel: 0,
    zVel: 0,
    walk: 0,
    pace: 0,
    sub: 0,
    ticket: 0,
    hold: false,
    stops: 0,
    source: port,
    firstTrip: boat.trip,
    get line() {
      return lines[this.id]
    },
    get location() {
      return cabins[this.view]
    },
    get speed() {
      return [1, 3, 6, 0.5][this.rate]
    },
    get clockRate() {
      return this.auto && !this.table ? this.speed : 0
    },
    get dry() {
      return this.view === 1 || this.view === 2
    },
    get arrival() {
      return boat.docked ? boat.port : boat.next
    },
    get sense() {
      return this.id ? (boat.sign > 0 ? 'South' : 'North') : boat.sign > 0 ? 'East' : 'West'
    },
    get lastStop() {
      return boat.port
    },
    get destination() {
      return boat.next
    },
    get aboard() {
      return names[this.id]
    },
    get hasChange() {
      return boat.docked && boat.port === interchange[this.id]
    },
    focus(amount) {
      this.scale = clamp(this.scale * exp(amount), 0.716, 4.217)
    },
    centre() {
      this.pitch = this.pan = 0
      this.zoom = this.scale = 1
    },
    look(dx, dy) {
      this.pan = turn(this.pan + dx / this.zoom)
      this.pitch = clamp(this.pitch + dy / this.zoom, -1.641, 1.571)
    },
    choose(n) {
      this.view = (n + cabins.length) % cabins.length
      this.deckU = this.xVel = this.zVel = this.walk = this.pace = 0
      this.deckV = -2.917 * boat.heading
      this.centre()
    },
    seek(t) {
      this.timecode = t
      sailing(this.id, t, boat)
    },
    refresh(p) {
      attitude(boat, p.now, p.storm || 0)
      p.x = boat.x + harbour.x
      p.z = boat.z + harbour.z
      p.y = boat.y + 3.218
    },
    dock(t) {
      this.seek(t)
      this.table = false
      this.goal = null
      this.auto = false
      this.stops++
      this.centre()
      this.refresh(p)
    },
    to(port) {
      if (!port || port.id !== this.id) return
      const t = remaining(boat, port)
      this.dock(this.timecode + (t ? t + 2.11 : 2.11 - boat.elapsed))
    },
    skip(d) {
      let delta = relative(boat, d > 0 ? 1 : boat.docked ? -1 : 0)
      this.dock(this.timecode + delta + 2.11)
    },
    request(port) {
      if (!port || port.id !== this.id) return
      this.table = false
      if (port === this.goal) {
        this.goal = null
        return
      }
      if (boat.docked && port === boat.port) {
        this.auto = false
        this.goal = null
        return
      }
      this.goal = port
      this.auto = true
    },
    change() {
      const id = 1 - this.id,
        port = interchange[id]
      const t = remaining(boat, interchange[this.id])
      const next = boarding(port, this.timecode + t + 27.31)
      this.id = id
      this.source = port
      this.dock(next.time)
      this.firstTrip = boat.trip
      this.choose(this.view)
    },
    stop() {
      if (!boat.docked) this.skip(1)
      p.wakeClock = (this.timecode - p.now) % (fleetPeriod * 2)
      locate(this.timecode)
      p.v = p.vx = p.vy = p.vz = p.bob = 0
      p.wet = false
      p.sheltered = false
      return standingPoint(boat)
    },
    walkAisle(dt, x, z) {
      const k = boat.heading
      // Local right when facing the positive end is -X. A short
      // cross-passage is open between the benches at the doorway.
      const u = -k * cos(this.pan),
        v = -k * sin(this.pan)
      const pace = 1.571 / max(1, hypot(x, z))
      const g = 1 - exp(-dt * 14)
      this.xVel += (pace * (x * u - z * v) - this.xVel) * g
      this.zVel += (pace * (x * v + z * u) - this.zVel) * g
      let next = this.deckV + dt * this.zVel
      const h = abs(this.deckU)
      const edge = h > 1.086 ? 0.734 : 4.847
      const end = clamp(next, -edge, edge)
      const range = abs(end) < 0.736 ? 2.129 : 0.882
      const side = clamp(this.deckU + dt * this.xVel, -0.79, range)
      const s = hypot(side - this.deckU, end - this.deckV)
      this.walk += s
      this.pace += (min(1, s / max(0.001, dt)) - this.pace) * g
      this.deckV = end
      this.deckU = side
    },
    frame(dt, x = 0, z = 0) {
      this.elapsed += dt
      const old = boat.trip
      if (this.clockRate) {
        let delta = dt * this.speed
        if (this.goal) {
          const arrival = remaining(boat, this.goal)
          if (arrival <= delta) {
            this.dock(this.timecode + arrival + 2.041)
            delta = 0
          }
        }
        if (delta) this.seek(this.timecode + delta)
      }
      if (old !== boat.trip) {
        if (this.view === 2 && (boat.port.index === 0 || boat.port.index === this.line.stops.length - 1))
          this.deckV = 0
        this.centre()
      }
      this.refresh(p)
      if (this.view === 2 && !this.table) this.walkAisle(dt, x, z)
      this.zoom += (this.scale - this.zoom) * (1 - exp(-dt * 14))
    },
  }
  c.choose(0)
  c.refresh(p)
  return c
}
export function onDeck(c, time, storm, aspect = 1.784) {
  const { view, boat: q } = c
  attitude(q, time, storm)
  const h = q.heading
  let spot,
    yaw = atan2(q.s * h, -q.c * h),
    pitch = 0,
    roll = 0,
    fov = 68
  let aim
  const lean = c.reduced ? 0.32 : 1
  if (view === 0) {
    spot = quayPoint(q, 0, 3.181, h * 8.071)
    pitch = -0.018
    fov = 68
  } else if (view === 1) {
    spot = quayPoint(q, 0, 3.226, h * 4.988)
    pitch = -0.116
    fov = 74
  } else if (view === 2) {
    const bob = c.reduced ? 0 : c.pace * 0.019 * sin(9.31 * c.walk)
    spot = quayPoint(q, c.deckU, passengerDeck + 1.647 + bob, c.deckV)
    pitch = -0.057
    fov = 76
  } else if (view === 3) {
    // Camera sits under the high arches, inboard of the nearest pier.
    const side = -12.286 + 1.116 * q.passage
    spot = { ...across(q, side, -h * 17.62), y: 5.243 }
    aim = quayPoint(q, 0, 2.489, h * 2.844)
    fov = 57
  } else if (view === 4) {
    spot = { ...across(q, -23.16, -h * 26.817), y: 39.413 }
    aim = quayPoint(q, 0, 2.741, h * 4.769)
    fov = 61
  } else {
    spot = quayPoint(q, 0, 2.918, -h * 8.131)
    yaw += PI
    pitch = -0.138
    fov = 68
  }
  if (aim) {
    const a = (aim.x - spot.x) / 15000
    const dx = (15000 - aim.y) * sin(a),
      dz = aim.z - spot.z
    const dy = aim.y - spot.y + (15000 - aim.y) * (1 - cos(a))
    yaw = atan2(dx, -dz)
    pitch = atan2(dy, hypot(dx, dz))
  } else {
    const k = view === 5 ? -h : h
    roll = -k * lean * (q.roll * cos(c.pan) + q.pitch * sin(c.pan))
    pitch -= k * lean * (q.pitch * cos(c.pan) - q.roll * sin(c.pan))
  }
  const framing = clamp(0.761 / aspect, 1, 2.38) / c.zoom
  fov = clamp((atan(tan((fov * PI) / 360) * framing) * 360) / PI, 8.34, 122)
  return {
    eye: { x: harbour.x + spot.x, y: spot.y, z: harbour.z + spot.z },
    yaw: yaw + c.pan,
    pitch: clamp(pitch + c.pitch, -1.522, 1.523),
    roll,
    fov,
    view,
  }
}
