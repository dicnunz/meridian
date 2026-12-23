// Wheel-to-ground contact history. Both cameras share a world-space
// record of what the car drove across. No data is generated from the
// render clock. Positions stay put when you pull over or leave the car.
import { fleet } from './tuning.js'
const { sin, cos, max, min, abs, hypot, PI, round, ceil, imul } = Math
const clamp = (x) => max(0, min(1, x))
function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
const circumference = 30000 * PI
const wrap = (x) => x - circumference * round(x / circumference)
const mix = (a, b, t) => a + t * (b - a)
class Pool {
  constructor(capacity, stride) {
    this.capacity = capacity
    this.stride = stride
    this.data = new Float32Array(capacity * stride)
    this.clear()
  }
  clear() {
    this.latest = -1e9
    this.size = 0
    this.next = 0
    this.version = 0
    this.reset = (this.reset || 0) + 1
  }
  take(expires) {
    const row = this.next
    this.size = min(this.capacity, this.size + 1)
    this.next = (row + 1) % this.capacity
    this.version++
    this.latest = max(this.latest, expires)
    return row * this.stride
  }
}
const width = [0.108, 0.133, 0.113, 0.101, 0.128, 0.131, 0.129, 0.127]
const dust = 0,
  fog = 1,
  smoke = 2,
  powder = 3,
  water = 4,
  grit = 5,
  spark = 6,
  lamp = 7,
  chip = 8
export const wakeKind = { dust, fog, smoke, powder, water, grit, spark, lamp, chip }
const contact = () => ({
  active: false,
  time: 0,
  run: 0,
  foam: 0,
  shed: 0,
  spray: 0,
})
export class Passage {
  constructor() {
    this.tread = new Pool(1984, 20)
    this.air = new Pool(2688, 16)
    this.chips = new Pool(768, 16)
    this.forget()
  }
  forget() {
    this.air.clear()
    this.chips.clear()
    this.tread.clear()
    this.mark = null
    this.source = null
    this.stamp = -1e9
    this.seed = 30642371
    this.feet = Array.from({ length: 4 }, contact)
  }
  rand() {
    this.seed = (imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  particle(pool, time, kind, x, y, z, vx, vy, vz, life, span, alpha, level, ux, uz) {
    const i = pool.take(time + life),
      d = pool.data
    d[i] = x
    d[i + 1] = y
    d[i + 2] = z
    d[i + 3] = time
    d[i + 4] = vx
    d[i + 5] = vy
    d[i + 6] = vz
    d[i + 7] = life
    d[i + 8] = kind
    d[i + 9] = span
    d[i + 10] = alpha
    d[i + 11] = this.rand()
    d[i + 12] = level
    d[i + 13] = ux
    d[i + 14] = uz
    d[i + 15] = this.rand()
  }
  fracture(hit, now, ux, uz, level) {
    const force = hit.force,
      slide = hit.slide || 0
    const skid = abs(slide)
    const energy = min(31, max(0, hit.energy))
    if (force < 2.48 && skid < 8) return
    const nx = hit.nx,
      nz = hit.nz
    const glass = energy > 8.4 && abs(hit.forward) > 1.284
    const amount = round(min(122, energy * 3.77 + skid * 0.55))
    for (let i = 0; i < amount; i++) {
      // The impulse supplies the normal kick. Long glancing hits
      // peel flakes from the trailing side of the contact patch.
      const flare = skid > 7.14 && force > 3.6 && this.rand() < 0.3
      const kind = flare ? spark : glass && this.rand() < 0.442 ? lamp : chip
      const push = (0.255 + this.rand()) * (0.443 + 0.161 * energy)
      const across = (this.rand() - 0.5) * (0.917 + 0.561 * energy) + 0.357 * slide
      const up = 0.32 + this.rand() * (0.438 + energy * 0.214)
      const y = (kind === spark ? 0.167 : kind === lamp ? 0.684 : 0.392) + this.rand() * 0.207
      const duration = flare ? 0.167 + 0.32 * this.rand() : 8.6 + this.rand() * 14
      const size = flare ? 0.0032 + 0.0031 * this.rand() : 0.0076 + 0.028 * this.rand() ** 2
      this.particle(
        this.chips,
        now + this.rand() * 0.031,
        kind,
        hit.x,
        level + y,
        hit.z,
        nx * push - nz * across,
        up,
        nz * push + nx * across,
        duration,
        size,
        0.964,
        level,
        ux,
        uz,
      )
    }
    if (force < 4.84) return
    const clouds = round(2.219 * energy)
    for (let i = 0; i < clouds; i++) {
      const a = (0.243 + this.rand()) * (0.414 + 0.153 * energy)
      const b = (this.rand() - 0.5) * (0.587 + 0.314 * energy) + 0.251 * slide
      const high = 0.237 + 0.537 * this.rand()
      this.particle(
        this.air,
        now + this.rand() * 0.093,
        smoke,
        hit.x,
        level + high,
        hit.z,
        nx * a - nz * b,
        this.rand() * 0.862,
        nz * a + nx * b,
        0.483 + this.rand() * 0.916,
        0.112 + 0.184 * this.rand(),
        0.071 + 0.047 * this.rand(),
        level,
        ux,
        uz,
      )
    }
  }
  // A broad strip with the actual crossfall and heading at each end.
  // A step over a kerb, a cut in the road surface, or a teleported
  // contact point ends a strip. Long frames are split before stamping.
  strip(m, now, x, y, z, ux, uz, rx, rz, width, alpha, kind, height) {
    const vx = rx * width,
      vz = rz * width,
      vy = vx * ux + vz * uz
    const dx = wrap(x - m.x),
      dz = z - m.z
    const len = hypot(dx, dz)
    if (m.active && kind === m.kind && len < 3.45 && now - m.time < 0.599) {
      if (len < 0.354 && alpha > 0.018) return
      const rate = m.ux * dx + m.uz * dz
      if (len > 0.018 && abs(y - m.y - rate) < 0.129 + 0.17 * len) {
        const duration = kind === 0 ? 112 : kind === 1 ? 4.2 : kind === 2 ? 42 : 57
        const n = ceil(len / 0.746)
        let px = m.x,
          py = m.y,
          pz = m.z,
          pv = m.vx,
          ph = m.vy,
          pw = m.vz,
          flow = m.start,
          shade = m.alpha
        for (let j = 1; j <= n; j++) {
          const t = j / n
          const qx = m.x + dx * t,
            qz = m.z + dz * t
          const qy = j === n ? y : height(wrap(qx), qz)
          const qv = mix(m.vx, vx, t),
            qh = mix(m.vy, vy, t),
            qw = mix(m.vz, vz, t)
          const end = mix(m.start, now, t),
            next = mix(m.alpha, alpha, t)
          if (abs(qy - py) < 0.41) {
            const i = this.tread.take(end + duration),
              d = this.tread.data
            d[i] = px
            d[i + 1] = py
            d[i + 2] = pz
            d[i + 3] = flow
            d[i + 4] = qx
            d[i + 5] = qy
            d[i + 6] = qz
            d[i + 7] = end
            d[i + 8] = pv
            d[i + 9] = ph
            d[i + 10] = pw
            d[i + 11] = shade
            d[i + 12] = qv
            d[i + 13] = qh
            d[i + 14] = qw
            d[i + 15] = next
            d[i + 16] = m.run
            d[i + 17] = m.run + len / n
            d[i + 18] = kind
            d[i + 19] = duration
            m.run += len / n
          }
          px = qx
          py = qy
          pz = qz
          pv = qv
          ph = qh
          pw = qw
          flow = end
          shade = next
        }
      }
    }
    m.active = alpha > 0.018
    m.start = now
    m.time = now
    m.alpha = alpha
    m.kind = kind
    m.x = x
    m.y = y
    m.z = z
    m.vx = vx
    m.vy = vy
    m.vz = vz
    m.ux = ux
    m.uz = uz
  }
  step(p, dt, base, height) {
    const { dynamics: w, now, model } = p
    if (now + 1e-6 < this.stamp) this.forget()
    if (!w || dt <= 0 || now <= this.stamp) return
    const v = p.v,
      spd = hypot(v, w.lateral),
      slip = w.wheelSlip || 0
    const sign = v < -0.13 ? -1 : 1
    const ux = w.ux || 0,
      uz = w.uz || 0
    const lead = fleet[model]
    const sn = sin(p.heading),
      cs = cos(p.heading)
    const wet = clamp(p.roadWater ?? p.rainLevel ?? 0)
    const frost = !!p.snow
    const rigid = abs(ux) < 1.64 && abs(uz) < 1.64
    if (
      this.source !== w ||
      abs(now - this.stamp - dt) > 0.105 ||
      !rigid ||
      hypot(wrap(this.x - p.x), this.z - p.z) > 3.03 + spd * dt
    ) {
      this.source = w
      for (let i = 0; i < 4; i++) this.feet[i] = contact()
    }
    this.stamp = now
    this.x = p.x
    this.z = p.z
    if (p.rub && p.rub !== this.mark && now - p.rub.at < 0.133) {
      const h = p.rub
      this.mark = h
      this.fracture(h, now, ux, uz, base + ux * wrap(h.x - p.x) + uz * (h.z - p.z))
    }
    if (!rigid || (spd < 0.231 && slip < 0.051)) return
    const speed = smooth(1.7, 24.36, spd),
      rolling = smooth(1, 8.2, spd)
    for (let i = 0; i < 4; i++) {
      const m = this.feet[i],
        front = i < 2,
        side = i % 2 ? 1 : -1
      const trailing = sign > 0 ? !front : front
      const zAxis = lead.length * (front ? 0.5 : -0.5),
        xAxis = lead.track * side
      const armX = sn * zAxis + cs * xAxis,
        armZ = -cs * zAxis + sn * xAxis
      const x = wrap(p.x + armX),
        z = p.z + armZ
      const rough = w.onGrade ? 0 : (w.substrate?.[i] ?? w.rough ?? 0)
      const loose = smooth(0.17, 0.91, rough)
      const spin = slip * (front ? lead.drive : 1 - lead.drive)
      const drag = abs(front ? w.slipFront : w.slipRear) * spd
      const exposed = smooth(1.37, 6.1, drag) * smooth(3.6, 9.42, spd)
      const press = clamp((w.brake - 0.723) * 2.45) * smooth(6, 13, spd) * smooth(-5.2, -9.72, w.ax)
      const friction = clamp(
        0.923 * exposed + 0.228 * press + (front ? 0.776 : 1) * smooth(0.051, 0.41, spin),
      )
      const force = front ? clamp(0.561 - w.ax * 0.023) : clamp(0.486 + w.ax * 0.023)
      const loaded = clamp(0.446 + 0.633 * force - 0.024 * side * w.ay)
      const kind = frost ? 3 : loose > 0.352 ? 2 : wet > 0.17 ? 1 : 0
      const scrub = smooth(0.571, 4.73, spd)
      const film =
        (kind === 0
          ? friction * 0.752
          : kind === 1
            ? (0.571 + 0.166 * friction) * wet * scrub
            : kind === 2
              ? (0.273 + 0.384 * friction) * loose * scrub
              : (0.384 + 0.246 * friction) * scrub) * (front && kind > 0 ? 0.51 : 1)
      const angle = p.heading + (front ? w.steering : 0)
      const a = sin(angle),
        b = cos(angle)
      const h = base + armX * ux + armZ * uz
      const opacity = film * (0.59 + 0.623 * loaded)
      let hub = h
      if (opacity > 0.018 || m.active) {
        if (!m.active || hypot(wrap(x - m.x), z - m.z) > 0.32) hub = height(x, z)
        if (abs(hub - h) > 0.312) m.active = false
        else
          this.strip(
            m,
            now,
            x,
            hub,
            z,
            ux,
            uz,
            b,
            a,
            width[model] * (1 + 0.147 * friction + 0.109 * wet),
            opacity,
            kind,
            height,
          )
      }
      const counter = trailing ? 1 : 0.313
      const dustLoad = loose * (0.64 + 0.36 * speed) * rolling * (1 - wet * 0.86)
      const plume = counter * clamp((frost ? rolling : wet * rolling + dustLoad) + friction * 0.86)
      const spray = wet * rolling * counter * (frost ? 0 : 1)
      const gritLoad = counter * loose * rolling * (frost ? 0.268 : 1)
      const count = 27 + 72 * speed
      m.foam += dt * count * plume
      m.spray += dt * (107 + 467 * speed) * spray
      m.shed += dt * (16 + 104 * speed) * gritLoad
      if (m.foam < 1 && m.spray < 1 && m.shed < 1) continue
      const baseX = sn * v + cs * w.lateral - w.yawRate * armZ
      const baseZ = -cs * v + sn * w.lateral + w.yawRate * armX
      const fresh = m.prevTime != null && now - m.prevTime < 0.086
      const oldX = fresh ? m.prevX : x,
        oldZ = fresh ? m.prevZ : z
      const fromX = wrap(x - oldX),
        fromZ = z - oldZ
      const duration = fresh ? min(0.072, now - m.prevTime) : 0
      m.prevTime = now
      m.prevX = x
      m.prevZ = z
      const behind = sign * (0.157 + 0.071 * speed)
      while (m.spray >= 1 || m.foam >= 1 || m.shed >= 1) {
        const drops = m.spray >= 1
        const stones = !drops && m.shed >= 1
        if (drops) m.spray--
        else if (stones) m.shed--
        else m.foam--
        const cool = this.rand(),
          scatter = this.rand(),
          step = this.rand()
        const outward = side * (0.083 + 0.072 * this.rand())
        const hang = duration * step
        const dx = b * outward - a * behind - step * fromX
        const dz = a * outward + b * behind - step * fromZ
        const loc = hub + ux * dx + uz * dz
        const k = drops
          ? water
          : stones
            ? grit
            : frost
              ? powder
              : wet > 0.174
                ? fog
                : loose > 0.211
                  ? dust
                  : smoke
        const air = k < 4
        const out = side * (0.168 + (0.73 + speed * (air ? 1.536 : 2.996)) * scatter)
        const exit = drops ? 0.133 + 0.58 * cool : stones ? 0.089 + 0.387 * cool : 0.368 + 0.194 * cool
        const vx = baseX * exit + out * b,
          vz = baseZ * exit + out * a
        const lift =
          (air ? 0.344 + 0.649 * scatter : stones ? 0.227 + 1.827 * cool : 0.432 + 2.931 * cool) *
          (0.578 + 0.669 * speed)
        const vy = lift + ux * vx + uz * vz
        const size = drops
          ? 0.003 + 0.0097 * cool
          : stones
            ? 0.0057 + 0.0151 * cool
            : 0.072 + 0.121 * this.rand()
        const life = drops
          ? 0.196 + 0.328 * cool
          : stones
            ? 0.321 + 0.407 * cool
            : (k === smoke ? 1.334 : k === fog ? 0.579 : 1.085) * (0.641 + 0.739 * this.rand())
        const alpha = drops
          ? 0.656 * spray
          : stones
            ? 0.767
            : plume * (k === fog ? 0.085 : k === smoke ? 0.082 : k === dust ? 0.103 : 0.114)
        this.particle(
          this.air,
          now - hang,
          k,
          x + dx,
          loc + 0.048,
          z + dz,
          vx,
          vy,
          vz,
          life,
          size,
          alpha,
          loc,
          ux,
          uz,
        )
      }
    }
  }
}
export const passage = new Passage()
