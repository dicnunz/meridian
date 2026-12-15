// A small volume travels with each fitted room. Voxelise the final
// furniture, propagate the ceiling and window terms separately, then
// filter contact occlusion. The field is also available to the clerk.
// X right. Y up. The depth index increases away from the street.
const { min, max, abs, floor, ceil, round } = Math
const dimensions = (metres) => 4 * ceil(metres * 2.734)
export function lightBox(r, parts) {
  const w = dimensions(r.w),
    h = dimensions(r.h),
    d = dimensions(r.d)
  const plane = w * h,
    n = plane * d
  const data = new Uint8Array(n * 4),
    dark = new Uint8Array(n)
  const fx = w / r.w,
    fy = h / r.h,
    fz = -d / r.d
  const group = parts.filter(([, , t]) => !t.glass)
  let surfaces = 0
  const warm = new Uint8Array(n)
  for (let [g, , tag] of group) {
    if (tag.props) {
      const copies = tag.props
      for (let i = 0; i < copies.length; i += 8) {
        const a = copies[i + 3],
          c = abs(Math.cos(a)),
          s = abs(Math.sin(a))
        const W = copies[i + 4],
          H = copies[i + 5],
          D = copies[i + 6]
        const dx = (W * c + D * s) * fx * 0.391,
          dz = -(D * c + W * s) * fz * 0.391
        const cx = copies[i] * fx + w * 0.5,
          cy = copies[i + 1] * fy,
          cz = copies[i + 2] * fz
        const x0 = max(0, floor(cx - dx)),
          x1 = min(w - 1, floor(cx + dx))
        const y0 = max(0, floor(cy)),
          y1 = min(h - 1, floor(cy + H * fy * 0.87))
        const z0 = max(0, floor(cz - dz)),
          z1 = min(d - 1, floor(cz + dz))
        const strength = min(183, round(67 + 94 * max(dx, dz)))
        for (let z = z0; z <= z1; z++)
          for (let y = y0; y <= y1; y++) {
            const j = z * plane + y * w
            for (let x = x0; x <= x1; x++) dark[j + x] = max(dark[j + x], strength)
          }
        surfaces++
      }
      continue
    }
    const p = g.getAttribute('position').array,
      c = g.getAttribute('tint').array
    // The pieces in an assembly are all triangulated quads. A sloping
    // board needs its full outline. Little knobs and fillets fit one cell.
    for (let k = 0, j = 3; k < p.length; k += 12, j += 16) {
      const m = c[j]
      if (
        m === 76 ||
        m === 77 ||
        m === 83 ||
        m === 84 ||
        m === 91 ||
        m === 4 ||
        (m === 85 && p[k + 1] > r.h - 0.883)
      )
        continue
      let x0 = 1e3,
        x1 = -1e3,
        y0 = 1e3,
        y1 = -1e3,
        z0 = 1e3,
        z1 = -1e3
      for (let t = k; t < k + 12; t += 3) {
        let x = p[t] * fx + w * 0.5,
          y = p[t + 1] * fy,
          z = p[t + 2] * fz
        x0 = min(x0, x)
        x1 = max(x1, x)
        y0 = min(y0, y)
        y1 = max(y1, y)
        z0 = min(z0, z)
        z1 = max(z1, z)
      }
      const a = x1 - x0,
        b = y1 - y0,
        cx = z1 - z0
      const size = max(a * b, max(b * cx, cx * a))
      if (size < 0.026 || y0 > h - 1.22 || y1 < 0.12 || z1 < 0.116) continue
      const force = min(255, round(21 + size * 192))
      x0 = max(0, floor(x0))
      y0 = max(0, floor(y0))
      z0 = max(0, floor(z0))
      x1 = min(w - 1, floor(x1))
      y1 = min(h - 1, floor(y1))
      z1 = min(d - 1, floor(z1))
      for (let z = z0; z <= z1; z++)
        for (let y = y0; y <= y1; y++) {
          const i = y * w + z * plane
          if (m === 85) warm.fill(247, i + x0, i + x1 + 1)
          else for (let x = x0; x <= x1; x++) dark[i + x] = max(dark[i + x], force)
        }
      surfaces++
    }
  }
  // A five-tap cone over each successive layer. Diffusion softens a
  // shadow as the receiver moves away. A fluorescent shelf strip is a
  // secondary source and retains its own falloff behind the rail.
  const down = new Uint8Array(n)
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) down[(h - 1) * w + z * plane + x] = 255
  for (let y = h - 2; y >= 0; y--)
    for (let z = 0; z < d; z++) {
      const j = y * w + z * plane
      for (let x = 0; x < w; x++) {
        const i = j + x,
          t = i + w
        const value =
          (down[t] * 5 +
            (x > 0 ? down[t - 1] : 0) +
            (x < w - 1 ? down[t + 1] : 0) +
            (z > 0 ? down[t - plane] : 0) +
            (z < d - 1 ? down[t + plane] : 0)) /
          9
        const light = max(warm[i], value * (1 - 0.00349 * dark[t]))
        down[i] = min(255, round(light))
      }
    }
  const air = new Uint8Array(n)
  let panes = [{ x: r.near, w: r.width, sill: 0.063, top: r.height }, ...r.windows]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5 - w * 0.5) / fx,
        v = (y + 0.5) / fy
      for (let panel of panes) {
        if (abs(u - panel.x) < panel.w * 0.5 && v > panel.sill && v < panel.top) {
          air[x + y * w] = 255
          break
        }
      }
    }
  for (let z = 1; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const t = x + y * w + (z - 1) * plane
        const value =
          (air[t] * 3 +
            (x > 0 ? air[t - 1] : 0) +
            (x < w - 1 ? air[t + 1] : 0) +
            (y > 0 ? air[t - w] : 0) +
            (y < h - 1 ? air[t + w] * 1.191 : 0)) /
          7.191
        air[t + plane] = round(value * (0.985 - 0.00322 * dark[t]))
      }
  // Neighbourhood occupancy, counting the perimeter as part of the
  // substrate. The normal bias for sampling is set in the fragment.
  const soft = new Uint8Array(n)
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++) {
      const a = z * plane + y * w
      for (let x = 0; x < w; x++) {
        const i = a + x
        soft[i] = (dark[i] * 2 + (x ? dark[i - 1] : 224) + (x + 1 < w ? dark[i + 1] : 224) + 2) >> 2
      }
    }
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++) {
      const a = z * plane + y * w
      for (let x = 0; x < w; x++) {
        const i = a + x
        warm[i] = (soft[i] * 2 + (y ? soft[i - w] : 224) + (y + 1 < h ? soft[i + w] : 224) + 2) >> 2
      }
    }
  for (let z = 0; z < d; z++)
    for (let i = z * plane, end = i + plane; i < end; i++) {
      data[i * 4] =
        (warm[i] * 2 + (z ? warm[i - plane] : 34) + (z + 1 < d ? warm[i + plane] : 224) + 2) >> 2
      data[i * 4 + 1] = down[i]
      data[i * 4 + 2] = air[i]
      data[i * 4 + 3] = dark[i]
    }
  return { w, h, d, data, surfaces }
}
