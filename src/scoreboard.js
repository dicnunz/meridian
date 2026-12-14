import * as T from 'three'
import { park, backstop } from './ballpark.js'
import { league, tries } from './derby.js'
import { shader, mesh, geo, uni } from './render.js'
import { hash } from './land.js'
const ink = '#13282b',
  rim = '#e9dfbc',
  glow = '#ffcf74'
function face(w, h) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  return g
}
function print(g) {
  return (label, x, y, font, colour = rim) => {
    g.font = font
    g.fillStyle = colour
    g.fillText(label, x, y)
  }
}
function decorate(g) {
  // Outfield wall murals. They use a separate texture so a single run
  // changing the score never re-rasterises all the painted hoardings.
  const text = print(g)
  for (let j = 0; j < 8; j++) {
    const w = 1536,
      h = 222
    g.save()
    g.translate(0, j * 256 + 16)
    g.fillStyle = ['#234539', '#743d2e', '#dba052', '#e7d7ad', '#222f38', '#8a4335', '#455948', '#184154'][
      j
    ]
    g.fillRect(0, -16, w, h + 34)
    const col = j === 3 || j === 2 ? '#253e40' : rim
    g.strokeStyle = col
    g.lineWidth = 4
    g.strokeRect(12, 5, w - 24, h - 10)
    if (j === 0 || j === 7) {
      text(j === 0 ? '335    •    LEFT FIELD' : 'RIGHT FIELD    •    335', 768, 116, 'bold 91px monospace')
    } else if (j === 1) {
      text('BRIAR', 431, 123, 'italic bold 163px Georgia')
      text('F A R M   E Q U I P M E N T', 1095, 116, 'bold 48px Arial')
    } else if (j === 2) {
      text('◆     L A R K S P U R     ◆', 768, 116, 'bold 91px Georgia', col)
    } else if (j === 3) {
      text('The Meridian Line', 768, 116, 'italic bold 141px Georgia', col)
    } else if (j === 4) {
      text('3 8 0   F T', 770, 115, 'bold 129px monospace')
      text('116 M', 233, 115, 'bold 71px monospace', glow)
      text('116 M', 1303, 115, 'bold 71px monospace', glow)
    } else if (j === 5) {
      text('HAVEN', 427, 113, 'bold 144px Georgia')
      text('Orchards & Dairy', 1063, 117, 'italic 103px Georgia')
    } else {
      text('◈    A U R O R A    P O R T    ◈', 768, 116, 'bold 75px Arial')
    }
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = 'rgba(21,29,22,' + 0.17 * (0.5 + 0.5 * hash(i, j, 29)) + ')'
      g.fillRect(hash(j, i, 4) * w, hash(i, j, 25) * h, hash(j, i, 77) * 5, hash(i, j, 61) * 4)
    }
    g.restore()
  }
}
function signGeometry(board) {
  const xyz = [],
    uv = [],
    index = []
  const v = (u, h, v, a, b) => {
    xyz.push(park.x + u, park.y + h, park.z + v)
    uv.push(a, b)
  }
  if (board) {
    for (let j = 0; j <= 1; j++)
      for (let i = 0; i <= 1; i++) v(13.22 - 26.44 * i, 5.46 + 9.97 * j, 118.975, i, j)
    index.push(0, 1, 2, 2, 1, 3)
  } else {
    const start = [20, 14, 8, 3, -2, -8, -14, -24]
    for (let m = 0; m < 8; m++)
      for (let j = 4; j > 0; j--) {
        let a = ((start[m] + j) * Math.PI) / 96,
          b = a - Math.PI / 96
        const at = (t, h, f, k) => {
          const r = backstop(t) - 0.149
          v(r * Math.sin(t), h, r * Math.cos(t), f, 1 - (m + (k ? 0.063 : 0.928)) / 8)
        }
        let num = xyz.length / 3
        for (let i of [0, 1]) {
          at(a, 0.376 + 2.156 * i, (4 - j) / 4, i)
          at(b, 0.376 + 2.156 * i, (5 - j) / 4, i)
        }
        index.push(num, num + 1, num + 2, num + 2, num + 1, num + 3)
      }
  }
  return geo({ position: [xyz, 3], uv: [uv, 2] }, index)
}
function surface(board) {
  const g = board ? face(1536, 576) : face(1536, 2048)
  if (!board) decorate(g)
  const art = new T.CanvasTexture(g.canvas)
  art.anisotropy = 4
  const id = board ? 'matrixBoard' : 'parkWall'
  uni(id, art)
  const o = mesh(
    signGeometry(board),
    shader(
      `
    varying vec2 where;
    void main(){where=uv;project(position);}`,
      `
    varying vec2 where;
    uniform sampler2D ${id};
    void main(){
      vec3 paint=texture2D(${id},where).rgb;
      vec3 col=${board ? 'paint*(.917+day*.12)' : 'lit(paint)*direct(vPos)+paint*(1.-day)*.576'};
      finish(atmos(col,vPos),1.);
    }`,
    ),
    1,
  )
  o.userData.always = true
  o.userData.kind = board ? 'scoreboard' : 'murals'
  const text = print(g)
  o.visible = false
  function write(a) {
    const stats = [
      a ? Math.min(tries, a.pitches + (a.stage === 'pitch' ? 1 : 0)) : 0,
      a?.hits || 0,
      a?.homers || 0,
      Math.round(Math.max(a?.high || 0, league.best)),
    ]
    const night = g.createLinearGradient(0, 0, 0, 576)
    night.addColorStop(0, '#294542')
    night.addColorStop(0.35, ink)
    night.addColorStop(1, '#061d22')
    g.fillStyle = night
    g.fillRect(0, 0, 1536, 576)
    g.strokeStyle = rim
    g.lineWidth = 4
    g.strokeRect(18, 14, 1500, 546)
    text('L A R K S P U R   F I E L D', 768, 98, 'bold 86px Georgia')
    for (let i = 0; i < 4; i++) {
      let x = 242 + i * 351
      text(['P I T C H', 'H I T S', 'H R', 'B E S T   m'][i], x, 208, 'bold 46px Arial')
      g.fillStyle = '#0b1919'
      g.fillRect(x - 161, 247, 322, 181)
      g.strokeStyle = '#536258'
      g.lineWidth = 3
      g.strokeRect(x - 161, 247, 322, 181)
      g.save()
      g.shadowColor = 'rgba(252,181,49,.7)'
      g.shadowBlur = 16
      text(String(stats[i]).padStart(2, '0'), x, 351, 'bold 155px monospace', glow)
      g.restore()
    }
    text(
      !a
        ? 'B A T T I N G   P R A C T I C E'
        : a.stage === 'done'
          ? 'F I N A L    •    ' + a.homers + '   H O M E   R U N S'
          : a.stage === 'result'
            ? a.result.toUpperCase() + (a.distance ? '   •   ' + Math.round(a.distance) + ' M' : '')
            : a.stage === 'flight'
              ? 'IN FLIGHT   •   ' + Math.round(a.hit.exit * 3.6) + ' KM/H'
              : 'MERIDIAN   •   TEN-PITCH DERBY',
      768,
      496,
      'bold 56px Arial',
      rim,
    )
    art.needsUpdate = true
  }
  if (board) write(null)
  return { o, write }
}
export function scoreboard() {
  const wall = surface(false),
    board = surface(true)
  let last = ''
  return (p) => {
    const d = Math.hypot(p.x - park.x, p.z - park.centre, p.y - park.y)
    wall.o.visible = d < 277
    board.o.visible = d < 834
    if (!board.o.visible) return
    const a = p.derby
    const next = a ? [a.pitches, a.stage, a.homers, a.result].join('/') : '-'
    if (next !== last) board.write(a)
    last = next
  }
}
