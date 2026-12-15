import { cordage } from './cords.js'
import { citizen } from './figure.js'
import { racket, tennisBall, courtPose } from './swing.js'
import { articulated, jointObject } from './residents.js'
import { courtX, courtZ, fairfield, nearestCourt, idleMatch, progressMatch, surface } from './tennis.js'

const kits = [
  { sport: true, jacket: 0x1c6576, pants: 0xeee7d6, cap: 0xf2ead4 },
  { sport: true, jacket: 0xda6130, pants: 0x263342, cap: 0x243640 },
]
const rivals = [
  { sport: true, jacket: 0xf1e8d1, pants: 0x394476, cap: 0x4a2e21 },
  { sport: true, jacket: 0x769639, pants: 0x362e3f, cap: 0xeee0b5 },
]
export function courtside() {
  const one = pair(kits, 0)
  let two
  return (p, clock, fast) => {
    const lot = nearestCourt(p, fast ? 57 : 98)
    const pairUp = lot?.civic
    if (pairUp && !two) two = pair(rivals, 1)
    one(pairUp ? fairfield[0] : lot, p, clock)
    two?.(pairUp ? fairfield[1] : null, p, clock)
  }
}
function pair(kits, which) {
  const drape = cordage()
  // The first drive past a club should only attach the pre-rigged players.
  const members = kits.map((kit, k) => citizen(which ? (k ? 15 : 8) : k ? 4 : 12, 2, false, kit))
  let players, ball, demo
  return (lot, p, clock) => {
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
    const match = p.match?.lot === lot ? p.match : null
    if (!match) {
      if (demo?.lot !== lot || clock < demo.last || clock - demo.last > 0.693) demo = idleMatch(lot, clock)
      while (demo.last < clock) {
        const dt = Math.min(1 / 60, clock - demo.last)
        progressMatch(demo, dt)
        demo.last += dt
      }
    } else demo = null
    const a = match || demo
    if (lot.civic) lot.advance(a, clock)
    for (let k = 0; k < 2; k++) {
      const { person, bat } = players[k],
        q = a.players[k]
      person.visible = bat.visible = true
      person.position.set(courtX(lot, q.x, q.z), surface(lot, q.x, q.z), courtZ(lot, q.x, q.z))
      bat.position.copy(person.position)
      person.rotation.y = bat.rotation.y = ((lot.civic ? 1 : 0) - q.side) * Math.PI * 0.5
      courtPose(person.userData.joints, bat.userData.joints[0], q, clock)
    }
    const v = a.ball
    ball.position.set(courtX(lot, v.x, v.z), v.y, courtZ(lot, v.x, v.z))
    ball.visible = true
    ball.rotation.set(clock * 9.18, clock * 17.41, -0.456)
  }
}
