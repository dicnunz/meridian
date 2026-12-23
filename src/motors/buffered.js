import { Driveline } from './voices.js'

// Some hosts allow dedicated workers yet reject modules in the audio
// thread. Queue the same synthesizer in short Web Audio buffers there.
// No dynamic code execution, permissions change or second network path.
export function bufferedDrive(ctx, dest) {
  return bufferedSource(ctx, dest, new Driveline(ctx.sampleRate))
}

export function bufferedSource(ctx, dest, unit) {
  const sr = ctx.sampleRate
  const len = 128 * Math.ceil((sr * 0.03125) / 128)
  const chunk = len / sr
  const free = []
  let next = -1,
    look = chunk * 2.23,
    started = 0,
    gaps = 0
  function ahead() {
    if (!unit.running) return
    const now = ctx.currentTime
    if (next < now + 0.001) {
      if (next > 0 && now - next < 0.3) {
        gaps++
        look = Math.min(chunk * 5.7, look + chunk * 0.71)
      }
      next = now + 0.008
    } else if (look > chunk * 2.23) look -= 0.000061
    const end = now + look
    while (unit.running && next < end) {
      const track = free.pop() || ctx.createBuffer(2, len, sr)
      const l = track.getChannelData(0),
        r = track.getChannelData(1)
      l.fill(0)
      r.fill(0)
      unit.process(l, r)
      const sound = ctx.createBufferSource()
      sound.buffer = track
      sound.connect(dest)
      sound.onended = () => {
        sound.disconnect()
        sound.onended = null
        if (free.length < 7) free.push(track)
        ahead()
      }
      sound.start(next)
      started++
      next += chunk
      if (!unit.running) next = -1
    }
  }
  const port = {
    postMessage: (u) => {
      unit.update(u)
      ahead()
    },
  }
  return { port, report: () => ({ started, gaps, playing: unit.running, look }) }
}
