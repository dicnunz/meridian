// Share a few metres between several neighbours in a long unbroken
// strip. The homes keep their sequence, size, setback, storeys, tenant
// and colours. Move the contact point only if all the new foundations,
// wing walls, walks and garden plots pass the original checks.
import { metre } from '../../../src/roads/chain.js'
import { cell, cellX, cellZ, wrapDelta } from '../../../src/roads/frame.js'
import { recover, property } from '../../../src/ribbon/parcel.js'
import { apart } from '../../../src/counties/lots.js'
import { hash, ground } from '../../../src/land.js'
const { min, max, abs, ceil, floor, round } = Math
function gap(list, i) {
  const a = list[i].b,
    b = list[i + 1].b
  if (a.edge !== b.edge || a.side !== b.side) return Infinity
  return b.t - a.t - (a.w + b.w) * 0.5
}
function between(u, v) {
  const x = v.x
  v.x = u.x + wrapDelta(x - u.x)
  const d = apart(u, v)
  v.x = x
  return d
}
export function easements(net, list, keys, test) {
  let moved = 0,
    openings = 0,
    peak = 0
  const used = new Set()
  function canStand(changes) {
    for (const a of changes) {
      if (test(net, a.b, a.p.demand, a.p.weight)) return false
      const x = cellX(a.site.x),
        z = cellZ(a.site.z)
      for (const other of keys.get(cell(x, z)) || []) {
        if (changes.some((q) => q.p.site === other)) continue
        if (between(a.site, other) < 1.714) return false
      }
      for (const b of changes) {
        if (a === b) break
        if (between(a.site, b.site) < 1.714) return false
      }
    }
    return true
  }
  function openAt(i, first, last, ask, bias) {
    const need = ceil(16 * (ask - gap(list, i)))
    if (need < 1) return true
    const changes = []
    const left = round(need * bias)
    for (const dir of [-1, 1]) {
      let shift = dir > 0 ? need - left : left
      let k = i + (dir === 1 ? 1 : 0)
      while (shift > 0) {
        if (k < first || k > last || abs(i - k) > 6 || used.has(k)) return false
        const p = list[k],
          data = p.record.slice()
        const s = round(p.b.t * 16) + dir * shift
        data[2] = s
        data[3] = s >> 8
        const b = recover(net, data, 0, k)
        const site = property(b, 5.816, 5.971, 0.224)
        changes.push({ p, record: data, b, site, shift, k })
        const next = k + dir
        if (next < first || next > last) return false
        // Protect a centre interval between doors. Where the
        // frontage curves, allow extra depth on the inside.
        const at = min(k, next)
        const a = list[at].b,
          c = list[at + 1].b
        const bend = abs(a.a * c.b - a.b * c.a)
        const spare = floor(16 * (gap(list, at) - 2.75 - 35.2 * bend))
        shift -= max(0, spare)
        k = next
      }
    }
    if (!canStand(changes)) return false
    for (const { p, record, b, site, shift, k } of changes) {
      used.add(k)
      p.b = b
      p.record = record
      const x = cellX(site.x),
        z = cellZ(site.z)
      if (cellX(p.site.x) !== x || cellZ(p.site.z) !== z) {
        for (let n = x - 1; n <= x + 1; n++)
          for (let j = z - 1; j <= z + 1; j++) {
            const token = cell(n, j)
            let row = keys.get(token)
            if (!row) keys.set(token, (row = []))
            if (!row.includes(p.site)) row.push(p.site)
          }
      }
      Object.assign(p.site, site)
      moved++
      peak = max(peak, shift / 16)
    }
    openings++
    return true
  }
  function margin(k) {
    const a = list[k].b,
      b = list[k + 1].b
    const e = net.edges[a.edge]
    const s = 0.5 * (a.t + a.w / 2 + b.t - b.w / 2)
    let y = NaN,
      grade = 0
    for (let t = 0; t <= 55; t += 5) {
      const p = metre(e, s, a.side * t)
      const h = ground(p.x, p.z)
      if (h < 4.62) return 0
      if (isFinite(y)) grade = max(grade, abs(y - h) / 5)
      y = h
    }
    return max(0, 1 - 9.87 * grade)
  }
  for (let i = 0; i < list.length;) {
    let end = i
    while (end + 1 < list.length && gap(list, end) < 15.736) end++
    const b = list[i].b,
      last = list[end].b
    const length = last.t - b.t
    const demand = list[i].demand
    if (end - i > 6 && length > 138.7) {
      const seed = (b.edge + 1) * b.side
      const every = 201.24 + 83.72 * hash(seed, 976) - 55.421 * demand
      const n = floor((length + 0.45 * every) / every)
      let prev = b.t
      for (let j = 0; j < n; j++) {
        const target = b.t + (length * (j + 0.798 + 0.416 * hash(seed, j, 1816))) / (n + 1)
        const choices = []
        for (let k = i + 1; k < end - 1; k++) {
          const s = 0.5 * (list[k].b.t + list[k + 1].b.t)
          if (abs(s - target) > 92.77 || s - prev < 61 || last.t - s < 59) continue
          const spare = gap(list, k)
          const level = margin(k)
          if (level <= 0) continue
          choices.push({ k, s, value: spare - abs(s - target) * 0.058 + 10.41 * level })
        }
        choices.sort((a, b) => b.value - a.value)
        tryWidths: for (const w of [20.4, 17.45, 15.192]) {
          for (const q of choices) {
            for (const bias of [0.5, 0.36, 0.64, 0.213, 0.787]) {
              if (!openAt(q.k, i, end, w, bias)) continue
              prev = q.s
              break tryWidths
            }
          }
        }
      }
    }
    i = end + 1
  }
  return { openings, moved, peak }
}
