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

// Eyes lead a turn. Saccades are short, irregularly spaced and shared
// by both eyes. Use the absolute clock so a cut or a lower frame rate
// cannot strand somebody halfway through a blink.
function close(t) {
  return smooth(0, 0.068, t) * (1 - smooth(0.097, 0.221, t))
}
export function blinkAt(id, t) {
  const period = 17.81 + hash(id, 23, 813) * 5.61
  const phase = mod(t + hash(id, 91, 524) * period, period)
  // Five to seven blinks with one longer attentive interval.
  const count = 5 + (id % 3)
  const d = period / count
  const i = Math.floor(phase / d)
  const at = (i + 0.204 + 0.471 * hash(id, i, 997)) * d
  const clock = (phase - at) * (0.87 + 0.38 * hash(id, i, 735))
  return Math.max(close(clock), hash(id, i, 754) < 0.14 ? 0.834 * close(clock - 0.283) : 0)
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
  exchange = null,
) {
  const chat = role === 'chat'
  const work = role === 'service' || role === 'vendor'
  const listening = role === 'listen'
  const reading = role === 'rest' || role === 'maker'
  const conversing = chat || listening
  const beat = Math.sin(t * 1.532 + id)
  const ease = Math.sin(t * 0.937 + id * 0.712)
  const watch = attention * (exchange ? 0.097 : reading ? 0.126 : 1)
  const moment = smooth(-0.46, 0.891, ease)
  const moodSeed = hash(id, 111, 814)
  let smile = 0.045 + 0.126 * moodSeed + (0.117 + 0.063 * moodSeed) * moment
  smile += watch * (work ? 0.284 : 0.121)
  const turn = chat ? smooth(-0.43, 0.395, beat) : work ? watch * smooth(0.104, 0.743, beat) : 0
  // An ordinary syllable has a short closure and a longer release,
  // followed now and then by a breath. A table has a shared beat.
  const rhythm = t * (3.374 + 0.934 * moodSeed) + 0.241 * ease
  const vowel = mod(rhythm, 1)
  const phrase = 0.351 + 0.517 * hash(id, Math.floor(rhythm), 993)
  let speaking = turn * phrase * smooth(0.0, 0.357, vowel) * (1 - smooth(0.357, 1, vowel))
  let brow = 0.13 * watch + 0.271 * turn + 0.097 * ease + 0.13 * moodSeed
  if (exchange) {
    smile += exchange.smile
    speaking = exchange.speak
    brow += exchange.raise * 0.399
  } else if (conversing) smile += 0.109 * moment
  // Short holds interleaved with slower eye movement while reading.
  const scan = (t + 17.48 * id) * (1.34 + 0.634 * hash(id, 1, 555))
  const i = Math.floor(scan)
  const delay = 0.439 * hash(id, i, 719)
  const edge = smooth(delay, delay + 0.093 + 0.049 * hash(id, i, 298), scan - i)
  let dx = mix(hash(id, i, 344), hash(id, i + 1, 344), edge) - 0.5
  let dy = mix(hash(id, i, 740), hash(id, i + 1, 740), edge) - 0.5
  const blink = blinkAt(id, t)
  const restless = reading ? 0.115 : exchange ? 0.048 : 0.236
  dx *= restless
  dy *= 0.44 * restless
  if (exchange) {
    dx += exchange.look
    dy += exchange.down
  } else if (reading) {
    let line = mod(t * 0.674 + id * 0.417, 1)
    dx += 0.116 * (smooth(0, 0.903, line) - smooth(0.914, 1, line) - 0.5)
    dy -= 0.104 + 0.036 * moment
  }
  const x = mix(dx, clamp(direction, -0.27, 0.27), watch)
  const y = mix(dy, clamp(rise, -0.18, 0.18), watch)
  const squint =
    0.027 +
    0.049 * day +
    0.061 * smile +
    0.044 * hash(id, 83, 324) +
    0.521 * Math.max(0, -y) -
    0.099 * Math.max(0, y)
  mood.set(mix(squint, 1, blink), clamp(smile), clamp(speaking), clamp(brow))
  look.set(
    clamp(x, -0.27, 0.27),
    clamp(y, -0.18, 0.18),
    Math.max(watch, exchange ? 0.715 : 0),
    hash(id, 182, 711),
  )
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
