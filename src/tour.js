import { C, R, X, Z, ground, homeZ, shift, mix, clamp, wrap } from './land.js'
import { wheels, wheelRadius } from './cycle.js'
import { floor } from './land.js'
import { chassis } from './powertrain.js'
import { sampleGrazer } from './range.js'
import { cafes } from './roastery.js'
import { park } from './ballpark.js'
import { gallery, helios } from './decks.js'
import { rings, coachHeight, trackSpeed, headAt } from './transit.js'
import { homeLook, separation } from './orbit.js'
const shots = [
  [0, 'Haven Ridge'],
  [14, 'West pasture'],
  [1, 'Marigold Downs'],
  [2, 'The homestead'],
  [3, 'Lake descent'],
  [15, 'Juniper Falls'],
  [16, 'Behind the falls'],
  [6, 'Verdant Reach'],
  [4, 'Glasswater'],
  [5, 'Port Aurora'],
  [17, 'Orbit café'],
  [18, 'Larkspur Field'],
  [10, 'Solstice'],
  [19, 'Port Aurora at night'],
  [20, 'Night drive'],
  [11, 'South transit'],
  [7, 'Kestrel Heights'],
  [8, 'Crown Express'],
  [21, 'Observation car'],
  [22, 'Helios Walk'],
  [9, 'Axial daylight'],
  [23, 'Cassini Hall'],
  [12, 'North Aperture'],
  [24, 'Meridian orbit'],
  [13, 'The long dusk'],
]
export const scenes = shots.map((shot) => shot[1])
export const span = 7,
  duration = scenes.length * span
export function compose(time, settings, p) {
  let index = Math.min(scenes.length - 1, Math.floor(time / span)),
    id = shots[index][0],
    ride = {},
    t = clamp(time / span - index),
    s = t * t * (3 - 2 * t),
    m = 0.58 * t + 0.42 * s
  let x = 0,
    z = homeZ,
    y = 0,
    yaw = 0,
    pitch = 0,
    roll = 0,
    fov = 57,
    hour = 15.5,
    weather = 0
  let Z0 = (j) => j * Z,
    X0 = (i, j) => X * i + shift(j * Z)
  switch (id) {
    case 0:
      x = 6.1 - 2.3 * m
      z = homeZ - 4.9 * m
      y = ground(x, z) + 1.68 + 0.3 * s
      yaw = 0.093 - 0.296 * m
      pitch = 0.018 + 0.146 * s
      hour = 15.27
      fov = 62
      break
    case 1:
      x = 14721 + 1.8 * m
      z = -28204 - 2.3 * m
      y = 110.27 + 1.5 + 0.67 * m
      yaw = -0.23 + 0.4 * m
      pitch = -0.16 + 0.21 * m
      hour = 16.45
      fov = 54
      break
    case 2:
      x = 13.4 + 9 * m
      z = homeZ - 19 - 2 * m
      y = ground(x, z) + 2.1 + m * 3.7
      yaw = 0.66 - 0.43 * m
      pitch = 0.019 - 0.15 * m
      hour = 10.5
      fov = 64
      break
    case 3:
      x = -98 + 185 * m
      z = homeZ - 415 * m
      y = 215 + 102 * m
      yaw = -0.11 + 0.15 * m
      pitch = -0.18 - 0.18 * m
      roll = -0.04 * Math.sin(m * Math.PI)
      hour = 15
      break
    case 4:
      z = -20310.38
      x = 6077 + 188 * t
      y = floor(x, z) + 1.51 + chassis[p.model][5]
      yaw = Math.PI / 2 + 0.441 * (1 - s)
      pitch = -0.17 + 0.062 * m
      ride = {
        mode: 'drive',
        driveCam: 3,
        heading: Math.PI * 0.5,
        v: 188 / span,
        wheelTravel: 188 * t,
        steer: 0,
        braking: false,
        pressGas: 0.44,
        switchFoot: 0,
      }
      hour = 15.36
      fov = 62
      break
    case 5:
      z = Z0(19) - 358 + 169 * m
      x = X0(-15, 19) - 80 + 340 * m
      y = 146 + 92 * m
      yaw = 2.08 + 0.32 * m
      pitch = 0.065 - 0.08 * m
      fov = 67
      hour = 16
      break
    case 6: {
      z = Z0(-25) - 95 + 48 * t
      x = X * -12 + shift(z) - 4.077
      const dx = (shift(z + 1) - shift(z - 1)) * 0.5
      const heading = Math.PI - Math.atan(dx)
      const { height, grade } = wheels(x, z, heading, ground(x, z) + 1.72)
      y = height + 1.66
      yaw = heading + 1.087 * (1 - s) + 0.117
      pitch = -0.092 + 0.103 * m
      const distance = Math.hypot(48 * t, shift(z) - shift(z - 48 * t))
      const speed = (48 / span) * Math.hypot(1, dx)
      const spin = distance / wheelRadius,
        angle = spin / 2.46
      ride = {
        mode: 'bike',
        walkRig: null,
        heading,
        v: speed,
        bike: {
          thrust: 1,
          gear: 3,
          spin,
          angle,
          grip: 0,
          cadence: speed / wheelRadius / 2.46,
          brake: false,
          distance,
          lean: 0.021 * Math.sin(angle),
          turn: 0.008 * Math.cos(angle),
          rest: 0,
          grade,
          height,
          lift: 0,
          frame: grade,
          view: 0,
          lastLook: time + 4,
          seat: 0,
          anchor: null,
        },
      }
      hour = 11
      weather = 1
      fov = 60
      break
    }
    case 7:
      z = Z0(6) - 47 - 118 * m
      x = X0(-24, 6) - 47 + 72 * m
      y = 665 + 59 * m
      yaw = 1.11 + 0.46 * m
      pitch = -0.15 - 0.18 * m
      hour = 12.5
      fov = 62
      break
    case 8:
      z = rings[3] + 23 - 28 - 39 * m
      x = 3 * X + 84 * (time + 4) + 65.5 - 106.5 * m
      y = 1063.4 + 39 * s
      yaw = -Math.PI + Math.atan2(48 - 82 * m, 28 + 39 * m)
      pitch = -0.128 - 0.415 * s
      fov = 52 + 8 * m
      hour = 15.72
      break
    case 9:
      x = -6900 + 4670 * m
      z = 4170 - 3380 * m
      y = 6700 + 1200 * m
      yaw = 1.43 + 0.22 * m
      pitch = 0.69 - 0.65 * m
      roll = -0.095 + 0.08 * m
      fov = 72
      hour = 14.2
      break
    case 10:
      z = Z0(3) - 155 + 387 * m
      x = X0(26, 3) + 46 - 46 * m
      y = 55 + 103 * m
      yaw = Math.PI + 0.17 - 0.18 * m
      pitch = 0.21 - 0.19 * m
      hour = 17.85
      fov = 59
      break
    case 11:
      z = -20312.5 + 97 - 48 * m
      x = 6020 + 192 * m
      y = 40 + 39 * m
      yaw = 1.07 - 0.25 * m
      pitch = -0.12 - 0.19 * m
      hour = 18.94
      fov = 56
      break
    case 12:
      z = -43750 - 950 * m
      x = 0 + 355 * m
      y = 9853 - 490 * m
      yaw = -0.28 - 0.18 * m
      pitch = 0.52 - 0.17 * m
      hour = 23
      weather = 1
      fov = 58 - 6 * m
      break
    case 14: {
      const animal = sampleGrazer(0, -16, 0, time + 4)
      x = -18.13 + 0.71 * m
      z = homeZ + 4.27 - 3.43 * m
      y = ground(x, z) + 1.48 + 0.47 * m
      const dx = animal.x - x,
        dz = animal.z - z
      yaw = Math.atan2(dx, -dz) - 0.096 + 0.113 * m
      pitch = Math.atan2(ground(animal.x, animal.z) + 1.18 - y, Math.hypot(dx, dz)) + 0.054
      hour = 9.31
      fov = 51
      weather = 1
      break
    }
    case 15:
      x = 458
      z = -25983 + 32.7 * t
      y = 1.69
      yaw = Math.PI - 0.043 + 0.09 * s
      pitch = 0.045 + 0.228 * m
      hour = 12.61
      fov = 69
      ride = {
        mode: 'boat',
        boat: { home: 'Haven Pier' },
        heading: Math.PI,
        v: 32.7 / span,
        bob: 0.049 * Math.sin(time * 2.45),
      }
      break
    case 16:
      x = 443.2 + 9.72 * m
      z = -25928.593
      y = ground(x, z) + 1.72
      yaw = 1.631 - 0.47 * m
      pitch = -0.121 + 0.318 * s
      hour = 14.6
      fov = 63
      ride = { mode: 'walk' }
      break
    case 17: {
      const cafe = cafes[0]
      x = cafe.x - 1.316 + 2.2 * m
      z = cafe.z + 3.841 - 2.108 * m
      y = cafe.floor + 1.521 + 0.19 * m
      yaw = 0.249 - 0.197 * m
      pitch = 0.098 - 0.186 * m
      hour = 15.29
      fov = 62
      ride = { mode: 'walk' }
      break
    }
    case 18:
      x = park.x + 6.215 - 10.45 * m
      z = park.z - 6.12 + 4.82 * m
      y = park.y + 1.41 + 3.9 * s
      yaw = Math.PI + 0.358 - 0.604 * m
      pitch = 0.154 - 0.278 * m
      hour = 16.1
      fov = 70
      weather = 1
      break
    case 19:
      x = -22129.3 + 1.96 * m
      z = 29686.67 - 1.011 * m
      y = ground(x, z) + 1.46 + 0.57 * s
      yaw = 1.768 - 0.337 * m
      pitch = -0.083 + 0.18 * m
      hour = 20.1
      fov = 60
      weather = 3
      break
    case 20:
      x = -22108 + 113 * t
      z = 29689.58
      y = floor(x, z) + 1.51 + chassis[p.model][5]
      yaw = Math.PI * 0.5 - 0.024 + 0.062 * m
      pitch = -0.115 + 0.067 * m
      fov = 70
      hour = 18.91
      weather = 3
      ride = {
        mode: 'drive',
        driveCam: 0,
        heading: Math.PI * 0.5,
        v: 113 / span,
        wheelTravel: 113 * t,
        steer: 0,
        braking: false,
        pressGas: 0.32,
        switchFoot: 0,
      }
      break
    case 21: {
      const head = headAt(3 * X + 84 * (time + 4), 1, time + 4)
      const forward = 13.166 + 4.543 * m,
        side = 0.313 - 0.295 * m
      x = head + forward
      z = rings[3] + 23 + side
      y = coachHeight + 1.72
      yaw = 1.896 - 0.38 * m
      pitch = 0.016 + 0.125 * m
      fov = 72
      hour = 14.67
      ride = {
        mode: 'rail',
        rail: { line: 3, dir: 1, head, forward, side, view: 0, seated: false },
        v: trackSpeed * (1 - y / R),
      }
      break
    }
    case 22:
      x = 1630 + 354 * m
      z = 0
      y = helios.top + 1.72
      yaw = 1.36 + 0.271 * m
      pitch = 0.021 + 0.467 * s
      fov = 64
      hour = 14.97
      ride = { mode: 'walk', deck: helios }
      break
    case 23:
      x = 2911.12 + 5.67 * m
      z = -49936.29 - 7.82 * m
      y = gallery.top + 1.5 + 0.47 * m
      yaw = 1.081 + 0.614 * m
      pitch = 0.119 + 0.131 * s
      fov = 63
      hour = 15.5
      weather = 1
      ride = { mode: 'walk', deck: gallery }
      break
    case 24: {
      const q = { x: 63.18 + 19.3 * m, y: -7.17 + 13.71 * m, z: 76.82 + 27.46 * m }
      const target = homeLook(q)
      x = 0
      z = 49921
      y = 84
      yaw = target.yaw - 0.158 + 0.173 * m
      pitch = target.pitch + 0.029 + 0.051 * m
      roll = -0.08 + 0.115 * s
      hour = 12
      fov = 63
      weather = 1
      ride = {
        pod: { ...q, clearance: separation(q.x, q.y, q.z), thrust: 0, cabin: false, home: null },
        heading: yaw,
      }
      break
    }
    case 13:
      x = 5.8
      z = homeZ - 10 * m
      y = ground(x, z) + 1.74 + 15 * s
      yaw = -0.16 + 0.18 * m
      pitch = 0.075 + 0.22 * s
      hour = 17.3 + 2.45 * m
      fov = 65
      break
  }
  setCamera(p, { x: wrap(x), y, z, yaw, pitch, roll, ...ride })
  Object.assign(settings, { hour, weather, fov, cycle: 0 })
  return index
}

// A seek can cut from a vehicle or a distant deck to a footpath.
export function setCamera(p, shot) {
  Object.assign(p, {
    roll: 0,
    mode: 'fly',
    rail: null,
    plane: null,
    boat: null,
    dive: null,
    bike: null,
    pod: null,
    spill: null,
    splash: null,
    deck: null,
    scope: null,
    tram: null,
    streetcar: null,
    lastJourney: null,
    aerostat: null,
    belt: 0,
    lift: null,
    climb: null,
    derby: null,
    match: null,
    cafeSeat: null,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    bob: 0,
    wet: false,
    zoom: 1,
    cruise: null,
    rig: null,
    landing: false,
    takeTime: undefined,
    focusPlane: 0,
    filmIris: 0,
    alightAt: null,
    ...shot,
  })
}
