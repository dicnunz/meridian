import * as T from 'three'
import { Batch } from './batch.js'
import { solid } from './objects.js'
import { platform, railLift } from './terrace.js'
import { watchPoints, directionName, passes, displayedSpeed } from './boardwalk.js'
import { terraces, lines } from './viaduct.js'
import { ground, wrap } from './land.js'
import { mesh, uni, shader } from './render.js'
function message(g, d, t) {
  const txt = (label, x, y, size, colour = '#eff1e8', font = 'Arial', w = 1472) => {
    g.fillStyle = colour
    g.font = 'bold ' + size + 'px ' + font
    g.fillText(label, x, y, w)
  }
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const tone = '#' + d.colour.toString(16).padStart(6, '0')
  rect(0, 0, 1536, 464, '#0d1c23')
  rect(0, 0, 1536, 111, '#1e333d')
  rect(24, 26, 64, 61, tone)
  txt('0' + (1 + d.line), 35, 71, 36, '#15272e', 'monospace')
  txt(d.name, 119, 79, 62)
  txt('EXPRESS   /   ' + lines[d.line].toUpperCase(), 917, 68, 34, tone, 'monospace', 580)
  for (let i = 0; i < 2; i++) {
    const dir = 1 - i * 2,
      base = 123 + i * 129
    const { passing, seconds } = passes(d.x, dir, t)
    const mins = Math.floor(Math.ceil(seconds) / 60)
    const clock = String(mins).padStart(2, '0') + ':' + String(Math.ceil(seconds) % 60).padStart(2, '0')
    rect(24, base, 1488, 119, i === 0 ? '#122730' : '#142932')
    rect(44, base + 55, 61, 8, tone)
    g.beginPath()
    g.moveTo(74 + dir * 39, base + 59)
    g.lineTo(74 + dir * 12, base + 36)
    g.lineTo(74 + dir * 12, base + 82)
    g.fill()
    txt(directionName[i], 146, base + 80, 56)
    txt(i ? 'Near track' : 'Far track', 648, base + 75, 41, '#a1bbb9')
    txt(
      passing ? 'Passing' : clock,
      1197,
      base + 82,
      62,
      passing || seconds < 12 ? '#ffba68' : tone,
      'monospace',
      280,
    )
  }
  txt('NEXT PASS   /   NONSTOP', 42, 433, 32, '#aecdd0', 'monospace')
  txt('9 CARS     ' + displayedSpeed + ' KM/H', 1104, 433, 32, '#aecdd0', 'monospace')
  rect(0, 464, 1536, 256, '#142635')
  rect(28, 489, 203, 203, tone)
  txt('0' + (d.line + 1), 54, 635, 126, '#172932', 'monospace')
  txt(d.name, 284, 613, 118)
  txt('PANORAMA LIFT    /    1 056 M', 292, 679, 44, tone, 'monospace')
  txt('↑', 1261, 656, 231, tone)
}
function screens() {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 720
  const g = canvas.getContext('2d')
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  uni('trainTimes', texture)
  const B = new Batch()
  uni('timeOffset', 0)
  const panel = (y, z, r, h, sign, part = 0) => {
    B.quad(
      [-sign * r, y - h, z],
      [sign * r, y - h, z],
      [sign * r, y + h, z],
      [-sign * r, y + h, z],
      0xffffff,
      part,
    )
  }
  panel(3.34, 15.429, 5.698, 1.713, -1)
  panel(3.34, 16.014, 5.698, 1.713, 1)
  panel(3.414, -2.91, 2.641, 0.441, -1, 1)
  const board = mesh(
    B.build(),
    shader(
      `
    attribute vec4 tint;
    uniform float timeOffset;
    varying vec2 st;
    void main(){
      st=vec2(uv.x,tint.w>.5?uv.y*256./720.:(256.+464.*uv.y)/720.);
      project((modelMatrix*vec4(position,1.)).xyz+vec3(0.,timeOffset*tint.w,0.));
    }`,
      `
    varying vec2 st;
    uniform sampler2D trainTimes;
    void main(){
      vec3 c=texture2D(trainTimes,.002+st*.996).rgb;
      finish(c+.017*day,1.);
    }
  `,
    ),
  )
  Object.assign(board.userData, { always: true, kind: 'timetable' })
  let last = ''
  return (d, t) => {
    board.visible = !!d
    if (!d) return
    board.position.set(d.x, d.top, d.z)
    board.material.uniforms.timeOffset.value = ground(d.x, d.z) + 0.313 - d.top
    const key = [d.id, Math.floor(t * 4)].join()
    if (key === last) return
    last = key
    message(g, d, t)
    texture.needsUpdate = true
  }
}
function binoculars(B) {
  for (let x of watchPoints) {
    B.tube(x, 0.0, 51.464, 0.388, 0.131, 0x1f2f35, 15, 16)
    B.tube(x, 0.13, 51.464, 0.19, 1.011, 0x506064, 79, 16, 0.133)
    B.tube(x, 1.149, 51.464, 0.179, 0.186, 0xc2b390, 79, 16)
    B.tube(x, 1.336, 51.464, 0.157, 0.124, 0x212c37, 15, 16)
    for (let k of [-1, 1]) {
      const a = [x + k * 0.133, 1.534, 51.108]
      B.beam(a, [x + k * 0.136, 1.63, 51.788], 0.21, 0xb38645, 79)
      B.beam([x + k * 0.133, 1.511, 51.009], a, 0.137, 0x1e3237)
      B.beam([x + k * 0.133, 1.489, 50.988], [x + k * 0.133, 1.526, 51.022], 0.109, 0x668d9c, 12)
      B.box(x + k * 0.293, 1.317, 51.462, 0.054, 0.353, 0.074, 0x303947, 15)
    }
    B.box(x, 1.409, 51.464, 0.579, 0.196, 0.225, 0x284045, 15)
    B.box(x, 1.39, 51.231, 0.297, 0.061, 0.09, 0x88bfbd, 7)
  }
}
export function railTerraces() {
  const mat = solid()
  const sites = terraces.map((d) => ({ d }))
  let show
  function build(d) {
    const upper = new Batch(),
      lower = new Batch(),
      coarse = new Batch()
    platform(upper, d, true)
    binoculars(upper)
    railLift(lower, d, true)
    platform(coarse, d, false)
    railLift(coarse, d, false)
    const group = [upper, lower, coarse].map((B, i) => {
      const m = mesh(B.build(), mat)
      m.layers.enable(1)
      Object.assign(m.userData, { kind: 'terrace', always: i === 2, fastLimit: i === 1 ? 1450 : 630 })
      return m
    })
    return group
  }
  return (p, t) => {
    let active
    for (const s of sites) {
      const d = s.d,
        dist = Math.hypot(wrap(p.x - d.x), p.z - d.z)
      if (!s.group && dist > 5800) continue
      if (!s.group) s.group = build(d)
      const [top, lift, far] = s.group
      const near = dist < 746 && p.y < d.top + 681
      far.visible = !near && dist < 5800 && p.y < 5600
      top.visible = lift.visible = near
      if (dist < 241 && p.y < d.top + 149) {
        active = d
        if (!show) show = screens()
      }
    }
    if (show) show(active, t)
  }
}
