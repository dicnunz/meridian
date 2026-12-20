import { forView, shadowBounds } from '../../cluster.js'
import { motionSurface } from '../../curveIndex.js'
import { serviceEvent } from './intervals.js'
import { Vector2, Vector3, Vector4, Matrix4 } from 'three'
import { mesh, shader, uni, U, camera, cascadeCache } from '../../render.js'
import { bell } from '../../bell/survey.js'
import { streetProjection } from '../bitumen.js'
import { castSolid } from '../patina.js'
import { fleet, atRail } from '../line.js'
import { solidLine, lineGlass, inputs } from './varnish.js'
import { salonSheet } from './model.js'
import { pieces, tramRig } from './carriage.js'
const { max, min, hypot } = Math

const rolling =
  streetProjection +
  inputs +
  `
attribute vec4 facet,tint;
attribute float wheelhouse;
attribute vec3 roundNormal;
attribute vec2 radiosity;
varying vec2 enamelLight;
uniform mat4 mounts[${pieces}],hollisBody;
uniform vec4 carEvents,carTrip;
uniform vec3 carRelative;
void main() {
   mat4 m=mounts[int(wheelhouse+.5)];
   vec3 p=(m*vec4(position,1.)).xyz;
   vec3 world=mat3(hollisBody)*p;
   vec3 delta=carRelative+world;
   if(!casting) {
     enamelLight=vec2(radiosity.x/${2 * salonSheet.w}.,1.-radiosity.y/${4 * salonSheet.h}.);
     Tpost=hollisBody[3].xyz+world;
     tintMetal=vec4(tint.rgb*(1./255.),tint.a);
     shape=facet*vec4(1./1024.,1./1024.,1./4096.,1.);
     // The packed livery colours are neutral across every face.
     shape.z=1.;
     axisNormal=mat3(hollisBody)*mat3(m)*roundNormal;
     letter=uv;
     body=p;
     carriage=carEvents;
     source=carTrip;
   }
   streetscape(delta);
}
`

const carriageProgram = '#define ONBOARD\n'
function carShaders() {
  uni(
    'mounts',
    Array.from({ length: pieces }, () => new Matrix4()),
  )
  uni('hollisBody', new Matrix4())
  uni('wiperPhase', new Vector2())
  uni('capstan', new Vector4())
  uni('wicket', new Vector4(0, 0, 0, 0))
  uni('carEvents', new Vector4())
  uni('carTrip', new Vector4())
  uni('carRelative', new Vector3())
  return [
    shader(rolling, carriageProgram + solidLine, { mask: castSolid }),
    shader(rolling, carriageProgram + lineGlass, {
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
    }),
  ]
}

const r = 7.541
// Reuse the same meshes, shaders and seat cloth across the fleet. The
// rig's body transform and attachments are always uploaded together.
export function rollingStock(wires, parts) {
  const [solid, transparent] = carShaders()
  const model = []
  for (let [g, , t] of parts) if (t.surface === 'hollis') model[t.tier] = g
  const panes = model[4]
  const reduced = model.map(motionSurface)
  const partsByMesh = new Map()
  uni('carSections', true)
  for (const g of new Set(model.concat(reduced))) {
    if (g.index.count < 15552) continue
    partsByMesh.set(g, forView(g, 0.714, 0.047, null, g.attributes.wheelhouse.array))
  }
  const anchor = new Matrix4().makeTranslation(bell.x, 0, bell.z)
  const rigs = Array.from({ length: fleet }, (_, id) => {
    const value = tramRig()
    const local = value.frames.map(() => new Matrix4())
    const inverse = new Matrix4()
    const world = value.frames.map(() => new Matrix4())
    let view
    const base = mesh(model[0], solid, 0.032)
    const glass = mesh(panes, transparent, 2.23)
    const stage = (renderer, scene, camera, geometry, material) => {
      const eye = U.eye.value,
        p = value.pose
      U.carRelative.value.set(p.p[0] + bell.x - eye.x, p.y - eye.y, p.p[1] + bell.z - eye.z)
      U.mounts.value = local
      U.hollisBody.value = value.frames[0]
      U.carEvents.value = value.info
      U.carTrip.value = value.saloon
      U.wiperPhase.value.fromArray(value.clear)
      material.uniformsNeedUpdate = true
      const parts = partsByMesh.get(geometry)
      if (!parts) return
      if (!U.carSections.value) return parts.restore()
      const bounds = U.casting.value
        ? U.detailCast.value
          ? shadowBounds(U.sun.value, U.lightGrid.value, true, false)
          : cascadeCache.bounds
        : view
      parts.select(eye, bounds, world, 0, U.boxSections.value)
    }
    for (let o of [base, glass]) {
      o.position.set(bell.x, 0, bell.z)
      const panel = o === glass
      o.userData.kind = panel ? 'lakeside-car-glass' : 'lakeside-car'
      o.onBeforeRender = stage
      o.visible = false
      o.userData.bays = (eye, fast, planes, sphere) => {
        view = planes
        o.layers.mask = 0
        if (!o.visible) return
        const p = value.pose
        const x = p.p[0] + bell.x - eye.x,
          z = p.p[1] + bell.z - eye.z
        const y = p.y + 2.036 - eye.y
        sphere.center.set(x * 0.997, y + (x * x) / 30000, z)
        sphere.radius = r
        const d = hypot(x, y, z)
        const rank = d * max(0.301, min(1, camera.fov / 58))
        if (!panel) {
          // Match carriage detail to the actual pixel footprint. Keep
          // the highest grade throughout the saloon, even on a phone.
          const medium =
            fast && U.motionMesh.value ? min(42, max(20, U.pixels.value.y * 0.078)) : fast ? 42 : 83
          const tier = rank < (fast ? 14 : 35) ? 3 : rank < medium ? 2 : rank < (fast ? 113 : 229) ? 1 : 0
          o.geometry = fast && U.motionMesh.value ? reduced[tier] : model[tier]
          // At eight shadow texels per metre, the passenger handrails
          // and the screw heads read as speckle. Retain the articulated
          // exterior and doors, and keep the full interior for fine light.
          o.userData.tramContour = model[Math.min(tier, d > 46 ? 1 : 2)]
          if (d < 178 && !fast) {
            o.layers.enable(1)
            if (U.hasDetail.value && d < 24) o.layers.enable(2)
          }
        }
        if (panel && rank > (fast ? 113 : 229)) return
        if (planes.intersectsSphere(sphere)) o.layers.enable(0)
      }
    }
    function update(p, t, fast) {
      const e =
        p.streetcar?.id === id && p.streetcar.event?.managed ? p.streetcar.event : serviceEvent(t, id)
      const eye = U.eye.value
      const at = atRail(e.s).p
      const far = fast ? 441 : 873
      const d = hypot(at[0] + bell.x - eye.x, at[1] + bell.z - eye.z, eye.y - 30)
      const show = d < far
      base.visible = show
      glass.visible = d < 362
      if (!show) return
      const request = p.streetcar?.id === id ? p.streetcar.request || 0 : 0
      e.wipeTime = p.now
      const pose = value.update(e, wires, U.storm.value, request)
      if (d < 104) {
        const k = min(1, (104 - d) / 32)
        U.capstan.value.set(pose.p[0], pose.p[1], pose.v[0], pose.v[1])
        U.wicket.value.set(
          e.door,
          e.dwell ? 1 : min(1, max(0, pose.braking * 0.74)),
          k * k * (3 - 2 * k),
          pose.y,
        )
      }
      for (let i = 0; i < pieces; i++) world[i].multiplyMatrices(anchor, value.frames[i])
      inverse.copy(value.frames[0]).invert()
      for (let i = 1; i < pieces; i++) local[i].multiplyMatrices(inverse, value.frames[i])
    }
    return { update, value, base, glass }
  })
  return (p, t, fast) => {
    U.wicket.value.z = 0
    for (let record of rigs) record.update(p, t, fast)
  }
}
