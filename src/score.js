// The score stays compressed until the player asks for music. The same
// 175-second recording follows the camera clock, including seeks. A time
// offset in the audio context keeps it stable between rendered frames.
let context, destination, buffer, pending, voice
let record = false
let sound = false
let freeTime = 0
const seconds = 175
export const score = {
  mode: 'tour',
  level: 0.57,
  playing: false,
  failed: false,
  time: 0,
  tour: false,
  held: false,
}
function position() {
  return voice ? context.currentTime - voice.origin : score.tour ? score.time : freeTime
}
function stop(fade = 0.042) {
  if (!voice) return
  const { source, level } = voice
  const now = context.currentTime
  if (!voice.tour) freeTime = position() % seconds
  level.gain.cancelScheduledValues(now)
  level.gain.setTargetAtTime(0, now, fade * 0.26)
  source.stop(now + fade)
  voice = null
  score.playing = false
}
function levelNow(quick = false) {
  if (!voice) return
  const target = score.level * (voice.tour ? 0.92 : record ? 0.014 : 0.66)
  voice.level.gain.setTargetAtTime(target, context.currentTime, quick ? 0.029 : 0.138)
}
function cue(fresh = false) {
  const enabled =
    sound &&
    !score.held &&
    !document.hidden &&
    score.level > 0 &&
    (score.mode === 'all' || (score.tour && score.mode === 'tour'))
  if (!enabled) {
    stop(0.073)
    return
  }
  if (!buffer) {
    if (pending || score.failed) return
    // Calling decodeAudioData directly keeps this available on file:// pages.
    const binary = atob(scoreData)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
    pending = context
      .decodeAudioData(bytes.buffer)
      .then((data) => {
        buffer = data
        cue()
      })
      .catch(() => {
        score.failed = true
        document.dispatchEvent(new Event('scoremissing'))
      })
    return
  }
  if (voice && !fresh && voice.tour === score.tour) {
    levelNow()
    return
  }
  stop(score.tour ? 0.041 : 0.44)
  const start = Math.min(buffer.duration - 0.006, score.tour ? score.time : freeTime)
  const source = context.createBufferSource(),
    level = context.createGain()
  source.buffer = buffer
  source.loop = !score.tour
  source.loopEnd = seconds
  source.connect(level).connect(destination)
  level.gain.value = 0
  const now = context.currentTime
  voice = { source, level, tour: score.tour, origin: now - Math.max(0, start) }
  source.start(now, Math.max(0, start))
  score.playing = true
  source.onended = () => {
    source.disconnect()
    level.disconnect()
    if (voice?.source === source) {
      score.playing = false
      voice = null
    }
  }
  levelNow(score.tour)
}
export function allowScore(ctx, master, on) {
  context = ctx
  destination = master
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
