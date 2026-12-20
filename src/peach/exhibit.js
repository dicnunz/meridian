import { gardenPlan } from './straw.js'
import { bigTop } from './circus.js'
import { playPlan } from './games.js'
import { goodsPlan } from './wares.js'
import { marketPlan } from './midway.js'
import { gateway } from './gateway.js'
import { carrousel } from './carrousel.js'
import { rideTime } from './riding.js'
import { bookingPlan } from './booking.js'
import {
  AdditiveBlending,
  Vector4,
  InstancedBufferGeometry,
  InstancedBufferAttribute,
  DynamicDrawUsage,
} from 'three'
import { mesh, shader, U, uni } from '../render.js'
import { R } from '../land.js'
import { common } from './bearings.js'
import { Forge } from './iron.js'
import { posters } from './press.js'
import { vertex, fragment, filaments, lamp } from './electric.js'
import { wheelPlan } from './sunwheel.js'
const { abs, sin, cos } = Math
const at = (s, o, e) => {
  let x, y, z
  const { c, s: v } = o
  if (o.flat) {
    const e = o.tilt ? sin(o.tilt) : 0,
      h = o.tilt ? cos(o.tilt) : 1
    const depth = e * s.y + h * s.z
    x = c * s.x + v * depth
    y = h * s.y - e * s.z
    z = c * depth - v * s.x
  } else {
    x = c * s.x - v * s.y
    y = v * s.x + c * s.y
    z = s.z
  }
  const scale = o.scale || 1
  x = common.x + o.x + scale * x
  y = o.y + scale * y
  z = common.z + o.z + scale * z
  const a = (x - U.eye.value.x) / R
  e.set((R - y) * sin(a), y - U.eye.value.y + (R - y) * (1 - cos(a)), z - U.eye.value.z)
}
export function countyFair() {
  uni('fairTime', new Vector4())
  uni('fairType', null)
  let ready = false,
    open = false,
    frameObjects = []
  let wheel, booking, carousel, midway, trapeze
  function openGrounds() {
    ready = true
    U.fairType.value = posters()
    const shade = shader(vertex, fragment, { mask: 'void main(){gl_FragColor=vec4(.0);}' })
    const lamps = shader(filaments, lamp, {
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
    })
    function add(name, draw, pop, range, motion = range, config = {}) {
      let point = null
      for (let l = 2; l >= 0; l--) {
        if (range[2 - l] === 0 && motion[2 - l] === 0) continue
        const F = new Forge(l)
        draw(F)
        const shape = F.build()
        const dots = F.filaments()
        if (!shape && !dots) continue
        const base = shape || dots
        base.computeBoundingSphere()
        point ??= base.boundingSphere.center
        // Use exactly the same distance to select adjacent tiers.
        // Do not leave a gap where the silhouette gets smaller.
        const radius = base.boundingSphere.radius + point.distanceTo(base.boundingSphere.center) + 0.42
        const attributes = []
        function inst(size) {
          const a = new InstancedBufferAttribute(new Float32Array(pop.length * size), size).setUsage(
            DynamicDrawUsage,
          )
          attributes.push(a)
          return a
        }
        const frame = inst(4),
          roll = inst(4),
          colour = inst(3)
        const solids = []
        function packageOf(g, mat, order) {
          if (!g) return
          const instanced = new InstancedBufferGeometry().copy(g)
          instanced.setAttribute('anchor', frame)
          instanced.setAttribute('crank', roll)
          instanced.setAttribute('livery', colour)
          instanced.instanceCount = 0
          const item = mesh(instanced, mat, order)
          solids.push(item)
          frameObjects.push(item)
          item.userData.kind = 'fair-' + name + (mat === lamps ? '-lamp' : '') + l
          return item
        }
        const box = packageOf(shape, shade, 0.062)
        const bulbs = packageOf(dots, lamps, 5)
        function batch(eye, fast, view, sphere) {
          for (let ob of solids) ob.layers.mask = 0
          if (!open) return
          const cut = fast ? motion : range
          const far = cut[2 - l]
          if (!far || abs(eye.z - common.z) > far + 165) return
          const near = l === 2 ? 0 : cut[1 - l]
          let n = 0,
            live = false,
            shadow = false,
            nearby = false
          for (let o of pop) {
            if (o.hidden) continue
            at(point, o, sphere.center)
            const d = sphere.center.lengthSq()
            if (d > far * far || (near && d <= near * near)) continue
            const r = radius * (o.scale || 1)
            sphere.radius = r
            const seen = view.intersectsSphere(sphere)
            const cast = !fast && !config.noCast && box && d < (r + 141) ** 2 && eye.y < 321
            if (!seen && !cast) continue
            frame.setXYZW(n, o.x, o.y, o.z, o.tilt ? 2 : o.flat ? 1 : 0)
            roll.setXYZW(n, o.c, o.s, o.tilt || o.index || 0, o.scale || 1)
            const c = o.ink || 0xffffff
            colour.setXYZ(n, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
            if (seen) live = true
            if (cast) {
              shadow = true
              if (d < (r + 43) ** 2) nearby = true
            }
            n++
          }
          if (!n) return
          for (let a of attributes) {
            a.clearUpdateRanges()
            a.addUpdateRange(0, n * a.itemSize)
            a.needsUpdate = true
          }
          if (box) {
            box.geometry.instanceCount = n
            if (live) box.layers.enable(0)
            if (shadow) {
              box.layers.enable(1)
              if (nearby && U.hasDetail.value) box.layers.enable(2)
            }
          }
          if (bulbs && live) {
            bulbs.layers.enable(0)
            bulbs.geometry.instanceCount = n
          }
        }
        solids[0].userData.bays = batch
        if (solids.length > 1) solids[1].userData.bays = () => {}
      }
    }
    wheel = wheelPlan(add)
    booking = bookingPlan(add)
    carousel = carrousel(add)
    gateway(add)
    marketPlan(add)
    goodsPlan(add)
    gardenPlan(add)
    midway = playPlan(add)
    trapeze = bigTop(add)
  }
  return (p, time) => {
    const near = abs(p.z - common.z) < 2511 && abs(p.x - common.x) < 2511 && p.y < 2770
    if (open !== near) {
      open = near
      if (near && !ready) openGrounds()
      for (let item of frameObjects) item.visible = open
    }
    if (!near) return
    const clock = rideTime(p, time)
    U.fairTime.value.set(time, clock, 0, 0)
    wheel(clock)
    booking(clock)
    carousel(rideTime(p, time, 1))
    midway(p.pastime?.throwing, time)
    trapeze(rideTime(p, time, 2), U.eye.value)
  }
}
