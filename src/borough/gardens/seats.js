// Fit the real 3D board between the rails of the HUD. Forward,
// right and up are reused to turn pointer rays back into squares.
import { bell } from '../../bell/survey.js'
import { crest, crust, cx, cz, squareSize } from './chessmen.js'
const { abs, PI, sin, cos, atan, hypot, min, max, floor } = Math
export function composition(s, view) {
  const X = bell.x + s.x,
    Y = s.y + crust,
    Z = bell.z + s.z
  let basis
  function project(x, y, z) {
    const { H, W, u, v, h, d, sa, ca, sp, cp } = basis
    const dx = x - u,
      dz = z - v,
      dy = y - h
    const along = sa * dx - ca * dz
    const dist = along * cp + dy * sp
    const scale = d / dist
    return [W / 2 + (ca * dx + sa * dz) * scale, H / 2 - (dy * cp - along * sp) * scale]
  }
  function camera(eye, c) {
    const W = innerWidth,
      H = innerHeight
    const small = H <= 544,
      side = (W > 840 && W / H >= 1.253) || (small && W / H >= 1.288)
    const compact = H < 432
    const panel = view.panel
    let tilt = panel ? -0.341 : view.flat ? -1.293 : -1.019
    let yaw = panel ? -0.444 : view.flip ? PI : 0
    let distance = panel ? 11.741 : 24.637
    let w = panel && side ? -2.218 : 0
    let f = panel ? 1.256 : -0.847
    const sa = sin(yaw),
      ca = cos(yaw),
      sp = sin(tilt),
      cp = cos(tilt)
    let u = -sa * (distance * cp - f) + w * ca,
      v = ca * (distance * cp - f) + w * sa,
      h = 0.386 - distance * sp
    basis = { W, H, u, v, h, d: distance, sa, ca, sp, cp }
    let tan = panel ? (side ? 0.317 : 0.543) : 0.0001
    if (!panel) {
      const margin = side ? (small ? min(139, W * 0.224) : min(221, W * 0.228)) : max(13, W * 0.022)
      const start = side ? max(12, H * 0.048) : min(96, max(58, 0.114 * H))
      const end = side ? max(12, H * 0.047) : min(142, max(88, 0.177 * H))
      const space = W / 2 - margin
      // Fit the marble edging and even the king's crown. Include
      // a small additional margin for finger selection on phones.
      for (let ix of [-1, 1])
        for (let iz of [-1, 1])
          for (let iy of [0, 1.37]) {
            const r = iy ? 4.889 : 5.964
            const [x, z] = project(ix * r, iy, iz * r)
            const offset = z - H / 2
            tan = max(tan, abs(offset) / (H / 2 - (offset < 0 ? start : end)), abs(x - W / 2) / space)
          }
      tan *= (H * 0.511) / distance
    }
    basis.d = H / (2 * tan)
    eye.set(X + u, Y + h, Z + v)
    c.rotation.set(tilt, -yaw, 0, 'YXZ')
    c.fov = (360 / PI) * atan(tan)
    c.updateProjectionMatrix()
  }
  function tile(x, y) {
    if (!basis) return -1
    const { W, H, d, u, v, h, sa, ca, sp, cp } = basis
    const a = (x - W / 2) / d,
      b = (H / 2 - y) / d
    const reach = h / (-sp - b * cp)
    if (reach < 0) return -1
    const along = cp - b * sp
    const dx = u + reach * (sa * along + a * ca),
      dz = v + reach * (-ca * along + a * sa)
    const i = floor(dx / squareSize + 4),
      j = floor(-dz / squareSize + 4)
    const best = i < 0 || i > 7 || j < 0 || j > 7 ? -1 : i + j * 8
    // Tall pieces can project into the next rank. Count the crest as a
    // tap on its own base as long as the finger is close to the axis.
    const { board } = view.game.p
    for (let k = 0; k < 64; k++)
      if (board[k]) {
        const [px, py] = project(cx(k), 0, cz(k))
        const [qx, qy] = project(cx(k), crest[abs(board[k])], cz(k))
        const t = max(0, min(1, (py - y) / (py - qy)))
        const radius = (d * 0.214) / h
        if (hypot(x - px - (qx - px) * t, y - py - (qy - py) * t) < radius) return k
      }
    return best
  }
  const center = (i) => project(cx(i), 0.008, cz(i))
  return { camera, tile, center }
}
