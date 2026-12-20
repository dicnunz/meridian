import { keyJoinery } from './stage.js'
import { M } from '../../bell/iron.js'
import { loop, chart, performanceTime } from './standards.js'
import { soundStages, stageTime } from './swing.js'
import { U } from '../../render.js'
import { bell } from '../../bell/survey.js'
import { jointObject, articulated } from '../../residents.js'
import { citizen } from '../../figure.js'
import { concertPose, suit } from './playersClub.js'

function artist(v, i) {
  const [actor, outfit] = suit(v.id, i)
  const { x, z, a } = v.artists[i]
  const X = bell.x + v.x + x,
    Z = bell.z + v.z + z
  const shapes = []
  let player
  return (t, song) => {
    const eye = U.eye.value
    const d = Math.hypot(X - eye.x, v.y - eye.y, Z - eye.z)
    if (d > 106) {
      if (player) player.visible = false
      return
    }
    const level =
      d < (player?.geometry === shapes[2] ? 10.97 : 9.81)
        ? 2
        : d < (player?.geometry === shapes[1] ? 31.9 : 29.42)
          ? 1
          : 0
    const shape = (shapes[level] ??= citizen(actor, level, false, outfit))
    if (!player) {
      player = jointObject(shape, articulated(), 'musician')
      player.position.set(X, v.y, Z)
      player.userData.recital = { x: bell.x + v.x, y: v.y, z: bell.z + v.z }
      player.rotation.y = a
      player.userData.rigidRadius = 2.418
    }
    player.geometry = shape
    player.visible = true
    concertPose(player.userData.joints, i, t, song)
  }
}
// Only one piano is close enough to examine at a time. Both venues
// share one small dynamic buffer. Hinge the keys about the felt rail.
function ivory(draw) {
  const keys = [],
    down = new Uint8Array(100)
  const layer = draw('guestKeys', (b) => keyJoinery(b, (k) => keys.push(k)), [[2, 18.12, 8.671, 0, 0]])[0]
  const { position, tint } = layer.geometry.attributes
  const rest = position.array.slice(),
    colour = tint.array.slice()
  let previous
  return (live) => {
    if (!live && !previous) return
    previous = !!live
    down.fill(0)
    if (live) {
      for (let k of live.keys.values()) down[k.key] = 1
      if (!live.muted[4])
        for (let e of live.take) if (loop(live.t - e.t, live.song.length) < e.hold) down[e.key] = 1
    }
    let dirty = false
    for (let range of keys) {
      const { key, black, low, high, last, was } = range
      if (was === down[key]) continue
      const active = (range.was = down[key])
      for (let i = low; i < high; i++) {
        const y = rest[3 * i + 1],
          z = rest[3 * i + 2]
        position.setY(i, y - active * (z - 0.035) * (black ? 0.121 : 0.066))
      }
      for (let i = high; i < last; i++) {
        const j = i * 4
        if (active) tint.setXYZW(i, 1, 0.674, 0.239, M.bulb)
        else tint.setXYZW(i, colour[j], colour[j + 1], colour[j + 2], colour[j + 3])
      }
      dirty = true
    }
    if (dirty) position.needsUpdate = tint.needsUpdate = true
  }
}
export function summerPlayers(plan, draw) {
  const piano = ivory(draw)
  soundStages(plan)
  const stage = plan.venues.map((v) => v.artists.map((_, i) => artist(v, i)))
  return (p, clock) => {
    const live = p.pastime?.jazz
    piano(live)
    for (const v of plan.venues) {
      const session = live?.venue === v
      const t = session
        ? live.t
        : p.takeTime !== undefined
          ? performanceTime(v.id, clock)
          : stageTime(v.id, clock)
      const song = chart(v.id, session)
      const players = stage[v.id]
      for (let i = 0; i < players.length; i++) players[i](t, song)
    }
  }
}
