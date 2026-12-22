import { emboss } from './motors/issue.js'
import { transfers as details } from './motors/lettering.js'
import { contractSheet } from './parkway/transfers.js'
import * as T from 'three'
import { U, shader, uni } from './render.js'
import { woods, ground, smooth } from './land.js'
import { autoColours } from './vehicles.js'
import { moving, coating } from './valley/lacquer.js'

// A small station registry with letterpress numbers for both bumpers.
function registrations() {
  const c = details()
  // The last quarter of this existing sampler carries the paint,
  // trim and light masks for distant cars. Share its mip chain.
  const stamp = U.radiators?.value?.image
  if (stamp) c.getContext('2d').drawImage(stamp, 0, 768)
  const tx = new T.CanvasTexture(c)
  tx.anisotropy = 2
  return tx
}
export function environment(p, range) {
  const snow = smooth(410, 570, ground(p.x, p.z))
  const city = (1 - snow) * (1 - smooth(258, 461, range))
  const forest = (1 - snow - city) * smooth(0.466, 0.664, woods(p.x, p.z))
  U.horizon.value.set(Math.max(0, 1 - snow - city - forest), city, forest, snow)
}
export function trafficSkin() {
  const code = '#define PLATOON\n'
  return shader(code + moving, code + coating, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
}
export function coachwork() {
  uni('drive', new T.Vector3(1, 0, 0))
  uni('steering', 0)
  uni('chassisLoad', new T.Vector4(0, 0, 0, 0))
  uni('crush0', new T.Vector4(0, 0, 0, 0))
  uni('crush1', new T.Vector4(0, 0, 0, 0))
  uni('crush2', new T.Vector4(0, 0, 0, 0))
  uni('scrapes', new T.Vector3())
  uni('inCoach', 0)
  uni('motorCentre', new T.Vector3())
  uni('indicator', 0)
  uni('doorMotion', new T.Vector4())
  uni('horizon', new T.Vector4(1, 0, 0, 0))
  uni('enamel', new T.Vector4(1, 1, 1, 0))
  uni('issueCode', new T.Vector2())
  uni('registry', registrations())
  uni('transfers', contractSheet())
  return {
    body: shader(moving, coating, { mask: 'void main(){gl_FragColor=vec4(1.);}' }),
    windows: shader(moving, '#define WINDSCREEN\n' + coating, { transparent: true, depthWrite: false }),
  }
}
function press(mark, uniform) {
  if (mark) {
    uniform.value.set(mark.x, mark.z, mark.depth * mark.nx, mark.depth * mark.nz)
    return Math.min(1, (mark.scuff || 0) * 0.0625)
  }
  uniform.value.set(0, 0, 0, 0)
  return 0
}
export function motion(ob, body) {
  const state = body?.userData || ob.userData
  if (!body) {
    state.wheels = new T.Vector3()
    state.enamel = new T.Vector4()
    state.colour = (id) => {
      const c = autoColours[id % 16]
      state.enamel.set((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, id % 64)
    }
  }
  ob.userData.kind = 'motor'
  ob.userData.rigidRadius = 3.3
  ob.onBeforeRender = (renderer, scene, camera, geometry, m) => {
    // Perform the subtraction before converting to GPU floats. At
    // the end caps the cabin used to jump several mm on every frame.
    U.inCoach.value = state.inCoach ? 1 : state.gate?.near || 0
    U.motorCentre.value.copy(ob.position).sub(U.eye.value)
    U.drive.value = state.wheels
    U.steering.value = state.steering || 0
    const load = state.load || state.passingLoad
    U.chassisLoad.value.set(
      load?.bodyPitch || 0,
      load?.bodyLean || 0,
      load?.heaveLoad || 0,
      state.warp || 0,
    )
    const dents = state.dents
    if (dents || U.crush0.value.z || U.crush0.value.w) {
      U.scrapes.value.set(
        press(dents?.[0], U.crush0),
        press(dents?.[1], U.crush1),
        press(dents?.[2], U.crush2),
      )
    }
    U.indicator.value = state.indicator || 0
    const gate = state.gate
    if (gate) U.doorMotion.value.set(gate.x, gate.z, gate.c, gate.s)
    else U.doorMotion.value.set(0, 0, 1, 0)
    U.enamel.value = state.enamel
    emboss(state.serial ?? 60000000, U.issueCode.value)
    m.uniformsNeedUpdate = true
  }
}
