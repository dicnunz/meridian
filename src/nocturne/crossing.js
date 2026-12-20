// Two humpbacks, lit from the throat pleats to the tips of the flukes.
// The long forelimbs rotate at the shoulder. The tail is driven by a
// vertical wave along the peduncle, with the flukes normal to its tangent.
import { formation, spacing, fade, tau, lap } from './fleet.js'
const { sin, cos, abs, round, ceil, sqrt, max, min, hypot, PI } = Math
// Distance aft, dorsum, keel, half-beam, seam of the upper jaw.
// The keel drops to the throat much sooner than the back reaches its peak.
const sections = [
  [-112, 4.2, 3.7, 1.1, 3.9],
  [-110, 7.05, 0.4, 7.55, 3.51],
  [-105, 8.57, -3.3, 10.84, 2.34],
  [-97, 10.17, -8.53, 13.41, 1.17],
  [-83, 12.59, -14.28, 15.28, -0.59],
  [-72, 15.81, -17.31, 16.53, -1.74],
  [-61, 18.73, -19.65, 17.54, -2.19],
  [-42, 20.83, -20.36, 18.49, -2.77],
  [-23, 20.92, -19.23, 17.95, -3.05],
  [0, 19.38, -16.04, 16, -3.66],
  [19, 16.19, -11.89, 12.52, -4.53],
  [35, 13.44, -8.68, 9.31, -5],
  [49, 11.34, -6.26, 6.4, -5],
  [68, 7.95, -4.54, 3.82, -5],
  [81, 4.85, -3.54, 3.08, -5],
  [89, 2.13, -1.6, 3.46, -5],
  [96, 0.49, -0.45, 2.8, -5],
]
function section(x) {
  let j = 1
  while (j < sections.length - 1 && sections[j][0] < x) j++
  const a = sections[j - 1],
    b = sections[j],
    p = sections[max(0, j - 2)],
    n = sections[min(sections.length - 1, j + 1)]
  const dx = b[0] - a[0],
    t = (x - a[0]) / dx
  const at = (k) =>
    a[k] +
    (b[k] - a[k]) * t * t * (3 - 2 * t) +
    dx * t * (1 - t) * (((1 - t) * (b[k] - p[k])) / (b[0] - p[0]) - (t * (n[k] - a[k])) / (n[0] - a[0]))
  return [at(1), at(2), at(3), at(4)]
}
const fraction = (x) => (x + 112) / 228
function cetacean(child) {
  return (add, rand) => {
    const scale = child ? 0.42 : 1
    const accept = spacing((child ? 1.56 : 1.82) / scale)
    const step = (child ? 2.26 : 2.63) / scale
    const nodes = new Map()
    const coords = []
    // Model the body from contiguous sections. A common frame across the
    // full cross section keeps each moving ring circular at the turn.
    function place(x, y, z, ink, power = 1, part = 0) {
      if (!accept(x, y, z)) return
      const key = round((x + 120) * 2)
      if (!nodes.has(key)) nodes.set(key, { x, u: fraction(x), index: nodes.size })
      const node = nodes.get(key)
      coords.push(x - node.x, y, z, part, node.index * 6)
      const u = fraction(x)
      // The amber eye belongs to the audience face. Bank the far row
      // of the jaw and flipper into indigo so the shape reads through
      // two translucent ranks, even at a distance.
      const front = fade(-0.75, 0.35, z / 15.4)
      const farEye = z < 0 && ink > 1.1
      const intensity = farEye ? 0.19 : 0.586 + 0.414 * front
      add(
        child ? 0.89 - 0.77 * u : u,
        farEye ? 0.16 : ink * (0.734 + 0.266 * front),
        power * intensity * (0.91 + 0.155 * rand()),
      )
    }
    // Eyes sit in a dark pocket just behind the angular hinge of the jaw.
    for (let sign of [-1, 1]) {
      place(-65.8, -1.72, 17.74 * sign, 1.52, 2.64)
      if (!child)
        for (let i = 0; i < 7; i++) {
          const a = (tau * i) / 7
          place(-65.8 + 2.46 * cos(a), -1.72 + 2.11 * sin(a), 17.49 * sign, 1.14, 0.74)
        }
    }
    const seam = ceil(45 / step)
    for (let i = 0; i <= seam; i++) {
      const u = i / seam
      const x = -111.53 + 42.04 * u
      const [top, low, r, jaw] = section(x)
      const f = (2 * jaw - top - low) / (top - low)
      for (let sign of [-1, 1]) {
        place(x, jaw, r * sqrt(max(0, 1 - f * f)) * sign, 1.04, 1.14)
        if (!child && i % 2 === 1 && i < seam - 2) place(x, top - 0.09, sign * r * 0.315, 0.69, 1.12)
      }
    }

    // The raked dorsal fin rises from a low rounded hump.
    for (let i = 0, n = round(17 / step); i <= n; i++) {
      const f = i / n
      const x = 31.5 + f * 17.5
      const [back] = section(x)
      const outer = back + (f < 0.86 ? 0.73 + 7.26 * (f / 0.86) ** 1.5 : 1.6)
      place(x, outer, 0, 0.949, 1.32)
      for (let y = outer - step; y > back; y -= step) place(x, y, 0.05, 0.38, 0.68)
    }
    // The two tail lobes overlap the peduncle, with a distinct central
    // notch and a pale, scalloped trailing edge.
    for (let sign of [-1, 1]) {
      for (let j = 0, n = ceil(36 / step); j <= n; j++) {
        const t = j / n,
          z = sign * 36 * t
        const lead = 80.23 + 10.62 * t + 20.27 * t * t
        const edge = 97.2 + 7.48 * sqrt(t) - 1.7 * sin(3 * PI * t) + 6.6 * t * t * t
        const across = max(1, round((edge - lead) / step))
        for (let k = 0; k <= across; k++) {
          const r = k / across
          const x = lead + (edge - lead) * r
          const y = 1.57 * sin(r * PI) * (1 - t) - 4.32 * t * t + 2.24 * sin(t * PI)
          place(
            x,
            y,
            z,
            k === 0 ? 0.76 : k === across ? 1.05 : 0.31 + rand() * 0.38,
            k === 0 || k === across ? 1.39 : 0.85,
            1,
          )
        }
      }
    }
    for (let i = 0, n = ceil(207.5 / step); i <= n; i++) {
      const x = -112 + (207.5 * i) / n
      const [top, low, rx, seam] = section(x)
      const ry = 0.5 * (top - low),
        cy = 0.5 * (top + low)
      // Follow roughly equal arc lengths on the ring. The lower half of
      // the throat has unbroken rows of light along the ventral grooves.
      const count = max(4, 2 * round((PI * sqrt((rx * rx + ry * ry) * 0.5)) / step))
      for (let j = 0; j < count; j++) {
        const phi = (tau * (j + 0.243 * (i % 2))) / count
        const up = cos(phi),
          y = cy + up * ry,
          z = sin(phi) * rx
        if (x < -69 && abs(y - seam) < 1.66) continue
        if (abs(x + 65.8) < 4.24 && abs(y + 1.72) < 3.93) continue
        const throat = (1 - fade(-21, 16, x)) * fade(0.18, 0.82, -up)
        const pleat = cos(20 * phi + 0.007 * x)
        const jaw = fade(-69, -81, x) * fade(1.93, 4.7, seam - y)
        const flank = fade(0.09, -0.94, up)
        // Give the spine and silhouette a clean trace and let the natural
        // variation in the flank soften the ordered rows of the formation.
        const pale = rand() > 0.913 ? 0.196 : 0
        const ridge = abs(sin(phi)) < 0.128
        const mottled = 0.072 * cos(x * 0.24 + phi * 5.8) + 0.082 * rand()
        const ink = min(
          1.045,
          0.124 + 0.39 * flank + 0.19 * abs(up) + 0.326 * throat + 0.102 * jaw + pale + mottled,
        )
        const power = (ridge ? 1.35 : 0.724 + 0.087 * rand()) * (1 + throat * 0.416 * pleat)
        place(x, y, z, ridge ? 0.84 : ink, power)
      }
    }
    // The pale pectoral fins have knuckles on the anterior edge and a
    // darker sweep along the rear edge. Each pivots independently.
    for (let s of [-1, 1]) {
      for (let j = 0, n = ceil(63 / step); j <= n; j++) {
        const t = j / n
        const span = 14.96 + t * 50.23
        const lead = -53.3 + 22.5 * t + 23.32 * t * t + 0.737 * sin(10 * t * PI)
        const width = (5.12 + 9.52 * sin(PI * t) ** 0.5 + 6.9 * (1 - t)) * (1 - t ** 4) ** 0.44
        const down = -6.15 - 22.81 * t - 4.46 * sin(t * PI)
        const batch = max(1, round(width / step))
        for (let k = 0; k <= batch; k++) {
          const v = k / batch
          const x = lead + v * width
          const y = down + 1.43 * sin(PI * v) + 2.1 * (0.5 - v) * t
          const z = s * (span + 1.31 * sin(PI * v))
          const light = k === 0 || k === batch
          place(x, y, z, light ? 1.033 : 0.529 + rand() * 0.47, light ? 1.36 : 0.764, s * 2)
        }
      }
    }

    const joints = Array.from(nodes.values())
    const skeleton = new Float64Array(joints.length * 6)
    const home = new Float32Array(coords)
    const off = child ? 4.31 : 0.72
    return (out, start, time) => {
      const t = lap(time)
      const surge = sin(9 * t + off)
      const roll =
        (child ? -0.322 : 0.374) +
        0.258 * cos(t * (child ? 24 : 16) + off * 0.718) +
        0.105 * sin(t * (child ? 14 : 9) + off * 0.414)
      const bank = sin(roll),
        straight = cos(roll)
      const azimuth = (child ? 0.122 : -0.173) + 0.257 * sin(7 * t + off)
      const pitch = (child ? 0.117 : -0.062) + 0.092 * sin(11 * t + off)
      const ca = cos(azimuth),
        sa = sin(azimuth),
        cp = cos(pitch),
        sp = sin(pitch)
      const baseX = child ? 52 + 13 * surge : -10 + 15 * surge
      const baseY = child ? 46 + 5.64 * sin(14 * t + 1.28) : -8.8 + 4.91 * cos(15 * t + off * 0.66)
      const baseZ = child ? -8 + 10 * cos(9 * t) : 3 + 7 * cos(11 * t)
      const phase = (child ? 34 : 23) * t + off * 1.017
      for (const { x, u, index } of joints) {
        const f = max(0, u - 0.12)
        const length = 1.24 + 21.64 * f * f
        const a = phase - 4.53 * u
        const c = cos(a),
          s = sin(a)
        const dy = (43.28 * f * s - 4.53 * length * c) / 228
        const normal = 1 / sqrt(1 + dy * dy)
        const lateral = 0.17 * length * c
        let k = index * 6
        skeleton[k++] = x
        skeleton[k++] = length * s
        skeleton[k++] = lateral
        skeleton[k++] = normal
        skeleton[k++] = -dy * normal
        skeleton[k++] = 0.249 * c
      }
      const f1 = 0.235 * sin((child ? 26 : 18) * t + off * 0.796 + 0.69),
        f2 = 0.267 * sin((child ? 27 : 17) * t + off * 0.794 + 2.71)
      const c1 = cos(f1),
        s1 = sin(f1),
        c2 = cos(f2),
        s2 = sin(f2)
      let i = start
      for (let j = 0; j < home.length; j += 5) {
        const dx = home[j],
          part = home[j + 3],
          k = home[j + 4]
        let y = home[j + 1],
          z = home[j + 2]
        if (abs(part) === 2) {
          const side = part > 0 ? 1 : -1
          const c = part > 0 ? c1 : c2
          const s = part > 0 ? s1 : s2
          const v = abs(z) - 15.1,
            h = y + 6.4
          y = h * c + v * s - 6.4
          z = side * (15.1 + v * c - h * s)
        }
        if (part === 1) y += abs(z) * skeleton[k + 5]
        const x = skeleton[k] + dx + skeleton[k + 4] * y
        const h = skeleton[k + 1] + skeleton[k + 3] * y
        const v = skeleton[k + 2] + z
        const a = straight * h - bank * v,
          b = bank * h + straight * v
        const u = x * cp - sp * a
        out[i++] = baseX + scale * (u * ca + b * sa)
        out[i++] = baseY + scale * (a * cp + sp * x)
        out[i++] = baseZ + scale * (b * ca - u * sa)
      }
    }
  }
}
export function crossing() {
  const stage = formation(18731)
  stage.cast('Cow', cetacean(false))
  stage.cast('Calf', cetacean(true))
  return stage.rig()
}
