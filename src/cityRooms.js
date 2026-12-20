import { nearbyBounds } from './nearbyBounds.js'
import { panes } from './windowpane.js'
import { concourses } from './cityPlans.js'
import { foyer, terrace } from './shopFloor.js'
import { X, Z, shift } from './land.js'
import { U, mesh, scene } from './render.js'
import { install } from './fittings.js'

export const counters = []
export const retailShapes = nearbyBounds(counters)
const cases = []
export function windowDisplays(records, items) {
  for (let prop of cases) {
    if (!prop.w) prop.w = prop.s * Math.max(...records[prop.id].dims)
    items.push(prop)
  }
}

// Stream each street floor independently from the public roof. A visitor
// halfway up the lift should not have to render two fully furnished floors.
export function commercial(mat) {
  let current = new Map(),
    last = ''
  function shop(p) {
    const j = Math.round(p.z / Z),
      i = Math.round((p.x - shift(p.z)) / X)
    const next = new Map()
    retailShapes.reset()
    counters.length = 0
    cases.length = 0
    function add(d, high) {
      const id = d.id + (high ? '/roof' : '/street')
      let cell = current.get(id)
      if (!cell) {
        const floor = high ? d.roof : d.floor
        const g = high ? terrace(d) : foyer(d)
        const { fittings } = g.userData
        const shell = mesh(g, mat)
        shell.layers.enable(1)
        Object.assign(shell.userData, { kind: high ? 'roof' : 'shops', limit: 51, fastLimit: 27 })
        if (high && d.link) Object.assign(shell.userData, { limit: 164, fastLimit: 81 })
        const items = fittings.length ? install({ ...d, floor }, fittings) : null
        cell = { d, high, shell, items, windows: high ? null : panes(d) }
      }
      cell.items?.approach(p)
      next.set(id, cell)
      const data = cell.shell.geometry.userData
      if (!high) for (let box of data.bounds) counters.push(box)
      for (let prop of data.displays) cases.push(prop)
    }
    if (Math.abs(j) < 32 && Math.abs(p.x - shift(p.z) - i * X) < 497 && Math.abs(p.z - j * Z) < 401) {
      for (let d of concourses(i, j).values()) {
        const x = p.x - d.a,
          z = p.z - d.b
        if (Math.abs(z) > 42) continue
        if (x * x + z * z > 41 * 41) {
          if (d.link && Math.abs(x) < d.link.span + 28 && Math.abs(p.y - d.roof) < 29) add(d, true)
          continue
        }
        if (Math.abs(p.y - d.floor) < 20.8) add(d, false)
        if (d.lift && Math.abs(p.y - d.roof) < 27.5) add(d, true)
      }
    }
    for (let [id, { items, shell, windows }] of current) {
      if (next.has(id)) continue
      items?.dispose()
      if (windows) {
        scene.remove(windows)
        windows.geometry.dispose()
      }
      scene.remove(shell)
      shell.geometry.dispose()
    }
    current = next
  }
  return (p) => {
    const tile = [Math.round(p.x / 6), Math.round(p.y / 7), Math.round(p.z / 6)].join()
    if (tile !== last) {
      last = tile
      shop(p)
    }
    let nearest = null,
      best = Infinity,
      upper = null,
      roofGap = Infinity
    for (let { d, high } of current.values()) {
      const dist = Math.hypot(p.x - d.a, p.z - d.b)
      if (high) {
        if (dist < roofGap) {
          roofGap = dist
          upper = d
        }
        continue
      }
      if (dist < best) {
        nearest = d
        best = dist
      }
    }
    if (upper) {
      U.roofLine.value.set(upper.a, upper.roof, upper.b, upper.rx)
      U.roofDepth.value = upper.rz
    } else if (U.roofDepth.value) {
      U.roofLine.value.set(0, -813, 0, 0)
      U.roofDepth.value = 0
    }
    const d = nearest
    if (d) {
      U.arcade.value.set(d.a, d.floor, d.b, d.clear)
      U.hallSpan.value.set(d.width, d.depth, d.kind, d.side)
    } else {
      U.arcade.value.set(0, -819, 0, 0)
      U.hallSpan.value.set(0, 0, 0, 0)
    }
  }
}
