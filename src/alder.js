import { alderOffset, paper } from './surveyPaper.js'
// The main loop, creek-side spur and ridge shortcut share a single set
// of chainages for the ground, signs, atlas and distance calculations.
export const alder = { x: -17646.041126302178, z: -39062.5, name: 'Alder Trail' }
export const alderDoor = { x: alder.x + 137, z: alder.z + 8.42, yaw: Math.PI - 0.223, pitch: -0.026 }
const start = [150, 103],
  ridge = [453, 218],
  beach = [452, 547],
  west = [189, 437]
const entries = [
  {
    name: 'Entrance',
    width: 1.92,
    colour: '#efc064',
    points: [[137, 4.44], [137, 17.4], [137, 25], [141, 37], [156, 56], [160, 74], start],
  },
  {
    name: 'Lake circuit',
    width: 1.37,
    colour: '#e9aa37',
    loop: true,
    points: [
      start,
      [171, 103],
      [205, 120],
      [239, 113],
      [273, 87],
      [288, 61],
      [316, 53],
      [361, 63],
      [415, 47],
      [450, 57],
      [483, 99],
      [477, 143],
      [447, 175],
      ridge,
      [476, 225],
      [512, 203],
      [531, 181],
      [559, 173],
      [604, 182],
      [630, 209],
      [617, 253],
      [590, 284],
      [584, 308],
      [597, 351],
      [592, 388],
      [572, 407],
      [533, 412],
      [499, 425],
      [486, 449],
      [490, 481],
      [476, 519],
      beach,
      [423, 557],
      [379, 551],
      [355, 560],
      [334, 595],
      [302, 613],
      [258, 607],
      [231, 581],
      [193, 583],
      [158, 572],
      [139, 553],
      [135, 524],
      [168, 487],
      west,
      [177, 399],
      [150, 376],
      [122, 361],
      [118, 337],
      [139, 310],
      [173, 297],
      [190, 274],
      [188, 247],
      [201, 215],
      [195, 190],
      [157, 169],
      [141, 142],
    ],
  },
  {
    name: 'Ridge path',
    width: 1.04,
    colour: '#73cec0',
    points: [
      west,
      [212, 410],
      [267, 388],
      [293, 360],
      [285, 326],
      [263, 298],
      [267, 270],
      [322, 251],
      [360, 264],
      [399, 253],
      [427, 227],
      ridge,
    ],
  },
  {
    name: 'Lookout',
    width: 1.23,
    colour: '#f6e3b1',
    points: [beach, [463, 560], [467, 571], [470.4, 580.59]],
  },
]
export const meadows = [
  [212, 150, 39, 25],
  [305, 197, 64, 27],
  [532, 129, 58, 27],
  [550, 347, 53, 37],
  [337, 391, 61, 47],
  [216, 451, 25, 54],
  [409, 501, 35, 32],
  [228, 536, 37, 31],
].map(([a, b, w, h], i) => ({ x: a + alder.x, z: b + alder.z, w, h, i }))
const { abs, sqrt, hypot, max, min, floor } = Math
const clamp = (x) => max(0, min(1, x))
const buckets = new Map(),
  mapping = (x, z) => floor((x - alder.x) / 32) + 64 * floor((z - alder.z) / 32)
const width = 1024,
  height = 768
const offsetX = alder.x + 56,
  offsetZ = alder.z - 24
function curve(entry, index) {
  const { points, loop } = entry,
    n = points.length
  const vertices = [],
    posts = [],
    parts = []
  const cell = (i) => points[loop ? (i + n) % n : min(n - 1, max(i, 0))]
  let length = 0
  const add = (x, z) => {
    x += alder.x
    z += alder.z
    if (vertices.length) {
      const p = vertices.at(-1),
        dx = x - p.x,
        dz = z - p.z,
        l = hypot(dx, dz)
      if (l < 1e-5) return
      const part = { x: p.x, z: p.z, u: dx / l, v: dz / l, l, along: length, index, width: entry.width }
      parts.push(part)
      const origin = mapping(p.x, p.z)
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const hash = origin + i + 64 * j
          const refs = buckets.get(hash)
          if (refs) refs.push(part)
          else buckets.set(hash, [part])
        }
      length += l
    }
    vertices.push({ x, z, along: length })
  }
  for (let j = 0; j < n; j++) {
    const [a, b, c, d] = [j - 1, j, j + 1, j + 2].map(cell)
    add(...b)
    posts.push(length)
    if (j === n - 1 && !loop) break
    const count = Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / 2.85)
    for (let k = 1; k < count; k++) {
      const t = k / count
      const f = (i) =>
        b[i] +
        0.5 *
          t *
          (c[i] -
            a[i] +
            t * (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i] + t * (3 * (b[i] - c[i]) + d[i] - a[i])))
      add(f(0), f(1))
    }
  }
  if (loop) add(...points[0])
  const route = { ...entry, index, parts, vertices, length, posts }
  return route
}
export const paths = entries.map(curve)
export const networkLength = paths.reduce((n, q) => n + q.length, 0)
export const onAlder = (x, z) => x > offsetX && x < offsetX + 768 && z > offsetZ && z < offsetZ + 768
export function alongTrail(id, distance) {
  const route = paths[id],
    path = route.parts
  const d = route.loop
    ? ((distance % route.length) + route.length) % route.length
    : max(0, min(route.length, distance))
  let low = 0,
    high = path.length
  while (high > low + 1) {
    const j = (low + high) >> 1
    if (path[j].along <= d) low = j
    else high = j
  }
  const q = path[low]
  const travel = d - q.along
  return { ...q, along: d, x: q.x + travel * q.u, z: q.z + travel * q.v }
}
function offsetSquared(part, x, z) {
  const dx = x - part.x,
    dz = z - part.z
  const d = max(0, min(part.l, part.u * dx + part.v * dz))
  return (dx - d * part.u) ** 2 + (dz - d * part.v) ** 2
}
export function nearestPath(x, z) {
  if (!onAlder(x, z)) return null
  const refs = buckets.get(mapping(x, z))
  if (!refs) return null
  let d2 = 576,
    s = null
  for (let q of refs) {
    const a = offsetSquared(q, x, z)
    if (a < d2) {
      d2 = a
      s = q
    }
  }
  if (!s) return null
  const dx = x - s.x,
    dz = z - s.z
  const along = s.along + max(0, min(s.l, s.u * dx + s.v * dz))
  return { id: s.index, distance: sqrt(d2), edge: sqrt(d2) - s.width, along, side: s.u * dz - s.v * dx }
}
export function wildlifeGlade(x, z, pad = 0) {
  if (!onAlder(x, z)) return false
  for (let q of meadows) {
    const a = abs(x - q.x),
      b = abs(z - q.z)
    if (a <= q.w + pad && b <= q.h + pad && (a / (q.w + pad)) ** 2 + (b / (q.h + pad)) ** 2 < 1) return true
  }
  return false
}
export const restPads = [
  [131.97, 19.67, 1.826],
  [213.48, 123.65, -0.056],
  [499.49, 208.31, 2.753],
  [582.81, 317.26, -0.834],
  [409.6, 552.46, -3.13],
  [180.74, 470.9, 2.085],
  [295.87, 360.63, 0.935],
  [209.36, 415.58, 0.185],
]
export function trailClearance(x, z, pad) {
  if (!onAlder(x, z)) return false
  const a = x - alder.x,
    b = z - alder.z
  if (pad > 0.66 && a > 123 - pad && a < 151 + pad && b < 36 + pad && b > 5) return true
  if (a > 138.38 - pad && a < 142.9 + pad && b > 13.22 - pad && b < 17.08 + pad) return true
  if (pad > 0.66 && a > 453 - pad && a < 500 + pad && b > 537 - pad && b < 607 + pad) return true
  if (pad >= 2.5 && wildlifeGlade(x, z)) return true
  for (const [i, j] of restPads) if ((a - i) * (a - i) + (b - j) * (b - j) < (pad + 1.232) ** 2) return true
  const refs = buckets.get(mapping(x, z))
  if (refs)
    for (let p of refs)
      if (
        offsetSquared(p, x, z) <
        (p.width +
          pad +
          (pad >= 0.2 ? 0.18 : -0.077) +
          (p.index === 0 ? 1.34 * clamp((36 - b) / 18) : 0)) **
          2
      )
        return true
  return false
}
// Pack the metre-scale trail field beside the existing quarter-metre farm
// survey. Sharing an atlas leaves room for the shadow and reflection maps.
export function pathAtlas(farm) {
  const bytes = new Uint8Array(4 * width * height)
  for (let j = 0; j < 320; j++) bytes.set(farm.subarray(j * 1024, j * 1024 + 1024), j * 4 * width)
  for (let j = 0; j < height; j++) for (let i = 256; i < width; i++) bytes[(i + j * width) * 4] = 255
  for (let route of paths)
    for (let q of route.parts) {
      const ix = floor(q.x - offsetX),
        iz = floor(q.z - offsetZ)
      for (let j = iz - 12; j <= iz + 12; j++)
        for (let i = ix - 12; i <= ix + 12; i++) {
          const x = i + 0.5 + offsetX,
            z = j + 0.5 + offsetZ
          const d = sqrt(offsetSquared(q, x, z))
          const entry = route.index === 0 ? 1.43 * clamp((alder.z + 36 - z) / 18) : 0
          const dist = Math.round(clamp((d - q.width - entry + 4) * 0.1) * 255)
          const n = 4 * (i + 256 + j * width)
          if (dist >= bytes[n]) continue
          bytes[n] = dist
          bytes[n + 1] = route.index * 85
        }
    }
  for (let q of meadows) {
    const a = q.x - offsetX,
      b = q.z - offsetZ
    for (let j = floor(b - q.h - 6); j <= b + q.h + 6; j++)
      for (let i = floor(a - q.w - 6); i <= a + q.w + 6; i++) {
        const u = (i + 0.5 - a) / q.w,
          v = (j + 0.5 - b) / q.h
        const f = clamp((1.12 - sqrt(u * u + v * v)) * 2.94)
        const k = 4 * (i + 256 + j * width) + 2
        bytes[k] = max(bytes[k], Math.round(f * f * (3 - 2 * f) * 255))
      }
  }
  return { bytes, width, height }
}
export const trailSurface = `
vec2 trailCoord(vec2 p){return p-vec2(${offsetX.toFixed(6)},${offsetZ.toFixed(2)});}
vec3 alderWay(vec3 c,vec2 p,float h,float d,float grit){
  vec2 q=trailCoord(p);
  if(h<.0||d>1403.||min(q.x,q.y)<.501||max(q.x,q.y)>767.)return c;
  vec3 map=texture2D(track,(q+${alderOffset})/${paper}).rgb;
  if(map.r>.797&&map.b<.002)return c;
  float n=noise(p*.673);
  float a=noise(p*2.96);
  float fine=noise(p*14.93);
  float fade=1.-smoothstep(55.,196.,d);
  float along=map.r*10.-4.;
  float edge=along+.437*(n-.5)+.381*(a-.5)+.283*(fine-.5);
  float field=.563*map.b*(1.-smoothstep(570.,1365.,d));
  c=mix(c,c*vec3(1.21,1.13,.914)+vec3(.046,.047,.013)*n,field);
  float feet=.235+.453*grit+fade*(.14*(fine-.5)+.171*(a-.5)+.13*(n-.5));
  float dust=1.-smoothstep(-.74,.297,edge);
  float lichen=(1.-smoothstep(.04,1.556,edge))*(.38+.426*a);
  vec3 gravel=groundTex(gravel_road,p,3.87).rgb;
  vec3 sand=vec3(.518,.443,.361)*(.744+feet);
  sand*=mix(vec3(1.),gravel*vec3(2.04,2.794,3.696),.612*fade);
  sand*=1.-.174*smoothstep(-.729,.318,edge);
  sand*=1.-.244*smoothstep(.596,.83,storm)*mix(.34,1.,n);
  vec3 needles=vec3(.261,.211,.114)*(1.063+grit);
  float pebbles=smoothstep(.851,.968,fine+.127*(a-.5));
  sand+=vec3(.076,.081,.086)*pebbles*fade;
  c=mix(c,needles,lichen*(1.-.631*dust));
  return mix(c,sand,(1.-smoothstep(-.423,.172,edge))*(.699+.238*dust)*(1.-smoothstep(693.,1399.,d)));
}
`

// Bearings increase clockwise from the north side of the chart. The
// observation platform follows the tangent of the beach approach.
export const overlook = {
  x: alder.x + 470.4,
  z: alder.z + 580.59,
  y: 1.742,
  angle: 0.4376,
  run: 26.88,
  end: 34.08,
  half: 4.18,
  width: 1.465,
}
const cosine = Math.cos(overlook.angle),
  sine = Math.sin(overlook.angle)
export const onPier = (east, south) => ({
  x: overlook.x + east * cosine + south * sine,
  z: overlook.z + south * cosine - east * sine,
})
export function onOverlook(x, z, pad = 0) {
  const u = x - overlook.x,
    v = z - overlook.z
  if (abs(u) > 24 + pad || abs(v) > 38 + pad) return false
  const east = abs(u * cosine - v * sine),
    south = v * cosine + u * sine
  return (
    south >= -pad &&
    south <= overlook.end + pad &&
    east <= (south >= overlook.run - pad ? overlook.half : overlook.width) + pad
  )
}
export const trailhead = { ...alderDoor, name: alder.name, kind: 'Woodland · 2.7 km', hike: true }
const loop = paths[1]
export const corners = [0, 13, 31, 44].map((j) => alongTrail(1, loop.posts[j]))
export const labels = ['North fork', 'East ridge', 'Beach fork', 'West ridge']
export const woodSites = [
  { name: 'Heron lookout', ...onPier(0, 29.52), yaw: Math.PI - overlook.angle, pitch: -0.022 },
  ...corners.map((q, j) => ({
    name: labels[j],
    x: q.x,
    z: q.z,
    yaw: Math.atan2(q.u, -q.v),
    pitch: -0.017,
  })),
].map((q) => ({ ...q, hike: true }))
export function trailLocation(x, z) {
  if (!onAlder(x, z)) return null
  if (onOverlook(x, z, 1.6)) return 'Heron lookout'
  const q = nearestPath(x, z)
  if (!q) return wildlifeGlade(x, z) ? 'Alder Wood' : null
  if (q.id === 0 && q.along < 27) return alder.name
  return q.distance > 4.53 ? 'Alder Wood' : paths[q.id].name
}
export const trailInfo = paths[1].length / 1000
export const circuitHint =
  'Gold marks the ' +
  trailInfo.toFixed(2) +
  ' km lake circuit. The teal path cuts across the ridge. Follow cream signs to the water.'
