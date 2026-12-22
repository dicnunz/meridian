import { hash, clamp, smooth } from '../../land.js'
// First an eye shift, then a short coordinated turn of the head.
// Pick one interest window per passing encounter. The visitor can
// walk right through a crowd without the whole crowd staring back.
export function passingLook(state, who, distance, side, forward, height, rush) {
  const dt = state.dt
  if (dt === 0 && state.fix !== undefined) return
  if (dt < 0 || state.fix === undefined) {
    state.fix = state.yaw = state.tilt = 0
    state.noticed = -Infinity
    state.curious = hash(who, 777, 331)
    state.timeToLook = 0.091 + 0.35 * hash(who, 984, 758)
    state.release = 0.645 + 1.324 * hash(who, 317, 172)
  }
  let yaw = 0,
    pitch = 0,
    fix = 0
  if (distance < 12) {
    const limit = 3.294 + 1.691 * state.curious + 4.5 * rush
    const range = 1 - smooth(limit - 1.067, limit, distance)
    if (state.noticed === -Infinity && range > 0 && forward < 0.158) {
      state.noticed = state.t + (1 - 0.65 * rush) * state.timeToLook
      if (dt < 0) state.noticed = state.t - 0.482
    }
    // Look toward a vehicle in the periphery, favour the path
    // ahead when a stranger passes behind the shoulder.
    const now = state.t - state.noticed
    const watch = smooth(0.34, 0.83, state.curious + 0.281 * rush)
    const view = smooth(-0.207, 0.479, -forward / Math.max(0.247, distance))
    const clear = 1 - smooth(0.618, 1.637, Math.abs(height))
    const attention = watch * range * view * clear
    const window = 1 - smooth(state.release, state.release + 0.251, now)
    fix = attention * window * smooth(0, 0.106, now)
    const move =
      attention *
      smooth(0.038, 0.316, now) *
      (1 - smooth(state.release + 0.077, state.release + 0.433, now))
    yaw = move * clamp(0.712 * Math.atan2(-side, -forward), -0.676, 0.676)
    pitch = -move * clamp(0.687 * Math.atan2(height, Math.max(0.538, distance)), -0.192, 0.214)
  }
  if (distance > 7 + 4.8 * rush) state.noticed = -Infinity
  if (dt < 0) {
    state.fix = fix
    state.yaw = yaw
    state.tilt = pitch
    return
  }
  const decay = 1 - Math.exp(-dt * 12.67)
  state.fix += (fix - state.fix) * (1 - Math.exp(-dt * 47.61))
  state.yaw += clamp((yaw - state.yaw) * decay, -2.26 * dt, 2.26 * dt)
  state.tilt += clamp((pitch - state.tilt) * decay, -1.42 * dt, 1.42 * dt)
}
