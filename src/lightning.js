import { stormCycle, strikePath, relativeToEye } from './tempest.js'
import { mesh, geo, U, shader } from './render.js'
import * as T from 'three'

function filament(event) {
  const pos = [],
    direction = [],
    tex = [],
    index = []
  for (const { points, power, depth } of strikePath(event)) {
    let n = points.length
    for (let j = 0; j < n; j++) {
      const a = points[Math.max(0, j - 1)],
        b = points[Math.min(n - 1, j + 1)],
        p = points[j]
      let v = power * (depth ? 1 - (0.81 * j) / n : 1)
      const i = pos.length / 3
      for (const s of [-1, 1]) {
        pos.push(...p)
        direction.push(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        tex.push(s, v)
      }
      if (j > 0) index.push(i - 2, i - 1, i, i + 1, i, i - 1)
    }
  }
  return geo({ position: [pos, 3], tangentLine: [direction, 3], uv: [tex, 2] }, index)
}
export function discharges() {
  const wave = stormCycle()
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  let flash, source
  function make(source) {
    const mat = shader(
      `
      attribute vec3 tangentLine;
      varying vec3 ion;
      void main(){
        vec3 toward=bend(position);
        float dist=max(1.,length(toward));
        vec3 k=normalize(bend(position+tangentLine)-toward);
        vec3 side=normalize(cross(k,toward));
        float span=(6.54+dist*.0063)*(.4+.61*uv.y);
        float strength=uv.y*(1.-smoothstep(937.,1680.,position.y));
        ion=vec3(uv.x,strength,span);
        project(position+side*span*uv.x);
      }`,
      `
      varying vec3 ion;
      uniform float voltage;
      void main(){
        float aa=min(.483,fwidth(ion.x)*.65);
        float r=abs(ion.x),core=.031+.046*ion.y;
        float hot=1.-smoothstep(core-aa,core+aa,r);
        float glow=pow(max(0.,1.-r),3.871);
        float a=voltage*(hot*.88+glow*.431)*pow(max(.0001,ion.y),.691);
        a*=1.-smoothstep(2103.,4800.,length(vPos));
        vec3 hue=mix(vec3(.389,.531,.967),vec3(1.1,1.15,1.23),hot);
        finish(hue,a);
      }`,
      { transparent: true, depthWrite: false, forceSinglePass: true, blending: T.AdditiveBlending },
    )
    const obj = mesh(filament(source), mat, 8)
    obj.userData.always = true
    obj.userData.kind = 'weather'
    return obj
  }
  return (p, t, storm) => {
    const state = wave(p, t, storm, reduce.matches)
    p.thunder = state
    U.stormPulse.value.set(0, 1, 0, 0)
    U.voltage.value = 0
    if (flash) flash.visible = false
    if (!state || !state.flash) return
    const [dx, dy, dz] = relativeToEye(state.source, U.eye.value, 1246)
    U.stormPulse.value.set(dx, dy, dz, state.flash)
    U.voltage.value = state.bolt * 1.397
    if (state.bolt < 0.0012) return
    if (!flash) flash = make(state.source)
    else if (state.source !== source) {
      flash.geometry.dispose()
      flash.geometry = filament(state.source)
    }
    source = state.source
    flash.visible = true
  }
}
