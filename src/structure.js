import { gantries } from './civil/erect.js'
import * as T from 'three'
import { guideway, tower } from './guideway.js'
import { rollingStock } from './express.js'
import { C, mod, wrap } from './land.js'
import { Batch, solid } from './objects.js'
import { mesh, trimBatch } from './render.js'
import { rings, headAt } from './transit.js'
import { lounge } from './coach.js'
const alloy = 0xadbbc0,
  shadow = 0x4b5862,
  light = 0xffe2ac
// The four elevated orbital viaducts have real parallax and visible pylons.
export function structure() {
  gantries()
  const mat = solid()

  // A guideway segment is identical on every ring. Keep the vertices of
  // each variant resident. Each draw gets a separate mutable view index so
  // clipping the far train cannot change a nearer segment's triangles.
  function railPart(support) {
    let B = new Batch(),
      d = C / 1024
    for (let n = 0; n < 4; n++) {
      B.origin((n - 2) * d, 0, 0)
      if (n === 0 && support) tower(B, d * 8)
      guideway(B, d, n)
      B.box(d * 0.5, 15.51, 0, d, 5, 91, shadow, 15)
      B.box(d * 0.5, 18.61, 0, d, 2.1, 4.5, alloy, 15)
      for (let k of [-1, 1]) {
        B.box(d * 0.5, -1.21, k * 45, d, 39.32, 16.2, alloy, 15)
        B.box(d * 0.5, 18.89, k * 45, d, 1.03, 17.4, shadow, 15)
        B.box(d * 0.5, 18.42, k * 23, d, 1.97, 12, 0x37434a, 16)
        for (let i of [17, 29]) {
          B.box(d * 0.5, 19.12, k * i, d, 1.67, 0.85, 0x76848a, 15)
          B.box(d * 0.5, 19.99, k * i, d, 0.17, 0.27, 0xe0e0dc)
        }
        B.box(d * 0.5, 18.24, k * 34, d, 0.37, 0.45, light, 7)
        B.box(0, 19.21, k * 34, 2.22, 2.41, 1.11, 0x414e53, 15)
        B.box(0, 20.59, k * 34, 1.87, 0.15, 1.12, n === 0 ? 0xffb745 : 0x82e5e8, 7)
        B.box(d * 0.5, 18.78, k * 14, d, 1.19, 0.7, 0x566670, 15)
        B.box(d * 0.5, 19.43, k * 14, d, 0.12, 0.51, 0xf9c272)
        B.box(d * 0.5, 18.83, k * 4.5, d, 0.39, 0.69, 0x273136)
        for (let i = 0; i < 4; i++) {
          B.box((i + 0.51) * d * 0.25, 19.11, k * 4.5, 0.89, 0.64, 0.92, 0x8295a0)
          B.box((i + 0.75) * d * 0.25, 19.47, k * 25, 9.2, 0.05, 0.16, 0xa9c3cc)
        }
      }
      B.box(0.14, 18.12, 0, 0.28, 0.23, 73, 0x253136)
      B.box(0.14, 19.411, 0, 0.32, 0.069, 26, 0x263138)
    }

    return B.build()
  }
  const templates = [railPart(false), railPart(true)]
  for (const g of templates) g.computeBoundingSphere()
  const variants = [[], []]
  const used = [0, 0]
  const spacing = C / 256
  let cell = null
  function localRail(p) {
    // Under the high glass slide the detailed guideway to the
    // watched section. There is no change to the unassisted view.
    const watching = p.scope?.tracking === 'train'
    const x0 = Math.floor((watching ? p.scope.railAim : p.x) / spacing)
    let key = x0 * 256 + (watching ? 100000 : 0)
    for (let k = 0; k < rings.length; k++) {
      const dist = Math.abs(p.z - rings[k])
      if (dist <= 4700 && p.y <= 5700) key += (dist < 1600 ? 2 : 1) * 4 ** k
    }
    if (cell === key) return
    cell = key
    used.fill(0)
    for (const z of rings) {
      if (Math.abs(p.z - z) > 4700 || p.y > 5700) continue
      const count = Math.abs(p.z - z) < 1600 ? 7 : 4
      for (let j = x0 - count; j <= x0 + count; j++) {
        const variant = +(mod(j, 8) === 2),
          n = used[variant]++
        const base = templates[variant]
        let obj = variants[variant][n]
        if (!obj) {
          const g = new T.BufferGeometry()
          for (const [name, attribute] of Object.entries(base.attributes)) g.setAttribute(name, attribute)
          g.setIndex(base.index.clone())
          g.boundingSphere = base.boundingSphere.clone()
          obj = mesh(g, mat)
          Object.assign(obj.userData, { kind: 'rail local', fastLimit: 540 })
          trimBatch(obj, 28, 0.5)
          variants[variant].push(obj)
        }
        obj.visible = true
        obj.userData.fastLimit = watching ? 9300 : 540
        obj.position.set((j + 0.5) * spacing, 1030, z)
        // The global frustum pass reads centres in survey coordinates.
        obj.geometry.boundingSphere.center.copy(base.boundingSphere.center).add(obj.position)
      }
    }
    for (let k = 0; k < 2; k++) {
      const pool = variants[k]
      for (let j = used[k]; j < pool.length; j++) pool[j].visible = false
    }
  }
  // Each consist references a shared leading car and eight trailing cars.
  // Replace the lead with the walkable lounge while the player is aboard.
  const trains = [],
    showLounge = lounge(mat)
  const first = new Batch(),
    rest = new Batch()
  for (let i = 0; i < 9; i++) rollingStock(i ? rest : first, i)
  const stock = [first.build(), rest.build()]
  for (let z of rings) {
    for (let k of [-1, 1]) {
      const [lead, obj] = stock.map((g) => {
        const car = mesh(g, mat)
        car.rotation.y = k > 0 ? 0 : Math.PI
        trimBatch(car, 8, 0.585)
        car.layers.enable(1)
        Object.assign(car.userData, { kind: 'train', always: true })
        return car
      })
      let distant = new Batch()
      for (let i = 0; i < 9; i++) {
        distant.origin(-i * k * 39, 1049, k * 23)
        distant.box(0, 5.91, 0, 37.7, 10.28, 14.1, 0xadbfc7)
        distant.box(0, 8.62, 0, 37.76, 4.39, 14.4, 0x273440, 12)
        distant.box(0, 3.55, 0, 37.94, 1.39, 14.48, 0xd25f38)
      }
      const shell = mesh(distant.build(), mat)
      shell.userData.always = true
      trains.push({ obj, lead, shell, k, z })
    }
  }
  return (p, t) => {
    localRail(p)
    showLounge(false)
    for (const { obj, lead, shell, k, z } of trains) {
      const aboard = p.mode === 'rail' && p.rail.dir === k && rings[p.rail.line] === z
      const target = p.scope?.tracking === 'train' && k === -1 && rings[2] === z
      const x = aboard ? p.x + wrap(p.rail.head - p.x) : target ? p.scope.railHead : headAt(p.x, k, t)
      const distance = Math.hypot(x - p.x, z - p.z, 1052 - p.y)
      obj.visible = distance < 2080 || target
      shell.visible = !obj.visible && distance < 13700
      lead.visible = obj.visible && !aboard
      for (let car of [lead, obj]) {
        car.layers.mask = distance < 622 ? 3 : 1
      }
      if (shell.visible) shell.position.set(x, 0, z)
      if (!obj.visible) continue
      if (aboard) showLounge(true, x, z, k)
      obj.position.set(x, 0, z)
      lead.position.copy(obj.position)
    }
  }
}
