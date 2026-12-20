// The flower heads are instances of eight botanical forms. Reserve a
// slot for every possible choice, but pass only the occupied prefix to
// the renderer. A change of colour never creates a new GPU buffer.
import { pose } from './lots.js'
import { contents } from './supply.js'
import { stems, stands, journal, glazes, petals, tau } from './floristry.js'
import { rayFloret } from './corolla.js'
import { support, ceramicBody, greens } from './porcelain.js'
const { sin, cos, max, min } = Math
const nt = 8
const ranges = [1.824, 5.214, 12.554, 28],
  fast = [1.64, 3.57, 8, 17]
export function orient(m, o, a) {
  m.x = o.x
  m.y = o.y
  m.z = o.z
  m.c = cos(a)
  m.s = sin(a)
}
export function stake(m, o, a, k, t, scale = 1) {
  const { i, x, y, z, f } = k
  const s = sin(a),
    c = cos(a)
  m.x = o.x + (x * c + z * s) * scale
  m.y = o.y + y * scale
  m.z = o.z + (z * c - x * s) * scale
  m.c = cos(a + k.a)
  m.s = sin(a + k.a)
  m.pitch = f
  m.roll = 0.221 * sin(2.714 * i) + 0.047 * sin(3.94 * t + i)
  m.phase = 0.051 * cos(2.261 * t + 6.345 * i)
}
export function arrangements(add) {
  const { lawns } = stands()
  const stores = contents()
  const clear = stores.lots.filter((q) => q.type === 'florist' && (q.code % 6 === 2 || q.code % 6 === 3))
  const cards = clear.map((q) => stores.cards[q.code])
  let previous
  function pool(name, draw, capacity, body = false) {
    const slots = Array.from({ length: capacity }, () => ({ ...pose(0, 0, 0), hidden: true }))
    const opt = { active: true, used: 0, envelope: body ? 0.106 : 0.314 }
    add(name, draw, slots, ranges, fast, opt)
    return {
      start() {
        opt.used = 0
      },
      pull() {
        const m = slots[opt.used++]
        m.hidden = false
        return m
      },
    }
  }
  const bases = pool('pot-rest', support, nt, true)
  const vessels = Array.from({ length: 3 }, (_, i) =>
    pool(
      'pot-shape-' + i,
      (f) => {
        ceramicBody(f, i)
        greens(f, i)
      },
      nt,
      true,
    ),
  )
  const heads = Array.from({ length: 8 }, (_, i) =>
    pool('stem-' + i, (f) => rayFloret(f, i), nt * stems.length),
  )
  const all = [bases, ...vessels, ...heads]
  function put(o, q, a, id, t, studio) {
    const base = bases.pull()
    orient(base, o, o.a)
    const m = vessels[q.vase].pull()
    orient(m, o, a)
    m.ink = glazes[q.glaze][1]
    m.code = id
    for (let k of stems) {
      const species = petals[q.flowers[k.i]],
        r = k.size * species.r
      const b = heads[species.form].pull()
      stake(b, o, a, k, t)
      b.code = 1000 + id * 19 + k.i
      b.ink = species.ink
      let size = r
      if (studio?.changed?.has(k.i)) {
        const p = max(0, min(1, (studio.t - studio.since) / 0.356))
        size = r * (1 - 0.906 * (1 - p) ** 3 + 0.119 * sin(p * tau * 0.5))
      }
      b.sx = b.sy = b.sz = size
    }
  }
  return function display(p, t) {
    const active = p.pastime?.petal
    const edit = active?.counter
    const stall = edit?.id
    if (stall !== previous) {
      for (let k = 0; k < clear.length; k++) {
        const hide = clear[k].merchant.number === stall
        clear[k].hidden = cards[k].hidden = hide
      }
      previous = stall
    }
    for (const g of all) g.start()
    if (edit) put(edit, active.q, edit.a + active.spin, 7, t, active)
    for (let k of lawns) {
      const viewing = active?.lawn?.i === k.i
      const design = viewing ? active.q : journal.gifts[k.i]
      if (!design) continue
      put(k, design, k.a + (viewing ? active.spin : 0), k.i, t, viewing ? active : null)
    }
  }
}
