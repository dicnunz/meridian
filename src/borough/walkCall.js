import { bell, inBorough } from '../bell/survey.js'
import { boxTime, interval, canWalk, callStatus } from './semaphore.js'
import { serviceClock } from './timing.js'

const { abs, hypot, floor, max, min, ceil, sin, cos } = Math
const key = (x, z) => floor(x / 12) + 2048 * floor(z / 12)
let posts
// Both ends ask for the same phase. The controller holds turning
// traffic and sends the call to the sounder at the opposite kerb.
export function publicCrossings(plan) {
  posts = new Map()
  for (let { l, pair } of plan.crossings)
    for (let [which, [x, h, z, a]] of pair.entries()) {
      let k = key(x, z)
      if (!posts.has(k)) posts.set(k, [])
      posts.get(k).push({ l, x, h, z, a, other: pair[1 - which] })
    }
}
export function findPost(p) {
  if (!posts || p.mode !== 'walk' || p.cafeSeat || !inBorough(p.x, p.z)) return null
  const x = p.x - bell.x,
    z = p.z - bell.z,
    b = key(x, z)
  let best = 2.14 ** 2,
    pick
  for (let j = b - 2048; j <= b + 2048; j += 2048)
    for (let i = j - 1; i <= j + 1; i++) {
      const list = posts.get(i)
      if (!list) continue
      for (let q of list) {
        const d = (x - q.x) ** 2 + (z - q.z) ** 2 + (p.y - q.h - 1.65) ** 2
        if (d < best) {
          best = d
          pick = q
        }
      }
    }
  return pick || null
}
export function nextWindow(l, t) {
  if (!l.junction.signal || !l.zebra) return null
  // Align to one controller tick and only promise a full walk phase.
  const now = ceil(t * 10 - 0.0000001)
  for (let j = 0; j < 1041; j++) {
    let at = (now + j) / 10
    if (!canWalk(l, at)) continue
    const left = interval(l, at)
    // Estimate the end of WALK only for the audio cadence. The
    // button readout always uses the live controller countdown.
    let low = at + left - boxTime(l),
      high = low + 1
    for (let i = 0; i < 10; i++) {
      const m = (low + high) * 0.5
      if (canWalk(l, m)) low = m
      else high = m
    }
    return { at, until: at + left, stand: high, issued: t }
  }
  return null
}
export function requestPost(post, t) {
  const l = post.l
  let r = l.call
  if (!r || t > r.until || t < r.issued || abs(serviceClock(t) - t - r.service) > 0.001) {
    r = nextWindow(l, t)
    if (!r) return null
    l.call = r
    r.service = serviceClock(t) - t
    r.entry = post
  }
  return r
}
export function crossingAction(p) {
  const post = findPost(p)
  if (!post) return null
  const { l } = post
  let call = l.call
  function text(r, t) {
    if (!r || !callStatus(l, t)) return 'Request crossing'
    if (t < r.at) return 'Walk in ' + ceil(r.at - t) + ' s'
    const left = interval(l, t)
    return (left >= boxTime(l) ? 'Walk · ' : 'Finish crossing · ') + left + ' s'
  }
  return {
    label: text(call, p.now),
    use: () => {
      let r = requestPost(post, p.now)
      if (!r) return 'Watch the crossing signal'
      p.atSignal = r
      if (p.now >= r.at && !canWalk(l, p.now)) return 'Wait for the next walk signal'
      if (p.now + 0.11 < r.at) return l.edge.name + ' · ' + text(r, p.now)
      return 'Walk across ' + l.edge.name
    },
  }
}
// One low confirmation click, then directional alternating pulses
// from the far and near ends. Respect the user's master audio setting.
export function footCall(ctx, out, p) {
  let call = p.atSignal
  if (!call) return
  const now = p.now
  if (
    now < call.issued ||
    now > call.until ||
    p.mode !== 'walk' ||
    p.deck ||
    abs(serviceClock(now) - now - call.service) > 0.001
  ) {
    p.atSignal = null
    return
  }
  let at = now - call.at
  let index = at < 0 ? -1 : floor(at / 0.316)
  if (call.sound === index) return
  call.sound = index
  let { x, h, z, other } = call.entry
  let far = index >= 0 && index % 2 === 0
  if (far) [x, h, z] = other
  let dx = x + bell.x - p.x,
    dz = z + bell.z - p.z
  let distance = hypot(dx, dz, h + 1.31 - p.y)
  if (distance > 31) return
  const time = ctx.currentTime
  const pan = ctx.createStereoPanner()
  pan.pan.value = max(-0.94, min(0.94, (cos(p.yaw) * dx + sin(p.yaw) * dz) / max(1, distance)))
  const tone = ctx.createOscillator(),
    gain = ctx.createGain()
  const slow = now >= call.stand
  tone.type = 'triangle'
  const f = at < 0 ? 401 : far ? (slow ? 774 : 999) : slow ? 684 : 870
  tone.frequency.setValueAtTime(f * 1.16, time)
  tone.frequency.exponentialRampToValueAtTime(f, time + 0.033)
  gain.gain.setValueAtTime(0.00001, time)
  gain.gain.linearRampToValueAtTime(0.053 / (1 + distance * 0.13), time + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.00001, time + (slow ? 0.064 : 0.154))
  tone.connect(gain).connect(pan).connect(out)
  tone.start(time)
  tone.stop(time + 0.168)
  tone.onended = () => {
    tone.disconnect()
    gain.disconnect()
    pan.disconnect()
  }
}
