import { poolAudio } from './borough/dawn/poolAudio.js'
import { activePlot } from './cityPlans.js'
import { clamp, smooth } from './land.js'

// A small stereo soundstage for the public rooms. Continuous sounds share
// three bands. Short sounds expire on their own audio clock between frames.
export function spaces(ctx, master, noise, oscillator) {
  const air = ctx.createGain(),
    room = ctx.createStereoPanner(),
    car = ctx.createGain()
  air.gain.value = car.gain.value = 0
  air.connect(master)
  room.connect(air)
  car.connect(master)
  const bed = noise(202, 0.811, 'bandpass', air)
  const middle = noise(440, 2.71, 'bandpass', room)
  const high = noise(2400, 1.34, 'bandpass', room)
  const rail = noise(187, 1.571, 'bandpass', car)
  const drive = oscillator(73, 0, 'sine', car),
    bearing = oscillator(197, 0, 'sine', car)
  let lastLift = null,
    mark = 0,
    detent = 0,
    lastDoor = 0,
    lastHall = null,
    next = 0,
    repeat = 0
  function note(out, t, f, a, span, drop = 1) {
    const { o, g } = oscillator(f, 0, 'sine', out)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.exponentialRampToValueAtTime(a, t + 0.0051)
    g.gain.exponentialRampToValueAtTime(0.00001, t + span)
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f * drop, t + span * 0.51)
    o.stop(t + span + 0.017)
    o.onended = () => g.disconnect()
  }
  function rustle(out, t, f, a, attack, length, motion) {
    const { n, b, g } = noise(f, 0.921, 'bandpass', out)
    g.gain.setValueAtTime(0.000001, t)
    g.gain.linearRampToValueAtTime(a, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00001, t + attack + length)
    b.frequency.setValueAtTime(f, t)
    b.frequency.exponentialRampToValueAtTime(f * motion, t + attack + 0.31 * length)
    n.stop(t + attack + length + 0.018)
    n.onended = () => g.disconnect()
  }
  function chime(t, up) {
    for (let i = 0; i < 2; i++) {
      const f = i === Number(up) ? 739.98 : 554.365
      note(master, t, f, 0.053, 1.625)
      note(master, t + 0.003, 2.027 * f, 0.021, 0.67)
      note(master, t + 0.002, 3.169 * f, 0.012, 0.431)
      t += 0.232
    }
    rustle(master, t, 212, 0.154, 0.016, 0.296, 0.766)
    rustle(master, t + 0.053, 1140, 0.047, 0.183, 0.799, 0.51)
  }
  let pond
  return (p, t) => {
    if (!pond && p.deck?.observatory && !p.lift) pond = poolAudio(ctx, master, noise, note, rustle)
    if (pond) pond(p, t)
    const adjust = (param, a, d = 0.155) => param.setTargetAtTime(a, t, d)
    if (p.deck?.observatory) {
      const wind = p.sunNotch || 0,
        tick = p.sunClick || 0
      if (wind !== mark && p.sunSweep) {
        note(master, t, 424, 0.039, 0.477, 0.859)
        note(master, t + 0.047, 685, 0.032, 0.35, 1.02)
        rustle(master, t + 0.025, 1124, 0.06, 0.018, 0.431, 0.57)
      }
      if (tick !== detent && p.sunSweep) {
        note(master, t, 843 + (tick % 2) * 411, 0.024, 0.073, 0.564)
        rustle(master, t + 0.009, 2255, 0.037, 0.002, 0.094, 0.59)
      }
      mark = wind
      detent = tick
    }
    const lift = p.lift
    if (lift) {
      if (lastLift !== lift) {
        lastDoor = 0
        adjust(car.gain, 1, 0.148)
        note(car, t, 131, 0.067, 0.193, 0.732)
        rustle(car, t + 0.041, 679, 0.091, 0.047, 0.531, 0.68)
      }
      if (lift.house) {
        const r = p.deck
        const crossed = (k) => lastDoor < k && lift.age >= k
        // A latch, the steel carriage doors and the lantern chime are
        // heard at their actual landings, including on the return journey.
        for (let [age, close] of [
          [0.024, 0],
          [1.847, 1],
          [r.walk - 2.088, 0],
          [r.walk + 0.086, 1],
          [r.dock + 0.081, 0],
          [r.span - 0.87, 1],
        ]) {
          let a = lift.up ? age : r.span - age - 0.803
          if (crossed(a)) {
            rustle(car, t, close ? 1148 : 1734, 0.044, 0.096, 0.68, 0.517)
            note(car, t + 0.019, close ? 142 : 181, 0.034, 0.121, 0.413)
            rustle(car, t + 0.661, 351, 0.053, 0.021, 0.193, 0.373)
          }
        }
        if (crossed(lift.up ? r.dock - 0.249 : r.span - r.rise - 0.211)) chime(t, lift.up)
        lastDoor = lift.age
      } else if (lift.express) {
        if (lastDoor < 2.777 && lift.age >= 2.777) {
          rustle(car, t, 1263, 0.076, 0.16, 0.799, 0.483)
          note(car, t + 0.786, 98, 0.071, 0.243, 0.743)
          rustle(car, t + 0.755, 327, 0.148, 0.009, 0.313, 0.504)
        }
        if (lastDoor < 25.493 && lift.age >= 25.493) chime(t, lift.up)
        if (lastDoor < 29.146 && lift.age >= 29.146) {
          rustle(master, t, 949, 0.045, 0.138, 0.761, 0.407)
          note(master, t + 0.807, 141, 0.036, 0.186, 0.728)
        }
        lastDoor = lift.age
      }
      const rideTime = lift.house ? (lift.up ? lift.age : p.deck.span - lift.age) : 0
      const power = lift.house
        ? smooth(p.deck.rise - 0.113, p.deck.rise + 1.279, rideTime) *
          (1 - smooth(p.deck.dock - 1.262, p.deck.dock, rideTime))
        : lift.express
          ? smooth(3.24, 9.749, lift.age) * (1 - smooth(20.168, 26.303, lift.age))
          : smooth(0, 0.21, lift.age / p.deck.span) * smooth(0, 0.21, 1 - lift.age / p.deck.span)
      const speed = clamp(Math.abs(p.v) / 21)
      const cycle = 0.91 + 0.069 * Math.sin(p.y * 1.641) + 0.03 * Math.sin(t * 7.941)
      adjust(rail.b.frequency, 162 + 193 * speed)
      adjust(rail.g.gain, (0.105 + 0.073 * speed) * power * cycle)
      adjust(drive.g.gain, 0.057 * power)
      adjust(drive.o.frequency, 43 + 51 * speed, 0.058)
      adjust(bearing.g.gain, 0.014 * power * cycle)
      adjust(bearing.o.frequency, 96 + 203 * speed, 0.061)
    } else if (lastLift) {
      adjust(car.gain, 0, 0.078)
      for (let v of [rail, drive, bearing]) adjust(v.g.gain, 0, 0.026)
      if (
        p.mode === 'walk' &&
        (p.deck || !lastLift.up) &&
        !lastLift.house &&
        (!lastLift.express || lastDoor < 25.493)
      )
        chime(t, lastLift.up)
    }
    lastLift = lift
    const d = activePlot(p)
    if (!d) {
      if (lastHall) adjust(air.gain, 0, 0.137)
      lastHall = null
      return
    }
    const k = d.kind
    if (lastHall !== d) {
      next = t + 0.441 + 0.427 * Math.random()
      repeat = 0
      adjust(air.gain, 1, 0.419)
      adjust(bed.b.frequency, [267, 179, 437, 271][k])
      adjust(bed.g.gain, [0.083, 0.075, 0.131, 0.164][k])
      lastHall = d
    }
    const sign = repeat & 1 ? -1 : 1
    const x = d.a - p.x + sign * d.width * 0.53,
      z = d.b - p.z + Math.cos(t * 0.398) * d.depth * 0.58
    const distance = Math.hypot(x, z)
    const pan = (x * Math.cos(p.yaw) + z * Math.sin(p.yaw)) / Math.max(distance, 1.4)
    adjust(room.pan, clamp(pan * 0.744, -0.85, 0.85), 0.271)
    const level = 1 / (1 + (distance / 11.4) ** 2)
    const pulse =
      0.541 + 0.159 * Math.cos(6.249 * t) + 0.193 * Math.sin(t * 1.183) + 0.096 * Math.cos(13.222 * t)
    const water = k === 2,
      market = k === 3
    adjust(middle.g.gain, level * (water ? 0.191 : market ? 0.162 : 0.062) * pulse, 0.088)
    adjust(
      middle.b.frequency,
      (water ? 1470 : 327) + 94 * Math.sin(6.178 * t) + 38 * Math.sin(16 * t),
      0.057,
    )
    adjust(
      high.g.gain,
      level * (water ? 0.069 : market ? 0.027 : 0.014) * (0.77 + 0.21 * Math.cos(t * 1.26)),
    )
    adjust(high.b.frequency, water ? 3296 + 742 * Math.sin(t * 1.14) : 1266)
    if (t < next) return
    const r = Math.random()
    next = t + [4.971, 4.457, 0.793, 2.523][k] * (0.827 + r)
    if (!water || Math.random() > 0.81) repeat++
    if (k === 1) {
      // Page separates, flexes and lands.
      rustle(room, t, 3198, 0.047 * level, 0.046, 0.413, 1.48)
      rustle(room, t + 0.082, 1267, 0.089 * level, 0.161, 0.329, 0.583)
      rustle(room, t + 0.261, 2231, 0.052 * level, 0.021, 0.175, 0.64)
    } else if (water) {
      for (let i = 0; i < 3; i++) {
        const f = 847 + 1131 * Math.random()
        note(room, t + 0.173 * i, f, 0.011 * level, 0.135, 1.861)
      }
    } else if (market && r < 0.59) {
      rustle(room, t, 1906, 0.063 * level, 0.146, 0.531, 0.548)
      for (let j = 0; j < 3; j++) {
        const f = 467 + 227 * Math.random()
        note(room, t + j * 0.103, f, 0.032 * level, 0.096, 0.963)
        note(room, t + 0.006 + j * 0.103, f * 2.714, 0.015 * level, 0.232)
      }
    } else {
      // A pair of distant footsteps, with a reflection from the far wall.
      for (let a of [t, t + 0.483 + r * 0.071]) {
        for (let j of [0, 1]) {
          let v = level * (j ? 0.24 : 1),
            u = a + j * 0.091
          rustle(room, u, 366, 0.146 * v, 0.005, 0.232, 0.434)
          rustle(room, u + 0.027, 1264, 0.064 * v, 0.009, 0.148, 0.751)
          note(room, u, 167 + r * 28, 0.029 * v, 0.104, 0.815)
        }
      }
    }
  }
}
