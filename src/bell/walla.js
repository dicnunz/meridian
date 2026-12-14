import { bell } from './survey.js'
import { hash, clamp } from '../land.js'
// A frame of heel strikes gathered from the same contact phase as the feet.
// One strike per visitor and a strict per-frame cap under slow rendering.
let playing = false,
  count = 0
const marks = Array.from({ length: 10 }, () => ({}))
export function heel(a, time, id) {
  if (!playing) return
  const tick = Math.floor(time * 2 * (0.904 + hash(id, 83, 7) * 0.054))
  const old = a.tap
  a.tap = tick
  if (old === undefined || tick !== old + 1 || a.pace < 0.32 || count === marks.length) return
  const hit = marks[count++]
  hit.u = a.x
  hit.h = a.h
  hit.v = a.z
  hit.id = id
  hit.heel = tick & 1
  hit.vel = a.pace
}
export function loudspeaker(ctx, source, speed, offset) {
  if (typeof courtData !== 'string') return
  if (!loudspeaker.loops) {
    const bytes = atob(courtData)
    const data = new Uint8Array(bytes.length)
    for (let i = 0; i < data.length; i++) data[i] = bytes.charCodeAt(i)
    loudspeaker.loops = ctx.decodeAudioData(data.buffer).catch(() => null)
  }
  loudspeaker.loops.then((buffer) => {
    if (!buffer || ctx.state === 'closed') return
    const sound = ctx.createBufferSource()
    sound.buffer = buffer
    sound.loop = true
    sound.playbackRate.value = speed
    sound.connect(source)
    sound.start(0, offset % buffer.duration)
  })
}
function material(ctx, hardness, rnd) {
  const rate = 24000
  const b = ctx.createBuffer(1, Math.floor(rate * 0.188), rate),
    v = b.getChannelData(0)
  let f = 0,
    a = 0,
    high = 0
  const ring = 119 + 74 * hardness + 98 * rnd(),
    strike = 431 + 117 * rnd()
  const rads = Math.PI * 2
  for (let i = 0; i < v.length; i++) {
    const t = i / rate
    const n = rnd() * 2 - 1
    f += (n - f) * 0.092
    a += (f - a) * 0.114
    high += (n - high) * 0.443
    const attack = Math.min(1, t * 1367),
      toe = Math.max(0, t - 0.041)
    let cloth = (f - a) * Math.exp(-t * 24.1) + 0.59 * (high - f) * hardness * Math.exp(-t * 91)
    cloth += Math.min(1, toe * 291) * Math.exp(-toe * 48) * (0.063 * n + 0.131 * high)
    const thunk =
      Math.sin(ring * t * rads) * Math.exp(-t * 66) * 0.261 +
      Math.sin(strike * t * rads) * Math.exp(-t * 136) * hardness * 0.209
    v[i] = attack * (cloth + thunk)
  }
  return b
}
export function concourseVoices(ctx, part, output, noise, mode, random) {
  playing = true
  count = 0
  const taps = Array.from({ length: 6 }, (_, i) => material(ctx, i < 3 ? 0.397 : 0.953, random))
  const groups = [
    // Bakery, paper stall, gallery, platform and camera shop.
    [21.6, 20.1, 1.49, 12.3, 0.094, 1.034, 2.1],
    [-6.841, 25.531, 1.54, 10.121, 0.083, 0.97, 12.47],
    [20.01, 2.341, 7.91, 9.8, 0.064, 1.014, 17.413],
    [-18.253, -11.54, 1.523, 15.41, 0.101, 0.989, 7.621],
    [12.147, -28.086, 1.613, 12.11, 0.093, 0.927, 1.271],
  ]
  const channels = groups.map((g) => {
    const ch = part(0.742)
    loudspeaker(ctx, ch.bus, g[5], g[6])
    return ch
  })
  const porcelain = part(0.968),
    iris = part(0.984),
    crema = part(0.879)
  const steam = noise(2554, 0.574, 'bandpass', crema.bus)
  let once = -1,
    dishes = 1,
    brewer = 0,
    previous = -3,
    exposure = -1
  function camera(t, out, v) {
    for (let i = 0; i < 3; i++) {
      const s = t + i * 0.044
      mode(out, s, 786 + 84 * i, 0.024 * v, 0.047, 0.943, 0.001)
      mode(out, s, 1671 - 27 * i, 0.014 * v, 0.031, 1.23, 0.001)
      mode(out, s, 241 + 14 * i, 0.037 * v, 0.064, 0.834, 0.0012)
    }
  }
  function step(p, hit, t) {
    const dx = bell.x + hit.u - p.x,
      dz = bell.z + hit.v - p.z,
      dy = bell.top + hit.h + 1.53 - p.y
    const d2 = dx * dx + dz * dz + dy * dy * 3.7
    if (d2 > 56) return
    const sample = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    const h = hit.h > 4.354 ? 0 : 3
    sample.buffer = taps[((hit.id + hit.heel) % 3) + h]
    sample.playbackRate.value = 0.811 + hash(hit.id, 1, 9) * 0.422 + hit.heel * 0.037
    pan.pan.value = clamp(
      (0.914 * (Math.cos(p.yaw) * dx + Math.sin(p.yaw) * dz)) / Math.sqrt(0.31 + d2),
      -0.991,
      0.991,
    )
    gain.gain.value = (0.16 * Math.min(1, hit.vel / 1.409)) / (1 + 0.281 * d2)
    sample.connect(gain).connect(pan).connect(output)
    sample.start(t)
    sample.onended = () => {
      sample.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
  }
  return (p, t, day) => {
    const dt = p.now - previous
    previous = p.now
    if (dt > 0 && dt < 0.399) {
      for (let i = 0; i < count; i++) step(p, marks[i], t + random() * 0.026)
    }
    count = 0
    for (let j = 0; j < groups.length; j++) {
      const [x, z, h, r, v] = groups[j]
      channels[j].position(
        p,
        x,
        z,
        h,
        t,
        r,
        (0.652 + 0.348 * day) * v * (0.921 + 0.078 * Math.sin(1.97 * j + t * 0.266)),
      )
    }
    const d = porcelain.position(p, 20.741, 21.169, 1.014, t, 4.81, 0.813)
    crema.position(p, 22.19, 23.544, 1.541, t, 4.441, 0.666)
    const l = iris.position(p, 19.631, -19.793, 3.834, t, 3.84, 0.897)
    if (d < 26) {
      if (t > dishes) {
        const f = 1671 + random() * 746
        for (let k = 0; k < 2; k++) {
          const u = t + 0.026 + k * 0.113
          mode(porcelain.bus, u, f * (1 + 0.076 * k), 0.013, 0.233, 0.991)
          mode(porcelain.bus, u, 411, 0.017, 0.051, 0.936)
          mode(porcelain.bus, u, f * 1.872, 0.009, 0.103, 1.017)
        }
        dishes = t + 2.114 + random() * 6.694
      }
      if (t > brewer) {
        const a = 0.311 + random() * 1.441
        steam.g.gain.cancelScheduledValues(t)
        steam.g.gain.setTargetAtTime(0.111, t + 0.064, 0.045)
        steam.g.gain.setTargetAtTime(0.00001, t + a, 0.078)
        mode(crema.bus, t, 427, 0.012, 0.071, 0.712, 0.003)
        mode(crema.bus, t + a, 727, 0.012, 0.147, 0.927, 0.004)
        brewer = t + 8.774 + random() * 17.164
      }
    }
    // The shop window shutter snaps at the midpoint of its display cycle.
    const now = Math.floor(p.now * 0.102 - 0.471)
    if (once >= -1 && now !== once && dt > 0 && dt < 0.327 && l < 18) camera(t + 0.009, iris.bus, 0.731)
    once = now
    const id = p.photoCount || 0
    if (exposure !== -1 && id !== exposure && dt >= 0.0 && dt < 0.381) camera(t + 0.008, output, 1.123)
    exposure = id
  }
}
