import { bell } from '../bell/survey.js'
import { R } from '../land.js'
import { setbacks } from './tier.js'
import { leaseFor } from './suites/census.js'

const { abs, min, max, floor, ceil, cos, sin } = Math
const size = 768,
  step = size / 3,
  centre = size / 2,
  width = 128,
  reach = 228,
  count = 4 * size
const blockId = (x, z) => x + z * 256
export const panelKey = (x, z) => blockId(floor(x / width), floor(z / width))

// The same panels, lot corners and first setback as the street fabricator.
// Reject tiny cuts, long chord spans, the openable houses and anything
// outside the normal survey. An open shop disables this layer altogether.
export function blockers(stock) {
  const cells = new Map()
  for (const b of stock) {
    if (leaseFor(b)) continue
    const bottom = b.low - 0.483
    const stop = max(0, min(b.levels - 1, setbacks(b)[0][0]))
    const top = b.base + b.lobby + stop * b.interval
    for (const q of b.shape) {
      if (q.w < 2.8 || q.w > 47 || !(top > bottom + 1)) continue
      const [x, z] = q.mid
      const key = panelKey(x, z)
      let list = cells.get(key)
      if (!list) cells.set(key, (list = []))
      // Panels.span winds from B to A as seen from the pavement.
      list.push(x, z, q.b[0], q.b[1], q.a[0], q.a[1], bottom, top)
    }
  }
  for (const [key, list] of cells) cells.set(key, new Float32Array(list))
  return cells
}

// Four overlapping perspective strips around the eye. Only fill a column
// if its *entire* width fits inside a contiguous panel. Each column keeps
// a complete vertical interval and the farthest depth of its source.
// There is deliberately no interpolation or hole filling between buildings.
export function streetsideScreen(stock) {
  return facadeScreen(blockers(stock), bell, 1900, 1260)
}
// The lower harbour has different footprints but the same curvature.
// Each packed entry supplies its own actual sill and cornice heights.
export function facadeScreen(cells, origin, xLimit, zLimit) {
  const low = new Float32Array(count),
    top = new Float32Array(count),
    end = new Float32Array(count)
  let previousX,
    previousY,
    previousZ,
    available = false

  function cover(face, a, b, c, d, e, f, g, h, v0, v1, v2, v3) {
    // Endpoints in strip coordinates, lower left/right and upper left/right.
    // The projected surface is a convex quad. Its inscribed rectangle works
    // across the diagonal split and across the small vertical/radial shear.
    const near = min(b, d, f, h)
    if (near < 1.87) return
    const far = max(b, d, f, h) + 0.19
    const border = 0.126 / near
    const left = max(a / b, e / f) + border * 2.5,
      right = min(c / d, g / h) - border * 2.5
    const start = max(0, ceil(left * step + centre)),
      stop = min(size, floor(right * step + centre))
    if (start >= stop) return
    const lower = max(v0 / b, v1 / d),
      high = min(v2 / f, v3 / h)
    const y0 = lower + border * (1 + abs(lower)),
      y1 = high - border * (1 + abs(high))
    if (y0 >= y1) return
    for (let j = face + start; j < face + stop; j++) {
      if (end[j] <= far && (low[j] <= y0 || top[j] >= y1)) continue
      end[j] = far
      low[j] = y0
      top[j] = y1
    }
    available = true
  }

  function rebuild(eye) {
    if (eye.x === previousX && eye.y === previousY && eye.z === previousZ) return available
    previousX = eye.x
    previousY = eye.y
    previousZ = eye.z
    available = false
    const x = eye.x - origin.x,
      z = eye.z - origin.z
    if (abs(x) > xLimit || abs(z) > zLimit || abs(eye.y - origin.top) > 155) return false
    end.fill(Infinity)
    const loX = floor((x - reach) / width),
      hiX = floor((x + reach) / width),
      hiZ = floor((z + reach) / width)
    for (let j = floor((z - reach) / width); j <= hiZ; j++)
      for (let i = loX; i <= hiX; i++) {
        const list = cells.get(blockId(i, j))
        if (!list) continue
        for (let n = 0; n < list.length; n += 8) {
          const u = list[n] - x,
            w = list[n + 1] - z
          if (u * u + w * w > reach * reach) continue
          const ax = list[n + 2] - x,
            az = list[n + 3] - z,
            bx = list[n + 4] - x,
            bz = list[n + 5] - z
          // Front faces only. A half-space margin also drops grazing
          // side walls that could produce an inverted upper or lower edge.
          if (ax * bz - bx * az <= 0.1) continue
          const r0 = R - list[n + 6],
            r1 = R - list[n + 7]
          const sa = sin(ax / R),
            ca = cos(ax / R),
            sb = sin(bx / R),
            cb = cos(bx / R)
          const al = sa * r0,
            ah = sa * r1,
            bl = sb * r0,
            bh = sb * r1
          const y = R - eye.y
          const l0 = y - r0 * ca,
            l1 = y - r0 * cb,
            h0 = y - r1 * ca,
            h1 = y - r1 * cb
          if (az < -1.87 && bz < -1.87) cover(0, al, -az, bl, -bz, ah, -az, bh, -bz, l0, l1, h0, h1)
          else if (az > 1.87 && bz > 1.87)
            cover(2 * size, -al, az, -bl, bz, -ah, az, -bh, bz, l0, l1, h0, h1)
          if (al > 1.87 && bl > 1.87) cover(size, az, al, bz, bl, az, ah, bz, bh, l0, l1, h0, h1)
          else if (al < -1.87 && bl < -1.87)
            cover(3 * size, -az, -al, -bz, -bl, -az, -ah, -bz, -bh, l0, l1, h0, h1)
        }
      }
    return available
  }

  // A bent, eye-relative axis-aligned box. Project the near *and* far
  // sides of the whole box, including groups that cross a strip edge.
  // Any uncertainty, missing column, visible sky or pavement keeps it.
  function hidden(x, y, z, ex, ey, ez) {
    let face, a, b, r, d
    if (abs(z) >= abs(x)) {
      face = z < 0 ? 0 : 2 * size
      a = z < 0 ? x : -x
      b = abs(z)
      r = ex
      d = ez
    } else {
      face = x > 0 ? size : 3 * size
      a = x > 0 ? z : -z
      b = abs(x)
      r = ez
      d = ex
    }
    const back = b + d,
      front = b - d
    if (front <= 2) return false
    const x0 = (a - r) / (a < r ? front : back),
      x1 = (a + r) / (a > -r ? front : back)
    if (x0 <= -1.5 || x1 >= 1.5) return false
    const left = face + floor(x0 * step + centre),
      right = face + floor(x1 * step + centre)
    const y0 = (y - ey) / (y < ey ? front : back),
      y1 = (y + ey) / (y > -ey ? front : back)
    for (let j = left; j <= right; j++) if (front <= end[j] || y0 <= low[j] || y1 >= top[j]) return false
    return true
  }

  function covered(sphere, margin = 0.063) {
    const c = sphere.center,
      r = sphere.radius + margin
    return hidden(c.x, c.y, c.z, r, r, r)
  }
  return { rebuild, hidden, covered }
}

let visibility, waterfront
export function harbourScreen(screen) {
  waterfront = screen
}
export function prepareStreets(stock) {
  visibility = streetsideScreen(stock)
}
export function cityScreen(U) {
  if (!U.cityOcclusion?.value || U.casting.value || U.mirroring.value || U.openShop?.value.w > 0)
    return null
  if (visibility?.rebuild(U.eye.value)) return visibility
  return U.portClip?.value && waterfront?.rebuild(U.eye.value) ? waterfront : null
}
