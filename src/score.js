// The music stays compressed until requested. The guided film adds
// a separate soundscape, locked to the same sample and camera clock.
// During a walk we keep just the music and restore all live sources.
export const firstTour = new URLSearchParams(location.search).get('tour') === 'first'
const seconds = firstTour ? 175 : 125
const music = { data: () => (firstTour ? classicScoreData : scoreData) }
const field = { data: () => ambienceData }
let context, destination, world, voice
let record = false
let sound = false
let freeTime = 0
export const score = {
  mode: 'tour',
  level: 0.57,
  playing: false,
  soundscape: false,
  mixed: false,
  failed: false,
  time: 0,
  tour: false,
  held: false,
  duration: seconds,
}
function position() {
  return voice ? context.currentTime - voice.origin : score.tour ? score.time : freeTime
}
function stop(fade = 0.042) {
  if (!voice) return
  const now = context.currentTime
  if (!voice.tour) freeTime = position() % seconds
  for (const { source, gain } of voice.lines) {
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(0, now, fade * 0.26)
    source.stop(now + fade)
  }
  voice = null
  score.playing = score.soundscape = false
}
function levelNow(quick = false) {
  if (!voice) return
  const target = score.level * (voice.tour ? 0.92 : record ? 0.014 : 0.66)
  for (const { track, gain } of voice.lines)
    gain.setTargetAtTime(track === field ? 0.524 : target, context.currentTime, quick ? 0.029 : 0.138)
}
function decode(track) {
  if (track.buffer || track.failed || track.pending) return
  // No network request, including when opened straight from Finder.
  track.pending = true
  const binary = atob(track.data())
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
  context
    .decodeAudioData(bytes.buffer)
    .then((data) => {
      if (Math.abs(data.duration - seconds) > 0.126) throw Error('Short recording')
      track.buffer = data
    })
    .catch(() => {
      track.failed = true
      if (track === music) {
        score.failed = true
        document.dispatchEvent(new Event('scoremissing'))
      }
    })
    .then(() => {
      track.pending = false
      cue()
    })
}
function mixFilm(on) {
  if (score.mixed === on || !world) return
  score.mixed = on
  world.gain.setTargetAtTime(on ? 0 : 1, context.currentTime, on ? 0.018 : 0.044)
}
function cue(fresh = false) {
  const film = score.tour && !firstTour
  const melody = score.level > 0 && (score.mode === 'all' || (score.tour && score.mode === 'tour'))
  // A paused frame must stay quiet. Should both decoders be unavailable
  // on this browser, fall back to the live environment while playing.
  mixFilm(film && (score.held || !field.failed || (melody && !music.failed)))
  if (!sound || score.held || document.hidden) {
    stop(0.073)
    return
  }
  const tracks = []
  if (melody && !music.failed) tracks.push(music)
  if (film && !field.failed) tracks.push(field)
  for (const track of tracks) decode(track)
  if (!tracks.length || tracks.some((t) => !t.buffer)) {
    stop()
    return
  }
  if (
    voice &&
    !fresh &&
    voice.tour === score.tour &&
    voice.lines.length === tracks.length &&
    tracks.every((track, i) => voice.lines[i].track === track)
  ) {
    levelNow()
    return
  }
  stop(score.tour ? 0.041 : 0.44)
  const start = Math.max(0, Math.min(seconds - 0.006, score.tour ? score.time : freeTime))
  const lines = tracks.map((track) => {
    const source = context.createBufferSource(),
      level = context.createGain()
    source.buffer = track.buffer
    source.loop = !score.tour
    source.loopEnd = seconds
    source.connect(level).connect(destination)
    level.gain.value = 0
    return { track, source, level, gain: level.gain }
  })
  const now = context.currentTime
  voice = { lines, tour: score.tour, origin: now - start }
  for (const { source, level, track } of lines) {
    source.onended = () => {
      source.disconnect()
      level.disconnect()
      if (voice?.lines !== lines) return
      if (track === music) score.playing = false
      else score.soundscape = false
      if (!score.playing && !score.soundscape) voice = null
    }
    source.start(now, Math.min(start, source.buffer.duration - 0.006))
  }
  score.playing = tracks.includes(music)
  score.soundscape = tracks.includes(field)
  levelNow(score.tour)
}
export function allowScore(ctx, master, on, live) {
  context = ctx
  destination = master
  world = live
  sound = on
  cue()
}
export function listening(on) {
  if (record === on) return
  record = on
  if (voice) levelNow()
}
export function setMusic(mode, amount) {
  score.mode = mode
  score.level = amount
  cue()
}
export function cueTour(time = null, held = false) {
  if (time == null) {
    if (score.tour && score.mode === 'all') freeTime = score.time % seconds
    score.tour = false
  } else {
    score.tour = true
    score.time = time
  }
  score.held = held
  cue(true)
}
// While watching an optional local MP4 the hardware decoder sets the
// tempo. Only restart a stem on a real pause, seek or sustained drift.
export function onScreen(time, held) {
  if (held !== score.held || (voice?.tour && !held && Math.abs(position() - time) > 0.14))
    cueTour(time, held)
  else score.time = time
}
export function scoreClock(time, elapsed) {
  if (score.tour && !score.held) {
    const clock = position()
    // Wall-clock accuracy during the guided tour. If a tab is interrupted,
    // resume from the last visible frame instead of skipping whole scenes.
    if (voice?.tour && context.state === 'running' && clock > time - 0.18 && clock < time + 4) {
      time = Math.max(time, clock)
    } else {
      time += elapsed
      if (voice && Math.abs(clock - time) > 0.36) {
        score.time = time
        cue(true)
      }
    }
  }
  score.time = time
  return time
}
document.addEventListener('visibilitychange', () => cue())
