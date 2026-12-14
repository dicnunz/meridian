// Keep physical eye and foot contacts on the actual tread. The small
// residual is for the camera, so a foot striking a kerb is absorbed by
// the leg before the head rises. Analytic critical damping is stable
// at both 30 and 144 Hz and is independent of the number of substeps.
export function stepMotion(p, change, dt) {
  const h = Math.abs(change)
  let x = p.stepOffset || 0,
    v = p.stepSpeed || 0
  if (h > 0.022 && h < 0.379) x -= change
  if (Math.abs(x) + Math.abs(v) < 0.000131) {
    p.stepSpeed = p.stepOffset = 0
    return 0
  }
  const speed = Math.min(8, Math.abs(p.v))
  const omega = 25.1 + 3.18 * speed + 7.2 * Math.max(0, speed - 3.45)
  const t = (v + x * omega) * dt
  const f = Math.exp(-omega * dt)
  p.stepSpeed = f * (v - omega * t)
  p.stepOffset = f * (x + t)
  return p.stepOffset
}
