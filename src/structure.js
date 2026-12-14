import * as T from 'three'
import { guideway, tower } from './guideway.js'
import { rollingStock } from './express.js'
import { C, X, Z, ground, homeZ, mod, wrap, shift } from './land.js'
import { Batch, solid } from './objects.js'
import { mesh, trimBatch } from './render.js'
import { rings, headAt } from './transit.js'
import { lounge } from './coach.js'
const alloy = 0xadbbc0,
  shadow = 0x4b5862,
  red = 0xd8622e,
  light = 0xffe2ac
// The four elevated orbital viaducts have real parallax and visible pylons.
export function structure() {
  let mat = solid(),
    B = new Batch()
  for (let z of rings) {
    let H = 1030
    for (let i = -128; i < 128; i++) {
      let x = (i * C) / 256,
        d = C / 256
      B.origin(x, H, z)
      B.quad([0, -19, -52], [d, -19, -52], [d, 16.5, -52], [0, 16.5, -52], alloy, 0, 1, 1, 0.79)
      B.quad([0, -19, 52], [d, -19, 52], [d, 16.5, 52], [0, 16.5, 52], alloy)
      B.quad([0, 15, -52], [d, 15, -52], [d, 15, 52], [0, 15, 52], shadow)
      B.quad([0, -18, -52], [d, -18, -52], [d, -18, 52], [0, -18, 52], 0x3c4c57)
      for (let k of [-1, 1]) {
        B.quad([0, -14, k * 52.1], [d, -14, k * 52.1], [d, -12, k * 52.1], [0, -12, k * 52.1], light, 7)
      }
      if (mod(i, 8) !== 2) continue
      let y = Math.max(0, ground(x, z)),
        h = H - y
      B.origin(x, y, z)
      for (let k of [-1, 1]) {
        B.beam([0, -54, k * 143], [0, h, k * 34], 55, alloy)
        B.beam([0, -54, k * 178], [0, h, k * 56], 9, shadow)
        B.beam([-d * 2, h - 18, k * 43], [0, h + 119, k * 43], 6, shadow)
        B.beam([d * 2, h - 18, k * 43], [0, h + 119, k * 43], 6, shadow)
        B.box(0, h + 53, k * 52.9, 49, 135, 35, alloy)
        B.box(0, h + 100, k * 52.9, 51, 22, 38, red)
        B.box(0, h + 125, k * 52.9, 13, 10, 12, 0xff4227, 7)
      }
      B.box(0, h * 0.73, 0, 81, 25, 164, shadow)
      B.box(0, h * 0.32, 0, 91, 24, 243, alloy)
      B.box(0, h - 36, 0, 118, 43, 162, alloy)
      B.box(0, h - 36, 0, 121, 10, 167, shadow)
      B.box(0, -80, 0, 164, 296, 409, 0x65717a, 82)
      B.box(0, 66.17, 0, 165, 2.41, 410, alloy, 79)
      B.box(0, 63.291, 0, 165, 1.081, 410, light, 7)
      B.box(0, 65, 0, 131, 47, 380, alloy)
      B.box(0, 84.56, 0, 132, 5.81, 381, red, 79)
    }
  }
  let rails = mesh(B.build(), mat, 0)
  trimBatch(rails, 530, 3)
  rails.userData.always = true
  rails.userData.kind = 'orbital'
  rails.userData.fine = true
  // From the ground the gantries are typically less than two pixels wide.
  const silhouette = new Batch()
  for (let z of rings)
    for (let i = -64; i < 64; i++) {
      let d = C / 128,
        x = i * d
      silhouette.origin(x, 1030, z)
      silhouette.quad([0, -19, -52], [d, -19, -52], [d, 16.5, -52], [0, 16.5, -52], alloy, 0, 1, 1, 0.79)
      silhouette.quad([0, -19, 52], [d, -19, 52], [d, 16.5, 52], [0, 16.5, 52], alloy)
      silhouette.quad([0, 15, -52], [d, 15, -52], [d, 15, 52], [0, 15, 52], shadow)
      silhouette.quad([0, -18, -52], [d, -18, -52], [d, -18, 52], [0, -18, 52], 0x3c4c57)
      if (mod(i, 4) === 1) {
        let y = Math.max(0, ground(x, z)) - 1084
        silhouette.box(0, y - 26, 0, 164, 295, 409, 0x65717a, 82)
        for (let k of [-1, 1]) silhouette.beam([0, y, k * 143], [0, 106, k * 34], 55, alloy)
        silhouette.box(0, -50, 0, 130, 52, 168, shadow)
      }
    }
  let outline = mesh(silhouette.build(), mat)
  trimBatch(outline, 1150, 4)
  Object.assign(outline.userData, { always: true, coarse: true, kind: 'orbital' })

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
