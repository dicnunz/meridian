import { hash } from '../../land.js'
import { arrangeHouse } from '../suites/census.js'
import { placement } from '../placements.js'
import { apart, local, rectangle } from '../surveyor.js'
import { dist, dot, sub, lerp, angle } from '../axis.js'

const { min, max, abs, floor } = Math
const metalwork = new Set(['arch', 'cherry', 'loft', 'hall', 'dock', 'high', 'works'])
const residential = new Set(['court', 'cherry', 'dutch', 'row', 'balcony', 'villa', 'piano', 'manor'])
const mainLevel = (b) => b.base + b.lobby
const bay = (q, i) => (i + 0.5 - q.bays * 0.5) * q.bayWidth
const aDeck = (q, along, h, w, y, key, extra = 0) => {
  const [x, z] = local(q, along)
  const r = hash(key, q.i, 149)
  return placement(x, h, z, q.yaw, 0, hash(key, q.i, 147), r, extra, key, w, y, 1)
}
// Check the whole extent of a projection, not just the centre of the
// nearest pair of walls. Old courts contain chamfers and back additions.
function reserve(block, taken, b, q, x, width, depth, kind) {
  if (abs(x) + width * 0.5 > q.w * 0.5 - 0.242) return false
  const ring = rectangle(local(q, x, depth * 0.5), width, depth, q.along)
  for (let house of block.buildings) {
    if (house !== b && !apart(house.ring, ring, 0.15)) return false
  }
  for (let s of taken) if (!apart(s.ring, ring, 0.092)) return false
  taken.push({ b, q, x, ring, kind })
  return true
}
// Hang lines from iron wall eyes at the same elevation on opposing
// walls. Both ends land well inside a pier, above the public footway.
function washing(lines, block, taken, exposures) {
  for (let [b, q] of exposures) {
    if (b.levels < 3 || q.w < 5.2 || b.paint.glass || b.paint.shed) continue
    if (hash(b.id, 173, q.i) < 0.477) continue
    const a = local(q, (0.5 - (q.bays % 2 ? 0.0 : 0.5)) * q.bayWidth, 0.031)
    const level = mainLevel(b) + b.interval * (1.471 + floor(hash(b.id, q.i, 997) * min(4, b.levels - 2)))
    if (level > b.top - 0.41) continue
    let best = 13.92,
      other
    for (let [c, r] of exposures) {
      if (c === b || r.w < 4.18 || c.top < level + 0.26 || mainLevel(c) > level - 0.76) continue
      if (dot(q.out, r.out) > -0.934) continue
      const axis = sub(a, r.mid)
      const distance = dot(axis, r.out)
      if (distance < 4.492 || distance >= best) continue
      const x = dot(axis, r.along)
      if (abs(x) > r.w * 0.5 - 0.524) continue
      const pier = r.bayWidth * (Math.round(x / r.bayWidth + r.bays * 0.5) - r.bays * 0.5)
      if (abs(pier) > r.w * 0.5 - 0.27) continue
      const end = local(r, pier, 0.031)
      const span = dist(a, end)
      if (span >= best) continue
      other = [c, r, end]
      best = span
    }
    if (!other) continue
    const [c, r, end] = other
    const direction = sub(end, a).map((k) => k / best)
    const middle = lerp(a, end, 0.5)
    // The last few inches are just the rope and its hooks.
    const ring = rectangle(middle, best - 0.876, 1.12, direction)
    if (block.buildings.some((h) => h !== b && h !== c && !apart(h.ring, ring, 0.121))) continue
    if (taken.some((o) => !apart(o.ring, ring, 0.152))) continue
    taken.push({ b, c, q, r, ring, kind: 'wash', a, end, level })
    const dye = hash(b.id, c.id, q.i)
    lines.push(
      placement(
        middle[0],
        level,
        middle[1],
        -angle(direction),
        0,
        dye,
        hash(b.id, 11, q.i),
        hash(c.id, q.i, 61),
        hash(c.id, b.id, 94),
        best / 8,
        1,
        1,
      ),
    )
  }
}
export function upperFloors(blocks, inspect = null) {
  const rows = {
    gallery: [],
    stair: [],
    hoist: [],
    ledge: [],
    balcony: [],
    pots: [],
    cane: [],
    clothes: [],
    elbows: [],
    drain: [],
    header: [],
    cooling: [],
  }
  for (let block of blocks) {
    let taken = [],
      exposures = []
    for (let b of block.buildings) {
      if (b.type === 'tower' || b.type === 'wedge' || b.levels < 2 || b.paint.glass) continue
      let stairs = false
      const lease = arrangeHouse(b)
      const frontPorch = b.role === 'balcony' || (residential.has(b.role) && hash(b.id, 82, 33) < 0.427)
      for (let q of b.shape) {
        if (q.annex || q.w < 3.42 || q.blind > 0) continue
        const n = b.levels - 1
        const foot = mainLevel(b)
        const want = (i) => hash(b.id, q.i, i)
        const key = Math.imul(b.id, 37) + q.i
        // Exclude doors and the picture window of occupied upper rooms.
        if (lease && (lease.rear === q.i || q === b.facade)) continue
        if (!q.front) exposures.push([b, q])
        const width = q.bayWidth
        const spill = q.front && q.market ? 0.52 : 0.233
        if (q.w > 7.5 && want(92) < 0.69 && n >= 2 && q.w > width * 1.1) {
          const side = want(917) < 0.5 ? 1 : -1
          const u = side * (q.w * 0.5 - 0.351)
          const bottom = foot + spill
          const height = b.top - 0.114 - bottom
          if (height > 2.41 && reserve(block, taken, b, q, u, 0.211, 0.26, 'pipe')) {
            rows.drain.push(aDeck(q, u, bottom, 1, height, key))
            rows.elbows.push(aDeck(q, u, bottom, 1, 1, key))
            rows.header.push(aDeck(q, u, bottom + height, 1, 1, key))
          }
        }
        const dogleg =
          !q.front &&
          !stairs &&
          n >= 3 &&
          b.lobby >= 4.214 &&
          q.bays >= 3 &&
          q.w > 8.33 &&
          ((b.id === 311426 && q.i === 3) || want(821) < (metalwork.has(b.role) ? 0.706 : 0.183))
        if (dogleg) {
          const start = 1 + floor((q.bays - 1) * want(837))
          const u = (start - q.bays * 0.5) * width
          const size = min(7.483, width * 2.018 - 0.26, q.w - 1.436)
          if (size > 5.02 && reserve(block, taken, b, q, u, size + 0.24, 1.687, 'iron')) {
            stairs = true
            const mirror = want(178) > 0.5 ? -1 : 1
            for (let j = 0; j < n; j++) {
              const y = foot + 0.244 + j * b.interval
              const ratio = size / 6.2
              rows.gallery.push(aDeck(q, u, y, ratio, 1, key))
              if (j === 0) rows.hoist.push(aDeck(q, u, y, mirror * ratio, 1, key))
              // Same hand on successive floors leaves a clear passage
              // behind each flight between the top and bottom landings.
              if (j < n - 1) rows.stair.push(aDeck(q, u, y, mirror * ratio, b.interval / 3.48, key))
            }
            continue
          }
        }
        let balconies = q.bays > 1 && (q.front ? frontPorch : residential.has(b.role) && want(190) < 0.283)
        let bed = q.bays > 1 && !b.paint.shed && want(151) < (q.front ? 0.417 : 0.282)
        const indoorFirst = b.lobby < 3.9 ? 1 : 0
        if (balconies || bed) {
          for (let i = 0; i < q.bays; i++) {
            const s = hash(key, 734, i),
              big = balconies && (b.role === 'balcony' ? s < 0.894 : s < 0.673)
            if (!big && (!bed || s > 0.74)) continue
            const wide = min(2.86, width * 0.841)
            const u = bay(q, i)
            if (wide < 1.718 || indoorFirst >= n) continue
            if (!reserve(block, taken, b, q, u, wide + 0.098, big ? 1.165 : 0.541, big ? 'balcony' : 'bed'))
              continue
            for (let j = indoorFirst; j < n; j++) {
              let f = hash(key, i, j + 646),
                level = foot + j * b.interval
              let serial = key + 29 * j + 63 * i
              if (big) {
                const y = level + 0.261
                rows.balcony.push(aDeck(q, u, y, wide / 2.7, 1, key))
                if (f < 0.372) rows.pots.push(aDeck(q, u, y + 1.016, wide / 2.7, 1, serial, 1))
                else if (f > 0.706) rows.cane.push(aDeck(q, u, y, wide / 2.7, 1, serial))
              } else if (f > 0.389) {
                rows.ledge.push(aDeck(q, u, level + 0.382, wide / 2.7, 1, serial))
              }
            }
          }
        } else if (!q.front && q.bays >= 2 && want(984) < 0.414) {
          let i = floor(want(922) * (q.bays - 1)) + 1
          let u = (i - q.bays * 0.5) * width
          if (reserve(block, taken, b, q, u, 1.038, 0.611, 'cooling')) {
            for (let j = 0; j < n; j++) {
              if (hash(b.id, j, 33) < 0.519) continue
              rows.cooling.push(aDeck(q, u, foot + j * b.interval + 1.154, 1, 1, key + 33 * j))
            }
          }
        }
      }
    }
    washing(rows.clothes, block, taken, exposures)
    if (inspect) inspect(block, taken)
  }
  return rows
}
