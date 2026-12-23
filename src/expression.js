import { rootMotion } from './valley/people/stubble.js'
import { bindBrows } from './valley/people/arch.js'
import { closeLids } from './valley/people/orbit.js'
import * as T from 'three'
import { enunciate } from './valley/people/speech.js'
import { hash, clamp, smooth, mix, mod } from './land.js'

// The full-resolution head contains the original lid loops. Keep the
// sparse motion records shared until the corresponding face is in view.
export const channels = ['lidDelta', 'smileDelta', 'partDelta', 'browDelta']
export function readExpressions(read) {
  return Array.from({ length: 3 }, () => channels.map(() => read(read(1, true)[0] * 4)))
}
export function bindExpression(g, shape) {
  if (!shape) return
  const { begin, a, b, weight, coord, tile } = shape
  const uv = new Uint16Array(g.attributes.position.count * 2)
  const x = (tile % 4) * 65535,
    y = Math.floor(tile / 4) * 65535
  for (let i = 0; i < coord.length; i += 2) {
    const o = begin * 2 + i
    if (coord[i] === 0) {
      uv[o + 1] = shape.lining[i >> 1]
      continue
    }
    uv[o] = Math.round((coord[i] + x) / 4)
    uv[o + 1] = Math.round((coord[i + 1] + y) / 3)
  }
  for (const layer of shape.orbits ?? []) uv.set(layer.uv, layer.begin * 2)
  for (const layer of shape.layers ?? []) uv.set(layer.uv, layer.begin * 2)
  if (shape.whiskers) uv.set(shape.whiskers.uv, shape.whiskers.begin * 2)
  g.setAttribute('uv', new T.Uint16BufferAttribute(uv, 2, true))
  if (!a) return
  for (let k = 0; k < channels.length; k++) {
    let data = new Int8Array(g.attributes.position.count * 3)
    for (const [list, w] of [
      [a[k], 1 - weight],
      [b[k], weight],
    ]) {
      for (let j = 0; j < list.length; j += 4) {
        const i = (begin + list[j]) * 3
        // Signed normalized bytes, one tenth of a millimetre per step.
        for (let u = 0; u < 3; u++) data[i + u] += Math.round(list[j + 1 + u] * w * 0.1)
      }
    }
    g.setAttribute(channels[k], new T.Int8BufferAttribute(data, 3, true))
  }
  for (let [i, d] of shape.relaxed ?? []) g.attributes.partDelta.array[i] -= d
  if (shape.orbits) closeLids(g, shape)
  // Locks can reuse two expression channels for the cut-edge
  // distance, UV orientation and smoothed three-dimensional tangent.
  for (let { begin, grain, flow } of shape.fibres ?? []) {
    g.attributes.smileDelta.array.set(flow, 3 * begin)
    g.attributes.partDelta.array.set(grain, 3 * begin)
  }
  bindBrows(g, shape.brows)
  rootMotion(g, shape.whiskers, channels)
}

// Blinks have a fast closure, a short hold, then a slower release.
// A few are followed by a second, lighter blink.
function close(t) {
  return smooth(0, 0.068, t) * (1 - smooth(0.097, 0.221, t))
}
export function blinkAt(id, t) {
  const period = 8.21 + hash(id, 23, 813) * 4.25
  const phase = mod(t + hash(id, 91, 524) * period, period)
  const middle = period * (0.269 + 0.218 * hash(id, 397, 111))
  const last = period * (0.67 + 0.153 * hash(id, 994, 113))
  return Math.max(
    close(phase),
    close(phase - middle),
    close(phase - last),
    id % 6 === 2 ? 0.863 * close(phase - middle - 0.311) : 0,
  )
}
export function performanceAt(
  mood,
  look,
  id,
  t,
  attention = 0,
  direction = 0,
  rise = 0,
  role = '',
  day = 1,
) {
  const chat = role === 'chat' || role === 'service'
  const conversational = chat || role === 'listen'
  const beat = Math.sin(t * 1.532 + id)
  const smile = clamp(
    (chat ? 0.118 : 0.021) +
      attention * (role === 'service' ? 0.541 : 0.159) +
      (conversational ? 0.259 : 0.052) * smooth(-0.49, 0.931, Math.sin(t * 0.937 + id * 0.712)),
  )
  const turn =
    role === 'service'
      ? attention * 0.892
      : chat
        ? smooth(-0.43, 0.395, beat)
        : role === 'listen'
          ? smooth(0.42, 0.981, Math.sin(t * 1.17 + id)) * 0.474
          : 0
  const speaking =
    turn *
    Math.max(
      0,
      0.363 +
        0.291 * Math.sin(t * 19.6 + id) +
        0.237 * Math.sin(t * 28.3 + id * 0.751) +
        0.158 * Math.sin(t * 9.35),
    )
  const brow = clamp(0.27 * attention + turn * 0.433 + 0.096 * Math.cos(t * 1.96 + id))
  const blink = blinkAt(id, t)
  const squint = 0.056 * day + 0.057 * smile
  mood.set(mix(squint, 1, blink), smile, speaking, brow)
  // Smooth, quick shifts with still intervals keep two eyes in sync.
  const scan = (t + 17.48 * id) * (0.784 + 0.241 * hash(id, 1, 555))
  const i = Math.floor(scan),
    edge = smooth(0.0, 0.081, scan - i)
  let dx = mix(hash(id, i, 344), hash(id, i + 1, 344), edge) - 0.5
  let dy = mix(hash(id, i, 740), hash(id, i + 1, 740), edge) - 0.5
  let x = mix(dx * 0.252, clamp(direction, -0.27, 0.27), attention)
  let y = mix(dy * 0.143, clamp(rise, -0.18, 0.18), attention)
  look.set(x, y, attention, hash(id, 182, 711))
}
// Small globe translation as the tarsal plate sweeps down.
export const settle = 0.00135
export const motionShader = `
attribute vec3 lidDelta,smileDelta,partDelta,browDelta;
uniform vec4 expression;
vec3 changeFace(vec3 p,float code){
  float id=floor(code+.5);
  if(id==9.||id==13.||(code>10.12&&code<10.46)){
    vec3 delta=lidDelta*expression.x+smileDelta*expression.y+
      partDelta*expression.z*1.58+browDelta*expression.w;
    p+=.0127*delta;
  }else if(id==8.)p.z-=(code>8.002?${settle}:.00245)*expression.x;
  else if(id==12.&&code>12.01)p+=.0127*(lidDelta*expression.x+partDelta*expression.y+browDelta*expression.w);
  else if(id==10.||id==12.)p.y+=expression.w*.0037;
  ${enunciate}
  return p;
}
`
export { cornealLayer as cornea } from './valley/people/orbit.js'
