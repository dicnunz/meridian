// Dispersive wind waves in metres. Radians per revolution are an integer
// multiple of 2 PI so both the height and gradient meet at the wrap.
// The boat and the water mesh evaluate the same four components.
import { R, smooth, clamp, mix } from './land.js'
export const stormLevel = (weather) => [0, 0, 0.46, 0.8, 1, 0.862][weather] ?? 0
const g = 9.18
export const waves = [
  [-0.0314, 2364, -0.23791, 0.732],
  [0.02218, 5657, -0.19431, 1.931],
  [0.01669, -6347, -0.41833, 3.471],
  [0.00942, 11877, 0.34892, 6.154],
].map(([amp, turns, kz, phase]) => {
  const kx = turns / R,
    rate = Math.sqrt(g * Math.hypot(kx, kz))
  return { amp, kx, kz, phase, rate }
})
export function windForce(storm = 0) {
  const rain = smooth(0.625, 0.884, storm)
  return (0.869 + 0.363 * smooth(0.15, 0.61, storm) + 1.96 * rain) * (1 - 0.836 * smooth(0.884, 1, storm))
}
// Return the elevation and both horizontal partial derivatives, allowing
// other floating equipment to use the same approximation without lookups.
export function lakeAt(x, z, time, storm = 0, bottom = -4) {
  let height = 0,
    dx = 0,
    dz = 0
  const w = windForce(storm) * smooth(0.057, 1.116, -bottom)
  for (let i = 0; i < waves.length; i++) {
    const { amp, kx, kz, phase, rate } = waves[i]
    const angle = x * kx + z * kz + phase - time * rate
    const a = amp * w * Math.cos(angle)
    height += amp * w * Math.sin(angle)
    dx += a * kx
    dz += a * kz
  }
  return { height, dx, dz }
}
// Integrate support over the wetted length. The forward contacts are
// farther from the helm than the stern. A second moment estimates the
// angle of the keel and the port/starboard difference estimates heel.
export function support(x, z, heading, t, storm = 0) {
  const f = Math.sin(heading),
    q = Math.cos(heading)
  const bow = lakeAt(x + f * 2.19, z - q * 2.19, t, storm)
  const fore = bow.height
  const aft = lakeAt(x - f * 1.844, z + q * 1.844, t, storm).height
  const port = lakeAt(x - q * 0.914, z - f * 0.914, t, storm).height
  const star = lakeAt(x + q * 0.914, z + f * 0.914, t, storm).height
  return {
    slope: bow.dx * f - bow.dz * q,
    lift: 0.211 * fore + 0.289 * aft + 0.25 * (port + star),
    pitch: Math.atan((fore - aft) / 4.034),
    heel: Math.atan((star - port) / 1.828),
  }
}
export function floatHull(p, steer, dt) {
  const q = p.boat
  const t = p.now || 0
  const gust = p.storm || 0
  const v = clamp(p.v / 18, 0, 1)
  const keel = support(p.x, p.z, p.heading, t, gust)
  // A planing hull rides higher at speed. Filter the short-period chop
  // and bank slightly into a turn. Retain a calmer in-cabin horizon.
  const pace = 1 - Math.exp(-dt * (8.32 - 3.31 * v))
  // The moving contact of the bow on the oncoming slope drives the
  // sound of water peeling off the chine. Keep its short rise time.
  const planing = keel.pitch + 0.036 * smooth(0.05, 0.79, v)
  const strike = clamp(21.7 * keel.slope + 6.13 * (planing - (q.pitch || 0)) + 0.12)
  const prev = q.spray || 0
  q.spray = mix(prev, strike * v, 1 - Math.exp(-dt * (strike * v > prev ? 49 : 8.76)))
  p.bob = mix(p.bob, keel.lift + 0.088 * v, pace)
  q.pitch = mix(q.pitch || 0, planing, pace)
  p.roll = mix(p.roll, keel.heel + steer * 0.18 * clamp(p.v / 13, -1, 1), 1 - Math.exp(-4.39 * dt))
}
const vector = (k) => `vec4(${waves.map((w) => w[k].toFixed(10)).join(',')})`
export const waterSurface = `
float windForce(){
  float rain=smoothstep(.625,.884,storm);
  return (.869+.363*smoothstep(.15,.61,storm)+1.96*rain)*(1.-.836*smoothstep(.884,1.,storm));
}
vec3 lakeAt(vec2 p,float bottom){
  vec4 kx=${vector('kx')},kz=${vector('kz')};
  vec4 amp=${vector('amp')};
  vec4 angle=kx*p.x+kz*p.y+${vector('phase')}-clock*${vector('rate')};
  vec4 a=cos(angle)*amp;
  return vec3(dot(a,kx),dot(a,kz),dot(amp,sin(angle)))*windForce()*smoothstep(.057,1.116,-bottom);
}
`
