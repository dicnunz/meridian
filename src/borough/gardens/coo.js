// A muted, breathy three-syllable call. The middle note starts with a
// short pitch rise and runs into a trill. Kept separate from wing foley.
import { hash, rng, smooth } from '../../land.js'
const { sin, cos, hypot, PI, floor } = Math
export const sampleRate = 22050
export function doveSong() {
  const data = new Float32Array(floor(sampleRate * 1.184)),
    random = rng(25163)
  for (let [start, life, hz, bend, amp] of [
    [0.0, 0.164, 318, 22, 0.413],
    [0.159, 0.422, 363, -41, 0.843],
    [0.604, 0.279, 307, -23, 0.58],
    [0.936, 0.195, 291, -14, 0.29],
  ]) {
    const base = floor(start * sampleRate)
    let phase = 0,
      breath = 0
    for (let i = 0; i < floor(life * sampleRate); i++) {
      const t = i / sampleRate,
        u = t / life
      const chest = sin(28.72 * t + 2.133 * u)
      const opening = smooth(0, 0.209, u)
      const tremor = sin(107.36 * t + chest * 0.791)
      const tone = hz + bend * smooth(0.261, 0.94, u) - 18 * (1 - opening) + 3.275 * chest + 0.89 * tremor
      phase += (tone * 2 * PI) / sampleRate
      const power = amp * opening * (1 - smooth(0.44, 1, u)) * (0.873 + 0.043 * chest + 0.081 * tremor)
      breath = breath * 0.927 + 0.073 * (random() - 0.5)
      data[base + i] =
        power *
        (0.763 * sin(phase) + 0.124 * sin(2 * phase - 0.55) + 0.047 * sin(3 * phase + 0.69) + 0.16 * breath)
    }
  }
  return data
}
let call, source
export function answer(ctx, bus, ear, yaw, dove, t) {
  if (!call || source !== ctx) {
    const data = doveSong()
    call = ctx.createBuffer(1, data.length, sampleRate)
    call.copyToChannel(data, 0)
    source = ctx
  }
  const bird = ctx.createBufferSource(),
    g = ctx.createGain(),
    direction = ctx.createStereoPanner()
  bird.buffer = call
  bird.playbackRate.value = 0.842 + 0.273 * hash(dove.id, 509)
  const dx = dove.x - ear.x,
    dz = dove.z - ear.z
  const d = hypot(dx, dz, dove.y - ear.y)
  direction.pan.value = (dx * cos(yaw) + dz * sin(yaw)) / (d + 1.2)
  g.gain.value = (0.107 / (1 + 0.149 * d)) * (1 - smooth(11, 21, d))
  bird.connect(g).connect(direction).connect(bus)
  bird.onended = () => {
    bird.disconnect()
    g.disconnect()
    direction.disconnect()
  }
  bird.start(t)
}
