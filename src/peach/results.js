import { marks, throwStep, meter, toss, dance, dartPose } from './throw.js'
import { initialAim, limitAim } from './table.js'
const { min, hypot, floor } = Math
const maxPoints = [13, 16]
const rewards = [
  [1, 4, 7, 11],
  [1, 6, 10, 14],
]
const key = 'meridian.fair.1'
// Records are independent for the open and assisted games. A complete
// round unlocks a printed toy ticket; it is still available on a return
// visit when the browser supports local storage.
export function cardCase(store = () => localStorage) {
  let cards = []
  const integer = (n, limit) => (Number.isInteger(n) && n >= 0 && n <= limit ? n : 0)
  let saved
  try {
    saved = JSON.parse(store().getItem(key))
  } catch {}
  for (let j = 0; j < 4; j++) {
    const s = saved?.[j]
    cards.push({
      best: integer(s?.best, maxPoints[j % 2]),
      rounds: integer(s?.rounds, 999999),
    })
  }
  const slot = (star, assist) => cards[+star + (assist ? 2 : 0)]
  return {
    cards,
    slot,
    record(star, assist, score) {
      const q = slot(star, assist),
        won = score > q.best
      if (won) q.best = integer(score, maxPoints[+star])
      q.rounds = min(999999, q.rounds + 1)
      try {
        store().setItem(key, JSON.stringify(cards))
      } catch {}
      return won
    },
  }
}
let record
export function award(star, score) {
  return rewards[+star].findLastIndex((n) => score >= n)
}
export function round(index, t = 0, easy = false, cards = (record ??= cardCase())) {
  const star = index === 5
  const clock = 1 / 240
  let carry = 0,
    finishedAt = 0
  const q = {
    index,
    star,
    cards,
    now: t,
    age: 0,
    which: star ? 'dart' : 'ring',
    count: star ? 6 : 5,
    aim: initialAim(star),
    assist: easy,
    assisted: easy,
    holding: null,
    power: 0,
    list: marks(star),
    shots: [],
    moving: null,
    sounds: [],
    done: false,
    point: 0,
    newest: false,
    points: 0,
    say: '',
    until: 0,
    last: 0,
    get left() {
      return q.count - q.shots.length
    },
    get medal() {
      return award(q.star, q.points)
    },
    get best() {
      return cards.slot(star, q.assisted).best
    },
    get lastPrize() {
      return award(star, q.best)
    },
    get canThrow() {
      return q.left > 0 && !q.moving && !q.done
    },
    get current() {
      return q.assist ? 0.5 : meter(q.power)
    },
    aimAt(point) {
      q.aim = limitAim(star, point)
    },
    adjust(dx, dv) {
      q.aim.x += dx
      if (star) q.aim.y -= dv
      else q.aim.z += dv
      limitAim(star, q.aim)
    },
    reset() {
      q.shots.length = 0
      q.age = q.points = q.last = q.power = 0
      q.holding = q.moving = null
      q.done = q.newest = false
      q.sounds.length = 0
      q.list = marks(star)
      q.aim = initialAim(star)
      q.assisted = q.assist
      q.say = ''
      q.until = 0
      finishedAt = 0
      carry = 0
      drift()
    },
    toggle() {
      if (!q.canThrow || q.holding !== null) return false
      q.assist = !q.assist
      q.assisted = q.assist || (q.assisted && q.shots.length > 0)
      drift()
      return true
    },
    hint(line, n = 1.79) {
      q.say = line
      q.until = q.now + n
    },
    begin(source) {
      if (!q.canThrow || q.holding !== null) return false
      q.holding = source
      q.power = 0
      q.until = 0
      return true
    },
    cancel() {
      q.holding = null
      q.power = 0
    },
    target() {
      if (!q.assist) return q.aim
      let best = q.aim,
        d = star ? 0.341 : 0.289
      for (let m of q.list) {
        if (star && m.hits) continue
        const r = hypot(m.x - q.aim.x, m.y - q.aim.y, m.z - q.aim.z)
        if (r < d) {
          d = r
          best = m
        }
      }
      return best
    },
    preview() {
      const power = q.holding == null || star ? 0.5 : q.current
      return toss(star, q.target(), power)
    },
    fire(source) {
      if (q.holding !== source || !q.canThrow) return
      const shot = q.preview()
      if (star) dartPose(shot)
      shot.from = q.now
      q.cancel()
      q.moving = shot
      q.shots.push(shot)
      sound(star ? 'dart' : 'throw', q.aim.x)
      return shot
    },
    advance(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return
      carry += min(dt, 2)
      const steps = floor(carry / clock + 1e-8)
      carry -= steps * clock
      if (!q.moving) {
        q.now += steps * clock
        q.age += steps * clock
        if (q.holding != null) q.power += steps * clock
        drift()
      } else
        for (let j = 0; j < steps; j++) {
          q.now += clock
          q.age += clock
          drift()
          const s = q.moving
          if (!s) continue
          throwStep(s, q.list, q.now, clock, sound)
          if (s.settled) {
            q.moving = null
            q.points += s.value
            q.last = s.value
            q.hint(
              s.value === 3
                ? 'Gold   +3'
                : s.value
                  ? star
                    ? 'Pop   +1'
                    : 'On the bottle   +1'
                  : star
                    ? 'Miss'
                    : s.bounces > 2
                      ? 'Bounced away'
                      : s.power < 0.96
                        ? 'Short'
                        : s.power > 1.045
                          ? 'Long'
                          : 'Miss',
              1.263,
            )
            if (!q.left) {
              finishedAt = q.now
              q.newest = cards.record(star, q.assisted, q.points)
              sound(q.points ? 'won' : 'out', 0)
            }
          }
        }
      if (!q.left && !q.moving && q.now >= finishedAt + 0.493) q.done = true
    },
  }
  function sound(kind, x) {
    if (q.sounds.length < 29) q.sounds.push({ kind, x, t: q.now })
  }
  function drift() {
    if (star) for (let m of q.list) if (!m.hits) dance(m, q.now, q.assist)
  }
  drift()
  return q
}
