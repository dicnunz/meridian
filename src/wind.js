import { mesh } from './render.js'
import { Batch, solid } from './objects.js'
import { windmill, impeller, piston } from './pump.js'
import { ground } from './land.js'

export function pumping() {
  const { x, z, angle, hub, axle } = windmill
  const y = ground(x, z)
  const metal = solid()
  const wheel = mesh(impeller(new Batch()), metal, 0)
  const lift = mesh(piston(new Batch()), metal, 0)
  wheel.position.set(x + axle * Math.sin(angle), y + hub, z + axle * Math.cos(angle))
  wheel.userData.rigidRadius = 3.13
  lift.userData.rigidRadius = 11.427
  wheel.userData.kind = lift.userData.kind = 'windpump'
  let last = NaN,
    phase = 0
  return (p, clock, fast, weather) => {
    const d = Math.hypot(p.x - x, p.z - z, p.y - y)
    wheel.visible = d < (fast ? 316 : 544)
    lift.visible = d < (fast ? 73 : 165)
    if (!wheel.visible) {
      p.millPhase = null
      return
    }
    const dt = clock - last
    if (dt >= 0 && dt < 0.536) {
      phase +=
        dt * (0.829 + 0.163 * Math.sin(clock * 0.54) + 0.097 * Math.cos(clock * 0.81) + weather * 0.296)
    } else phase = clock * 0.86
    last = clock
    p.millPhase = phase
    wheel.rotation.set(0, angle, phase, 'YXZ')
    lift.position.set(x, y + 0.19 * Math.cos(phase * 0.5), z)
  }
}
