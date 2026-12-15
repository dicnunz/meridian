import * as T from 'three'
import { porches } from './passage.js'
import { firstVisit } from '../stores/warm.js'
import { mesh, trimBatch, U, uni, shader, renderer } from '../../render.js'
import { loadCargo, unloadCargo } from '../../cargo.js'
import { guildMeshes } from './model.js'
import { frameVertex, frameFragment } from './finish.js'
import { inBorough } from '../../bell/survey.js'
import { stateFor } from './ride.js'
import { storesWorkshop } from '../stores/workshop.js'

async function picture(n) {
  const im = new Image()
  im.src = files[n]
  await im.decode()
  return im
}
async function transport() {
  const [image, field] = await Promise.all(['suite.webp', 'suiteField.webp'].map(picture))
  const tx = new T.Texture(image)
  tx.minFilter = T.LinearFilter
  tx.generateMipmaps = false
  tx.needsUpdate = true
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 576
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.drawImage(field, 0, 0)
  const xyz = new T.Data3DTexture(new Uint8Array(c.getImageData(0, 0, 1024, 576).data.buffer), 64, 64, 144)
  xyz.minFilter = xyz.magFilter = T.LinearFilter
  xyz.needsUpdate = true
  U.suite.value = tx
  U.suiteField.value = xyz
}
export function pose(o, r, y = r.top) {
  o.position.set(r.x, y, r.z)
  o.rotation.y = r.yaw
  return o
}
export function roomMesh(g, m, kind, cast = true, order = 0.0171, span = 1.937) {
  const o = mesh(g, m, order)
  o.userData.kind = 'guild-' + kind
  o.userData.always = true
  o.visible = false
  if (cast) o.layers.enable(1)
  if (span) trimBatch(o, span, 0.182)
  return o
}
export function guildRooms(registry) {
  const list = registry.rooms
  uni('suite', null)
  uni('suiteField', null)
  uni('roomAxis', new T.Vector2())
  uni('switches', new T.Vector4(1, 0, 0, 0))
  uni('roomTime', new T.Vector4())
  for (let name of ['guildPaint', 'guildTrim', 'guildLinen']) uni(name, new T.Vector3())
  const tint = (name, c) => U[name].value.set(c >>> 16, (c >> 8) & 255, c & 255).multiplyScalar(1 / 255)
  const mask = 'void main(){gl_FragColor=vec4(.0);}'
  const recipe = shader(frameVertex, frameFragment, { mask })
  const portal = porches(list)
  const warm = firstVisit(renderer, { gate: portal.material, suite: recipe }, U, {
    install: portal.prepare,
  })
  const all = []
  let waiting = null,
    ready = false,
    active = null
  const stats = {}
  async function prepare() {
    const worker = storesWorkshop('guild', () => ({ packet: loadCargo(guildMeshes()) }))
    const t = performance.now()
    try {
      const [data] = await Promise.all([worker.order({ id: 'suite' }), transport()])
      const cargo = unloadCargo(data.shipment)
      stats.bytes = data.bytes
      stats.triangles = 0
      stats.threaded = worker.threaded
      for (let [g, , tag] of cargo) {
        const o = roomMesh(g, recipe, tag.kind)
        if (active) pose(o, active)
        all.push(o)
        stats.triangles += g.index.count / 3
      }
      stats.ms = performance.now() - t
      ready = true
    } finally {
      worker.dispose()
    }
  }
  function summon() {
    if (!waiting)
      waiting = prepare().catch((e) => {
        console.error('Guild rooms', e)
        waiting = null
      })
    return waiting
  }
  registry.guest = {
    summon,
    stats,
    warm: warm.status,
    get ready() {
      return ready
    },
  }
  return function step(p, clock, fast, settings) {
    const r = p.deck?.suite ? p.deck : null
    if (
      !waiting &&
      (r ||
        (p.mode === 'walk' &&
          inBorough(p.x, p.z) &&
          list.some((g) => Math.hypot(g.porch.x - p.x, g.porch.z - p.z) < 52)))
    )
      summon()
    if (waiting) warm.step(p, fast)
    if (!r) {
      if (active) {
        for (let o of all) o.visible = false
        portal(null)
        U.guildWindow.value = 0
        active = null
      }
      return
    }
    if (active !== r) {
      active = r
      U.guildWindow.value = r.trade + 1
      U.roomAxis.value.set(r.c, r.s)
      tint('guildPaint', r.paint)
      tint('guildTrim', r.trim)
      tint('guildLinen', r.linen)
      for (let o of all) pose(o, r)
    }
    const t = stateFor(r, p.lift)
    portal(r, t)
    U.roomTime.value.set(0, clock, r.trade, r.floor)
    for (let o of all) o.visible = t.t >= r.dock - 0.471
  }
}
