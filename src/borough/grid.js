// Bellwether grew out from a compact exchange, between two regional
// through roads. The lattice below is only a naming convention. The
// rendered streets, lanes, blocks and curbs all use the surveyed lines.
import { bell } from '../bell/survey.js'
import { X, Z, shift } from '../land.js'
import { add, sub, delta, angle, ray, unit, mul, tau, arc, count, bezier } from './axis.js'
const { PI, abs, sin, cos, sign, ceil } = Math
const half = PI * 0.5
export const widths = {
  mews: { w: 3.449, walk: 2.46, lanes: [1.663], limit: 25 },
  street: { w: 5.422, walk: 3.308, lanes: [1.834], limit: 35, parking: true },
  terrace: { w: 6.306, walk: 4.678, lanes: [2.109], limit: 35, parking: true },
  avenue: { w: 8.442, walk: 4.912, lanes: [2.414, 5.786], limit: 50, belt: 0.616 },
  rail: { w: 12.717, walk: 4.691, lanes: [6.329, 9.859], limit: 45, belt: 4.426 },
  rotary: { w: 4.173, walk: 3.224, lanes: [-1.651, 1.651], limit: 25, single: true },
  main: { w: 4.814, walk: 2.307, lanes: [2.027], limit: 60, through: true },
}
const longNames = [
  'Seawall Drive',
  'Foundry Lane',
  'Linden Street',
  'West Highway',
  'Whitegate',
  'Helix Road',
  'Lime Avenue',
  'Lantern Lane',
  'Palmer Street',
  'Platform Road',
  'Exchange Parade',
  'Calder Street',
  'Orchard Hill',
  'Museum Avenue',
  'Claybank',
  'The Ridings',
  'East Highway',
]
const axialNames = [
  'North Link',
  'Rim View',
  'Upper Crescent',
  'Mint Street',
  'North Esplanade',
  'Swan Street',
  'North Gate',
  'Civic Walk',
  'Station Square',
  'Mason Street',
  'South Esplanade',
  'Stone Road',
  'Lower Crescent',
  'Fairfield',
  'South Link',
]
const xLine = [
  -1146, -1022, -905, 0, -562, -446, -340, -240, -151, -68.5, 0, 68.5, 151, 240, 340, 446, 562, 0,
]
const zLine = [-Z * 0.5, -626, -486, -381, -278, -178, -89, 0, 89, 178, 278, 381, 486, 626, Z * 0.5]
const columns = xLine.map((_, i) => i - 10).filter((i) => i)
const fromRow = (column) =>
  column === -10
    ? 2
    : column === -9 || Math.abs(column) === 6
      ? 4
      : column === -8
        ? 5
        : Math.abs(column) === 7
          ? 7
          : 6
const cityHighway = (s, z) => s * X * 0.5 + shift(z + bell.z)
const streetName = (i) => longNames[i + (i < 0 ? 10 : 9)]
const key = (i, j) => i + ',' + j
const nameFor = (i, j) => streetName(i) + ' / ' + axialNames[j + 7]
// Two long sweeps by the park, shop doors at right angles near
// the station, and a fine comb of smaller streets under the bluff.
function location(i, j) {
  const a = abs(i),
    b = abs(j),
    s = sign(i),
    t = sign(j)
  let x = xLine[i + 10],
    z = zLine[j + 7]
  if (a === 7) return [cityHighway(s, z), z]
  if (i <= -8) {
    if (i === -8) x += 12 * sign(-j) * Math.min(1, b * 0.5)
    if (b === 4 || b === 5) z = t * (i === -9 ? 404 : b === 4 ? 395 : 546)
    if (b < 3 && i !== -10) z += 9 * sin((i + 7) * 1.77 + j * 0.71)
  } else if (a === 6) {
    if (b < 3) x += s * (i < 0 ? 18 : 35) * cos((j * PI) / 6)
    if (b === 1 || b === 2) z += i < 0 ? -11.5 : 9.2
  } else if (a <= 5) {
    if (b === 6) z += t * (22 * sin(i * 0.812 + j * 0.664) + 5)
    if (b === 5 && a <= 3) x += t * (i < 0 ? 11 : 23) * sin(i * 0.891)
    if (b === 4 && a <= 3) x += t * (i < 0 ? 6 : 14) * sin(i * 0.891)
    if (b === 6) x += t * 31 * sin(i * 0.921)
    if (i <= -4 && b < 3) z += i === -4 ? 6 : -12 * sin((j + 0.65) * 1.08)
    if (i === -3 && b < 3) z -= 8
    if (i === -2 && b < 3) x -= 11
    if (i === 4 && j < 0 && b < 4) x += 18 * sin(0.815 * j)
    if (i === 5 && b < 3) x += 31 * cos(0.897 * j)
    if (i === 5 && b === 2) z += 12
  }
  return [x, z]
}
function arcConnection(a, c, b, r) {
  const incoming = unit(sub(a, c)),
    out = unit(sub(b, c))
  const center = add(add(c, incoming, r), out, r)
  const first = angle(mul(out, -1)),
    turn = delta(angle(mul(incoming, -1)) - first)
  return [a, ...arc(center, r, first, turn, ceil((abs(turn) * r) / 4.694)), b]
}
function graphSeed() {
  const points = new Map(),
    rows = []
  function insert(i, j, p = location(i, j)) {
    const id = key(i, j)
    const n = { id, i, j, p, name: nameFor(i, j) }
    points.set(id, n)
    return n
  }
  for (let i of columns) for (let j = -fromRow(i); j <= fromRow(i); j++) insert(i, j)
  const get = (i, j) => points.get(key(i, j))
  function addStreet(a, b, type, name, options = {}) {
    if (!(a && b)) throw Error('missing endpoint ' + [a?.id, b?.id])
    const line = options.line || [a.p, b.p]
    rows.push({ a, b, type, name, ...options, line })
  }
  function avenue(a, b, i, j) {
    const a0 = abs(i),
      b0 = abs(j)
    if (a0 === 7) {
      const length = b.p[1] - a.p[1]
      addStreet(a, b, 'main', streetName(i), {
        line: count(ceil(length / 4), (t) => {
          const z = a.p[1] + t * length
          return [cityHighway(sign(i), z), z]
        }),
        trunk: true,
      })
      return
    }
    if (i === 5 && [-3, -2, -1].includes(j)) return
    if (
      (i === -3 && j === 1) ||
      (i === 3 && j === -5) ||
      (i === -9 && j === 2) ||
      (i === -5 && j === -1) ||
      (i === 4 && j === 4)
    )
      return
    if (b0 === 6 && a0 > 5) return
    let type =
      i === -10
        ? 'rail'
        : a0 === 6 || a0 === 4
          ? 'avenue'
          : a0 === 1 || i === -9
            ? 'terrace'
            : a0 === 3
              ? 'mews'
              : 'street'
    if (i === -8 && [-3, 2].includes(j)) type = 'terrace'
    const fancy = (a0 === 6 || i === 5 || i === 4) && j >= -3 && j < 3 && Math.abs(a.p[0] - b.p[0]) > 2
    let line
    if (fancy) {
      const r = (b.p[1] - a.p[1]) * 0.379
      line = count(18, (t) => bezier(a.p, add(a.p, [0, r]), add(b.p, [0, -r]), b.p, t))
    }
    addStreet(a, b, type, streetName(i), { line, axis: 1 })
  }
  for (let i of columns)
    for (let j = -fromRow(i); j < fromRow(i); j++) avenue(get(i, j), get(i, j + 1), i, j)
  for (let j = -6; j <= 6; j++) {
    const row = columns.map((i) => get(i, j)).filter(Boolean)
    for (let k = 1; k < row.length; k++) {
      const a = row[k - 1],
        b = row[k],
        i = a.i
      if (i === -1 && j === 0) continue
      if ((i === -7 || b.i === 7) && ![0, 3, 6].includes(abs(j))) continue
      if (
        (i === -10 && j === 0) ||
        (i === -9 && j === -1) ||
        (i === -8 && j === 2) ||
        (i === -4 && j === 4)
      )
        continue
      if ((i === -2 && j === -4) || (i === 1 && j === 4) || (i === 2 && j === -4) || (i === 3 && j === 2))
        continue
      if ((j === -2 && [3, 4, 5].includes(i)) || (j === -1 && [3, 4, 5].includes(i))) continue
      const type =
        abs(j) === 3
          ? i < 0
            ? 'rail'
            : 'avenue'
          : abs(j) === 5
            ? 'avenue'
            : abs(j) === 1 || j === 0
              ? 'terrace'
              : abs(j) === 4
                ? 'mews'
                : 'street'
      addStreet(a, b, type, axialNames[j + 7], { axis: 0 })
    }
  }
  // Through connections at the north and south edges.
  for (let t of [-1, 1]) {
    let j = 7 * t
    let gates = [
      get(-7, j),
      ...[-4, -1, 3, 5].map((i) => {
        const a = get(i, 6 * t),
          z = zLine[j + 7]
        const b = insert(i, j, [a.p[0], z])
        addStreet(a, b, i === -4 ? 'avenue' : 'street', streetName(i), { axis: 1, gate: true })
        return b
      }),
      get(7, j),
    ]
    for (let k = 1; k < gates.length; k++)
      addStreet(gates[k - 1], gates[k], 'main', axialNames[j + 7], { axis: 0, trunk: true, edge: true })
    for (let s of [-1, 1]) {
      const a = get(s * 6, t * 4),
        b = get(s * 5, t * 5)
      addStreet(a, b, 'avenue', t < 0 ? 'Upper Crescent' : 'Lower Crescent', {
        line: arcConnection(a.p, [a.p[0], b.p[1]], b.p, 66.711),
        bend: true,
      })
    }
    const a = get(-10, t * 2),
      b = get(-9, t * 3)
    addStreet(a, b, 'rail', 'Seawall Drive', {
      line: arcConnection(a.p, [a.p[0], b.p[1]], b.p, 69),
      bend: true,
    })
  }
  // A radial walk on the east, and the lane cutting across the gardens.
  for (let [i, j] of [
    [1, 3],
    [2, 2],
    [3, 1],
  ]) {
    addStreet(get(i, j), get(i + 1, j - 1), 'street', 'Diagonal Road', { diagonal: true })
  }
  for (let [i, j] of [
    [-4, -4],
    [-3, -5],
  ]) {
    addStreet(get(i, j), get(i + 1, j - 1), 'mews', 'Marlowe Rise', { diagonal: true })
  }
  return { points, rows, get, insert, addStreet }
}
// Replace single crossing points by four real junctions and arcs.
// Right-hand circulation goes counterclockwise around the central island.
function circus(g, i, j, r, name) {
  const n = g.get(i, j)
  const sides = []
  for (const row of g.rows) {
    if (row.a !== n && row.b !== n) continue
    const front = row.a === n
    const a = angle(sub((front ? row.b : row.a).p, n.p))
    const pos = add(n.p, ray(a), r)
    const id = n.id + ':' + sides.length
    const gate = { id, i, j, p: pos, name, rotary: n.id, centre: n.p, spoke: a }
    g.points.set(id, gate)
    if (front) {
      row.a = gate
      row.line = [gate.p, ...row.line.slice(1)]
    } else {
      row.b = gate
      row.line = [...row.line.slice(0, -1), gate.p]
    }
    sides.push({ a, gate })
  }
  g.points.delete(n.id)
  sides.sort((a, b) => b.a - a.a)
  for (let t = 0; t < sides.length; t++) {
    const a = sides[t],
      b = sides[(t + 1) % sides.length]
    const sweep = b.a - a.a - (t === sides.length - 1 ? tau : 0)
    const line = arc(n.p, r, a.a, sweep, Math.ceil((-r * sweep) / 3.04))
    g.addStreet(a.gate, b.gate, 'rotary', name, {
      line,
      bend: true,
      rotary: n.id,
      entry: ray(a.a - half),
      exit: ray(b.a - half),
    })
  }
}
export function streets() {
  const g = graphSeed()
  circus(g, -5, -4, 29.5, 'Lily Circus')
  circus(g, 2, -3, 28.86, 'Victory Gardens')
  return g
}
