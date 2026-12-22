// The event times follow the game clock. Render actual Web Audio in
// Chromium to catch loops, clipping, out-of-order starts and pan leaks.
import assert from 'node:assert/strict'
import { stepSound } from '../../src/motors/latch.js'

export async function audit(page) {
  // Keep the synthesis isolated from the game's own mix.
  const probe = await page.context().browser().newPage()
  let records
  try {
    await probe.addScriptTag({ content: stepSound.toString() })
    records = await probe.evaluate(async () => {
      async function pass(id, hand, board, sr) {
        const ctx = new OfflineAudioContext(2, Math.round(2.38 * sr), sr)
        const master = ctx.createGain()
        master.gain.value = 0.56
        master.connect(ctx.destination)
        let seed = 192279,
          voices = 0
        const buffer = ctx.createBuffer(2, sr, sr)
        for (let side = 0; side < 2; side++) {
          const channel = buffer.getChannelData(side)
          for (let i = 0; i < sr; i++)
            channel[i] = (seed = (Math.imul(1664525, seed) + 1013904223) | 0) / 2147483648
        }
        function chain(o, d) {
          const g = ctx.createGain()
          g.gain.value = 0
          o.connect(g).connect(d)
          voices++
          return g
        }
        function oscillator(hz, v, type, d) {
          const o = ctx.createOscillator()
          o.type = type
          o.frequency.value = hz
          const g = chain(o, d)
          o.start()
          return { o, g }
        }
        function noise(f, q, type, d) {
          const n = ctx.createBufferSource(),
            b = ctx.createBiquadFilter()
          n.buffer = buffer
          n.loop = true
          b.type = type
          b.frequency.value = f
          b.Q.value = q
          n.connect(b)
          const g = chain(b, d)
          n.start()
          return { n, b, g }
        }
        const d = { hand, id },
          p = { carStep: d }
        for (let i = 0; i <= 120; i++) {
          d.elapsed = i / 120
          d.u = board ? d.elapsed : 1 - d.elapsed
          const t = 0.12 + 1.546 * d.elapsed
          stepSound(p, t, ctx, master, noise, oscillator)
          stepSound(p, t, ctx, master, noise, oscillator)
        }
        const sound = await ctx.startRendering()
        let peak = 0,
          tail = 0
        const sides = [0, 1].map((k) => {
          const channels = [0, 0, 0, 0]
          const a = sound.getChannelData(k)
          for (let j = 0; j < a.length; j++) {
            const m = Math.abs(a[j])
            peak = Math.max(peak, m)
            if (j > sr * 2.04 || j < sr * 0.115) tail = Math.max(tail, m)
            const b = j < sr * 0.44 ? 0 : j < sr * 0.94 ? 1 : j < sr * 1.53 ? 2 : 3
            channels[b] += m * m
          }
          return channels.map((x) => Math.sqrt(x / sr))
        })
        return { id, hand, board, sr, voices, sides, peak, tail }
      }
      const out = []
      for (let i = 0; i < 8; i++) {
        for (let s of [-1, 1])
          for (let boarding of [true, false]) out.push(await pass(i, s, boarding, boarding ? 48000 : 44100))
      }
      return out
    })
  } finally {
    await probe.close()
  }
  for (const r of records) {
    assert.equal(r.voices, 16)
    assert(r.tail === 0)
    assert(r.peak < 0.46 && r.peak > 0.016)
    const [lo, hi] = r.hand < 0 ? r.sides : r.sides.slice().reverse()
    assert(
      lo.every((n, i) => n > hi[i] && hi[i] > 0.0002),
      JSON.stringify(r),
    )
  }
  return {
    summary: {
      cases: records.length,
      voices: records.reduce((n, o) => n + o.voices, 0),
      peak: Math.max(...records.map((r) => r.peak)),
    },
    records,
  }
}
