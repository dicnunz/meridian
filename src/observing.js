import { apertureMatrix } from './dishShade.js'
import * as T from 'three'
import { Batch } from './batch.js'
import { solid } from './objects.js'
import { mesh, shader, uni, U } from './render.js'
import { wrap } from './land.js'
import { orientation, radio, observatory, dishes, programmes } from './receiver.js'
import { reflector, mountHeight, receivers } from './kestrel.js'
import { pattern } from './radioSound.js'

function instruments() {
  const B = new Batch()
  const { x, y, z, angle } = observatory
  B.origin(x, y, z, angle)
  for (let j = 0; j < 3; j++) {
    const [u, h, v, w, d] = receivers[j]
    const pt = (a, b) => [u + a * w * 0.5, h + b * d * 0.5, v]
    B.quad(pt(-1, -1), pt(1, -1), pt(1, 1), pt(-1, 1), 0xffffff, j)
  }
  const canvas = document.createElement('canvas')
  canvas.width = 1792
  canvas.height = 960
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 3
  uni('spectra', texture)
  const screen = mesh(
    B.build(),
    shader(
      `
    attribute vec4 tint;
    varying vec2 st;
    void main(){
      st=(vec2(mod(tint.w,2.),1.-floor(tint.w*.5))+.002+.996*uv)*.5;
      project((modelMatrix*vec4(position,1.)).xyz);
    }`,
      `
    varying vec2 st;
    uniform sampler2D spectra;
    void main(){
      vec3 c=texture2D(spectra,st).rgb;
      finish(c+vec3(.023,.027,.034)*day,1.);
    }
  `,
    ),
  )
  Object.assign(screen.userData, { always: true, kind: 'receiver' })
  const g = canvas.getContext('2d')
  let last = ''
  return (p, t, show) => {
    screen.visible = show
    if (!show) return
    const key = radio.index + ':' + Math.floor(t * 13)
    if (key === last) return
    last = key
    for (let j = 0; j < 3; j++) {
      g.save()
      g.translate((j % 2) * 896, Math.floor(j / 2) * 480)
      monitor(g, j, t)
      g.restore()
    }
    texture.needsUpdate = true
  }
}
function monitor(g, j, t) {
  const i = radio.index,
    current = programmes[i],
    accent = current.colour
  const text = (label, x, y, size, col = '#e0e6df', font = 'monospace', max = 806) => {
    g.fillStyle = col
    g.font = 'bold ' + size + 'px ' + font
    g.fillText(label, x, y, max)
  }
  const line = (a, b, c, d, w = 1, ink = '#32505a') => {
    g.beginPath()
    g.moveTo(a, b)
    g.lineTo(c, d)
    g.strokeStyle = ink
    g.lineWidth = w
    g.stroke()
  }
  g.fillStyle = '#06151c'
  g.fillRect(0, 0, 896, 480)
  g.fillStyle = '#122c36'
  g.fillRect(0, 0, 896, 64)
  text(
    ['01    ARRAY POSITION', '02    ASTRONOMY RECEIVER', '03    SOURCE CATALOGUE'][j],
    32,
    43,
    25,
    accent,
  )
  text('KSTR   /   04', 653, 43, 25, '#a4b7b9')
  if (j === 0) {
    const x = 241,
      y = 270
    for (let r = 1; r <= 5; r++) {
      g.beginPath()
      g.arc(x, y, r * 32.14, 0, Math.PI * 2)
      g.strokeStyle = '#325560'
      g.lineWidth = r === 5 ? 3.2 : 1.4
      g.stroke()
    }
    for (let r = 0; r < 36; r++) {
      let a = (r * Math.PI) / 18,
        f = r % 3 ? 156 : 133
      line(
        x + Math.cos(a) * f,
        y + Math.sin(a) * f,
        x + Math.cos(a) * 169,
        y + Math.sin(a) * 169,
        2.4,
        '#819499',
      )
    }
    line(x - 176, y, x + 176, y, 2.1)
    line(x, y - 182, x, y + 182, 2.1)
    for (let n = 0; n < 4; n++) {
      const [az, tilt] = orientation(t, n)
      let u = x + Math.sin(az) * -tilt * 137,
        v = y - Math.cos(az) * -tilt * 137
      g.strokeStyle = accent
      g.fillStyle = accent
      g.beginPath()
      g.arc(u, v, n ? 5.5 : 16.4, 0, Math.PI * 2)
      if (n) g.fill()
      else g.stroke()
      const row = 184 + n * 60
      text('K' + (n + 1), 461, row, 27, accent)
      text((((((az * 180) / Math.PI) % 360) + 360) % 360).toFixed(1) + '°', 536, row, 27)
      text((90 + (tilt * 180) / Math.PI).toFixed(1) + '°', 724, row, 27)
    }
    text('DISH    AZ      EL', 455, 118, 26, '#93aeb2')
    text(t - radio.time > 4.7 ? 'TRACKING' : 'ALIGNING', 458, 443, 24, accent)
  } else if (j === 1) {
    text(current.name, 33, 146, 55, '#f3f1e9', 'Arial')
    text('0' + (i + 1) + '  /  04', 671, 141, 27, accent)
    for (let x = 36; x < 868; x += 46) line(x, 185, x, 375)
    for (let y = 185; y <= 375; y += 38) line(36, y, 864, y)
    g.beginPath()
    for (let n = 0; n <= 820; n++) {
      const a = t + n * (i === 1 ? 0.00047 : 0.000093)
      const y = 280 - 111 * pattern(i, a, 0)
      if (!n) g.moveTo(36, y)
      else g.lineTo(36 + n, y)
    }
    g.strokeStyle = accent
    g.lineWidth = 2.63
    g.stroke()
    text(current.band, 32, 439, 26, '#d0d8d7')
    text('SONIFICATION', 654, 439, 22, accent)
  } else {
    for (let n = 0; n < 4; n++) {
      const y = 83 + n * 94
      g.fillStyle = i === n ? '#20454b' : '#0e242d'
      g.fillRect(26, y, 840, 81)
      if (n === i) {
        g.fillStyle = accent
        g.fillRect(26, y, 7, 81)
      }
      text('0' + (n + 1), 56, y + 52, 28, n === i ? accent : '#78949e')
      text(programmes[n].name, 141, y + 54, 36, n === i ? '#ecf5eb' : '#b7c9c7', 'Arial')
      const strength = Math.round(
        (0.51 + 0.29 * Math.sin(t * 1.79 + n) + 0.14 * Math.sin(t * 5.02 + n * 5)) * 23,
      )
      for (let k = 0; k < 23; k++) {
        g.fillStyle = k < strength ? programmes[n].colour : '#29606a'
        g.fillRect(545 + 12.2 * k, y + 27, 7, 29)
      }
    }
  }
}
export function receiving() {
  const mat = solid(),
    arrays = []
  let consoles
  const frames = dishes.map(() => new T.Matrix4())
  const masts = dishes.map(() => new T.Vector3())
  uni('receiverFrame', frames)
  uni('receiverUp', masts)
  uni('motionDishes', true)
  uni('arrayActive', false)
  function install() {
    consoles = instruments()
    const reflectors = [0, 1, 2].map((level) => {
      const B = new Batch(level !== 1)
      reflector(B, level !== 0, level === 2)
      return B.build()
    })
    for (let i = 0; i < dishes.length; i++) {
      const { x, z, level } = dishes[i]
      const bowl = mesh(reflectors[1], mat)
      bowl.position.set(x, level + mountHeight, z)
      Object.assign(bowl.userData, { rigidRadius: 52, kind: 'dish' })
      arrays.push({ bowl, x, z, reflectors })
    }
  }
  return (p, t, fast) => {
    const far = Math.hypot(wrap(p.x - observatory.x), p.z - observatory.z, p.y - observatory.y)
    const near = far < 8600
    U.arrayActive.value = far < 2160 && U.day.value > 0.03
    if (!near && !consoles) return
    if (!consoles) install()
    consoles(p, t, far < 38)
    for (let i = 0; i < arrays.length; i++) {
      const { bowl, x, z, reflectors } = arrays[i]
      bowl.visible = near
      if (!near) continue
      const [az, tilt] = orientation(t, i)
      bowl.rotation.set(tilt, -az, 0, 'YXZ')
      if (U.arrayActive.value) {
        apertureMatrix(frames[i], bowl.position, bowl.quaternion, U.eye.value)
        masts[i].set(0, Math.cos(tilt), -Math.sin(tilt))
      }
      const distance = Math.hypot(x - p.x, z - p.z, p.y - bowl.position.y)
      const travel = U.motionFinish.value && fast && distance < 375
      bowl.geometry = reflectors[travel ? 2 : fast || distance > 731 ? 1 : 0]
    }
  }
}
