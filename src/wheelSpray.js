import * as T from 'three'
import { rng, floor, clamp, smooth, lane, Z } from './land.js'
import { U, mesh, geo, shader, uni } from './render.js'

// The rear tyres throw a short fan of ballistic spray and a lower,
// slower cloud of mist. Work in the vehicle frame to avoid emitting
// long lines of particles if a driver changes districts in the map.
const limit = 8
const count = 872
const band = Array.from({ length: limit }, () => ({ d: 1e8 }))
export function wheelSpray() {
  const random = rng(83278),
    vertices = [],
    uv = [],
    seed = [],
    indices = []
  for (let slot = 0; slot < limit; slot++) {
    for (let index = 0; index < count; index++) {
      const x = random(),
        y = random(),
        z = random(),
        side = index % 2 === 0 ? 1 : -1
      const fog = index % 5 === 0
      const k = vertices.length / 3
      for (let i = 0; i < 4; i++) {
        vertices.push(x, y, z)
        seed.push(slot, side, randomSeed(index), +fog)
        uv.push(i === 1 || i === 2 ? 1 : -1, i > 1 ? 1 : -1)
      }
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
  function randomSeed(index) {
    return (0.6177 * index) % 1
  }
  uni(
    'axles',
    Array.from({ length: limit }, () => new T.Vector4()),
  )
  uni(
    'skids',
    Array.from({ length: limit }, () => new T.Vector4()),
  )
  const mat = shader(
    `
    uniform vec4 axles[${limit}],skids[${limit}];
    attribute vec4 seed;
    varying vec2 patchUV;
    varying vec4 sprayColor;
    void main(){
      int k=int(seed.x);
      vec4 axle=axles[k],jet=skids[k];
      float speed=jet.x;
      float power=smoothstep(2.6,21.,speed);
      float fog=seed.w;
      float s=seed.y;
      float dry=step(1.5,jet.w);
      float powder=step(.5,jet.w)-dry;
      vec2 forward=vec2(sin(axle.w),cos(axle.w));
      vec2 lateral=vec2(forward.y,-forward.x);
      float rise=.46+.94*position.x+power*(.864+1.51*position.y);
      float life=mix(.126+.092*rise,.37+.29*position.z+power*.174,fog);
      float age=fract(clock/life+seed.z+position.x);
      float t=age*life;
      float wheel=1.41;
      float back=wheel+.211+speed*t*(.463+.363*position.y+.177*fog);
      float outward=.81+.131*position.x+t*(.186+position.z*(.912+power*2.682));
      vec2 xy=lateral*s*outward-forward*back;
      float plume=t*(.69+position.x*.941)*(.76+power*.521)+.074*cos(age*21.+seed.z*62.);
      float h=.063+mix(t*(rise-4.91*t),plume,fog);
      float above=h;
      vec3 root=axle.xyz;
      vec3 d=root+vec3(xy.x,h-jet.y*back,xy.y);
      float dist=max(1.,length(d));
      float falloff=1.-smoothstep(33.,83.,dist);
      float kspeed=smoothstep(1.62,7.86,speed)*(.43+.57*power);
      float visible=kspeed*falloff*jet.z*smoothstep(.0,.061,h);
      visible*=smoothstep(.001,.104,age)*(1.-smoothstep(.37,1.,age));
      float angle=atan(d.z,d.x);
      vec3 side=vec3(sin(angle),0.,-cos(angle));
      vec3 up=normalize(cross(d,side));
      float span=(.143+.64*age+.122*position.y)*(.729+.54*power);
      float radius=mix(.008+.011*position.y+.00061*dist,span,fog);
      vec3 sweep=vec3(-forward.x*speed*.253,rise-9.82*t,-forward.y*speed*.253);
      d+=side*radius*uv.x+up*radius*uv.y;
      d+=sweep*uv.y*(1.-fog)*.0051;
      patchUV=uv;
      vec3 cold=mix(vec3(.49,.601,.698),vec3(.781,.846,.912),day);
      vec3 mud=vec3(.686,.515,.329);
      vec3 hue=mix(mix(cold,vec3(.981,.971,.94),powder),mud,dry);
      hue*=mix(.283,.971,day);
      float alpha=mix(.48,.052,fog)*visible;
      alpha*=mix(1.,mix(.109,.931,fog),dry);
      sprayColor=vec4(hue,alpha);
      project(eye+d);
    }`,
    `
    varying vec2 patchUV;
    varying vec4 sprayColor;
    void main(){
      float w=1.-dot(patchUV,patchUV);
      if(w<=.001||sprayColor.a<.0004)discard;
      vec3 hue=sprayColor.rgb;
      if(day<.8)hue+=passingLights(vPos)*.86;
      finish(atmos(hue,vPos),sprayColor.a*w*w);
    }
  `,
    { transparent: true, depthWrite: false, forceSinglePass: true },
  )
  const shape = geo({ position: [vertices, 3], uv: [uv, 2], seed: [seed, 4] }, indices)
  const spray = mesh(shape, mat, 7)
  spray.userData.always = true
  spray.userData.kind = 'weather'
  let n = 0,
    max = limit
  return {
    begin() {
      n = 0
      max = U.fast.value ? 3 : limit
    },
    vehicle(x, h, z, angle, speed, distance, grade = null) {
      if (distance > 81 || Math.abs(speed) < 1.7 || (n === max && distance > band[max - 1].d)) return
      const rain = U.rainLevel.value
      const snow = U.snowfall.value
      let kind = 0,
        volume = rain
      if (rain < 0.03 || snow > 0.67) {
        const track = Math.min(Math.abs(lane(x, z)), Math.abs(z - Z * Math.round(z / Z)))
        if ((grade != null || track < 5.245) && snow < 0.67) return
        kind = snow > 0.67 ? 1 : 2
        volume = snow > 0.67 ? 1 : 0.792 * smooth(5.1, 7.8, track)
      }
      if (volume < 0.013) return
      let insert = Math.min(n, max - 1)
      const tmp = band[insert]
      while (insert && band[insert - 1].d > distance) {
        band[insert] = band[insert - 1]
        insert--
      }
      band[insert] = tmp
      n = Math.min(n + 1, max)
      Object.assign(tmp, {
        x,
        h,
        z,
        angle: angle + (speed < 0 ? Math.PI : 0),
        speed: Math.abs(speed),
        d: distance,
        volume,
        kind,
        grade,
      })
    },
    end() {
      spray.visible = n > 0
      for (let i = 0; i < n; i++) {
        const { x, h, z, angle, speed, volume, kind } = band[i]
        const eye = U.eye.value
        U.axles.value[i].set(x - eye.x, h - eye.y, z - eye.z, angle)
        const dx = 2.187 * Math.sin(angle),
          dz = 2.187 * Math.cos(angle)
        const grade = band[i].grade ?? (floor(x + dx, z + dz) - floor(x - dx, z - dz)) / 4.374
        U.skids.value[i].set(Math.min(51, speed), clamp(grade, -0.37, 0.37), volume, kind)
      }
      shape.setDrawRange(0, n * count * 6)
    },
  }
}
