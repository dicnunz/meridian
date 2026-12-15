import { pitchCalls } from './matchday.js'
import { IcosahedronGeometry } from 'three'
import { U, mesh, shader } from '../../render.js'
import { bell } from '../../bell/survey.js'
import { jointObject, articulated } from '../../residents.js'
import { citizen } from '../../figure.js'
import { fieldPractice, size, goalEnd, spotLine } from './penalty.js'
import { keeper, roadRunner, striker, playerBones } from './shirts.js'
import { league } from './uniform.js'
const { abs, atan2, PI, hypot } = Math
const vert = `
varying vec3 localDir,axisDir;
void main(){
  localDir=normal;
  axisDir=mat3(modelMatrix)*normal;
  project((modelMatrix*vec4(position,1.)).xyz);
}`
const oxford = `
varying vec3 localDir,axisDir;
// Rank the icosahedron vertices. The three highest projections
// determine a face. Cut its corners at one third of the edge.
void addFace(inout vec4 rank,float d){
   vec4 prev=rank;
   rank=max(rank,min(vec4(2.,prev.xyz),vec4(abs(d))));
}
void main(){
  vec3 p=normalize(localDir),n=normalize(axisDir);
  vec4 r=vec4(0.);
  vec3 f=p*1.618033989;
  addFace(r,p.x+f.y);
  addFace(r,p.y+f.z);
  addFace(r,p.z+f.x);
  addFace(r,p.x-f.y);
  addFace(r,p.y-f.z);
  addFace(r,p.z-f.x);
  float cap=r.x-.430599*(r.x+r.y+r.z);
  float edge=min(abs(cap),.433*(r.z-r.w));
  float wide=max(.001,.37*fwidth(cap));
  float light=smoothstep(-wide,wide,cap);
  vec3 paper=mix(vec3(.945,.896,.796),vec3(.022,.041,.053),light);
  paper*=.417+.583*smoothstep(.002-wide,.013+wide,edge);
  paper=mix(paper,vec3(.684,.651,.553),smoothstep(.116,.328,wide));
  float incidence=max(0.,dot(n,sun));
  float spec=pow(max(.0,dot(n,normalize(sun-normalize(vPos)))),31.);
  vec3 colour=paper*(.38+.23*n.y+(.719*incidence+.21*spec)*direct(vPos));
  finish(atmos(lit(colour)+paper*.081,vPos),1.);
}`
export const training = [
  [0, 3.04, 12.31, 4, 0xf1ac52, 0x285056],
  [0, 3.04, 15.97, 7, 0x1c8a93, 0x3a4349],
  [1, 4.329, 216.92, 15, 0xb03728, 0xd2d7b1],
  [1, 4.329, 132.88, 2, 0xeddfca, 0x253346],
  [2, 3.896, 6.34, 6, 0x418455, 0x283643],
  [2, 3.896, 149.31, 17, 0x283d56, 0x76a796],
  [3, 5.127, 285.21, 3, 0xf56432, 0x1d273c],
  [3, 5.127, 34.77, 9, 0xafcf47, 0x414352],
  [4, 2.627, 64.32, 18, 0x488cb2, 0x234250],
  [4, 2.627, 61.13, 5, 0xb86a44, 0x564a43],
  [5, 4.701, 164.84, 1, 0x266559, 0xf1edd6],
]
export function onField(site) {
  const { s } = site
  const ends = [goalEnd(site, -1), goalEnd(site, 1)]
  const X = bell.x + s.x,
    Z = bell.z + s.z
  const ground = site.s.y
  return { ends, X, Z, ground }
}
function player(id, suit) {
  const kits = []
  let body
  return (x, y, z, a, pose, quality = 2) => {
    const { x: ex, y: ey, z: ez } = U.eye.value
    const d = hypot(x - ex, y - ey, z - ez)
    if (d > 131 || !pose) {
      if (body) body.visible = false
      return
    }
    const hd =
      d < (body?.geometry === kits[2] ? 11.842 : 10.241)
        ? quality
        : d < (body?.geometry === kits[1] ? 36.56 : 32.81)
          ? 1
          : 0
    const shape = (kits[hd] ??= citizen(id, hd, false, suit))
    if (!body) {
      body = jointObject(shape, articulated(), 'athlete')
      body.userData.rigidRadius = 2.467
    }
    body.geometry = shape
    body.visible = true
    body.position.set(x, y, z)
    body.rotation.y = a
    return body.userData.joints
  }
}
export function lastEleven(site, effects, field) {
  const { glints, net } = effects
  const { ends, X, Z, ground } = field
  let teams, oval
  function create() {
    const leather = new IcosahedronGeometry(size, 9)
    const shell = shader(vert, oxford)
    teams = ends.map((end, i) => {
      const ball = mesh(leather, shell, 1)
      ball.userData.always = true
      ball.userData.kind = 'football'
      ball.userData.rigidRadius = 0.115
      ball.layers.enable(1)
      const attack = player(
        i ? 4 : 9,
        league({ jacket: i ? 0xbe3121 : 0x176781, pants: i ? 0xf1eee1 : 0x263a50 }, i ? 7 : 9),
      )
      const defend = player(i ? 7 : 12, league({ jacket: i ? 0xe9891a : 0x369457, pants: 0x213548 }, 1))
      return { ball, attack, defend, end, demo: null, strike: playerBones(), guard: playerBones() }
    })
    oval = training.map(([lane, speed, first, id, jacket, pants]) => ({
      lane: site.lanes[lane],
      speed,
      first,
      run: player(id, { sport: true, jacket, pants, fineHands: true, cap: id % 4 ? null : 0xe4ddd1 }),
    }))
  }
  return (p, clock) => {
    const eye = U.eye.value
    const play = p.pastime?.football
    U.atGoal.value = play?.behind ? play.end.e : 0
    if (!play && (abs(eye.x - X) > 208 || abs(eye.z - Z) > 178 || abs(eye.y - ground) > 131)) {
      if (teams?.active) {
        for (let t of teams) {
          t.ball.visible = false
          t.attack()
          t.defend()
          t.demo = null
        }
        for (let t of oval) t.run()
        glints.fill(0)
        net.fill(0)
        teams.active = false
      }
      return
    }
    if (!teams) create()
    teams.active = true
    glints.fill(0)
    for (let k = 0; k < 2; k++) {
      const t = teams[k]
      const { end, ball } = t
      const e = end.e
      const live = play && play.end === end
      if (!live && hypot(X + e * 41 - eye.x, eye.y - ground, Z - eye.z) > 132) {
        ball.visible = false
        t.attack()
        t.defend()
        t.demo = null
        net[k * 4 + 3] = 0
        continue
      }
      if (live) t.demo = null
      const continuity = !play && t.demo && clock - t.demo.time - t.demo.t - (t.demo.rest || 0) < 0.23
      const q = live ? play.shot : (t.demo = fieldPractice(end, clock, t.demo))
      const time = q.t + (q.rest || 0)
      const now = live ? q.time + time : clock
      const m = q.ball
      const py = ground + end.y
      const shade = (i, u, v, h, r) => glints.set([e * (spotLine + v), e * u, h, r], k * 16 + i * 4)
      if (q.net) net.set([-q.net.u, q.net.h, q.net.v - 11, time - q.net.t], k * 4)
      else net[k * 4 + 3] = 0
      const dist = hypot(eye.x - X - e * (spotLine + m.v), eye.y - py - m.h, eye.z - Z - e * m.u)
      if (!live)
        while (q.sound < q.events.length) {
          const { kind, strength } = q.events[q.sound++]
          if (continuity && dist < 42)
            pitchCalls.push({ kind, strength: (0.571 * strength) / (1 + 0.018 * dist * dist) })
        }
      ball.visible = !q.out && dist < 112
      if (ball.visible) {
        ball.position.set(X + e * (spotLine + m.v), py + m.h, Z + e * m.u)
        ball.rotation.set(0.317 + 0.223 * q.aim.x, m.spin + 0.41, -e * m.roll, 'ZYX')
        const above = m.h - end.base(m.u, m.v) - size
        shade(0, m.u, m.v, above, 0.101 + 0.022 * above)
      }
      // Compute each pose only once, in the joint table used to draw it.
      const a = t.strike,
        g = t.guard
      const sa = striker(a, time, q.aim.x, now)
      const sk = keeper(g, time, q.dive, now)
      function put(f, body, at, front) {
        const y = front ? end.base(at.u, at.v) : 0
        const x = X + e * (spotLine + at.v),
          z = Z + e * at.u
        const target = f(x, py + y, z, ((front ? 1 : -1) * e * PI) / 2, true)
        if (!target) return
        for (let i = 0; i < body.length; i++) target[i].copy(body[i])
        if (front)
          for (let i = 0; i < 2; i++) {
            const foot = body[i * 3 + 5].elements
            shade(1 + i, at.u - foot[12], at.v + foot[14] + 0.076, foot[13] - 0.091, 0.149)
          }
        else shade(3, at.u, at.v, Math.max(0, sk.h - 0.745), 0.381)
      }
      put(t.attack, a, sa, true)
      put(t.defend, g, sk, false)
    }
    for (let r of oval) {
      const d = clock * r.speed + r.first
      const [x, z] = r.lane.at(d)
      if (abs(X + x - eye.x) > 121 || abs(Z + z - eye.z) > 121) {
        r.run()
        continue
      }
      const [dx, dz] = r.lane.at(d + 0.154)
      const m = r.run(X + x, ground + site.s.surface(x, z) + 0.066, Z + z, atan2(dx - x, dz - z), true)
      if (m) roadRunner(m, clock, d / (1.29 + 0.314 * r.speed), r.speed, r.first)
    }
  }
}
