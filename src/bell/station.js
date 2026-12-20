import { motionSurface } from '../curveIndex.js'
import { placeSetting, tableware } from './market/porcelain.js'
import { transition } from './veil.js'
import { cabinet, insideVertex, insideSurface } from './section/material.js'
import { setupPieces, updatePieces } from './yard/display.js'
import { registerProp } from './baggage.js'
import { openConcourse } from './footTraffic.js'
import { openPaths } from './routing.js'
import { mechanisms } from './song/performance.js'
import { fountain } from './jets.js'
import { pattern } from '../repetition.js'
import { leaves, frondMask, translucency } from './photosynthesis.js'
import * as T from 'three'
import { shader, mesh, trimBatch, U, uni } from '../render.js'
import { bell } from './survey.js'
import { precinct, relocate } from './clearance.js'
import { elevation, foundry, glazing, screen } from './temper.js'

const empty = {
  packFit: [0, 0, 0, 0],
  fit: [0, 0, 0, 0],
  facet: [0, 0, 4096, 0],
  roundNormal: [0, 0, 0],
  radiosity: [0, 0],
}
export function attributes(m) {
  for (let p of [m, m.economy, m.caster])
    if (p) p.defaultAttributeValues = { ...p.defaultAttributeValues, ...empty }
  return m
}
function multiply(g, repeat) {
  const geo = new T.InstancedBufferGeometry()
  for (const [n, attr] of Object.entries(g.attributes)) geo.setAttribute(n, attr)
  geo.setIndex(g.index)
  const a = new Float32Array(repeat.length * 4)
  for (let i = 0; i < repeat.length; i++) a.set(repeat[i], 4 * i)
  geo.setAttribute('fit', new T.InstancedBufferAttribute(a, 4))
  geo.instanceCount = repeat.length
  geo.userData = g.userData
  return geo
}
export function locate(o, tag) {
  const { cast = true, max = 344, min = 0, quick = max, live = false, kind } = tag
  o.position.set(bell.x, bell.top, bell.z)
  o.userData.kind = 'hall-' + kind
  const original = o.geometry
  const reduced = motionSurface(original)
  o.userData.reach = tag.local || 0
  if (!live && cast) o.userData.fixedShade = 'local'
  const r = tag.radius || (kind === 'apron' ? 92.4 : 68.4)
  const focus = tag.focus
  const extent = focus ? r + Math.hypot(focus[0], focus[1], focus[2]) : r
  const tiles = tag.repeat
    ? (o.userData.tiles = { boxes: pattern(o.geometry, o.position), far: max })
    : null
  o.userData.bays = (eye, fast, planes, sphere) => {
    if (original !== reduced) o.geometry = fast && U.motionMesh.value ? reduced : original
    const at = o.position,
      x = at.x - eye.x,
      y = at.y - eye.y,
      z = at.z - eye.z
    const d2 = x * x + y * y + z * z,
      m = fast ? quick : max
    if (tiles) tiles.far = m
    const apron = kind === 'apron'
    const cap = apron ? (fast ? 1540 : 3220) : tiles && m > 0 && m < 100 ? m + extent : m
    o.layers.mask = 0
    if (!o.visible || d2 >= cap * cap || d2 < min * min || (!apron && d2 >= transition(fast)[1] ** 2))
      return
    let active = true
    if (focus) {
      const u = x + focus[0],
        v = y + focus[1],
        w = z + focus[2]
      const far = fast || u * u + v * v + w * w >= focus[3] * focus[3]
      active = !!tag.lower === far
      sphere.center.set(u * 0.997, v + (u * u) / 30000, w)
    } else sphere.center.set(x * 0.997, y + (x * x) / 30000, z)
    sphere.radius = r + 3.5
    if (active && planes.intersectsSphere(sphere)) o.layers.enable(0)
    if (cast && d2 < 231 * 231) {
      if (fast) {
        if (!live && d2 < 145 * 145) o.layers.enable(3)
      } else {
        o.layers.enable(1)
        if (U.hasDetail.value && d2 < 169 * 169) o.layers.enable(2)
      }
    }
  }
  return o
}
export function exchangeHall(parts) {
  uni('gardenOrigin', new T.Vector3(bell.x, bell.top, bell.z))
  uni('hallLight', 1)
  uni('gardenHands', new T.Vector3())
  uni('steep', new T.Vector4())
  uni('cupTurn', new T.Vector2())
  uni('cupDye', new T.Vector3())
  uni('trivet', new T.Vector2())
  const porcelain = shader(placeSetting, tableware)
  const spray = fountain(),
    tray = []
  let keys
  const clear = attributes(
    shader(elevation, glazing, { transparent: true, depthWrite: false, forceSinglePass: true }),
  )
  const green = shader(leaves, translucency, { mask: frondMask, alphaToCoverage: true })
  const drum = shader(insideVertex, insideSurface)
  const locator = cabinet(uni, T)
  const iron = attributes(shader(elevation, foundry, { mask: screen }))
  const n = Math.max(...parts.map((a) => a[0].attributes.position.count))
  const blank = (k) => new T.BufferAttribute(new Int8Array(n * k), k)
  const blankUV = blank(2),
    blankNormal = blank(3),
    blankPlacement = blank(4)
  for (const [g, far, t] of parts) {
    const repeat = t.repeat
    // Generic vertex attributes are shared state, even across VAOs.
    // An instanced draw can leave a disabled attribute indeterminate.
    if (!t.leaf && !t.prop && !t.trainset) g.setAttribute('orientation', blankPlacement)
    if (!repeat && !t.leaf && !t.prop && !t.trainset) g.setAttribute('fit', blankPlacement)
    if (!g.attributes.radiosity && !t.leaf) g.setAttribute('radiosity', blankUV)
    if (!g.attributes.roundNormal) g.setAttribute('roundNormal', blankNormal)
    if (g.userData.bounds?.length) precinct.register(relocate(g.userData.bounds, repeat))
    if (t.trainset) {
      const o = mesh(setupPieces(t.trainset, g), iron, 0.189)
      o.position.set(bell.x, bell.top, bell.z)
      o.userData.kind = 'hall-' + t.kind
      o.userData.bays = (eye, fast, planes, sphere) => {
        o.layers.mask = 0
        if (!o.geometry.instanceCount) return
        sphere.center.set(bell.x + 23.782 - eye.x, bell.top + 7.23 - eye.y, bell.z + 12.061 - eye.z)
        sphere.radius = 2.754
        if (planes.intersectsSphere(sphere)) o.layers.enable(0)
      }
      continue
    }
    if (t.prop) {
      const prop = mesh(registerProp(t.prop, g), iron, 0.832)
      prop.position.set(bell.x, bell.top, bell.z)
      prop.userData.kind = 'hall-' + t.kind
      prop.userData.bays = (eye, fast) => {
        prop.layers.mask = prop.geometry.instanceCount ? (fast ? 1 : U.hasDetail.value ? 7 : 3) : 0
      }
      continue
    }
    const o = mesh(
      repeat ? multiply(g, repeat) : g,
      t.kind?.startsWith('sample-')
        ? porcelain
        : t.cartography
          ? drum
          : t.glass
            ? clear
            : t.leaf
              ? green
              : iron,
      t.glass ? 1.191 : t.leaf ? 0.177 : t.kind === 'paving' ? 0.06 : -0.143,
    )
    if (t.marks) keys = mechanisms(g, t.marks)
    if (t.portable !== undefined) {
      o.userData.kind = 'hall-' + t.kind
      o.userData.rigidRadius = 0.215
      o.userData.noCast = true
      o.visible = false
      tray.push([o, t.portable])
      continue
    }
    // The clock hands and orrery sweep well beyond their rest positions.
    // Never divide a rotating assembly by its unposed bounds.
    if (!repeat && !t.marks && !t.live) trimBatch(o, t.glass ? 11 : 6, 0.71)
    locate(o, t)
  }
  openPaths(parts[0][2].nav)
  openConcourse(parts[0][2].journeys)
  return (p, clock, fast, settings) => {
    if (Math.abs(p.x - bell.x) < 100 && Math.abs(p.z - bell.z) < 100) locator(clock)
    updatePieces(p, clock, fast)
    if (keys) keys(p, clock)
    const plate = p.serving
    if (plate) {
      const { dish, kind, cup, food, heat, height, slope, tint } = plate
      if (cup) U.cupTurn.value.set(-Math.sin(cup.azimuth), Math.cos(cup.azimuth))
      U.steep.value.set(slope || 0, height || 0, kind, heat || 0)
      const colour =
        kind === 14 || kind === 19
          ? [0.182, 0.207, 0.233]
          : kind === 17
            ? [0.271, 0.412, 0.347]
            : [0.889, 0.836, 0.713]
      U.cupDye.value.fromArray(tint || colour)
      const top = cup || food
      const h = top ? Math.max(0, top.y - dish.y - 0.013) : 1
      U.trivet.value.set(Math.exp(-h * 28), p.sheltered ? 1 : 0)
    }
    for (let [o, key] of tray) {
      const hit =
        p.parcels?.[key] ||
        (plate &&
          (key === 'dish'
            ? plate.dish
            : key === 'cup'
              ? plate.cup
              : key === plate.kind
                ? plate.food
                : null))
      o.visible = !!hit
      if (hit) {
        o.position.set(hit.x, hit.y, hit.z)
        o.rotation.set(hit.pitch ?? 0, hit.angle, 0, 'YXZ')
        if (hit.azimuth) o.rotateY(hit.azimuth)
        o.scale.setScalar(hit.scale ?? 1)
      }
    }
    spray(clock, fast)
    const time = settings.hour,
      tau = Math.PI * 2
    const running = settings.cycle ? time * 3600 : clock
    U.gardenHands.value.set(tau * (time / 12), tau * (time % 1), (tau * (running % 60)) / 60)
  }
}
