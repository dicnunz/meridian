// Detent, leather, then two metal catches and the low resonance of
// the shut panel. Follow game time so pausing cannot shut a door.
export function stepSound(p, t, ctx, master, noise, oscillator) {
  const d = p.carStep
  if (!d) return
  const part = d.sound || 0
  const now = d.elapsed
  const phase = now > 0.934 ? 4 : now > 0.566 ? 3 : now > 0.233 ? 2 : 1
  if (phase === part) return
  d.sound = phase
  const pan = ctx.createStereoPanner()
  pan.pan.value = d.hand * (d.u > 0.5 ? 0.661 : 0.174)
  pan.connect(master)
  const base = [127, 93, 118, 143, 102, 132, 107, 138][d.id]
  let voices = 0
  const strike = (shade, hz, power, length, at = 0, type = 'sine', fall = 0.67) => {
    const signal = shade ? noise(hz, shade, 'bandpass', pan) : oscillator(hz, 0, type, pan)
    const a = t + at,
      b = a + length
    const source = signal.n || signal.o
    const freq = shade ? signal.b.frequency : source.frequency
    freq.setValueAtTime(hz, a)
    freq.exponentialRampToValueAtTime(hz * fall, b)
    const g = signal.g.gain
    g.setValueAtTime(0.00001, a)
    g.exponentialRampToValueAtTime(power, a + Math.min(length * 0.245, 0.005))
    g.exponentialRampToValueAtTime(0.00001, b)
    voices++
    source.stop(b + 0.012)
    source.onended = () => {
      source.disconnect()
      signal.b?.disconnect()
      signal.g.disconnect()
      if (!--voices) pan.disconnect()
    }
  }
  if (phase === 1) {
    strike(1.07, 3246, 0.21, 0.052)
    strike(0, 811, 0.034, 0.063, 0.004, 'triangle')
    strike(0.84, 592, 0.335, 0.089, 0.032)
    strike(0, base * 1.9, 0.053, 0.098, 0.035)
  } else if (phase === 2) {
    strike(3.08, 356, 0.113, 0.246, 0.007, 'sine', 1.41)
    strike(0.936, 1363, 0.132, 0.109, 0.061)
    strike(0, base * 1.66, 0.018, 0.111, 0.07)
  } else if (phase === 3) {
    strike(0.41, 1402, 0.115, 0.356)
    strike(1.8, 348, 0.17, 0.41, 0.01, 'sine', 0.727)
    strike(0, base, 0.026, 0.247, 0.051)
  } else {
    strike(0.776, 440, 0.63, 0.192)
    strike(0, base * 1.027, 0.179, 0.224, 0.004)
    strike(0, base * 0.529, 0.081, 0.313, 0.013)
    strike(1.54, 2185, 0.327, 0.062, 0.018)
    strike(0, 655, 0.044, 0.06, 0.021, 'triangle')
    strike(0.79, 978, 0.194, 0.071, 0.046)
  }
}
