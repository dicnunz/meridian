import { arrangement } from './prints.js'
import { lookingGlass } from './silver.js'
import { installation, airVertex, airFragment } from './air.js'
import { apartment } from './home.js'
import * as T from 'three'
import { loanInventory, cabinetAction } from './museum.js'
import { interactWith } from './visit.js'
import { porches } from './passage.js'
import { firstVisit } from '../stores/warm.js'
import { mesh, trimBatch, U, uni, shader, renderer, scene } from '../../render.js'
import { loadCargo, unloadCargo } from '../../cargo.js'
import { furnishing } from './model.js'
import { frameVertex, frameFragment, contactVertex, contactFragment } from './finish.js'
import { inBorough } from '../../bell/survey.js'
import { stateFor, roomService } from './ride.js'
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
  uni('printLabels', new T.Vector3())
  uni('mounts', null)
  const pictures = arrangement(U)
  uni('deckInfo', new T.Vector4())
  uni('flowRates', new T.Vector4())
  const life = apartment(U)
  const pleats = shader(airVertex, airFragment, {
    transparent: true,
    depthWrite: true,
    forceSinglePass: true,
  })
  const moving = shader(airVertex, airFragment, {
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  for (let name of ['guildPaint', 'guildTrim', 'guildLinen']) uni(name, new T.Vector3())
  const tint = (name, c) => U[name].value.set(c >>> 16, (c >> 8) & 255, c & 255).multiplyScalar(1 / 255)
  const mask = 'void main(){gl_FragColor=vec4(.0);}'
  const recipe = shader(frameVertex, frameFragment, { mask })
  const ambient = shader(contactVertex, contactFragment, { transparent: true, depthWrite: false })
  const portal = porches(list)
  const warm = firstVisit(renderer, { gate: portal.material, suite: recipe, air: moving }, U, {
    install: portal.prepare,
  })
  const all = []
  let waiting = null,
    ready = false,
    active = null
  const stats = {}
  const mirrors = lookingGlass(U, scene, renderer, uni, stats)
  scene.userData.guildMirror = mirrors.step
  const drawer = registry.cabinet
  const worker = storesWorkshop('guild', (manifest) => ({ packet: loadCargo(furnishing(manifest)) }))
  let shelves = [],
    edition = -1,
    lender = null,
    requested = null,
    timer,
    serial = 0
  function retire() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!requested) worker.dispose()
    }, 25000)
  }
  function setCabinet(r) {
    if (lender === r && edition === drawer.revision) {
      if (requested) {
        requested = null
        retire()
      }
      return
    }
    if (requested?.r === r && requested.edition === drawer.revision) return
    clearTimeout(timer)
    const start = performance.now()
    const samples = loanInventory(r, drawer)
    const pending = (requested = { r, edition: drawer.revision })
    const order = { id: 'display' + ++serial, r, samples, shelf: drawer.shelf.slice() }
    registry.guest.display = worker
      .order(order)
      .then((data) => {
        if (!data || pending !== requested) return
        const startUnpack = performance.now()
        const parts = unloadCargo(data.shipment)
        const objects = parts.map(([g, , tag]) =>
          pose(
            tag.kind === 'contact'
              ? roomMesh(g, ambient, 'contact', false, 0.083, 0)
              : roomMesh(g, recipe, 'keepsakes'),
            r,
          ),
        )
        for (let old of shelves) {
          scene.remove(old)
          old.geometry.dispose()
        }
        shelves = objects
        lender = r
        edition = pending.edition
        registry.guest.loans = samples
        registry.guest.address = r
        stats.contents = shelves[0].geometry.index.count / 3
        stats.unpackedMs = performance.now() - startUnpack
        stats.loanMs = performance.now() - start
      })
      .catch((e) => console.error('Guild cabinet', e))
      .finally(() => {
        if (pending === requested) {
          requested = null
          retire()
        }
      })
  }
  interactWith((p, settings, r, where) => {
    const item =
      registry.guest.address === r &&
      drawer.revision === edition &&
      cabinetAction(r, where, registry.guest, drawer)
    const action = item || life.action(p, settings, r, where)
    if (action?.print?.frame != null) action.print.pictures = pictures
    return action
  })
  async function prepare() {
    const t = performance.now()
    try {
      pictures.load()
      const [data] = await Promise.all([worker.order({ id: 'suite' }), transport()])
      const cargo = unloadCargo(data.shipment)
      stats.bytes = data.bytes
      stats.triangles = 0
      stats.threaded = worker.threaded
      for (let [g, , tag] of cargo) {
        const o =
          tag.kind === 'contact'
            ? roomMesh(g, ambient, tag.kind, false, 0.082, 0)
            : roomMesh(g, recipe, tag.kind)
        if (active) pose(o, active)
        all.push(o)
        stats.triangles += g.index.count / 3
      }
      const { air, cloth } = installation()
      const thin = roomMesh(air, moving, 'water', false, 0.867, 0)
      const heavy = roomMesh(cloth, pleats, 'linen', false, 0.874, 0)
      if (active) {
        pose(thin, active)
        pose(heavy, active)
      }
      all.push(thin, heavy)
      stats.animated = (air.index.count + cloth.index.count) / 3
      stats.ms = performance.now() - t
      ready = true
    } finally {
      retire()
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
  roomService(() => {
    if (!ready) summon()
    return ready
  })
  registry.guest = {
    pictures,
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
        for (let o of shelves) o.visible = false
        portal(null)
        mirrors.prepare(null)
        life.visit(p, null, clock)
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
    mirrors.prepare(!p.lift && ready ? r : null)
    life.visit(p, r, clock)
    const arrived = t.t >= r.dock - 0.471
    if (ready) setCabinet(r)
    for (let o of shelves) o.visible = arrived && lender === r
    for (let o of all) o.visible = arrived
  }
}
