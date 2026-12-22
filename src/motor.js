import { contractSheet } from './parkway/transfers.js'
import * as T from 'three'
import { U, shader, uni } from './render.js'
import { woods, ground, smooth } from './land.js'
import { autoColours } from './vehicles.js'
import { moving, coating } from './valley/lacquer.js'

// A small station registry with letterpress numbers for both bumpers.
function registrations() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')
  const letters = 'ACDEFGHKMNPRSTVW'
  g.textAlign = 'center'
  for (let i = 0; i < 32; i++) {
    const x = (i % 4) * 256,
      y = Math.floor(i / 4) * 64
    g.fillStyle = '#182431'
    g.fillRect(x, y, 256, 64)
    g.fillStyle = i % 5 ? '#e7e4cc' : '#e4ae4f'
    g.fillRect(x + 2, y + 2, 252, 60)
    g.fillStyle = '#223849'
    g.fillRect(x + 2, y + 1, 252, 16)
    g.fillStyle = '#f0e9c7'
    g.font = 'bold 13px sans-serif'
    g.fillText('M E R I D I A N', x + 128, y + 14)
    g.fillStyle = '#202837'
    g.font = 'bold 46px monospace'
    g.fillText(
      letters[i % 16] + letters[(i * 7 + 5) % 16] + ' · ' + (132 + ((i * 193) % 867)),
      x + 128,
      y + 55,
    )
    for (let a of [17, 239]) {
      g.fillStyle = '#899498'
      g.beginPath()
      g.arc(x + a, y + 9, 3, 0, Math.PI * 2)
      g.fill()
    }
  }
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
  uni('inCoach', 0)
  uni('motorCentre', new T.Vector3())
  uni('indicator', 0)
  uni('horizon', new T.Vector4(1, 0, 0, 0))
  uni('enamel', new T.Vector4(1, 1, 1, 0))
  uni('registry', registrations())
  uni('transfers', contractSheet())
  return {
    body: shader(moving, coating, { mask: 'void main(){gl_FragColor=vec4(1.);}' }),
    windows: shader(moving, '#define WINDSCREEN\n' + coating, { transparent: true, depthWrite: false }),
  }
}
export function motion(ob, body) {
  const state = body?.userData || ob.userData
  if (!body) {
    state.wheels = new T.Vector3()
    state.enamel = new T.Vector4()
    state.colour = (id) => {
      const c = autoColours[id % 16]
      state.enamel.set((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, id % 32)
    }
  }
  ob.userData.kind = 'motor'
  ob.userData.rigidRadius = 3.3
  ob.onBeforeRender = (renderer, scene, camera, geometry, m) => {
    // Perform the subtraction before converting to GPU floats. At
    // the end caps the cabin used to jump several mm on every frame.
    U.inCoach.value = state.inCoach ? 1 : 0
    U.motorCentre.value.copy(ob.position).sub(U.eye.value)
    U.drive.value = state.wheels
    U.steering.value = state.steering || 0
    U.indicator.value = state.indicator || 0
    U.enamel.value = state.enamel
    m.uniformsNeedUpdate = true
  }
}
