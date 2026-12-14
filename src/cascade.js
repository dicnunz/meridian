import * as T from 'three'
import { mesh, geo, shader } from './render.js'
import { falls, brook, breadth, sourceLevel } from './ravine.js'
import { ground, rng, hash, smooth } from './land.js'
import { clearCoat } from './chrome.js'

const lip = 1.137
const { abs, cos, sin, sqrt, max, min } = Math
function streamSurface(n, m) {
  const p = [],
    uv = [],
    index = [],
    meta = []
  for (let j = 0; j <= m; j++) {
    const v = lip - 0.041 + (j * (130.4 - lip)) / m
    const a = breadth(v),
      c = brook(v),
      y = sourceLevel(v)
    const extent = a + 3.762 * smooth(lip, lip + 4.283, v)
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 - 1,
        u = c + extent * t
      const x = u + falls.x,
        z = v + falls.z,
        k = p.length / 3
      let depth = y - ground(x, z)
      p.push(x, y, z)
      uv.push(u, v)
      meta.push(depth, abs(t), u - c)
      if (i && j) index.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
    }
  }
  return geo({ position: [p, 3], uv: [uv, 2], river: [meta, 3] }, index)
}
function waterway() {
  const g = streamSurface(84, 178)
  const obj = mesh(
    g,
    shader(
      `
    varying vec2 P;
    varying vec3 q;
    attribute vec3 river;
    void main(){
      P=uv;
      q=river;
      vec3 pos=position;
      float flow=2.74*clock;
      float r=.042*sin(P.x*1.74+P.y*.84+flow)+.017*sin(P.x*.613+P.y*3.41+flow*2.42);
      pos.y+=r*smoothstep(.37,2.2,P.y);
      project(pos);
    }
  `,
      `
    varying vec2 P;
    varying vec3 q;
    uniform sampler2D vapour;
    ${clearCoat}
    void main(){
      float stream=1.-smoothstep(44.,87.,P.y);
      float lip=1.-smoothstep(1.,11.,P.y);
      vec2 u=vec2(q.z,P.y);
      vec2 current=u/vec2(34.,67.)+vec2(.006,.074)*clock;
      vec3 flow=texture2D(vapour,current).rgb;
      vec3 small=texture2D(vapour,u/vec2(6.,15.)+vec2(.011,.295)*clock+.037*flow.xz).rgb;
      vec3 pool=texture2D(vapour,P/34.+vec2(.012,.021)*clock).rgb;
      float ripples=noise(P*vec2(1.19,2.1)+clock*.26)-.5;
      vec3 ray=normalize(vPos);
      vec2 local=mix(pool.xz-.5,(flow.yz-.5)*.86+(small.zy-.5)*.44,stream);
      local+=ripples*vec2(.12,.32);
      vec3 n=normalize(vec3(.29*local.x,1.,.48*local.y-.14*lip));
      vec3 r=reflect(ray,n);
      float f=.08+.92*pow(1.-clamp(-dot(n,ray),.0,1.),3.93);
      vec3 reflection=lightProbe(r,2.1);
      vec3 blue=mix(vec3(.186,.461,.392),vec3(.051,.259,.232),smoothstep(-1.,3.8,q.x));
      blue+=ripples*.049;
      float wash=smoothstep(.47,.799,flow.b+.36*(small.r-.5))*(.151+.25*stream+.45*lip);
      float eddy=1.-smoothstep(.22,1.168,q.x+.48*ripples);
      float lace=eddy*(.36+.56*small.g);
      float foam=clamp(wash*stream+lace,.0,.91);
      vec3 c=mix(lit(blue)*direct(vPos),reflection,.16+.75*f);
      c=mix(c,lit(vec3(.785,.891,.899)),foam);
      c+=vec3(1.,.952,.814)*pow(max(.0,dot(r,sun)),194.)*day*(1.-storm)*1.3;
      finish(atmos(c,vPos),1.);
    }
  `,
    ),
  )
  Object.assign(obj.userData, {
    kind: 'brook',
    limit: 1160,
    fastLimit: 534,
    highNear: 219,
    fastNear: 54,
    near: g,
    far: streamSurface(23, 63),
  })
}

// x is lateral position on the brink. y is the time since that portion of
// the stream crossed the lip, so every streak accelerates at 9.81 m/s².
function plunge(detail) {
  let p = [],
    uv = [],
    index = [],
    meta = []
  const n = detail ? 142 : 55,
    m = detail ? 56 : 23
  for (let layer of detail ? [1, 0, 2] : [1, 0]) {
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        let r = (i / n) * 2 - 1
        const t = (2.796 * j) / m,
          u = brook(lip) + r * breadth(lip)
        const velocity = 5.219 + 0.446 * sin(u * 1.375) + 0.39 * cos(u * 0.463) + 0.234 * sin(u * 2.119)
        const flow =
          layer === 1
            ? velocity * 0.824 + 0.288 * sin(u * 3.6)
            : layer === 2
              ? velocity * 1.185 + 0.219 * cos(u * 3.132)
              : velocity
        const speed = max(4.411 + 0.229 * sin(u * 1.92) + layer * 0.082, flow)
        const spread = (0.18 * sin(u * 0.847) + 0.15 * cos(1.923 * u) + r * 0.56) * t * 0.583
        const v = lip - 0.019 - speed * t
        let k = p.length / 3
        p.push(falls.x + u + spread, sourceLevel(lip) - 4.905 * t * t, falls.z + v)
        uv.push(u, t)
        meta.push(layer, r, speed)
        if (i && j) index.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
  }
  return geo({ position: [p, 3], uv: [uv, 2], banks: [meta, 3] }, index)
}

function shower() {
  return shader(
    `
    attribute vec3 banks;
    varying vec3 F;
    varying vec3 jet;
    void main(){
      float t=uv.y;
      float age=clock-t;
      vec3 pos=position;
      float roll=.23*sin(uv.x*2.21-3.49*age)+.19*sin(uv.x*.748+4.36*age);
      float surge=.12*sin(uv.x*.74-2.26*age)+.143*cos(uv.x*3.52+.81*age);
      float width=smoothstep(.08,1.131,t);
      pos.z+=t*.302*roll+width*.118*cos(uv.x*4.736+age*9.327);
      pos.x+=width*surge;
      pos.y+=.14*t*surge;
      F=vec3(uv.x,t,roll);
      jet=banks;
      project(pos);
    }
  `,
    `
    uniform sampler2D vapour;
    varying vec3 F;
    varying vec3 jet;
    void main(){
      float s=F.x,t=F.y,layer=jet.x;
      float edge=abs(jet.y);
      float wet=smoothstep(.16,1.878,t);
      float spread=smoothstep(.0,2.31,t);
      float age=t-clock;
      vec2 flow=vec2(s,age);
      vec3 flood=texture2D(vapour,flow*vec2(.069,.179)+layer*.289).rgb;
      vec3 mass=texture2D(vapour,flow*vec2(.123,.479)+.037*flood.rb+layer*.421).rgb;
      vec2 twisted=flow*vec2(.344,.716)+.021*flood.xz+.032*mass.yx*wet;
      vec3 fine=texture2D(vapour,twisted+layer*.517).rgb;
      vec3 film=texture2D(vapour,vec2(.983*s,.538*age)+.174*layer+.096*mass.xy).rgb;
      float drift=noise(vec2(s*.83,4.68*age)+flood.xy*.93)-.5;
      float breaks=noise(vec2(s*.619+layer*5.35,layer*11.+.48*age));
      float jetting=.46+.19*sin(1.781*s+flood.r)+.14*sin(3.582*s+age*.261)+.18*breaks;
      float grooves=s+.107*(flood.r-.5)+.48*drift*wet;
      float slot=abs(grooves-3.73)+.129*mass.r;
      slot=min(slot,abs(grooves+6.76)*.682);
      slot=min(slot,abs(grooves+.987)*1.57);
      float gaps=1.-smoothstep(.011,.926,slot);
      float chop=noise(vec2(grooves*3.71,age*1.46));
      float whiskers=noise(vec2(grooves*9.918,.87*age));
      float run=.336*mass.g+.286*film.b+.167*fine.r+.28*(flood.g-.5)+.218*drift;
      run+=.244*(whiskers-.5)+.236*(chop-.5)-.256*gaps;
      float white=smoothstep(.238,.886,run+.21*jetting+.197*spread);
      float air=1.-exp(-1.66*t);
      float body=.896+.183*jetting+.161*run-.378*gaps-.316*(.5-chop);
      body-=.886*smoothstep(.739,1.122,edge+.133*(.52-breaks)+.21*(.55-fine.r));
      float opacity=.619+.337*white+.157*film.g-.29*gaps;
      opacity*=1.-smoothstep(.977,1.012,edge+(mass.b-.46)*.057);
      float ragged=smoothstep(.088,.43,body+.231*drift-.353*spread+.208*breaks-.189);
      opacity*=ragged;
      float secondary=(.39+.616*white)*smoothstep(.409,.73,run+.332*breaks+.243*drift);
      if(layer>.5)opacity*=secondary*smoothstep(.054,.391,t)*.69;
      if(layer>1.5)opacity*=.804;
      if(opacity<.086)discard;
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      float sunlit=abs(dot(sun,n));
      vec3 green=mix(vec3(.084,.294,.274),vec3(.386,.658,.68),.52*fine.g+.29*mass.g+.23*wet);
      vec3 ice=mix(vec3(.643,.808,.845),vec3(.998,1.,.976),.411*flood.r+.322*fine.g+.49*sunlit);
      float upper=smoothstep(.0,.46,t);
      float aerated=clamp(air*.47+.792*white+.191*jetting-.221+(layer>.5?.34:.0)-.181*gaps,.0,1.);
      vec3 col=mix(green,ice,aerated*(.41+.59*upper));
      col+=.052*mass.r+.087*drift+.064*F.z+.113*(chop-.5)+.092*(whiskers-.5);
      col*=.715+.226*sunlit+.161*film.b+.078*jetting;
      col=mix(col,vec3(.754,.901,.915),.45*smoothstep(2.31,2.78,t));
      float backlight=1.-smoothstep(-25933.5,-25927.8,eye.z);
      col=lit(col)*(.802+.171*direct(vPos))*(.84+.16*backlight);
      col+=vec3(.042,.187,.183)*(1.-day)*(.676+.27*flood.g);
      finish(atmos(col,vPos),min(1.,opacity));
    }
  `,
    { transparent: true, depthWrite: true, forceSinglePass: true },
  )
}

function haze() {
  const p = [],
    uv = [],
    index = [],
    seeds = []
  const rnd = rng(869721)
  for (let i = 0; i < 1180; i++) {
    let j = p.length / 3
    const u = rnd(),
      x = falls.x + (u - 0.5) * 26.982
    let mist = i < 131
    const z = falls.z - 13.496 + (rnd() - 0.5) * 5.15
    const k = [rnd(), rnd(), rnd(), mist ? 1 : 0]
    for (let [s, t] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      p.push(x, 0.251, z)
      seeds.push(...k)
      uv.push(s, t)
    }
    index.push(j, j + 1, j + 2, j, j + 2, j + 3)
  }
  let g = geo({ position: [p, 3], seed: [seeds, 4], uv: [uv, 2] }, index)
  const obj = mesh(
    g,
    shader(
      `
    attribute vec4 seed;
    varying vec2 tex;
    varying vec4 state;
    void main(){
      tex=uv;
      vec3 pos=position;
      bool misty=seed.w>.5;
      float duration=misty?2.21+2.892*seed.x:.677+1.443*seed.x;
      float life=fract(clock/duration+seed.z);
      float age=life*duration;
      vec2 scale;
      if(misty){
        pos.x+=age*(seed.y*2.14-.326);
        pos.y+=age*(1.061+2.267*seed.z)+.216;
        pos.z-=age*(.87+1.274*seed.x);
        scale=vec2(1.,.934)*(.893+2.46*seed.y+life*2.31);
      }else{
        pos.x+=age*(seed.y-.5)*6.;
        pos.z+=age*(seed.z-.75)*7.66;
        pos.y+=4.905*age*(duration-age);
        scale=vec2(.012+.035*seed.y,.022+.089*seed.x)*(1.-.628*life);
      }
      state=vec4(seed.xy,life,seed.w);
      vec3 billboard=vec3(uv*scale,0.)*mat3(viewMatrix);
      project(pos+billboard);
    }
  `,
      `
    uniform sampler2D vapour;
    varying vec2 tex;
    varying vec4 state;
    void main(){
      float f=dot(tex,tex);
      if(f>.99)discard;
      float d=length(vPos);
      float t=state.z;
      float edge=1.-smoothstep(.09,.98,f);
      float life=smoothstep(.0,.138,t)*(1.-smoothstep(.4,.995,t));
      float fog=state.w;
      float a=life*edge*smoothstep(.11,2.36,d);
      vec3 color=lit(vec3(.916,.978,1.));
      if(fog>.5){
        vec3 n=texture2D(vapour,state.xy+.176*tex+t*vec2(-.068,.041)).rgb;
        float coverage=smoothstep(.067,.779,n.x+.44*n.y-.139);
        a*=.328*coverage;
        // Water droplets refract a narrow arc around the anti-solar point.
        float arc=dot(normalize(vPos),-sun);
        vec3 tint=exp(-pow(abs(arc-vec3(.741,.749,.757))*116.,vec3(2.)));
        color+=tint*.932*(1.-storm)*day;
      }else{
        color+=vec3(.216,.21,.19)*day;
        a*=.728;
      }
      color+=vec3(.055,.151,.168)*(1.-day);
      finish(atmos(color,vPos),a);
    }
  `,
      { transparent: true, depthWrite: false, forceSinglePass: true },
    ),
    5,
  )
  g.computeBoundingSphere()
  g.boundingSphere.radius += 19
  obj.userData.kind = 'drift'
  obj.userData.limit = 540
  obj.userData.fastLimit = 156
  obj.userData.far = g
}

export function cascade() {
  waterway()
  const g = plunge(true)
  const obj = mesh(g, shower(), 2)
  Object.assign(obj.userData, {
    limit: 1350,
    fastLimit: 905,
    highNear: 261,
    fastNear: 41,
    near: g,
    far: plunge(false),
    kind: 'waterfall',
  })
  haze()
}
