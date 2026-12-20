import { playthings } from './toys.js'
import { presentHand } from './handler.js'
import * as T from 'three'
import { U, shader } from '../render.js'
import { jointObject } from '../residents.js'
import { model } from './packing.js'
import { pose } from './stride.js'
import { bones } from './points.js'
import { vertex, fragment } from './fibre.js'
import { leads } from './lines.js'
import { pressure } from './pads.js'
import { showNeighbours } from './neighbours.js'
import { paddocks, waiting } from './yards.js'

const { hypot, abs } = Math
import { keepLawns } from './sward.js'

export function workingDogs() {
  const lawns = keepLawns({ still: new URLSearchParams(globalThis.location?.search ?? '').has('still') })
  const mat = shader(vertex, fragment, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
  const lines = leads(),
    shadow = pressure()
  const pool = []
  let props
  const eye = U.eye.value
  let n = 0,
    fast = false,
    clock = 0,
    nearby = null,
    limit = 0
  function draw(d) {
    const distance = hypot(eye.x - d.x, eye.z - d.z, d.y + 0.49 - eye.y)
    if (distance > (fast ? 53 : 74)) return
    if (distance < limit) {
      nearby = d
      limit = distance
    }
    const lod = distance < (fast ? 3.12 : 5.928) ? 2 : distance < (fast ? 9.716 : 18.112) ? 1 : 0
    const g = model(d.shape, lod)
    let ob = pool[n]
    if (!ob) {
      ob = pool[n] = jointObject(g, mat, 'hound')
      ob.userData.rigidRadius = 1.385
      ob.userData.joints = Array.from({ length: bones }, () => new T.Matrix4())
    }
    ob.visible = true
    ob.geometry = g
    ob.position.set(d.x, d.y, d.z)
    ob.rotation.y = d.yaw
    ob.scale.setScalar(d.size)
    ob.userData.variation.set(d.seed, d.shape, d.perk || 0, d.blink || 0)
    ob.userData.actor = d.actor
    ob.userData.name = d.name
    pose(ob.userData.joints, d, clock, d.terrain)
    if (d.grip && distance < (fast ? 23 : 43)) lines.draw(d, ob, clock)
    shadow.draw(d, ob, distance)
    n++
    return ob
  }
  return (p, t, coarse, stroll) => {
    clock = t
    fast = coarse
    nearby = null
    limit = 14.61
    n = 0
    const game = p.pastime?.fetch
    if (stroll) draw(stroll.d)
    if (props) props.treat.visible = props.ball.visible = false
    if (game) {
      const body = draw(game.d)
      const { ball, treat } = (props ??= playthings())
      if (body) presentHand(game, body, game.arm, ball, treat)
      if (ball.visible && game.free)
        shadow.ball(ball.position, 0.0341, game.s.field(ball.position.x, ball.position.z))
    }
    for (let s of paddocks) {
      if (s === game?.s || s === stroll?.s) continue
      if (abs(eye.x - s.wait.x) > 85 || abs(eye.z - s.wait.z) > 85) continue
      draw(waiting(s.wait, p, t))
    }
    showNeighbours(draw)
    // The live audio reference has a scene pose and should stay out of the save.
    if (!Object.prototype.hasOwnProperty.call(p, 'canine')) {
      Object.defineProperty(p, 'canine', { writable: true, configurable: true, value: null })
    }
    p.canine = nearby
    lawns(paddocks, eye, p, t, coarse, game?.d ?? stroll?.d ?? nearby)
    for (let i = n; i < pool.length; i++) pool[i].visible = false
    lines.finish()
    shadow.finish()
  }
}
