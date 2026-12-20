// A perspective ray per screen pixel. Project to the dominant cube face
// in the local east-up-north frame. The gutter contains the real scene,
// so filtering an edge never reads an unrelated pixel or the background.
function decodeCube(images, plates) {
  const tmp = document.createElement('canvas')
  const ctx = tmp.getContext('2d', { willReadFrequently: true, alpha: false })
  const small =
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 600)
  const full = plates?.n || Math.min(images[0].naturalWidth, small ? 1024 : 2048)
  const sizes = full > 600 ? [full, Math.round(full / 2)] : [full]
  const levels = plates
    ? [plates]
    : sizes.map((n) => {
        tmp.width = tmp.height = n
        ctx.imageSmoothingQuality = 'high'
        const faces = images.map((img) => {
          ctx.drawImage(img, 0, 0, n, n)
          return new Uint32Array(ctx.getImageData(0, 0, n, n).data.buffer)
        })
        return { faces, n }
      })
  tmp.width = tmp.height = 1
  const layer = document.createElement('canvas')
  layer.id = 'box'
  const paint = layer.getContext('2d', { alpha: false })
  let target, pixels
  // Premultiplied colours are opaque. Interpolate channels 0 and 2
  // together using two independent 16-bit lanes, then do 1 and 3.
  function mix(a, b, t) {
    const s = 256 - t,
      mask = 0xff00ff
    const lo = (((a & mask) * s + (b & mask) * t + 0x800080) >>> 8) & mask
    const hi = ((((a >>> 8) & mask) * s + ((b >>> 8) & mask) * t + 0x800080) >>> 8) & mask
    return lo | (hi << 8)
  }
  function sample(img, n, u, v) {
    const i = u | 0,
      j = v | 0,
      a = i + j * n
    const dx = ((u - i) * 256) | 0,
      dy = ((v - j) * 256) | 0
    return mix(mix(img[a], img[a + 1], dx), mix(img[a + n], img[a + n + 1], dx), dy)
  }
  // Adjacent faces overlap by a little over a degree. Blend samples of
  // the same ray to smooth differences in post-processing. At a corner
  // the third face participates with the same weight as the first two.
  function soften(colour, side, faces, n, centre, lens, east, up, north, projection, low) {
    const primary = side >= 4 ? 1 : side & 1 ? 0 : 2
    let total = 1
    for (let a = 0; a < 3; a++) {
      if (a === primary) continue
      const value = a === 0 ? east : a === 1 ? up : north
      const magnitude = Math.abs(value)
      const ratio = magnitude * projection
      if (ratio <= low) continue
      const t = Math.min(1, (ratio - low) / (1 - low))
      const weight = t * t * (3 - 2 * t)
      const face = a === 0 ? (value > 0 ? 1 : 3) : a === 1 ? (value > 0 ? 4 : 5) : value > 0 ? 0 : 2
      const u = a === 0 ? (east > 0 ? -north : north) : a === 1 ? east : north > 0 ? east : -east
      const v = a === 1 ? (up > 0 ? north : -north) : -up
      const depth = lens / magnitude
      const value2 = sample(faces[face], n, centre + u * depth, centre + v * depth)
      total += weight
      colour = mix(colour, value2, Math.round((256 * weight) / total))
    }
    return colour
  }
  let budget = 460000
  function project(cssWidth, cssHeight, focal, yaw, pitch, margin, moving, photo = false) {
    const start = performance.now()
    const ratio = Math.min(
      photo ? 3264 / Math.max(cssWidth, cssHeight) : window.devicePixelRatio || 1,
      Math.sqrt((moving ? budget : 5308416) / (cssWidth * cssHeight)),
      3840 / Math.max(cssHeight, cssWidth),
    )
    const w = Math.max(1, Math.round(cssWidth * ratio)),
      h = Math.max(1, Math.round(cssHeight * ratio))
    let frame, buffer
    if (photo) {
      frame = paint.createImageData(w, h)
      buffer = new Uint32Array(frame.data.buffer)
    } else if (!target || w !== layer.width || h !== layer.height) {
      layer.width = w
      layer.height = h
      target = paint.createImageData(w, h)
      pixels = new Uint32Array(target.data.buffer)
    }
    if (!photo) {
      frame = target
      buffer = pixels
    }
    const f = (focal * w) / cssWidth
    const { faces, n } = levels.length > 1 && f < full * 0.241 ? levels[1] : levels[0]
    const sy = Math.sin(yaw),
      cy = Math.cos(yaw),
      sp = Math.sin(pitch),
      cp = Math.cos(pitch)
    const centre = 0.5 * n - 0.5,
      lens = (0.5 * n) / margin
    const low = 1 / Math.max(1, margin - 2.5 / n)
    const cut = low * lens
    const left = (0.5 - 0.5 * w) / f,
      de = cy / f,
      dn = -sy / f
    let base = 0
    for (let j = 0; j < h; j++) {
      const top = (h * 0.5 - 0.5 - j) / f
      const depth = cp - sp * top,
        up = sp + cp * top,
        ay = Math.abs(up)
      let east = depth * sy + left * cy
      let north = depth * cy - left * sy
      for (let i = 0; i < w; i++) {
        const ax = Math.abs(east),
          az = Math.abs(north)
        let side, x, y, k
        if (ay > ax && ay > az) {
          const upper = up > 0
          side = upper ? 4 : 5
          x = east
          y = upper ? north : -north
          k = lens / ay
        } else if (ax > az) {
          side = east > 0 ? 1 : 3
          x = east > 0 ? -north : north
          y = -up
          k = lens / ax
        } else {
          side = north > 0 ? 0 : 2
          x = north > 0 ? east : -east
          y = -up
          k = lens / az
        }
        const colour = sample(faces[side], n, centre + x * k, centre + y * k)
        buffer[base++] =
          Math.max(Math.abs(x), Math.abs(y)) * k > cut
            ? soften(colour, side, faces, n, centre, lens, east, up, north, k / lens, low)
            : colour
        east += de
        north += dn
      }
    }
    if (photo) {
      const picture = document.createElement('canvas')
      picture.width = w
      picture.height = h
      picture.getContext('2d', { alpha: false }).putImageData(frame, 0, 0)
      return picture
    }
    paint.putImageData(target, 0, 0)
    layer.dataset.sharp = moving ? 'no' : 'yes'
    if (moving) {
      const time = Math.max(1, performance.now() - start)
      if (time > 37) budget = Math.max(130000, budget * 0.76)
      else if (time < 15) budget = Math.min(900000, budget * 1.061)
    }
  }
  // The same filter is used for flat JPEGs. Read the top level only.
  function raster(margin) {
    const { n, faces } = levels[0],
      centre = 0.5 * n - 0.5,
      lens = (0.5 * n) / margin
    const low = 1 / Math.max(1, margin - 2.5 / n),
      cut = low * lens
    return (east, up, north) => {
      const ax = Math.abs(east),
        ay = Math.abs(up),
        az = Math.abs(north)
      let side, x, y, k
      if (ay > ax && ay > az) {
        side = up > 0 ? 4 : 5
        x = east
        y = up > 0 ? north : -north
        k = lens / ay
      } else if (ax > az) {
        side = east > 0 ? 1 : 3
        x = east > 0 ? -north : north
        y = -up
        k = lens / ax
      } else {
        side = north > 0 ? 0 : 2
        x = north > 0 ? east : -east
        y = -up
        k = lens / az
      }
      const colour = sample(faces[side], n, centre + x * k, centre + y * k)
      return Math.max(Math.abs(x), Math.abs(y)) * k > cut
        ? soften(colour, side, faces, n, centre, lens, east, up, north, k / lens, low)
        : colour
    }
  }
  return { layer, project, raster }
}
export { decodeCube }
