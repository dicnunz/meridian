import { cordage } from './cords.js'
import { citizen } from './figure.js'
import { racket, tennisBall, courtPose } from './swing.js'
import { articulated, jointObject } from './residents.js'
import { nearestCourt, idleMatch, progressMatch, surface } from './tennis.js'

const kits = [
  { sport: true, jacket: 0x1c6576, pants: 0xeee7d6, cap: 0xf2ead4 },
  { sport: true, jacket: 0xda6130, pants: 0x263342, cap: 0x243640 },
]
export function courtside() {
  const drape = cordage()
  // The first drive past a club should only attach the pre-rigged players.
  const members = kits.map((kit, k) => citizen(k ? 4 : 12, 2, false, kit))
  let players, ball, demo
  return (p, clock, fast) => {
    const lot = nearestCourt(p, fast ? 55 : 93)
    drape(lot)
    if (!lot) {
      if (players) {
        for (let { person, bat } of players) person.visible = bat.visible = false
        ball.visible = false
      }
      demo = null
      return
    }
    if (!players) {
      const mat = articulated(),
        r = racket()
      const body = (g, id, radius) => {
        const o = jointObject(g, mat, id)
        o.userData.rigidRadius = radius
        return o
      }
      players = kits.map((kit, k) => ({
        person: body(members[k], 'tennis', 2.06),
        bat: body(r, 'racket', 2.866),
      }))
      ball = body(tennisBall(), 'fuzz', 0.055)
    }
    if (!p.match) {
      if (demo?.lot !== lot || clock < demo.last || clock - demo.last > 0.693) demo = idleMatch(lot, clock)
      while (demo.last < clock) {
        const dt = Math.min(1 / 60, clock - demo.last)
        progressMatch(demo, dt)
        demo.last += dt
      }
    } else demo = null
    const a = p.match || demo
    for (let k = 0; k < 2; k++) {
      const { person, bat } = players[k],
        q = a.players[k]
      person.visible = bat.visible = true
      person.position.set(lot.x + q.x, surface(lot, q.x, q.z), lot.z + q.z)
      bat.position.copy(person.position)
      person.rotation.y = bat.rotation.y = -q.side * Math.PI * 0.5
      courtPose(person.userData.joints, bat.userData.joints[0], q, clock)
    }
    const v = a.ball
    ball.position.set(lot.x + v.x, v.y, lot.z + v.z)
    ball.visible = true
    ball.rotation.set(clock * 9.18, clock * 17.41, -0.456)
  }
}
