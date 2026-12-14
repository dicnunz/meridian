import * as T from 'three'
import { Batch } from './batch.js'
import { mesh, shader, uni } from './render.js'
import { glass } from './windowpane.js'
import { clamp } from './land.js'

const nickel = 0x939690,
  shadow = 0x1c2426,
  walnut = 0x926242,
  brass = 0xc69b5b
const screenX = 1.484,
  tile = -1.042
function bigWindow() {
  const B = new Batch()
  B.quad(
    [1.656, 0.391, -1.886],
    [1.656, 0.391, 1.886],
    [1.656, 3.04, 1.886],
    [1.656, 3.04, -1.886],
    0xffffff,
    0,
    3.772,
    2.649,
  )
  for (let z of [-1.91, 1.91]) {
    B.quad(
      [-1.65, 0.415, z],
      [1.65, 0.415, z],
      [1.65, 3.041, z],
      [-1.65, 3.041, z],
      0xffffff,
      0,
      3.3,
      2.626,
    )
  }
  return glass(B)
}
function levelIndicator() {
  const display = document.createElement('canvas')
  display.width = 448
  display.height = 224
  const ctx = display.getContext('2d')
  const tex = new T.CanvasTexture(display)
  tex.anisotropy = 4
  uni('liftDisplay', tex)
  const B = new Batch()
  B.quad(
    [screenX, 1.316, tile - 0.251],
    [screenX, 1.316, tile + 0.251],
    [screenX, 1.567, tile + 0.251],
    [screenX, 1.567, tile - 0.251],
    0xffffff,
  )
  const panel = mesh(
    B.build(),
    shader(
      `
    varying vec2 st;
    void main(){st=uv;project((modelMatrix*vec4(position,1.)).xyz);}
  `,
      `
    varying vec2 st;
    uniform sampler2D liftDisplay;
    void main(){
      vec3 c=texture2D(liftDisplay,st).rgb;
      finish(c*(1.116-.081*day),1.);
    }
  `,
    ),
  )
  panel.userData.kind = 'level'
  let last = ''
  function draw(d, a, p) {
    const max = a.top - a.bottom
    const position = clamp((p.y - 1.72 - a.bottom) / max)
    const height = Math.round(max * position)
    const sense = p.lift ? (p.lift.up ? 1 : -1) : 0
    const id = d.id + '/' + height + '/' + sense
    if (id === last) return
    last = id
    ctx.fillStyle = '#112023'
    ctx.fillRect(0, 0, 448, 224)
    ctx.fillStyle = '#f0c585'
    ctx.font = 'bold 29px Arial'
    ctx.letterSpacing = '4px'
    const title =
      sense < 0
        ? 'STREET LEVEL'
        : d.atrium
          ? 'ROOF GARDEN'
          : d.railside
            ? 'RAIL TERRACE'
            : d.id === 'south'
              ? 'SOUTH TERMINAL'
              : d.id === 'cassini'
                ? 'CASSINI HALL'
                : d.id === 'aurora'
                  ? 'LOOKOUT'
                  : 'SKYBRIDGE'
    ctx.fillText(title, 26, 44, 394)
    ctx.fillStyle = '#e2f3ea'
    ctx.font = 'bold 95px monospace'
    ctx.letterSpacing = '1px'
    ctx.fillText(height + ' m', 104, 153, 312)
    ctx.fillStyle = '#85cfbd'
    if (sense) {
      ctx.lineWidth = 12
      ctx.strokeStyle = ctx.fillStyle
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(26, 118 + 19 * sense)
      ctx.lineTo(54, 118 - 21 * sense)
      ctx.lineTo(82, 118 + 19 * sense)
      ctx.stroke()
    } else ctx.fillRect(27, 107, 51, 16)
    ctx.fillStyle = '#415156'
    ctx.fillRect(24, 184, 400, 12)
    ctx.fillStyle = '#f2c57f'
    ctx.fillRect(24, 184, 400 * position, 12)
    tex.needsUpdate = true
  }
  return { panel, draw }
}

export function panorama(B) {
  // Slim mullions, recessed fasteners and a laminated rail close enough
  // to stay visible in a wide-angle view from the middle of the floor.
  for (let sign of [-1, 1]) {
    const v = sign * 1.173
    B.box(1.645, 1.764, v, 0.104, 2.674, 0.064, shadow, 14)
    B.box(1.581, 1.737, v, 0.023, 2.608, 0.028, brass, 14)
    B.box(1.662, 1.374, v, 0.124, 0.287, 0.099, nickel, 14)
    B.box(1.414, 1.147, v, 0.277, 0.046, 0.054, brass)
    B.box(1.656, 2.921, v, 0.111, 0.166, 0.142, walnut, 52)
    for (let z of [1.27, 1.471]) {
      B.box(1.575, z, v, 0.062, 0.036, 0.037, nickel)
    }
    for (let j = -1; j <= 1; j++) {
      B.box(j * 1.476, 1.181, sign * 1.813, 0.069, 0.251, 0.105, shadow, 14)
      B.box(j * 1.476, 1.26, sign * 1.739, 0.043, 0.044, 0.142, nickel, 14)
    }
    B.box(-0.091, 1.275, sign * 1.697, 3.177, 0.061, 0.082, walnut, 52)
    B.box(-0.091, 1.307, sign * 1.697, 3.181, 0.013, 0.072, brass)
    B.box(0, 2.939, sign * 1.788, 3.287, 0.119, 0.171, shadow, 14)
    B.box(0.04, 2.881, sign * 1.719, 3.14, 0.018, 0.077, 0xffe2a5, 7)
    B.box(-1.677, 1.495, sign * 1.615, 0.137, 3.26, 0.476, shadow, 14)
    B.box(-1.618, 1.57, sign * 1.399, 0.027, 2.948, 0.048, brass)
  }
  B.box(1.617, 2.968, 0, 0.139, 0.222, 3.801, walnut, 52)
  B.box(1.603, 2.847, 0, 0.105, 0.024, 3.794, brass, 14)
  B.box(1.448, 1.172, 0, 0.056, 0.069, 3.67, shadow, 14)
  B.box(1.438, 1.22, 0, 0.099, 0.066, 3.695, walnut, 52)
  B.box(1.421, 1.254, 0, 0.051, 0.009, 3.702, brass)
  B.box(1.387, 1.203, 0, 0.013, 0.022, 3.701, brass)
  B.box(1.467, 1.139, 0, 0.028, 0.012, 3.688, 0xffd997, 7)
  B.box(1.548, 1.441, tile, 0.105, 0.313, 0.568, shadow, 14)
  B.box(1.496, 1.441, tile, 0.016, 0.269, 0.518, brass, 14)
  const { panel, draw } = levelIndicator()
  const pane = bigWindow()
  const layers = [panel, pane]
  for (let piece of layers) Object.assign(piece.userData, { always: true })
  return (car, p, d, a) => {
    for (let piece of layers) {
      piece.visible = car.visible
      if (!piece.visible) continue
      piece.position.copy(car.position)
      piece.quaternion.copy(car.quaternion)
      piece.scale.copy(car.scale)
    }
    if (car.visible) draw(d, a, p)
  }
}
