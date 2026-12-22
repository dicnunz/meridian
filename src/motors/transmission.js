import { chassis } from '../powertrain.js'

const { abs, exp, max, min, sign } = Math
// Gear ratios include the final drive. Negative travel always uses the
// same reversing gear. Ratios are expressed at the crankshaft.
export const gears = [14.98, 8.85, 5.81, 4.22, 3.19, 2.61, 2.16]
const back = 13.52
const approach = (x, y, k, dt) => x + (y - x) * (1 - exp(-k * dt))

export function engine(model, a, w, speed, pedal, hardStop, quick, dt) {
  const v = abs(speed)
  const dir = sign(pedal)
  // Holding the opposite pedal brakes through neutral. After stopping,
  // pause at the detent long enough to stop and park without rolling back.
  const stopping = dir !== 0 && dir !== w.dir
  if (stopping && !hardStop) {
    w.neutral = v > 0.088 ? 0 : w.neutral + dt
    if (w.neutral > (w.dir > 0 ? 0.252 : 0.137) || (w.rest > 0.398 && v < 0.057)) {
      w.dir = dir
      w.gear = 0
      w.shifting = 0
      w.lockout = 0.214
      w.neutral = 0
    }
  } else w.neutral = 0
  w.rest = v < 0.112 && !dir ? w.rest + dt : 0
  const opposite = dir !== 0 && (dir !== w.dir || dir * speed < -0.159)
  const brake = hardStop ? 1 : opposite ? min(1, 0.12 + abs(pedal) * 0.88) : 0
  const demand = brake ? 0 : abs(pedal)
  w.gas = approach(w.gas, demand, demand > w.gas ? (quick ? 15 : 10.82) : 22, dt)
  w.brake = approach(w.brake, brake, brake ? 31 : 24, dt)
  if (w.brake < 0.001) w.brake = 0
  const takeOff = a.idle + (w.dir === 1 ? 1550 : 1010) * w.gas
  const crank = v * a.ratio
  let index = w.gear,
    target = index
  w.shifting = max(0, w.shifting - dt)
  w.lockout = max(0, w.lockout - dt)
  if (w.dir > 0 && w.lockout === 0) {
    // Upshift and kickdown thresholds are separated so that a long
    // uphill grade cannot make the box hunt between adjacent ratios.
    const shiftAt = a.limit * (0.428 + 0.489 * w.gas + (quick ? 0.056 : 0))
    const downAt = a.limit * (0.251 + 0.451 * w.gas)
    if (index < gears.length - 1 && crank * gears[index] > shiftAt && !brake && w.gas > 0.053) target++
    else if (index > 0 && crank * gears[index - 1] < downAt) target--
    if (target !== index) {
      w.lockout = target > index ? 0.543 : 0.242
      w.shiftTime = w.shifting = quick ? 0.108 : 0.152
      w.event = target > index ? 1 : -1
      index = w.gear = target
    }
  }
  const rate = w.dir < 0 ? back : gears[index]
  const wheel = crank * rate
  const slip = max(takeOff, wheel + w.gas * max(0, 281 - wheel * 0.051))
  const rpm = min(a.limit * 1.023, slip + w.wheelSlip * 414)
  w.rpm = approach(w.rpm, rpm, w.shifting ? 18 : 13, dt)
  const phase = w.rpm / a.limit
  const torque = 0.984 - 0.98 * (phase - 0.625) ** 2
  // Power at peak torque and the peak-power limit are separate. Bound
  // launch force before applying traction, ABS and the friction circle.
  const peak = chassis[model][1]
  const top = w.dir < 0 ? 12.74 : chassis[model][0] * (quick ? 1.06 : 1)
  const limit = min(1, max(0, (top + 0.34 - v) / (w.dir < 0 ? 1.67 : 4.49)))
  const clutch = w.shifting > 0 ? 0.354 + 0.626 * ((2 * w.shifting) / w.shiftTime - 1) ** 2 : 1
  const applied = (torque * rate * a.ratio) / (a.limit * 0.739)
  const request = min(peak * (quick ? 1.16 : 1), a.wheelPower * applied, a.wheelPower / max(1, v))
  w.motor = w.dir * (w.dir < 0 ? min(4.27, request * 0.772) : request) * clutch * limit * w.gas
  if (brake || w.brake > 0.37) w.motor = 0
}
