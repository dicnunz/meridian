import { X, Z, hash, mod } from '../land.js'
// Two green windows per 48-second cycle. Every town has its own start offset.
// The shader stores this and the lane in the material index of each lens.
export function startAt(i, j) {
  return Math.floor(9 * hash(i & 63, j, 703)) - 4
}
export function signal(t, axis, offset) {
  let phase = mod(t - offset - 24 * axis, 48)
  return phase < 18 ? 2 : phase < 21 ? 1 : 0
}
export const lantern = `
vec3 signalLight(float m,vec2 st,inout vec3 paint){
  float stamp=m-100.;
  float axis=mod(floor(stamp/3.),2.);
  float sector=floor(stamp/6.)-4.;
  float lens=mod(stamp,3.);
  float phase=mod(clock-sector-axis*24.,48.);
  float on=phase<18.?2.:phase<21.?1.:0.;
  vec3 hue=lens<.5?vec3(1.,.036,.007):lens<1.5?vec3(1.,.51,.004):vec3(.031,.99,.53);
  float radius=length(st-.5);
  float mask=1.-smoothstep(.438,.487,radius);
  float grid=.83+.12*sin(st.y*91.)*sin(st.x*91.);
  paint=vec3(.085)+mask*(hue*.15-.047);
  return on==lens?hue*(grid+.73-.61*radius)*mask:vec3(.0);
}
`
// Hermite sections join at equal positions and velocities at both ends of
// each district. The elapsed clock therefore identifies a unique moving car
// without replaying all previous intersections or keeping hidden cars alive.
function arc(u, T, a, b, va, vb) {
  let f = u / T
  return a + (b - a) * f * f * (3 - 2 * f) + u * (1 - f) * (va * (1 - f) - vb * f)
}
export function path(axis, k, dir, urban, offset, u) {
  const D = axis ? Z : X
  const V = D / 144
  if (!urban) return u * V
  const S = -13.29 - k * 7.63
  const lag = offset - 3.83 * k - 3.31 - (dir > 0 ? 1.31 : 0)
  const arrive = lag + [-10.45, -6.18, -2.24, 0.93][k]
  const leave = lag + 0.58 + k * 2.32 + (dir > 0 ? 0.94 : 0)
  const V0 = 15.6 + 0.26 * k
  if (u < arrive - 6) {
    return arc(72 + u, arrive + 66, -D * 0.5, S - V0 * 3, V, V0)
  }
  if (u < arrive) return S - (V0 * (u - arrive) ** 2) / 12
  if (u < leave) return S
  if (u < leave + 5) return S + (V0 * (u - leave) ** 2) / 10
  return arc(u - leave - 5, 67 - leave, S + V0 * 2.5, D * 0.5, V0, V)
}
