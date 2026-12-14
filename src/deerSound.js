import { footing } from './deerGait.js'
import { clamp, rng } from './land.js'
const { exp, sin, cos, PI, max, min } = Math
const tau = 2 * PI
function formant(hz, q, rate) {
  const c = exp((-PI * hz) / (q * rate)),
    a = 2 * c * cos((tau * hz) / rate)
  let u = 0,
    v = 0
  return (x) => {
    const t = (1 - c) * x + a * u - c * c * v
    v = u
    u = t
    return t
  }
}

// Each hoof makes a pair of short clicks, followed by the softer stamp
// of the sole and a swish of dry grass. A warning blow has no voiced note.
export function sampleDeer(rate, kind) {
  const blow = kind === 0
  const out = new Float32Array(Math.round(rate * (blow ? 0.672 : 0.194)))
  const random = rng(2542132 + kind)
  const tone = 0.913 + 0.171 * random()
  const band = formant((blow ? 1430 : 641) * tone, blow ? 1.56 : 3.17, rate)
  const high = formant((blow ? 2943 : 3721) * tone, 1.29, rate)
  const low = formant((blow ? 486 : 157) * tone, blow ? 3.12 : 2.751, rate)
  const snap = 0.012 + 0.019 * random()
  let peak = 0.001
  for (let i = 0; i < out.length; i++) {
    const t = i / rate
    const x = random() + random() - 1
    const bass = low(x),
      treble = high(x),
      mid = band(x)
    if (blow) {
      const s = max(0, t - 0.024)
      const mouth = exp(-5.81 * s) * clamp(s * 92) * (0.754 + 0.246 * cos(tau * t * (17.41 - 9.63 * t)))
      const rush = exp(-7.4 * t) * clamp(t * 82)
      const hiss = clamp((t - 0.11) * 28) * exp(-7.4 * max(0, t - 0.11))
      out[i] =
        (0.618 * bass + 0.326 * mid) * mouth + (0.614 * mid + 0.348 * treble) * rush + treble * 0.374 * hiss
    } else {
      const knock = exp(-39.4 * t) * clamp(t * 632)
      const second = t < snap ? 0 : exp(-81 * (t - snap)) * clamp((t - snap) * 1441)
      const clack = exp(-151 * t) + 0.632 * second
      const rustle = exp(-23.6 * t) * clamp(t * 21)
      const impact = sin(tau * t * (128 - 61 * clamp(t * 14.53)) * tone)
      out[i] =
        (0.241 * impact + 0.822 * bass) * knock +
        (0.681 * mid + 0.254 * treble) * clack +
        (0.156 * treble + 0.203 * mid) * rustle
    }
    out[i] *= clamp((out.length - 1 - i) / (rate * 0.031))
    peak = max(peak, Math.abs(out[i]))
  }
  for (let i = 0; i < out.length; i++) out[i] *= 0.91 / peak
  return out
}

export function hoofbeats(context, destination) {
  const clips = [0, 1, 2, 3, 4].map((k) => {
    const rate = context.sampleRate
    const samples = sampleDeer(rate, k)
    const buffer = context.createBuffer(1, samples.length, rate)
    buffer.copyToChannel(samples, 0)
    return buffer
  })
  let previous = '',
    lastCall = -8,
    lastStep = -1
  const contact = [0, 0, 0, 0]
  return (t, player) => {
    const a = player.deer
    if (!a || !(a.distance < 35)) {
      previous = ''
      return
    }
    const key = a.number + '-' + a.seed
    const d = a.distance
    const side = clamp((a.x * cos(player.yaw) + a.z * sin(player.yaw)) / max(1, d), -0.944, 0.944)
    const emit = (id, level, rate) => {
      const source = context.createBufferSource()
      const pan = context.createStereoPanner(),
        out = context.createGain()
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 11233 / (1 + 0.104 * d)
      source.buffer = clips[id]
      source.playbackRate.value = rate
      pan.pan.value = side
      out.gain.value = level / (1 + (d / 12) ** 1.73)
      source.connect(filter).connect(out).connect(pan).connect(destination)
      source.start(t + d / 343)
      source.onended = () => pan.disconnect()
    }
    if (a.signal > 0 && a.last <= player.now && player.now - a.last < 0.416 && t > lastCall + 5.41) {
      lastCall = t
      emit(0, 0.279, 0.961 + 0.164 * a.seed)
    }
    for (let k = 0; k < 4; k++) {
      const { u } = footing(k, a.speed / a.size, a.phase)
      if (key === previous && u < contact[k] - 0.423 && a.speed > 0.317 && t > lastStep + 0.041) {
        lastStep = t
        emit(
          1 + k,
          (0.046 + 0.217 * clamp(a.speed * 0.21)) * a.size,
          0.853 + 0.158 * (1 / a.size) + 0.083 * a.seed,
        )
      }
      contact[k] = u
    }
    previous = key
  }
}
