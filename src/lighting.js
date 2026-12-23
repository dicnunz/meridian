import { endLights } from './roads/watch.js'
import { powered } from './motors/dent.js'
import { carInGlass } from './downtown/livery.js'
import { dip } from './dipped.js'
import { frontages } from './counties/windowLight.js'
import { streetSources } from './counties/light.js'
import { contactScale, halfLength, optics } from './motors/platform.js'
import { park, nearPark } from './ballpark.js'
import { towers } from './stadium.js'
import { signal, junction } from './traffic.js'
import * as T from 'three'
import { ground, shift, clamp, smooth, X, Z, homeZ } from './land.js'
import { U, mesh, geo, shader } from './render.js'

// Small, depth-tested light coronas, with a warmer scatter through rain.
// Reuse the buffers as traffic moves, including the lights at intersections.
export function cityLights() {
  const capacity = 492
  const pos = new Float32Array(capacity * 12),
    colour = new Float32Array(capacity * 16)
  const uv = [],
    indices = []
  for (let i = 0; i < capacity; i++) {
    let j = i * 4
    uv.push(-1, -1, 1, -1, 1, 1, -1, 1)
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  const g = geo({ position: [pos, 3], lamp: [colour, 4], uv: [uv, 2] }, indices)
  const cycles = shader(
    `
   attribute vec4 lamp;
   varying vec2 st;
   varying vec3 glow;
   void main(){
     st=uv;
     vec3 center=bend(position);
     float distanceToCamera=length(center);
     vec3 facing=center*(1.-min(.6,.29/distanceToCamera));
     float radius=lamp.a*(.88+storm*.57)*(1.+.0032*distanceToCamera);
     vPos=facing+vec3(uv*radius,0.)*mat3(viewMatrix);
     depth=1.+(projectionMatrix*viewMatrix*vec4(vPos,1.)).w;
     gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
     placeDepth();
     glow=lamp.rgb*(1.-smoothstep(.05,.85,day))*(1.-smoothstep(122.,382.,distanceToCamera));
   }`,
    `
    varying vec2 st;
    varying vec3 glow;
    void main(){
      float radial=length(st);
      float space=max(0.,1.-radial);
      float flare=exp(-abs(st.x)*4.-abs(st.y)*97.);
      float v=(.045/(.055+radial*radial*5.6)+.45*exp(-radial*19.)+.096*flare)*space;
      finish(glow,v);
    }`,
    { side: T.FrontSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending },
  )
  let obj = mesh(g, cycles, 7)
  obj.userData.always = true
  const P = g.attributes.position,
    C = g.attributes.lamp
  P.setUsage(T.DynamicDrawUsage)
  C.setUsage(T.DynamicDrawUsage)
  let size = 0
  function put(x, y, z, r, g, b, s) {
    if (size >= capacity) return
    for (let j = 0; j < 4; j++) {
      P.setXYZ(size * 4 + j, x, y, z)
      C.setXYZW(size * 4 + j, r, g, b, s)
    }
    size++
  }
  function start() {
    size = 0
    U.beamCount.value = 0
    U.autoCount.value = 0
    for (let s of U.roadScale.value) s.set(1, 1, 999, 0)
    U.streetLights.value.set(0, 0)
    U.litCount.value = 0
    for (const e of U.streetEmitters.value) e.w = 0
  }
  const lamp = new T.Vector3()
  function vehicle(p, chassis, angle, variant, d, brake, size = null, player = false) {
    const { x, z } = chassis.position
    if (d > 188) return
    let dx = Math.sin(angle),
      dz = Math.cos(angle)
    const level = chassis.position.y - p.y
    const run = size ? size.length * 0.5 : variant < 8 ? halfLength(variant) : 2.27
    const slope = size?.pitch ?? -chassis.rotation.x
    if (d < 67 && U.autoCount.value < 9) {
      const scale = U.roadScale.value[U.autoCount.value]
      if (variant < 8) contactScale(scale, variant, level, slope)
      else scale.set(size ? size.width * 0.512 : 1, run / 2.27, level, slope)
      carInGlass(U, variant, size?.id ?? chassis.userData.roadColour, brake)
      U.autoPose.value[U.autoCount.value++].set(x - p.x, z - p.z, dx, dz)
    }
    if (U.day.value > 0.89) return
    if (!player && d < 117 && U.beamCount.value < 6) {
      U.beamHeight.value[U.beamCount.value].set(level, slope, run - 2.27)
      U.beams.value[U.beamCount.value++].set(x - p.x, z - p.z, dx, dz)
    }
    let toward = (p.x - x) * dx + (p.z - z) * dz
    const head = smooth(0.15, 0.89, toward / Math.max(0.01, d))
    const tail = smooth(0.15, 0.82, -toward / Math.max(0.01, d))
    const unit = optics[variant]
    const h = variant === 11 ? 0.779 : 0.832
    const spacing = (size?.width || 2.25) * 0.392
    for (const side of [-1, 1]) {
      const dents = chassis.userData.dents
      if (head > 0.02 && powered(dents, side * (unit?.[0] ?? spacing), unit?.[2] ?? run)) {
        lamp
          .set(side * (unit?.[0] ?? spacing), unit?.[1] ?? h, unit?.[2] ?? run + 0.006)
          .applyQuaternion(chassis.quaternion)
          .add(chassis.position)
        put(lamp.x, lamp.y, lamp.z, head, head * 0.97, head * 0.81, 1.1)
      }
      if (tail > 0.02 && powered(dents, side * (unit?.[3] ?? spacing), unit?.[5] ?? -run)) {
        lamp
          .set(side * (unit?.[3] ?? spacing), unit?.[4] ?? h + 0.005, unit?.[5] ?? -run - 0.006)
          .applyQuaternion(chassis.quaternion)
          .add(chassis.position)
        put(
          lamp.x,
          lamp.y,
          lamp.z,
          tail * (brake ? 1.35 : 0.67),
          0.062 * tail,
          0.014 * tail,
          brake ? 1.16 : 0.64,
        )
      }
    }
  }
  function end(p, a, b) {
    dip(U)
    if (p.mode === 'bike' && p.bike.lamp) {
      const { lamp, tail, brake } = p.bike
      const front = smooth(
        -0.1,
        1,
        (U.eye.value.x - p.x) * Math.sin(p.heading) - (U.eye.value.z - p.z) * Math.cos(p.heading),
      )
      if (front > 0.03) put(lamp.x, lamp.y, lamp.z, 1.33 * front, 1.26 * front, 1.19 * front, 0.64)
      if (front < 0.97)
        put(tail.x, tail.y, tail.z, (1 - front) * (brake ? 1.9 : 0.88), 0.043, 0.025, brake ? 0.571 : 0.364)
    }
    if (Math.abs(p.x) < 205 && Math.abs(p.z - homeZ) < 234 && U.day.value < 0.9) {
      for (const z of [homeZ - 4, homeZ - 12]) {
        const x = shift(z) + 9.6
        put(x, ground(x, z) + 1.81, z, 1.19, 0.651, 0.269, 0.956)
      }
      for (const t of [-1, 1]) put(32 + t * 1.33, 137.87, homeZ - 32.17, 1.07, 0.666, 0.228, 0.941)
      put(40, 137.974, homeZ - 64.797, 1.25, 0.766, 0.338, 1.56)
    }
    if (nearPark(p.x, p.z, 384) && U.day.value < 0.9) {
      for (const [u, v, h] of towers) {
        const a = Math.atan2(-u, 46 - v)
        const sx = Math.sin(a),
          sz = Math.cos(a)
        for (let f of [-2.1, 0, 2.1]) {
          put(
            park.x + u + sx * 0.87 + f * sz,
            park.y + h,
            park.z + v + sz * 0.87 - f * sx,
            1.04,
            1.13,
            1.25,
            5.276,
          )
        }
      }
    }
    if (p.street && U.day.value < 0.9) {
      U.streetLights.value.set(1, ground(p.x, p.z))
      junction(a, b, (ax, az, x, z, rot, axis, offset) => {
        if (ground(ax, az) < 4.9) return
        const nx = Math.sin(rot),
          nz = Math.cos(rot)
        const alignment = nx * (p.x - x) + nz * (p.z - z)
        if (alignment < 0.4) return
        const lens = signal(U.clock.value, axis, offset)
        const h = Math.max(ground(ax, az) + 5.93, ground(x, z) + 5.94) - 0.47 - 0.445 * lens
        const colour =
          lens === 0 ? [1.32, 0.069, 0.016] : lens === 1 ? [1.21, 0.68, 0.033] : [0.043, 1.16, 0.59]
        put(x + nx * 0.4, h, z + nz * 0.4, ...colour, 1.12)
      })
      const x = a * X,
        z = b * Z
      const local = U.streetEmitters.value
      const ranges = new Float32Array(8).fill(77)
      function street(x, z, y, scale) {
        let h = ground(x, z)
        if (h < 2 || Math.hypot(x - p.x, z - p.z) > 383) return
        put(x, h + y, z, 1.27, 0.89, 0.5, scale)
        // Share the same emitters with the vehicle coating. The crown
        // of a roadside lamp gives a wider reflection than a signal.
        const d = Math.hypot(x - p.x, z - p.z)
        if (d >= 77) return
        let last = 0
        for (let j = 1; j < ranges.length; j++) if (ranges[j] > ranges[last]) last = j
        if (d < ranges[last]) {
          local[last].set(x, h + y, z, scale)
          ranges[last] = d
        }
      }
      for (let side of [-1, 1]) {
        for (let s of [-1, 1]) {
          street(x + shift(z + side * 8.03) + s * 7.37, z + side * 8.03, 6.03, 2.75)
        }
        for (let n = -6; n <= 6; n++)
          if (n) {
            street(x + shift(z) + n * 43.8 + side * 1.45, z + side * 3.65, 7.796, 3.16)
          }
        let start = Math.ceil((z - 372) / 32) * 32
        for (let j = start; j < z + 372; j += 32) {
          if (Math.abs(j - z) < 11) continue
          street(x + shift(j) + side * 7.28, j, 6.384, 2.72)
        }
      }
    }
    if (!U.townCount?.value) {
      streetSources(p, U, put)
      U.litCount.value = frontages(p, U, 64 * X)
      if (U.litCount.value && U.streetLights.value.x < 0.5) U.streetLights.value.set(2, ground(p.x, p.z))
    }
    if (Math.abs(p.z) > 49590) endLights(p, U, put)
    if (U.townCount?.value) {
      // Local illuminated streets have their own bounce field. Only
      // the vehicle enamel shares individual lamps with this pass.
      U.streetLights.value.set(0.324, 0)
      const eye = U.eye.value
      for (let i = 0; i < 8; i++) {
        const v = U.townLamp.value[i]
        U.streetEmitters.value[i].set(v.x + eye.x, v.y + eye.y, v.z + eye.z, v.w * 2.24)
      }
    }
    obj.visible = size > 0
    if (!size) return
    for (const attribute of [P, C]) {
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0, size * 4 * attribute.itemSize)
      attribute.needsUpdate = true
    }
    g.setDrawRange(0, size * 6)
  }
  return { vehicle, start, end }
}
