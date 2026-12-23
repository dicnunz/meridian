import {
  CustomBlending,
  OneFactor,
  ZeroFactor,
  OneMinusSrcAlphaFactor,
  FrontSide,
  DynamicDrawUsage,
  PlaneGeometry,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  Vector4,
  Sphere,
} from 'three'
import { mesh, shader, uni, U } from '../render.js'
import { admission } from './promenade.js'
import { startConcert } from './join.js'
import { playRound } from './score.js'
import { vertex, light } from './lights.js'
import { nightProgram } from './venues.js'
import { crossing } from './crossing.js'
import { medusae } from './medusae.js'
import { motors } from './motors.js'
const { abs, sin, cos } = Math
const radius = 153

function group(rig, venue, lamp, close) {
  const { x, y, z, scale, yaw, tilt, id } = venue
  const flight = rig()
  const phase = venue.shift
  const geometry = new InstancedBufferGeometry().copy(new PlaneGeometry(2, 2))
  const field = new InstancedBufferAttribute(flight.positions, 3).setUsage(DynamicDrawUsage)
  const info = flight.keys
  if (id) for (let j = 0; j < info.length; j += 4) info[j] += 2
  geometry.setAttribute('course', field)
  geometry.setAttribute('part', new InstancedBufferAttribute(info, 4))
  geometry.instanceCount = flight.size
  geometry.boundingSphere = new Sphere(undefined, radius)
  const ob = mesh(geometry, lamp, 9)
  ob.userData.kind = id ? 'moon-fleet' : 'arch-fleet'
  ob.scale.setScalar(scale)
  ob.rotation.set(tilt, -yaw, 0, 'YXZ')
  ob.position.set(x, y, z)
  const score = U.lightingScore.value[id]
  let last = -1
  ob.visible = false
  venue.sample = (t) => {
    if (last === t) return flight.positions
    last = t
    flight.step(last)
    field.needsUpdate = true
    return flight.positions
  }
  const sample = () => venue.sample(score.x)
  venue.count = flight.size
  let publicRound
  venue.leave = (state, clock) => {
    venue.shift = state.time - clock
    venue.epoch = state.start
    publicRound = null
  }
  // Called for the active camera and again for the car and water mirrors.
  // Never pay for the night choreography behind an opaque roof in daylight.
  ob.userData.bays = (eye, fast, planes, sphere) => {
    ob.layers.mask = 0
    if (!ob.visible) return
    const a = (x - eye.x) / 15000
    sphere.center.set((15000 - y) * sin(a), y - eye.y + (15000 - y) * (1 - cos(a)), z - eye.z)
    sphere.radius = radius * scale + 5
    if (!planes.intersectsSphere(sphere)) return
    ob.layers.enable(0)
    sample()
  }
  return (eye, time, power, solo, film) => {
    ob.visible = power > 0.001 && abs(x - eye.x) < 1820 && abs(z - eye.z) < 1820 && abs(y - eye.y) < 1680
    if (!ob.visible) return
    if (eye.y < 792) U.underLights.value = true
    const live = solo?.id === id
    const t = live ? solo.time : time + (film ? phase : venue.shift)
    let on = live ? solo : null
    if (!film && !live && !solo) {
      if (!publicRound || t < publicRound.time) publicRound = playRound(id, Math.min(t, venue.epoch ?? 0))
      // A saved four-bar take is also projected back into the open
      // world. The other venue has its own timetable and mix.
      if (publicRound.take.length) {
        publicRound.update(t - publicRound.time)
        on = publicRound
      }
    }
    const offset = id * 8
    if (on) for (let j = 0; j < 8; j++) U.flightKeys.value[offset + j].fromArray(on.cues[j])
    score.set(t, power, on ? 1 : 0, 0)
    close.project(eye, flight, venue, t, sample)
  }
}

export function evening() {
  uni('underLights', false)
  uni('lightingScore', [new Vector4(), new Vector4()])
  uni(
    'flightKeys',
    Array.from({ length: 16 }, () => new Vector4(0, -3, 0, 0)),
  )
  uni('nightFlights', true)
  const lamp = shader(vertex, light, {
    transparent: true,
    depthWrite: false,
    // Add radiance, but remove the lamp's footprint from the clouds
    // integrated after this draw. Never write the whole quad to depth.
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
    side: FrontSide,
  })
  const close = motors()
  const shows = admission(startConcert)
  const spots = [crossing, medusae].map((rig, i) => group(rig, shows[i], lamp, close))
  return (p, clock, settings) => {
    U.underLights.value = false
    const on = U.nightFlights.value ? nightProgram(settings.hour, U.day.value, U.storm.value) : 0
    const conductor = p.pastime?.concert
    for (const refresh of spots) refresh(U.eye.value, clock, on, conductor, p.takeTime !== undefined)
    close.done()
  }
}
