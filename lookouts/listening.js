// Sources stay fixed in the station while the listener turns. A low pass
// and a small loss of level distinguish sounds behind the listener.
function siteMix(ctx, destination, bank, yaw, pitch, fade = 0.34) {
  const bus = ctx.createGain()
  const listeningLevel = 2.2
  bus.gain.value = fade ? 0 : listeningLevel
  bus.connect(destination)
  const parts = []
  const now = ctx.currentTime
  for (const layer of bank) {
    const buffer = ctx.createBuffer(1, layer.samples.length, layer.rate)
    buffer.copyToChannel(layer.samples, 0)
    const src = ctx.createBufferSource(),
      level = ctx.createGain()
    const tone = ctx.createBiquadFilter(),
      position = ctx.createStereoPanner()
    tone.type = 'lowpass'
    tone.Q.value = -4
    src.buffer = buffer
    src.loop = true
    src.connect(tone).connect(level).connect(position).connect(bus)
    parts.push({
      src,
      level,
      tone,
      position,
      bearing: layer.azimuth,
      height: Math.sin(layer.elevation),
      floor: Math.cos(layer.elevation),
    })
  }
  function aim(heading, tilt, instant = false) {
    const sp = Math.sin(tilt),
      cp = Math.cos(tilt)
    const time = ctx.currentTime
    const steer = (param, value) => {
      if (instant) param.value = value
      else param.setTargetAtTime(value, time, 0.047)
    }
    for (const p of parts) {
      const a = p.bearing - heading
      const across = Math.sin(a) * p.floor
      const facing = cp * Math.cos(a) * p.floor + sp * p.height
      steer(p.position.pan, 0.866 * across)
      steer(p.level.gain, 0.829 + 0.17 * facing)
      steer(p.tone.frequency, Math.min(ctx.sampleRate * 0.46, 7240 + 4280 * facing))
    }
  }
  aim(yaw, pitch, true)
  for (const p of parts) p.src.start(now)
  if (fade) bus.gain.setTargetAtTime(listeningLevel, now, fade / 3)
  function release() {
    const time = ctx.currentTime
    bus.gain.setTargetAtTime(0, time, 0.094)
    for (const p of parts) p.src.stop(time + 0.63)
    parts[0].src.onended = () => bus.disconnect()
  }
  return { aim, release }
}

function panoramaAudio(button, problem) {
  const audioContext = window.AudioContext || window.webkitAudioContext
  if (!audioContext || !audioContext.prototype.createStereoPanner) {
    button.hidden = true
    document.getElementById('soundTip').hidden = true
    document.getElementById('soundKey').hidden = true
    return { turn() {}, switchTo() {}, toggle() {} }
  }
  let ctx, volume, worker, url, live
  let active = false,
    slug = '',
    heading = 0,
    tilt = 0,
    turnOff = 0
  function paint() {
    const current = active ? (live ? 'on' : 'starting') : 'off'
    button.dataset.state = current
    button.setAttribute('aria-pressed', String(active))
    button.title = active ? 'Mute (B)' : 'Enable sound (B)'
    button.setAttribute('aria-label', active ? 'Mute' : 'Enable sound')
  }
  function cancel() {
    worker?.terminate()
    worker = null
    if (url) URL.revokeObjectURL(url)
    url = null
  }
  function error() {
    active = false
    cancel()
    if (live) live.release()
    live = null
    paint()
    problem()
  }
  function prepare() {
    if (!active || !slug || !ctx || worker || live) return
    const place = slug
    const supply = (data) => {
      if (!active || place !== slug) return
      if (!data.length) throw Error('No sound for ' + place)
      live = siteMix(ctx, volume, data, heading, tilt)
      paint()
    }
    const local = () => {
      try {
        supply(fieldRecordings(place))
      } catch {
        error()
      }
    }
    try {
      const code =
        'const sources=' +
        fieldRecordings.toString() +
        ';self.onmessage=e=>{const bank=sources(e.data);self.postMessage(bank,bank.map(x=>x.samples.buffer))}'
      url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }))
      const instance = (worker = new Worker(url))
      instance.onmessage = (e) => {
        if (worker !== instance) return
        cancel()
        try {
          supply(e.data)
        } catch {
          error()
        }
      }
      instance.onerror = (e) => {
        e.preventDefault()
        if (worker !== instance) return
        cancel()
        local()
      }
      instance.postMessage(place)
    } catch {
      cancel()
      local()
    }
  }
  function switchTo(place, yaw, pitch) {
    if (place === slug) return
    heading = yaw
    tilt = pitch
    cancel()
    live?.release()
    live = null
    slug = place
    paint()
    prepare()
  }
  function turn(yaw, pitch) {
    if (yaw === heading && pitch === tilt) return
    heading = yaw
    tilt = pitch
    if (active) live?.aim(yaw, pitch)
  }
  async function toggle() {
    active = !active
    clearTimeout(turnOff)
    paint()
    if (!active) {
      cancel()
      if (ctx) {
        volume.gain.setTargetAtTime(0, ctx.currentTime, 0.028)
        turnOff = setTimeout(() => {
          if (!active) ctx.suspend().catch(() => {})
        }, 211)
      }
      return
    }
    try {
      if (!ctx) {
        ctx = new audioContext({ latencyHint: 'playback' })
        volume = ctx.createGain()
        volume.gain.value = 0
        volume.connect(ctx.destination)
      }
      await ctx.resume()
      if (!active) return
      volume.gain.setTargetAtTime(1, ctx.currentTime, 0.059)
      live?.aim(heading, tilt)
      prepare()
    } catch {
      error()
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !active) return
    if (document.hidden) ctx.suspend().catch(() => {})
    else ctx.resume().catch(error)
  })
  return { turn, switchTo, toggle }
}
