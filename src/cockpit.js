import * as T from 'three'
import { shader, mesh, uni, U, renderer } from './render.js'
import { width as deckWidth, height as deckHeight } from './motors/cabin/radiance.js'
import { WaterBlade, lengths } from './motors/cabin/sweep.js'
import { paneInputs, rainGlass } from './valley/rainGlass.js'
import { rainy } from './tempest.js'
import { autoColours } from './vehicles.js'
import { cluster } from './dash.js'
import { hub, tilt } from './grip.js'
import { angleAt, pedalPosition } from './pedals.js'
import { drivingHands } from './motoring.js'
import { clamp, wrap } from './land.js'
import { closeCars } from './carshare.js'
import { revs, chassis } from './powertrain.js'
import { interiorStock, loosePart } from './motors/cabin/assembly.js'
import { windowLine, pane, sweep } from './motors/cabin/glasshouse.js'
import { gaugeData, arc, kmRange, rpmRange } from './motors/cabin/instruments.js'
import { footplate } from './motors/cabin/controls.js'
import { spec } from './motors/cabin/trim.js'
import { interiorVertex, upholstery } from './motors/cabin/upholstery.js'
import { glassVertex, windshield } from './motors/cabin/weather.js'
import { sunshine } from './motors/cabin/sun.js'
import { cropCabin } from './motors/cabin/crop.js'

const srgb = (v, c) => v.set((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
const body = new T.Vector3()
const posture = new T.Vector3()
// Driver view in the same road-relative frame as the drawn motorist.
// Induce small, damped displacements under hard turning or braking.
function sit(p, d, attitude, sight) {
  const w = p.cruise ? null : p.dynamics
  const heave = w?.heaveLoad || 0
  posture.set(-sight.x, -sight.y, -sight.z).applyQuaternion(attitude)
  U.pilotEye.value.fromArray(d.eye)
  body.set(-d.eye[0], d.eye[1] - 1.51 - chassis[p.model][5] + heave, -d.eye[2]).applyQuaternion(attitude)
  U.eye.value.add(body).sub(posture)
}
function marks(p) {
  const marks = p.dents
  for (let i = 0; i < 3; i++) {
    const d = marks?.[i],
      v = U['cabinFold' + i].value
    if (d) v.set(d.x, d.z, d.depth * d.nx, d.depth * d.nz)
    else v.set(0, 0, 0, 0)
    U.cabinScuffs.value.setComponent(i, Math.min(1, (d?.scuff || 0) * 0.0625))
  }
}

// A second index onto the existing cockpit attributes. In the open
// doorway the visible fascia has world depth, so the sill, A-pillar
// and seats occlude it correctly from any angle.
const panels = new WeakMap()
function openView(full) {
  let g = panels.get(full)
  if (!g) {
    const [start, end] = full.userData.binnacle
    g = new T.BufferGeometry()
    for (const [key, a] of Object.entries(full.attributes)) g.setAttribute(key, a)
    const faces = full.index.array.filter((i) => i >= start && i < end)
    g.setIndex(new T.BufferAttribute(faces, 1))
    g.boundingSphere = full.boundingSphere
    panels.set(full, g)
  }
  return g
}
export function cockpit(offer) {
  uni('openCabin', false)
  uni('lacquer', new T.Vector3())
  uni('pilotEye', new T.Vector3())
  const gate = new T.Vector4(0, 0, 1, 0)
  uni('pilotDoor', gate)
  uni('saloon', new T.Vector3())
  uni('binnacle', new T.Vector4())
  uni('paneFit', new T.Vector4())
  uni('bladeBed', new T.Vector4())
  uni('bladeBow', new T.Vector4())
  uni('cabinScuffs', new T.Vector3())
  for (let j = 0; j < 3; j++) uni('cabinFold' + j, new T.Vector4())
  const daylight = sunshine(U, renderer, uni)
  const change = cluster()
  const mat = shader(interiorVertex, upholstery)
  const clear = shader(glassVertex, windshield, {
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
  })
  const drive = new WaterBlade()
  const deckTexture = new T.DataTexture(null, deckWidth, deckHeight)
  deckTexture.generateMipmaps = true
  deckTexture.magFilter = T.LinearFilter
  deckTexture.minFilter = T.LinearMipmapLinearFilter
  const wind = Object.assign(Object.create(U), paneInputs(), {
    panelLight: { value: deckTexture },
    panelSeat: { value: posture },
    bladeWater: { value: drive.hose },
    bladeMotor: { value: new T.Vector4() },
  })
  clear.uniforms = clear.economy.uniforms = wind
  const light = rainGlass(wind, (navigator.deviceMemory || 8) < 4 ? 2 : 0, 751, drive)
  const hold = drivingHands(daylight)
  const empty = new T.BufferGeometry()
  const list = []
  function part(id, g = empty, m = mat) {
    const ob = mesh(g, m, m === mat ? 0 : 10)
    Object.assign(ob.userData, {
      always: true,
      cabin: true,
      kind: m === mat ? 'cabin' : 'windshield',
      piece: id,
    })
    ob.visible = false
    list.push(ob)
    if (m === mat) daylight.add(ob)
    return ob
  }
  const shell = part('dashboard'),
    wheel = part('wheel'),
    lid = part('bonnet')
  shell.onBeforeRender = cropCabin
  const needles = [part('tachometer'), part('speed')]
  const heels = [0, 1, 2].map((i) =>
    part(
      'pedal' + i,
      loosePart((b) => footplate(b, i)),
    ),
  )
  const wipers = lengths.map((radius) => Math.round(1000 * radius)).map((r) =>
    part(
      'wiper' + r,
      loosePart((b) => sweep(b, r)),
    ),
  )
  const glass = part('film', empty, clear)
  glass.onBeforeRender = (r, scene, cam, geom, mat) => {
    if (U.mirroring.value || U.casting.value || mat.uniforms !== wind) return
    light.show(r, cam, mat, 0.73, U.clock.value, U.paneFit.value.z)
  }
  const q = new T.Quaternion(),
    euler = new T.Euler(0, 0, 0, 'YXZ')
  const angle = new T.Quaternion(),
    localEuler = new T.Euler()
  let complete
  let current = -1,
    dimensions,
    g
  function fit(model) {
    if (current === model) return
    const o = spec(model)
    dimensions = windowLine(o)
    g = gaugeData(model)
    const [interior, rim, paint, pin] = interiorStock(model)
    complete = shell.geometry = interior
    deckTexture.image.data = interior.userData.panelLight
    deckTexture.needsUpdate = true
    wheel.geometry = rim
    lid.geometry = paint
    for (let needle of needles) needle.geometry = pin
    if (glass.geometry !== empty) glass.geometry.dispose()
    glass.geometry = loosePart((b) => pane(b, dimensions))
    srgb(U.saloon.value, o.lit)
    current = model
  }
  function local(ob, x, y, z, pitch = 0, spin = 0, yaw = 0) {
    ob.position.set(x, y, z).applyQuaternion(q).add(posture)
    ob.quaternion.copy(q).multiply(angle.setFromEuler(localEuler.set(pitch, yaw, spin, 'XYZ')))
  }
  function pointer(j, value) {
    const s = j * 2 - 1
    const p = g.dialFace(s)(0, 0, 0)
    local(needles[j], p[0] * 0.001, p[1] * 0.001, p[2] * 0.001, g.pitch, arc(value), -g.toe * s)
  }
  return (p, hour, t, pitch, weather, sight) => {
    const step = p.carStep
    const open = !!step?.outside && !step.chase
    const active = step ? !step.chase : p.mode === 'drive' && p.driveCam < 2
    const inside = active && p.driveCam === 0
    U.openCabin.value = open
    for (let ob of list) ob.visible = inside
    lid.visible = active && !open
    glass.visible = inside && !open
    if (!inside && wind.rainFilm.value) light.release()
    for (const wiper of wipers) wiper.visible = inside && !open
    const rain = p.rainLevel ?? (rainy(weather) ? 1 : 0)
    let sweepAngle=0
    if (inside || p.mode==='drive') {
      sweepAngle=drive.drive(t,rain,p.v)
      p.bladePhase=drive.phase
      p.bladeRate=drive.rate
    }
    if (!active) {
      // Reuse the collision system's nearby bays, including city cars.
      // Do not construct a dashboard or force a car to enter the scene.
      if (offer && p.mode === 'walk' && !p.deck && !p.streetcar && !p.wet) {
        for (const car of closeCars(p.x, p.z)) {
          if (car.rolling || Math.abs(car.y + 1.73 - p.y) > 3.2) continue
          if (Math.hypot(wrap(car.x - p.x), car.z - p.z) > 13.5) continue
          // Pedals and glass use the same panel format. Both have
          // normals even when the recipe is still in the worker.
          offer(heels[0], mat)
          offer(heels[0], clear)
          offer(hold.part)
          offer(heels[0], daylight.shell, true)
          offer(hold.part, daylight.driver, true)
          offer = null
          break
        }
      }
      hold(false)
      return
    }
    fit(p.model)
    shell.geometry = open ? openView(complete) : complete
    if (step) {
      const { x, z, c, s } = step.gate
      gate.set(x, z, c, s)
      q.copy(step.frame)
      posture.copy(step.shift)
      U.pilotEye.value.fromArray(dimensions.eye)
    } else {
      gate.set(0, 0, 1, 0)
      q.setFromEuler(euler.set(pitch, -p.heading, p.roll * 0.81, 'YXZ'))
      if (inside) sit(p, dimensions, q, sight)
      else posture.set(0, 0, 0)
    }
    hold(inside && !open, q, p.steer, p.switchFoot, p.pressGas, posture, step, sight)
    srgb(U.lacquer.value, autoColours[p.paint])
    marks(p)
    local(lid, inside ? 0 : -0.392, inside ? 0 : -0.366, inside ? 0 : 0.177)
    if (!inside) return
    change(p, hour, t)
    local(shell, 0, 0, 0)
    local(wheel, ...hub, tilt, -p.steer * 1.21)
    for (let i = 0; i < 3; i++)
      local(heels[i], ...pedalPosition(i), angleAt(i, p.switchFoot || 0, p.pressGas || 0))
    const tach = clamp(revs(p) / rpmRange(p.model))
    const kph = clamp((Math.abs(p.v) * 3.6) / kmRange(p.model))
    pointer(0, tach)
    pointer(1, kph)
    U.binnacle.value.set(tach, kph, hour, p.model)
    const c = Math.cos(sweepAngle), s = Math.sin(sweepAngle)
    const { y0, y1, z0, z1, w0, w1, span } = dimensions
    U.bladeBed.value.set(y0, y1-y0, z0, z1-z0).multiplyScalar(.001)
    U.bladeBow.value.set(.001*w0, .001*w1, c, s)
    wind.bladeMotor.value.set(drive.rate, drive.phase < Math.PI ? 1 : -1, c, s)
    for (const wiper of wipers) local(wiper, 0, 0, 0)
    U.paneFit.value.set(drive.phase, span * .001, rain, clamp(Math.abs(p.v) * 0.023))
    local(glass, 0, 0, 0)
    daylight.expose(q, p, posture)
    return step ? null : shell
  }
}
