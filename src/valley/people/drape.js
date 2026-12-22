import { Vector4 } from 'three'
// Two lightly damped lengths follow the displacement of the back of the
// head. Integrate relative to its velocity. A turn can therefore set a
// braid swinging even on a stationary resident. Work in chart metres
// until the last step to keep inertia when the resident changes course.
const still = new Vector4(0, 0, 0, 0)
function tail() {
  return { x: 0, z: 0, vx: 0, vz: 0 }
}
function solve(p, dt, accelX, accelZ, k, c, stop) {
  p.vx += dt * (accelX - k * p.x - c * p.vx)
  p.vz += dt * (accelZ - k * p.z - c * p.vz)
  p.x += p.vx * dt
  p.z += p.vz * dt
  const d = p.x * p.x + p.z * p.z
  if (d > stop * stop) {
    const f = stop / Math.sqrt(d)
    p.x *= f
    p.z *= f
    const tangent = Math.max(0, (p.x * p.vx + p.z * p.vz) / (stop * stop))
    p.vx -= tangent * p.x
    p.vz -= tangent * p.z
  }
}
export function followHair(ob, t, storm) {
  const user = ob.userData,
    index = user.number
  if (index !== undefined && ![1, 5, 8, 13, 14, 17, 21, 23].includes(index)) return still
  const identity = user.subject ?? index
  let state = user.tails
  const d = t - (state?.t ?? t)
  if (state && identity === state.subject && d === 0) return state.motion
  const yaw = ob.rotation.y,
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    M = user.joints[2].elements
  const a = M[12] + M[4] * 0.09 - M[8] * 0.122
  const b = M[14] + M[6] * 0.09 - M[10] * 0.122
  const x = ob.position.x + a * c + b * s,
    z = ob.position.z + b * c - a * s
  if (
    !state ||
    identity !== state.subject ||
    d > 0.234 ||
    d <= 0 ||
    (x - state.x) ** 2 + (z - state.z) ** 2 > (0.092 + 6.2 * d) ** 2
  ) {
    state = user.tails = {
      x,
      z,
      t,
      vx: 0,
      vz: 0,
      ready: false,
      subject: identity,
      middle: tail(),
      end: tail(),
      motion: new Vector4(0, 0, 0, 0),
    }
    return state.motion
  }
  const vx = (x - state.x) / d,
    vz = (z - state.z) / d
  const ax = state.ready ? (state.vx - vx) / d : 0,
    az = state.ready ? (state.vz - vz) / d : 0
  state.x = x
  state.z = z
  state.vx = vx
  state.vz = vz
  state.t = t
  state.ready = true
  // Cap impulses on a sharp change of path, e.g. stepping onto a kerb.
  const force = Math.min(1, 0.633 / Math.max(0.0001, d * Math.hypot(ax, az)))
  const wind = user.sheltered ? 0 : 0.16 + storm * 1.22
  const gx = ax * force + wind * (0.62 + 0.38 * Math.sin(t * 1.173 + x * 0.041)),
    gz = az * force + wind * 0.374 * Math.sin(t * 0.769 + z * 0.019)
  const count = Math.max(1, Math.ceil(d * 240))
  for (let i = 0; i < count; i++) {
    solve(state.middle, d / count, gx * 0.55, gz * 0.55, 151, 13.2, 0.049)
    solve(
      state.end,
      d / count,
      gx * 0.58 + state.middle.x * 39,
      gz * 0.58 + state.middle.z * 39,
      65,
      7.79,
      0.092,
    )
  }
  const r = state.middle,
    u = state.end
  return state.motion.set(r.x * c - r.z * s, r.x * s + r.z * c, u.x * c - u.z * s, u.x * s + u.z * c)
}
export const drape = `
bool hanging(float tag,vec3 p){
  float k=tag<4.?tag-2.:(tag<12.?tag-11.:tag-14.);
  return k>.047&&k<.36&&p.y<.127;
}
void drapeHair(inout vec3 pos,inout vec3 norm,vec3 base,vec3 outward,mat4 collar,float tag,vec4 lag){
   float kind=tag<4.?tag-2.:(tag<12.?tag-11.:tag-14.);
   float tie=step(.26,kind);
   float loose=step(.16,kind)-tie;
   float lengthwise=smoothstep(-.128,.343,-base.y);
   float settle=smoothstep(-.127,.188,-base.y);
   // A swept cut also contains a short, scalp-bound layer behind the
   // ears. Keep its outline flush to the nape when the tie is high.
   float bound=tie*smoothstep(-.012,.013,base.y)*(1.-smoothstep(.067,.091,-base.z));
   settle*=1.-bound;
   lengthwise*=1.-bound;
   vec3 pivot=collar[3].xyz;
   mat3 shoulders=mat3(collar);
   vec3 offset=vec3(.0,.56,.022);
   vec3 q=transpose(shoulders)*(pos-pivot)-offset;
   // Leave the roots exactly on the skull. Blend head rotation into
   // a shoulder-relative fall as we approach the ends of the locks.
   vec3 local=mix(q,base,settle*(vec3(.869,.934,.987)+vec3(.121,.055,.009)*lengthwise));
   float farEnd=smoothstep(.029,.46,-base.y);
   vec2 swing=mix(lag.xy,lag.zw,farEnd)*(.914-.311*loose);
   local.xz+=swing*lengthwise*vec2(1.,.728);
   local.y+=lengthwise*dot(swing,swing)*1.26;
   // The straight cut has a gentle U-shaped hem. A few locks on the
   // outside curl forward short of the ends in the centre.
   float side=abs(base.x);
   float edge=clamp(side*7.38,.0,1.);
   float sway=base.x*51.43+.431+base.z*72.;
   float hem=smoothstep(.24,.522,-base.y)*loose;
   local.x*=1.-.261*loose*smoothstep(.098,.544,-base.y);
   local.y+=hem*(.00287+.072*edge*edge+.0094*sin(sway)+.0061*sin(2.667*sway+.831));
   local.z-=loose*lengthwise*(.004+.014*farEnd+.0091*sin(-base.y*28.+sway));
   float sleeve=smoothstep(.064,.175,abs(local.x));
   float body=-local.y;
   float contact=smoothstep(.012,.11,body);
   float waist=smoothstep(.191,.287,body)*(1.-smoothstep(.319,.395,body));
   float roll=.063+.056*contact-.024*sleeve-.016*waist+.008*smoothstep(.364,.409,body);
   float depth=clamp((-.098-base.z)*18.,.0,1.);
   float back=-roll-.022-depth*mix(.046,.021,loose);
   // Rounded unilateral contact leaves volume between the layers of
   // a ponytail and stops the ends emerging through a shoulder.
   float difference=local.z-back;
   float squeeze=.5*(difference+sqrt(difference*difference+.000081));
   // Near the ear there is space to sweep round an upturned collar
   // instead of sticking every strand to the back plane.
   float wrap=smoothstep(.084,.126,abs(local.x))*(1.-smoothstep(-.002,.067,body));
   float blend=smoothstep(-.079+(tag<3.?.061:.097)*wrap,-.003+(tag<3.?.026:.062)*wrap,max(body,-base.y));
   local.z-=(1.-bound)*blend*squeeze;
   pos=pivot+shoulders*(offset+local);
   norm=mix(norm,shoulders*outward,settle);
}
`
