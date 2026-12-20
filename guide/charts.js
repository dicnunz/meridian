// Print the simulation surveys directly. All four maps preserve one
// scale in both horizontal axes. Z increases towards the south.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { links, islands, outlines } from '../src/cays/book.js'
import { lines } from '../src/cays/piers.js'
import { step } from '../src/borough/axis.js'
import { atRail, circuit, platforms } from '../src/borough/line.js'
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)))
export const atlas = read('atlas.json'),
  bell = read('bell.json')
const digits = (i) => String(i).padStart(2, '0')
const n = (x) => Math.round(x * 100) / 100
const ink = '#102f36',
  cream = '#fff8e5',
  gold = '#ffd374',
  blue = '#125779',
  red = '#a33e25'
const svg = (w, h, title, body) =>
  `<svg role="img" aria-label="${title}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" class="diagram"><title>${title}</title>${body}</svg>`
const points = (xy) => xy.map((q) => q.map(n).join(',')).join(' ')
const line = (xy, stroke, width, dash = '') =>
  `<polyline points="${points(xy)}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash || 'none'}" fill="none"/>`
const rect = (x, y, w, h, r, fill) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}"/>`
const dot = (x, y, r, fill, stroke = 'none', sw = 1.5) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const text = (x, y, label, size = 15, fill = ink, anchor = 'middle', white = '', weight = 600) =>
  `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" font-size="${size}" font-family="Arial,sans-serif" font-weight="${weight}" fill="${fill}" ${white ? 'paint-order="stroke" stroke="' + white + '" stroke-width="4" stroke-linejoin="round"' : ''}>${label}</text>`
const polygon = (p, fill) => `<polygon points="${points(p)}" fill="${fill}"/>`
function marker(x, y, color = ink) {
  return (
    polygon(
      [
        [x, y - 9],
        [x - 7, y + 10],
        [x, y + 6],
        [x + 7, y + 10],
      ],
      color,
    ) + text(x, y - 15, 'N', 13, color)
  )
}
function scale(x, y, w, label, color = ink) {
  return (
    line(
      [
        [x, y - 5],
        [x, y],
        [x + w, y],
        [x + w, y - 5],
      ],
      color,
      2,
    ) + text(x + w / 2, y - 7, label, 13, color)
  )
}
const labels = [
  [[17], 185, 36],
  [[5, 32], 158, 98],
  [[8], 304, 64],
  [[11], 394, 20],
  [[1, 13, 21, 22, 30, 34], 303, 126],
  [[9], 484, 128],
  [[3], 416, 235],
  [[12], 342, 208],
  [[23], 559, 178],
  [[25], 135, 288],
  [[18, 27], 332, 313],
  [[10], 326, 391],
  [[4, 16], 61, 462],
  [[24], 310, 466],
  [[6], 642, 364],
  [[19, 28], 534, 479],
  [[2, 15, 29, 31], 127, 610],
  [[26], 276, 578],
  [[20], 370, 645],
  [[7], 504, 632],
  [[14], 300, 694],
  [[33], 584, 688],
  [[35], 180, 399],
  [[36], 527, 529],
  [[37], 122, 515],
  [[38], 469, 314],
  [[39], 249, 222],
  [[40], 215, 256],
  [[41], 230, 540],
]
export function surface() {
  const { C, L, places, rings, tram } = atlas
  const w = 680,
    k = w / C,
    h = L * k
  const project = ({ x, z }) => [w / 2 + x * k, h / 2 + z * k]
  assert.deepEqual(
    labels.flatMap((l) => l[0]).sort((a, b) => a - b),
    places.map((s) => s.id),
  )
  let path = rect(0, 0, w, h, 0, '#08252b2b')
  for (const z of rings) {
    const v = [
      [0, h * 0.5 + z * k],
      [w, h * 0.5 + z * k],
    ]
    path += line(v, ink, 2.7) + line(v, cream, 1.5, '4 6')
  }
  path += line(tram.map(project), ink, 4.6) + line(tram.map(project), gold, 2.4)
  const boxes = []
  let tags = ''
  for (const [group, x, y] of labels) {
    const [px, py] = project(places[group[0] - 1])
    const cols = group.length <= 3 ? group.length : group.length / 2
    const width = cols * 27 + 4,
      height = (group.length / cols) * 22 + 4
    const sx = x - width / 2,
      sy = y - height / 2
    assert(sx > 0 && sx + width < w && sy > 0 && sy + height < h)
    for (const box of boxes)
      assert(
        Math.abs(x - box.x) > (width + box.width) / 2 + 1 ||
          Math.abs(y - box.y) > (height + box.height) / 2 + 1,
        'overlap ' + group,
      )
    boxes.push({ x, y, width, height })
    path +=
      line(
        [
          [px, py],
          [x, y],
        ],
        ink,
        4.1,
      ) +
      line(
        [
          [px, py],
          [x, y],
        ],
        cream,
        1.7,
      ) +
      dot(px, py, 4.7, gold, ink, 2)
    const feature = group[0] >= 35
    tags += rect(sx, sy, width, height, 6, feature ? gold : ink)
    group.forEach((id, i) => {
      const d = places[id - 1]
      const [ax, ay] = project(d)
      assert(Math.hypot(ax - px, ay - py) < 7, id + ' label away from pin')
      const tx = sx + (i % cols) * 27 + 2,
        ty = sy + Math.floor(i / cols) * 22 + 2
      tags +=
        '<a class="play" href="Meridian.html?site=' +
        (id - 1) +
        '" aria-label="' +
        d.name +
        '"><title>' +
        d.name +
        '</title>' +
        rect(tx, ty, 27, 22, 2, 'transparent') +
        text(tx + 13.5, ty + 16, digits(id), 15, feature ? ink : cream) +
        '</a>'
    })
  }
  path += rect(12, 12, 52, 58, 10, ink) + marker(38, 47, cream)
  path += rect(12, h - 54, 106, 42, 8, ink) + scale(29, h - 22, 10000 * k, '10 km', cream)
  return (
    '<div class="surface" data-photo="relief">' +
    svg(
      w,
      h,
      'The 41 map stops on the unwrapped cylinder. The index follows on the next page.',
      path + tags,
    ) +
    '</div>'
  )
}
export function cityRail() {
  const w = 680,
    h = 351
  const xy = ([x, z]) => [w / 2 + 0.444 * (x + 578), h / 2 + 0.444 * z]
  const loop = Array.from({ length: 801 }, (_, i) => xy(atRail((circuit * i) / 800).p))
  const fill = '#deeadf'
  let body = rect(0, 0, w, h, 5, fill) + polygon(loop, '#f8f5e9')
  body += line(loop, ink, 12) + line(loop, '#bb532f', 7.2)
  body += scale(188, 177, 222, '500 m') + marker(39, 55)
  const callouts = [
    [-21, 5, 'end'],
    [-21, 6, 'end'],
    [0, -20],
    [0, -20],
    [22, 5, 'start'],
    [0, 31],
    [0, 31],
    [-21, 4, 'end'],
  ]
  platforms.forEach(({ name, p, v }, i) => {
    const [x, y] = xy(p),
      [dx, dy, align] = callouts[i]
    const [a, b] = step(p, v, -8.028, 2.459)
    assert(Math.hypot(a - bell.platforms[i][0], b - bell.platforms[i][1]) < 0.001)
    body +=
      dot(x, y, 10, cream, ink, 3) +
      text(x, y + 4, String(i + 1), 12) +
      text(x + dx, y + dy, name, 15, ink, align, '#f8f5e9')
  })
  body += text(323, 128, 'Lakeside Line', 24) + text(325, 204, '3.28 km circuit', 15, red)
  return svg(w, h, 'Lakeside Line. All eight platforms in order, starting at Bellwether Central.', body)
}
export function islandsMap() {
  const w = 413,
    h = 578,
    k = 0.358
  const proj = ([x, z]) => [w / 2 + x * k, h / 2 + (z + 12) * k]
  let land = rect(0, 0, w, h, 9, '#b5d5d2')
  for (const l of links) {
    const points = (
      l.along
        ? [
            [l.a, l.z],
            [l.b, l.z],
          ]
        : [
            [l.x, l.a],
            [l.x, l.b],
          ]
    ).map(proj)
    land += line(points, '#827a60', 3.8)
  }
  for (const o of islands) {
    const outline = outlines(o).map(([x, z]) => proj([o.x + x, o.z + z]))
    land += polygon(outline, '#756b51')
    land += polygon(
      outlines(o, 3).map(([x, z]) => proj([o.x + x, o.z + z])),
      '#f8f1db',
    )
    const corner = Math.min(o.d, o.w) - 8
    const xy = [
        [o.x - corner, o.z],
        [o.x + corner, o.z],
      ],
      yz = [
        [o.x, o.z - corner],
        [o.x, o.z + corner],
      ]
    for (const cross of [xy, yz]) land += line(cross.map(proj), '#ddd2b2', 2.7)
  }
  const names = [
    [
      [0, 31],
      [-5, -30],
      [0, 31],
      [0, -30],
    ],
    [
      [23, -18],
      [23, 18],
      [24, -2],
      [27, 3],
      [25, 3],
      [25, 3],
      [25, 3],
    ],
  ]
  let tags = ''
  for (const l of lines) {
    const color = l.id ? blue : red
    const pts = l.stops.map((q) => proj(l.id ? [l.axis, q.k] : [q.k, l.axis]))
    land += line(pts, cream, 7) + line(pts, color, 4.1, l.id ? '7 5' : '')
    for (const [i, p] of pts.entries()) {
      const [x, y] = p
      const name = l.stops[i].title
      tags += dot(x, y, 6.4, cream, color, 3.2)
      const [dx, dy] = names[l.id][i]
      if (name !== 'Citrine' || l.id)
        tags += text(x + dx, y + dy, name, 15, ink, l.id ? 'start' : 'middle', cream)
    }
  }
  land += scale(276, h - 16, 200 * k, '200 m') + marker(35, 69)
  return svg(
    w,
    h,
    'Working harbour plan. The red Island Line crosses from Watch to Drystack. The blue service runs from Long Wharf to Waxwork.',
    land + tags,
  )
}
export function woodland() {
  const { paths, woodSites, pier } = atlas
  const all = paths.flatMap((s) => s.track),
    xs = all.map(([x]) => x),
    zs = all.map(([, z]) => z)
  const xmin = Math.min(...xs),
    xmax = Math.max(...xs),
    zmin = Math.min(...zs),
    zmax = Math.max(...zs)
  const w = 350,
    h = 444,
    k = Math.min((w - 61) / (xmax - xmin), (h - 75) / (zmax - zmin))
  const proj = ([x, z]) => [
    w * 0.5 + k * (x - (xmin + xmax) * 0.5),
    h * 0.5 + k * (z - (zmin + zmax) * 0.5),
  ]
  let path = rect(0, 0, w, h, 5, '#174641')
  for (const [i, p] of paths.entries()) {
    const t = p.track.map(proj)
    if (i === 1) path += polygon(t, '#175358')
    path += line(t, ink, 7) + line(t, [cream, gold, '#6bdbca', cream][i], 4, i === 2 ? '6 6' : '')
  }
  path += line(
    pier.map((p) => proj([p.x, p.z])),
    cream,
    4.5,
  )
  const offsets = [
    [-5, 27, 'end'],
    [16, -8, 'start'],
    [-6, -15, 'end'],
    [-16, 1, 'end'],
    [19, 4, 'start'],
  ]
  for (const [i, p] of woodSites.entries()) {
    const [x, y] = proj([p.x, p.z])
    const [dx, dy, align] = offsets[i]
    path += dot(x, y, 4.9, cream, ink, 2) + text(x + dx, y + dy, p.name, 14, cream, align, ink)
  }
  const [u, v] = proj(paths[0].track[0])
  path += dot(u, v, 5.6, gold, ink) + text(u + 14, v + 3, 'Trailhead', 14, gold, 'start', ink)
  path += marker(w - 31, 51, cream) + scale(21, h - 21, 100 * k, '100 m', cream)
  return svg(
    w,
    h,
    'Alder Trail on foot. A gold circuit and a dashed blue-green ridge path join the entrance and lookout.',
    path,
  )
}
