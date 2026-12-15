// Short pairs of tuned steel tones, with the timing beam sounding at
// its own position in the stereo field. Similar timbre at every gate.
export function pitBells(ctx, out, oscillator) {
  const pan = ctx.createStereoPanner()
  pan.connect(out)
  let previous = null,
    last = null,
    status = null
  function note(hz, t, rise, volume, duration) {
    for (let k = 0; k < 3; k++) {
      const ratio = [1, 2.018, 4.357][k]
      const { o, g } = oscillator(hz * ratio, 0, k ? 'sine' : 'triangle', pan)
      o.frequency.setValueAtTime(hz * ratio, t)
      o.frequency.exponentialRampToValueAtTime((hz + rise) * ratio, t + 0.064)
      g.gain.setValueAtTime(0.00001, t)
      g.gain.exponentialRampToValueAtTime(volume * [1, 0.23, 0.043][k], t + 0.007)
      const end = t + duration * [1, 0.657, 0.473][k]
      g.gain.exponentialRampToValueAtTime(0.00001, end)
      o.stop(end + 0.02)
    }
  }
  return (p, t) => {
    const trial = p.trial
    if (p.resultBell) {
      const medal = p.resultBell
      p.resultBell = null
      pan.pan.setTargetAtTime(0, t, 0.035)
      if (medal === 'out') {
        note(352, t, -39, 0.049, 0.217)
        note(236, t + 0.184, -15, 0.059, 0.456)
      } else {
        const tune = medal === 'gold' ? [523, 659, 784, 1047, 1319] : [523, 659, 784, 1047]
        tune.forEach((v, i) => note(v, t + 0.114 * i, 2, 0.053, 0.433))
        note(392, t + 0.217, 0, 0.034, 0.88)
      }
    }
    if (!trial) {
      previous = null
      last = null
      status = null
      return
    }
    if (previous !== trial) {
      previous = trial
      last = status = null
      pan.pan.setTargetAtTime(0, t, 0.033)
    }
    if (trial.status !== status) {
      if (trial.status === 'ready') {
        note(523, t, 0, 0.041, 0.269)
        note(784, t + 0.137, 2, 0.032, 0.326)
      } else if (trial.status === 'running' && trial.elapsed < 0.43) note(784, t, 18, 0.04, 0.269)
      status = trial.status
    }
    const split = trial.last
    if (!split || split === last || trial.elapsed - trial.change > 0.43) return
    last = split
    const lane = trial.course.gates[trial.next - 1].lane
    pan.pan.setTargetAtTime(lane < 3 ? 0.418 * (lane - 1) : 0, t, 0.009)
    if (split.hit) {
      const hz = [554.365, 659.255, 830.61, 987.77][(trial.next - 1) % 4]
      note(hz, t, 1, 0.051, 0.255)
      note(hz * 1.5, t + 0.058, 1, 0.025, 0.29)
    } else {
      note(337, t, -24, 0.056, 0.211)
      note(261, t + 0.143, -7, 0.041, 0.275)
    }
  }
}
