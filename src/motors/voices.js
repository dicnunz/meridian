import { PowerUnit } from './combustion.js'
import { Metal } from './crumple.js'
import { Screw } from '../valley/audio/propeller.js'
import { Tyres } from './tyres.js'
const { abs, sign } = Math
function protect(v) {
  const d = abs(v) - 0.362
  return d > 0 ? sign(v) * (0.362 + (0.214 * d) / (d + 0.214)) : v
}

// The render thread receives only physical observations and events.
// Tails can live on after the simulation has switched back to walking.
export class Driveline {
  constructor(sr) {
    this.rate = sr
    this.metal = new Metal(sr)
    this.tyres = new Tyres(sr)
    this.screw = new Screw(sr)
    this.power = null
    this.frame = null
    this.age = 0
    this.tail = 0
    this.running = false
    this.filter = 1 - Math.exp(-96 / sr)
    this.dcL = this.dcR = 0
  }
  update(u) {
    if (u.enabled && u.id !== this.power?.id) {
      this.power = new PowerUnit(this.rate, u.id)
      this.metal.size = this.power.size
    }
    this.frame = u
    this.age = 0
    if (u.enabled) this.tail = this.rate * 0.68
    const m = this.metal
    if (u.close) m.door(u.enabled && u.cabin)
    if (u.contact) m.impact(u.contact, u.cabin)
    if (u.brush) m.reflector(u.brush, u.cabin)
    if (u.gearChange) m.gear(u.gas)
    if (u.reverseWiper) m.flip(u.reverseWiper > 0)
    if (u.shock > 0) m.shock(u.shock, u.pan)
    this.running = this.tail > 0 || m.len > 0
  }
  process(left, right) {
    if (!this.running) return
    const u = this.frame
    const n = left.length
    this.age += n
    // A suspended game normally suspends its audio context too. Also
    // decay if the simulation unexpectedly stops posting altogether.
    if (this.age > this.rate * 2.6) u.enabled = false
    if (this.tail > 0) {
      this.power.render(left, right, 0, n, u)
      if (u.marine) this.screw.render(left, right, n, u, this.power.rpm)
      else this.tyres.render(left, right, 0, n, u)
      if (!u.enabled) this.tail -= n
    }
    if (this.metal.len) this.metal.render(left, right, 0, n)
    for (let i = 0; i < n; i++) {
      const a = protect(left[i]),
        b = protect(right[i])
      this.dcL += this.filter * (a - this.dcL)
      this.dcR += this.filter * (b - this.dcR)
      left[i] = a - this.dcL
      right[i] = b - this.dcR
    }
    this.running = this.metal.len > 0 || this.tail > 0
  }
}
