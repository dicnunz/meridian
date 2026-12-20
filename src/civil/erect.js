import { spans } from './soffit.js'
import { DynamicDrawUsage, InstancedBufferGeometry, InstancedBufferAttribute } from 'three'
import { mesh, shader, U, uni, trimBatch } from '../render.js'
import { press, patina } from './finish.js'
import { pierPlan, cabinHeight, assemblies, place } from './plan.js'
import { R } from '../land.js'
const { sin, cos, abs } = Math
export function gantries() {
  const piers = pierPlan()
  const manifest = assemblies()
  const material = shader(press, patina, { mask: 'void main(){gl_FragColor=vec4(0.);}' })
  uni('pierRelief', true)
  for (const coarse of [false, true]) {
    const deck = mesh(spans(coarse), material)
    trimBatch(deck, coarse ? 1150 : 530, coarse ? 4 : 3)
    Object.assign(deck.userData, { always: true, fine: !coarse, coarse, kind: 'orbital' })
  }
  for (const section of manifest) {
    const { shape, kind, range, quick, radius } = section
    const g = new InstancedBufferGeometry().copy(shape)
    const fill = () =>
      new InstancedBufferAttribute(new Float32Array(piers.length * 4), 4).setUsage(DynamicDrawUsage)
    const survey = fill(),
      livery = fill()
    g.setAttribute('survey', survey)
    g.setAttribute('livery', livery)
    const ob = mesh(g, material)
    ob.userData.kind = 'pier-' + kind
    // Individual cars, the nearby service details, and the full
    // 128-pier silhouette all use their own compact visible range.
    ob.userData.bays = (eye, fast, planes, sphere) => {
      ob.layers.mask = 0
      if (kind !== 'legs' && !U.pierRelief.value) return
      const start = (fast ? quick : range) + radius
      const east = sin(eye.x / R),
        north = cos(eye.x / R)
      let n = 0,
        live = false,
        shadow = false
      const t = U.clock.value
      sphere.radius = radius
      for (const site of piers) {
        if (abs(site.z - eye.z) > start) continue
        place(section, site, eye, east, north, sphere.center)
        const d = sphere.center.lengthSq()
        if (d > start * start) continue
        const casts =
          !fast &&
          d < (radius + 234) * (radius + 234) &&
          abs(eye.z - site.z) < 514 &&
          abs(sphere.center.x) < 435
        const seen = planes.intersectsSphere(sphere)
        if (!seen && !casts) continue
        survey.setXYZW(n, site.x, site.base, site.z, site.id)
        livery.setXYZW(n, site.red, site.green, site.blue, cabinHeight(site, t))
        n++
        if (casts) shadow = true
        if (seen) live = true
      }
      g.instanceCount = n
      if (!n) return
      for (let field of [survey, livery]) {
        field.clearUpdateRanges()
        field.addUpdateRange(0, 4 * n)
        field.needsUpdate = true
      }
      if (live) ob.layers.enable(0)
      if (shadow) {
        ob.layers.enable(1)
        if (U.hasDetail.value) ob.layers.enable(2)
      }
    }
  }
}
