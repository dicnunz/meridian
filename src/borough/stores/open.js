import { cabinet } from './cabinet.js'
import { shopList } from './directory.js'
import { bindings, inspectStock } from './select.js'
import { firstVisit } from './warm.js'
import { items, shelfVisibility } from './goods.js'
import * as T from 'three'
import { shopService, setTrade } from './visit.js'
import { storesWorkshop } from './workshop.js'
import { manifest } from './palette.js'
import { shopVertex, shopFragment, shopWindow } from './polish.js'
import { registerGround } from '../feet.js'
import { streets } from '../space.js'
import { bell } from '../../bell/survey.js'
import { scene, renderer, mesh, shader, uni, U } from '../../render.js'
import { unloadCargo } from '../../cargo.js'

function illumination({ w, h, d, data }) {
  const t = new T.Data3DTexture(data, w, h, d)
  t.format = T.RGBAFormat
  t.minFilter = t.magFilter = T.LinearFilter
  t.wrapS = t.wrapT = t.wrapR = T.ClampToEdgeWrapping
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}

export function openBusinesses(market) {
  const worker = storesWorkshop()
  const stock = new Map(),
    active = {}
  const front = Array.from({ length: 8 }, () => new T.Vector4(0, 0, 0, 0))
  uni('shopFront', front)
  uni('shopSpace', new T.Vector4())
  uni('shopAz', new T.Vector4())
  uni('shopOrigin', new T.Vector4())
  uni('shopLamps', new T.Vector4())
  uni('shopColour', new T.Vector3())
  uni('shopLight', null)
  const wood = shader(shopVertex, shopFragment)
  const product = shader('#define PRODUCTS 1\n' + shopVertex, '#define PRODUCTS 1\n' + shopFragment)
  const glass = shader(shopVertex, shopWindow, {
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  const warm = firstVisit(renderer, { wood, product, glass }, U, worker)
  let sceneRoom = null
  function mount(r, kit) {
    if (sceneRoom === kit) return
    if (sceneRoom) {
      hide()
      active.request = r
    }
    sceneRoom = kit
    const e = r.e
    const key = r.v.colour
    U.shopOrigin.value.set(r.centrePoint[0] + bell.x, e.y, r.centrePoint[1] + bell.z, 1)
    U.shopSpace.value.set(r.w, r.h, r.d, r.near)
    U.shopAz.value.set(e.c, e.s, r.v.tile, r.code)
    U.shopLamps.value.set(r.nx, r.nz, Math.max(2.693, r.h - 0.769), r.mood)
    U.shopColour.value.set(key >>> 16, (key >> 8) & 255, key & 255).multiplyScalar(1 / 255)
    U.shopLight.value = kit.field
    front[0].set(r.near, 0.494 * e.width, 0.016, e.height * 0.98)
    for (let i = 1; i < 8; i++) {
      const pane = r.windows[i - 1]
      if (pane) front[i].set(pane.x, pane.w * 0.5, pane.sill, pane.top)
      else front[i].set(0, 0, 0, 0)
    }
    for (let o of kit.meshes) o.visible = true
    U.openShop.value.set(e.x, e.z, (e.width * 0.496) ** 2, e.y + e.height * 0.984)
  }
  function retire(kit) {
    for (let o of kit.meshes) {
      scene.remove(o)
      o.geometry.dispose()
    }
    kit.field.dispose()
  }
  function receive(r, data) {
    if (!data) return
    let kit = stock.get(r.e.id)
    if (!kit) {
      const parts = unloadCargo(data.shipment)
      const field = illumination(data.field)
      const meshes = parts.map(([g, , tag]) => {
        const m = tag.props ? product : tag.glass ? glass : wood
        const o = mesh(tag.props ? items(g, tag) : g, m, tag.glass ? 1.019 : tag.props ? 0.028 : 0.026)
        o.position.set(bell.x + r.centrePoint[0], r.e.y, bell.z + r.centrePoint[1])
        o.userData.kind = 'shop-' + tag.kind
        // The draw vertices are in room coordinates. The service owns
        // visibility, including after using the two-address cache.
        if (tag.props) shelfVisibility(o, r, tag)
        else o.userData.always = true
        o.layers.set(0)
        o.visible = false
        return o
      })
      kit = {
        meshes,
        field,
        stats: data.perf,
        nodes: bindings(
          r,
          parts.map((row) => row[2]),
        ),
      }
      stock.set(r.e.id, kit)
      if (stock.size > 2)
        for (let [id, item] of stock) {
          if (item === sceneRoom || item === kit) continue
          retire(item)
          stock.delete(id)
          break
        }
    }
    if (active.request === r) mount(r, kit)
    return kit
  }
  function prepare(r) {
    if (stock.has(r.e.id)) {
      r.preparing = Promise.resolve(stock.get(r.e.id))
      return
    }
    r.preparing = worker
      .order(manifest(r))
      .then((data) => receive(r, data))
      .catch((error) => {
        r.failed = true
        console.error('Store interior unavailable', error)
      })
  }
  function show(r) {
    active.request = r
    const kit = stock.get(r.e.id)
    if (kit) mount(r, kit)
    else
      r.preparing.then((k) => {
        if (!k && active.request === r && !r.failed) prepare(r)
      })
  }
  function gate(r, angle, clock) {
    if (!sceneRoom) return
    U.doorAngle.value.set(r.v.tile, angle)
  }
  function hide() {
    active.request = null
    U.openShop.value.set(0, 0, -1, 0)
    U.doorAngle.value.set(-1, 0)
    U.shopLight.value = null
    U.shopOrigin.value.w = 0
    if (!sceneRoom) return
    for (let o of sceneRoom.meshes) o.visible = false
    sceneRoom = null
  }
  function ready(r) {
    return sceneRoom != null && r === active.request
  }
  function use(r, p) {
    return sceneRoom && inspectStock(r, sceneRoom.nodes, p)
  }
  const state = shopService(market, streets, { prepare, show, gate, hide, ready, use })
  registerGround(state.surface)
  setTrade(state)
  state.directory = shopList(market)
  state.cabinet = cabinet(state.directory)
  state.address = (id) => market.doors.lookup.get(id)
  state.details = () => ({
    current: state.current?.r.e.id,
    kit: sceneRoom?.stats,
    warm: warm.status(),
    threaded: worker.threaded,
    prepared: stock.size,
  })
  return function shops(p, clock, fast) {
    warm.step(p, fast)
    state.tick(p, clock)
  }
}
