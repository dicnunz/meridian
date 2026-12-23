import { enamelWeather } from './motors/clearcoat.js'
import { shelter as intake } from './works/rainCover.js'
import {pumpRoof} from './works/yardstick.js'
import { canopy, across, foot, pierEnd, pierWidth } from './cays/piers.js'
import { harbour, local as port } from './cays/book.js'
import { dryArcade } from './cays/crosshall.js'
import { dripEdge } from './borough/gardens/umbrellas.js'
import { trading } from './borough/stores/visit.js'
import { discharges } from './lightning.js'
import { soleContact } from './valley/contact.js'
import { pavementRain } from './rainfall.js'
import * as T from 'three'
import { C, ground, smooth, rng } from './land.js'
import { shader, mesh, geo, uni, U } from './render.js'

// Wrap precipitation in a volume about the viewer. The pattern stays
// anchored to world positions as the observer drives through it. The
// length around X divides the full cylinder exactly.
export function precipitation() {
  const painted = enamelWeather(U)
  const footstep = soleContact()
  const splatter = pavementRain(),
    thunder = discharges()
  const count = 8616,
    positions = [],
    uv = [],
    seeds = [],
    indices = []
  const random = rng(17971)
  for (let i = 0; i < count; i++) {
    const v = [random(), random(), random()],
      k = i * 4
    const r = random()
    for (let j = 0; j < 4; j++) {
      positions.push(...v)
      seeds.push(r)
    }
    uv.push(-1, -1, 1, -1, 1, 1, -1, 1)
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  uni('observer', new T.Vector3())
  uni('snowfall', 0)
  uni('roof', new T.Vector4())
  uni('roofAngle', new T.Vector2(1, 0))
  uni('clearance', 0)
  uni('rainLevel', 0)
  const mat = shader(
    `
    attribute float jitter;
    uniform vec3 observer;
    uniform float snowfall,clearance;
    ${dripEdge}
    ${dryArcade}
    ${intake}
    uniform vec4 roof;
    uniform vec2 roofAngle;
    varying vec2 st;
    varying float wet;
    void main(){
      st=uv;
      vec3 box=vec3(C/2048.,26.,40.);
      vec3 motion=mix(vec3(-3.8,-14.7-jitter*5.,1.23),vec3(-1.74,-2.4-.76*jitter,.5),snowfall);
      vec3 origin=position*box+clock*motion-eye;
      origin.x+=snowfall*sin(clock*1.28+131.*jitter);
      vec3 p=mod(origin+box*.5,box)-box*.5;
      float d=length(p);
      mat2 basis=mat2(roofAngle.x,roofAngle.y,-roofAngle.y,roofAngle.x);
      vec2 shelter=abs(basis*(p.xz-roof.xy))-roof.zw;
      if((max(shelter.x,shelter.y)<.0&&p.y<5.)||d>20.||d<clearance||underMarket(p+eye)||rainCover(p+eye)>.38){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      vec3 trail=motion-observer;
      float speed=length(trail);
      vec3 towards=normalize(trail);
      vec3 side=normalize(cross(towards,p));
      float len=mix(clamp(.0078*speed,.077,.332),.018+.024*jitter,snowfall);
      float wide=mix(clamp(d*.00102,.0054,.029),.015+.019*jitter,snowfall);
      vec3 snowUp=normalize(cross(p,side));
      // The streak, not merely its centre, must clear a roof edge.
      vec3 streak=mix(towards,snowUp,snowfall)*len;
      if(belowPlant(p+eye)||belowPlant(p+eye+streak)||belowPlant(p+eye-streak)){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      wet=(.51+.49*jitter)*smoothstep(.35,1.93,d)*(1.-smoothstep(11.,19.9,d));
      p+=side*uv.x*wide+streak*uv.y;
      project(eye+p);
    }`,
    `
    uniform float snowfall,rainLevel;
    varying vec2 st;
    varying float wet;
    void main(){
      float k=(1.-abs(st.x))*(1.-st.y*st.y);
      k=mix(k,1.-smoothstep(.24,1.,dot(st,st)),snowfall);
      vec3 c=mix(vec3(.44,.54,.68),vec3(.803,.887,.933),day);
      c+=vec3(.139,.14,.167)*snowfall;
      finish(c,k*wet*mix(.59,.86,snowfall)*sqrt(rainLevel));
    }
  `,
    { side: T.DoubleSide, forceSinglePass: true, transparent: true, depthWrite: false },
  )
  const g = geo({ position: [positions, 3], uv: [uv, 2], jitter: [seeds, 1] }, indices)
  const drops = mesh(g, mat, 9)
  drops.userData.always = true
  drops.userData.kind = 'weather'
  const cover = U.roof.value,
    v = U.observer.value
  return (p, weather, fast) => {
    const height = ground(p.x, p.z)
    thunder(p, U.clock.value, weather === 5)
    U.rainLevel.value = p.rainLevel
    footstep(p, fast)
    drops.visible = p.rainLevel > 0.001
    U.snowfall.value = smooth(345, 468, height)
    p.snowfall = U.snowfall.value
    p.snow = U.snowfall.value > 0.6
    painted(p, U.clock.value, U.rainLevel.value * (1 - U.snowfall.value), fast)
    const veil = document.getElementById('rain')
    veil.hidden = !drops.visible || p.sheltered || p.mode === 'drive'
    if (!veil.hidden) veil.style.opacity = p.rainLevel.toFixed(2)
    splatter(p, drops.visible && !fast && p.y - Math.max(0, height) < 12.2 && U.snowfall.value < 0.24)
    if (!drops.visible) return
    const density = Math.sqrt(U.rainLevel.value) * (fast ? 0.5 : 1)
    g.setDrawRange(0, 6 * Math.ceil(density * count))
    const driving = p.mode === 'drive',
      boat = p.mode === 'boat'
    if (driving || boat) v.set(p.v * Math.sin(p.heading), 0, -p.v * Math.cos(p.heading))
    else if (p.mode === 'rail') v.set(p.v * p.rail.dir, 0, 0)
    else v.set(p.vx, p.vy, p.vz)
    const mag = v.length()
    if (mag > 84) v.multiplyScalar(84 / mag)
    U.clearance.value = p.plane && !p.plane.outside ? 1.134 : driving ? 1.77 : boat ? 0.97 : 0.24
    // A room remains dry while the observer is still on the step.
    const roof = pumpRoof(p) || (p.pastime?.kind === 'ferry' ? null : p.roof || trading()?.current?.r?.roof)
    const sea = p.pastime?.kind === 'ferry' ? p.pastime.sea : null
    if (sea) {
      const q = sea.boat
      U.roofAngle.value.set(q.c, q.s)
      if (sea.view !== 4)
        cover.set(q.x + harbour.x - U.eye.value.x, q.z + harbour.z - U.eye.value.z, 2.936, 7.317)
      else cover.set(0, 0, -1, -1)
      const pace = sea.clockRate
      v.set(q.vx * pace, 0, q.vz * pace)
      return
    }
    if (!roof && port(p.x, p.z)) {
      const mark = canopy(p.x - harbour.x, p.z - harbour.z, p.y)
      if (mark) {
        const centre = across(mark.q, -(foot + pierEnd) * 0.5)
        U.roofAngle.value.set(mark.q.c, mark.q.s)
        cover.set(
          centre.x + harbour.x - U.eye.value.x,
          centre.z + harbour.z - U.eye.value.z,
          2.13,
          pierWidth + 0.24,
        )
        return
      }
    }
    U.roofAngle.value.set(roof?.[6] ?? 1, roof?.[7] ?? 0)
    if (roof) {
      const [x, y, z, w, h, d] = roof
      cover.set(x - U.eye.value.x, z - U.eye.value.z, w + 0.22, d + 0.22)
    } else if (p.rail) cover.set(-p.rail.forward * p.rail.dir, -p.rail.side * p.rail.dir, 20.1, 7.12)
    else if (p.tram) cover.set(-p.tram.x, -p.tram.z, 3.53, 6.53)
    else if (p.lift) cover.set(0, 0, 1.76, 1.61)
    else cover.set(0, 0, -1, -1)
  }
}
