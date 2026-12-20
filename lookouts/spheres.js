// Offline globe renderer. Trace four evenly spaced directions per pixel
// into the same game cubemap used by the drag-to-look panorama viewer.
// Positive longitude rotates clockwise from local north to local east.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { locations, margin } from './locations.js'

const [destination = 'qa/spheres', size = '8192', ...filter] = process.argv.slice(2)
const width = Number(size),
  height = width / 2
assert(Number.isInteger(width) && width % 32 === 0 && width >= 1024 && width <= 8192)
const pi = Math.PI,
  radians = pi / 180
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
function codec(args, input) {
  const p = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-threads', '1', ...args], {
    input,
    maxBuffer: 128 * 1024 * 1024,
  })
  if (p.error) throw p.error
  assert.equal(p.status, 0, p.stderr.toString())
  return p.stdout
}
function decode(filename, w, h) {
  const rgb = codec([
    '-i',
    filename,
    '-frames:v',
    '1',
    '-threads',
    '1',
    '-pix_fmt',
    'rgb24',
    '-f',
    'rawvideo',
    'pipe:1',
  ])
  assert.equal(rgb.length, w * h * 3)
  return rgb
}
function load(config) {
  const prefix = path.join(import.meta.dirname, '../qa/plates360', config.slug)
  const info = JSON.parse(fs.readFileSync(prefix + '.json'))
  assert.equal(JSON.stringify(config), info.configuration)
  assert.equal(info.margin, margin)
  let eye
  const images = Array.from({ length: 6 }, (_, i) => {
    const m = info.images.find((v) => v.label === String(i))
    const name = prefix + '-' + i + '.webp'
    assert.equal(sha(fs.readFileSync(name)), m.sha256)
    assert.equal(m.width, m.height)
    assert.equal(m.width, info.width)
    assert(!m.roll && !m.gl && !m.lost)
    eye ??= m.eye
    assert.deepEqual(m.eye, eye)
    assert(Math.abs(Math.tan(m.fov * radians * 0.5) - margin) < 1e-9)
    return { data: decode(name, m.width, m.height), ...m }
  })
  return { images, info }
}

function render(images, yaw) {
  const n = images[0].width,
    lens = (0.5 * n) / margin,
    centre = 0.5 * n - 0.5
  const threshold = 1 / (margin - 2.5 / n)
  const rgb = Buffer.alloc(width * height * 3)
  const floor = new Float64Array(width * 3)
  const sx = new Float64Array(width * 2),
    cz = new Float64Array(width * 2)
  for (let i = 0; i < 2 * width; i++) {
    const a = yaw + pi * ((i + 0.5) / width - 1)
    sx[i] = Math.sin(a)
    cz[i] = Math.cos(a)
  }
  let r, g, b, sum
  function add(face, u, v, depth, dominant) {
    const s = depth / dominant
    if (s <= threshold) return
    const fade = Math.min(1, (s - threshold) / (1 - threshold))
    const weight = fade * fade * (3 - 2 * fade)
    const k = lens / depth
    const x = centre + u * k,
      y = centre + v * k
    const i = x | 0,
      j = y | 0
    if (i < 0 || j < 0 || i + 1 >= n || j + 1 >= n) throw Error('Ray outside projection')
    const tx = x - i,
      ty = y - j
    const a = (1 - tx) * (1 - ty) * weight,
      c = tx * (1 - ty) * weight,
      d = (1 - tx) * ty * weight,
      e = tx * ty * weight
    const p = 3 * (i + n * j),
      q = p + n * 3
    const buf = images[face].data
    r += a * buf[p] + c * buf[p + 3] + d * buf[q] + e * buf[q + 3]
    g += a * buf[p + 1] + c * buf[p + 4] + d * buf[q + 1] + e * buf[q + 4]
    b += a * buf[p + 2] + c * buf[p + 5] + d * buf[q + 2] + e * buf[q + 5]
    sum += weight
  }
  for (let row = 0; row < height; row++) {
    floor.fill(0)
    for (let k = 0; k < 2; k++) {
      const lat = pi * (0.5 - (row * 2 + k + 0.5) / (2 * height))
      const y = Math.sin(lat),
        m = Math.cos(lat),
        ay = Math.abs(y)
      for (let i = 0; i < 2 * width; i++) {
        const x = sx[i] * m,
          z = cz[i] * m
        const ax = Math.abs(x),
          az = Math.abs(z)
        const max = Math.max(ay, az, ax),
          cut = max * threshold
        r = g = b = sum = 0
        if (az >= cut) add(z > 0 ? 0 : 2, z > 0 ? x : -x, -y, az, max)
        if (ax >= cut) add(x > 0 ? 1 : 3, x > 0 ? -z : z, -y, ax, max)
        if (ay >= cut) add(y > 0 ? 4 : 5, x, y > 0 ? z : -z, ay, max)
        const p = (i >> 1) * 3,
          inv = 0.25 / sum
        floor[p] += r * inv
        floor[p + 1] += g * inv
        floor[p + 2] += b * inv
      }
    }
    const base = row * 3 * width
    for (let i = 0; i < floor.length; i++) rgb[base + i] = Math.round(floor[i])
  }
  return rgb
}

function save(name, config, info, rgb) {
  const jpeg = codec(
    [
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      '-video_size',
      width + 'x' + height,
      '-i',
      'pipe:0',
      '-frames:v',
      '1',
      '-c:v',
      'mjpeg',
      '-threads',
      '1',
      '-pix_fmt',
      'yuvj444p',
      '-q:v',
      '2',
      '-huffman',
      'optimal',
      '-f',
      'image2pipe',
      'pipe:1',
    ],
    rgb,
  )
  assert.equal(jpeg.readUInt16BE(0), 0xffd8)
  const heading = (((info.yaw / radians) % 360) + 360) % 360
  const tags = {
    UsePanoramaViewer: 'True',
    ProjectionType: 'equirectangular',
    CaptureSoftware: 'Meridian',
    StitchingSoftware: 'Meridian',
    PoseHeadingDegrees: heading.toFixed(6),
    PosePitchDegrees: 0,
    PoseRollDegrees: 0,
    InitialViewHeadingDegrees: heading.toFixed(6),
    InitialViewPitchDegrees: (info.pitch / radians).toFixed(6),
    InitialViewRollDegrees: 0,
    InitialHorizontalFOVDegrees: config.angle,
    FullPanoWidthPixels: width,
    FullPanoHeightPixels: height,
    CroppedAreaImageWidthPixels: width,
    CroppedAreaImageHeightPixels: height,
    CroppedAreaLeftPixels: 0,
    CroppedAreaTopPixels: 0,
    SourcePhotosCount: 6,
  }
  const fields = Object.entries(tags)
    .map(([k, v]) => ' GPano:' + k + '="' + v + '"')
    .join('\n')
  const markup = [
    '<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>',
    '<x:xmpmeta xmlns:x="adobe:ns:meta/">',
    '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
    '<rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/"',
    fields + '/>',
    '</rdf:RDF>',
    '</x:xmpmeta>',
    '<?xpacket end="w"?>',
  ].join('\n')
  const xmp = Buffer.from('http://ns.adobe.com/xap/1.0/\0' + markup)
  const prefix = Buffer.alloc(4)
  prefix.writeUInt16BE(0xffe1, 0)
  prefix.writeUInt16BE(xmp.length + 2, 2)
  const pos = jpeg.readUInt16BE(2) === 0xffe0 ? 4 + jpeg.readUInt16BE(4) : 2
  const image = Buffer.concat([jpeg.subarray(0, pos), prefix, xmp, jpeg.subarray(pos)])
  fs.writeFileSync(name, image)
  return { file: path.basename(name), bytes: image.length, sha256: sha(image) }
}

// Independent check. Reproject each original camera's horizontal and
// vertical bases into the finished JPEG. The samples are inside the part
// of each face that looks in a unique direction, outside the shared margin.
function measure(name, images, info) {
  const image = decode(name, width, height)
  function sample(bytes, w, h, u, v, k) {
    const x = Math.floor(u),
      y = Math.max(0, Math.min(h - 2, Math.floor(v)))
    const p = 3 * (((x + w) % w) + y * w) + k,
      q = 3 * (((x + 1 + w) % w) + y * w) + k
    const t = u - x,
      s = Math.max(0, Math.min(1, v - y)),
      jump = 3 * w
    return (
      (1 - s) * ((1 - t) * bytes[p] + t * bytes[q]) + s * ((1 - t) * bytes[p + jump] + t * bytes[q + jump])
    )
  }
  const faces = images.map((cam) => {
    const dir = [cam.forward[0], cam.forward[1], -cam.forward[2]]
    const right = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)]
    const up = [
      -Math.sin(cam.pitch) * Math.sin(cam.yaw),
      Math.cos(cam.pitch),
      -Math.sin(cam.pitch) * Math.cos(cam.yaw),
    ]
    const d = cam.width * 0.5,
      k = d / Math.tan(cam.fov * radians * 0.5)
    const errors = []
    const steps = 61
    for (let i = 0; i < steps; i++)
      for (let j = 0; j < steps; j++) {
        const x = (i - 30) * 0.032,
          y = (j - 30) * 0.032
        const [e, a, n] = dir.map((v, idx) => v + x * right[idx] + y * up[idx])
        const u = (0.5 + (Math.atan2(e, n) - info.yaw) / (2 * pi)) * width - 0.5
        const v = (0.5 - Math.atan2(a, Math.hypot(e, n)) / pi) * height - 0.5
        let err = 0
        for (let m = 0; m < 3; m++) {
          const ref = sample(cam.data, cam.width, cam.height, d - 0.5 + x * k, d - 0.5 - y * k, m)
          const val = sample(image, width, height, u, v, m)
          err += Math.abs(val - ref) / 3
        }
        errors.push(err)
      }
    errors.sort((a, b) => a - b)
    const mean = errors.reduce((s, x) => s + x, 0) / errors.length
    const p95 = errors[Math.floor(0.95 * errors.length)]
    if (width >= 6144) assert(mean < 7 && p95 < 25, [name, cam.label, mean, p95].join(' '))
    return { face: cam.label, points: errors.length, mean: +mean.toFixed(3), p95: +p95.toFixed(3) }
  })
  const across = (a, b) => {
    let delta = 0
    for (let j = 0; j < height; j++)
      for (let k = 0; k < 3; k++)
        delta += Math.abs(image[3 * (width * j + a) + k] - image[3 * (width * j + b) + k])
    return +(delta / (height * 3)).toFixed(3)
  }
  const wrap = across(0, width - 1),
    neighbours = (across(1, 0) + across(width - 1, width - 2)) * 0.5
  if (width >= 6144) assert(wrap < neighbours * 2.5 + 3, [name, wrap, neighbours].join(' '))
  return { faces, wrap, neighbours: +neighbours.toFixed(3) }
}

fs.mkdirSync(destination, { recursive: true })
const results = []
for (const [i, location] of locations.entries()) {
  if (filter.length && !filter.includes(location.slug)) continue
  const then = Date.now()
  const { images, info } = load(location)
  const file = path.join(
    destination,
    String(i + 1).padStart(2, '0') + '-' + location.name.replaceAll(' ', '-') + '.jpg',
  )
  const pixels = render(images, info.yaw)
  const entry = save(file, location, info, pixels)
  const check = measure(file, images, info)
  results.push({ ...entry, game: info.html, width, height, check })
  fs.writeFileSync(path.join(destination, 'results.json'), JSON.stringify(results, null, 2) + '\n')
  console.log(
    entry.file,
    entry.bytes,
    check.faces.map((f) => f.mean),
    check.wrap,
    check.neighbours,
    (Date.now() - then) / 1000 + 's',
  )
}
if (!filter.length) assert.equal(results.length, locations.length)
