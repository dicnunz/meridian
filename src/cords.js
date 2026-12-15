import { mesh, geo, shader } from './render.js'
import { fenceRise, gateSegments, rimCourt, fenceZ } from './borough/gardens/fairfield.js'
import { courtX, courtZ, surface, netHeight } from './tennis.js'

// Analytically integrate the width of each thread over the pixel.
// At a distance a regular weave becomes a faint, even film.
const vertex = `
  varying vec2 st;
  varying float link;
  attribute float fence;
  void main(){
    link=fence;
    st=uv;
    project(position);
  }
`
const filament = `
  varying vec2 st;
  varying float link;
  vec2 integral(vec2 x,float width){
    return floor(x)*width+min(fract(x),vec2(width));
  }
  float woven(vec2 uv,float width){
    vec2 w=max(vec2(.0001),fwidth(uv));
    vec2 t=uv+.5*width;
    vec2 p=(integral(t+w*.5,width)-integral(t-w*.5,width))/w;
    p=mix(p,vec2(width),smoothstep(vec2(.71),vec2(1.68),w));
    return 1.-(1.-p.x)*(1.-p.y);
  }
  void main(){
    float d=length(vPos);
    float opacity;
    vec3 c=vec3(.053,.097,.104);
    if(link>.5){
      vec2 axis=vec2(st.x+st.y,st.x-st.y);
      opacity=.93*woven(axis*11.,.043);
      c=vec3(.112,.211,.192);
    }else{
      opacity=woven(st*vec2(22.,21.),.103);
      float w=max(.001,fwidth(st.x)*.57);
      float tie=1.-smoothstep(.026-w,.026+w,abs(st.x));
      opacity=mix(opacity,1.,tie);
      c=mix(c,vec3(.87,.87,.78),tie);
    }
    opacity*=1.-smoothstep(31.,52.,d);
    if(opacity<.002)discard;
    finish(atmos(lit(c),vPos),opacity);
  }
`
function weave(lot) {
  const pos = [],
    uv = [],
    fence = [],
    index = []
  const panel = (x, z, to, net) => {
    const i = pos.length / 3
    for (let [a, b] of [
      [z, 0],
      [to, 0],
      [to, 1],
      [z, 1],
    ]) {
      let y = surface(lot, x, a)
      if (b) y = net ? netHeight(lot, a) - 0.034 : y + 3.036
      pos.push(courtX(lot, x, a), y, courtZ(lot, x, a))
      uv.push(a, b * (net ? 0.917 : 3.036))
      fence.push(net ? 0 : 1)
    }
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  for (let k = -7; k < 7; k++) panel(0, k * 0.924, (k + 1) * 0.924, true)
  const hx = lot.civic ? fenceZ : 17.43,
    step = lot.civic ? rimCourt / 2 : 4.14
  for (let side of [-1, 1]) {
    for (let k = -2; k < 2; k++) panel(hx * side, k * step, (k + 1) * step, false)
    if (lot.civic) {
      for (let [a, d] of gateSegments) {
        const i = pos.length / 3
        for (let [z, h] of [
          [a, 0],
          [d, 0],
          [d, 1],
          [a, 1],
        ]) {
          const dy = h ? fenceRise(z) : 0.081
          pos.push(lot.x + side * rimCourt, lot.y + dy, lot.z + z)
          uv.push(z, dy)
          fence.push(1)
        }
        index.push(i, i + 1, i + 2, i, i + 2, i + 3)
      }
    }
  }
  return geo({ position: [pos, 3], uv: [uv, 2], fence: [fence, 1] }, index)
}
export function cordage() {
  let net, previous
  return (lot) => {
    if (!lot) {
      if (net) net.visible = false
      return
    }
    if (!net) {
      const m = shader(vertex, filament, { transparent: true, depthWrite: false })
      m.forceSinglePass = m.economy.forceSinglePass = true
      net = mesh(weave(lot), m, 2)
      net.userData.always = true
    } else if (lot !== previous) {
      net.geometry.dispose()
      net.geometry = weave(lot)
    }
    previous = lot
    net.visible = true
  }
}
