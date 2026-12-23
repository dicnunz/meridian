import { Vector4 } from 'three'
import { wakes } from './valley/keel/froth.js'
import { armShade } from './valley/keel/soft.js'
import { outboard } from './valley/keel/outboard.js'
import { embarkView, bySlip } from './valley/keel/boarding.js'
import { support } from './swell.js'
import { flotilla } from './valley/keel/display.js'
import { unpackYard } from './valley/keel/polished.js'
import { castVertex, castLight } from './valley/keel/varnish.js'
import { instrumentFaces } from './valley/keel/instruments.js'
import { windscreen } from './valley/keel/sight.js'
import { dockLine } from './valley/keel/warp.js'
import { skipperView } from './helm.js'
import { landingPier } from './floatPier.js'
import { piers, clamp } from './land.js'
import { Batch, solid } from './objects.js'
import { mesh, U, camera, shader, uni } from './render.js'

function jetty(B, d) {
  B.origin(d.x, 0, d.z, -d.yaw)
  landingPier(B)
  for (let k of [-1, 1]) {
    B.box(2.37 * k, 2.83, -5, 0.17, 3.98, 0.17, 0x79553e, 1)
    B.box(2.37 * k, 1.25, -5, 0.203, 0.427, 0.203, 0x384247)
    B.box(2.37 * k, 4.712, -5, 0.207, 0.226, 0.207, 0x384247)
    B.beam([2.369 * k, 3.159, -5.117], [1.357 * k, 4.468, -5.143], 0.096, 0x9b794f, 1)
  }
  B.box(0, 4.52, -5, 5.15, 0.23, 0.52, 0x925428, 1)
  B.box(0, 4.644, -5, 5.18, 0.056, 0.565, 0x445251)
  B.box(0, 3.96, -5, 3.91, 1.11, 0.18, 0x213d47)
  B.quad(
    [-1.9, 3.49, -4.88],
    [1.9, 3.49, -4.88],
    [1.9, 4.44, -4.88],
    [-1.9, 4.44, -4.88],
    0xffffff,
    d === piers[0] ? 32 : 24,
  )
}

export function harbour(offer) {
  const mat = solid()
  const [skiff, pier, wheel, lever, spencer] = unpackYard(marineData)
  const fleet = flotilla(),
    boarding = embarkView()
  const controls = new Vector4()
  uni('marineMotion', controls)
  uni('marineType', instrumentFaces())
  const gloss = shader(castVertex, castLight, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
  const wash = wakes()
  const helm = skipperView(gloss, wheel, lever, spencer, offer)
  const lines = dockLine(mesh, gloss),
    glass = windscreen(gloss, offer)
  const boat = mesh(skiff, gloss, 1)
  boat.userData.kind = 'skiff'
  boat.userData.rigidRadius = 4.741
  boat.layers.enable(1)
  const fixed = piers.map((d) => {
    const m = new Batch()
    jetty(m, d)
    const dock = mesh(m.build(), mat, 0)
    dock.layers.enable(1)
    dock.userData.fastLimit = 315
    const piles = mesh(pier, gloss, 0)
    piles.position.set(d.x, 0, d.z)
    piles.rotation.y = -d.yaw
    piles.userData.rigidRadius = 59.8
    piles.userData.kind = 'harbour'
    piles.layers.enable(1)
    return piles
  })
  const motor = outboard(controls),
    handShadows = armShade(uni, U)
  let last = 0
  return (p, t) => {
    let nearest = Infinity
    for (const ob of fixed) {
      const r = Math.hypot(p.x - ob.position.x, p.z - ob.position.z, p.y)
      ob.visible = r < 1720
      nearest = Math.min(nearest, r)
    }
    const cuts = pier.userData.cuts
    pier.setDrawRange(0, nearest < 67 ? cuts[2] : nearest < 149 ? cuts[1] : cuts[0])
    const afloat = p.mode === 'boat'
    const berth = afloat || p.y > 258 ? null : bySlip(p, t)
    boat.visible = afloat || !!berth
    const heading = afloat ? p.heading : berth?.heading
    if (afloat) {
      boat.position.set(p.x, p.bob, p.z)
      boat.rotation.set(p.boat?.pitch || 0, -heading, p.roll, 'YXZ')
    } else if (berth) {
      const { x, z } = berth,
        q = support(x, z, heading, t, p.storm)
      boat.position.set(x, q.lift, z)
      boat.rotation.set(q.pitch, -heading, q.heel, 'YXZ')
    }
    const dt = clamp(t - last, 0, 0.18)
    last = t
    if (boat.visible) {
      const dist = Math.hypot(boat.position.x - p.x, boat.position.z - p.z, p.y)
      skiff.setDrawRange(0, skiff.userData.cuts[dist < 41 ? 2 : 0])
      motor(p, t, dt)
    }
    lines(boat, p, t, heading)
    const rig = helm(boat, p, t)
    boarding(p, t, U.eye.value, camera)
    if (boat.visible) {
      U.boat.value.set(Math.sin(heading), -Math.cos(heading), afloat ? p.v : 0)
      U.hullTrim.value.set(boat.rotation.x, boat.rotation.z)
      const v = boat.position,
        eye = U.eye.value
      U.skiff.value.set(v.x - eye.x, v.z - eye.z, v.y, 1)
    } else U.skiff.value.w = 0
    handShadows(boat, rig)
    glass(boat, p, t)
    wash(p, offer && berth && nearest < 58 ? offer : null)
    fleet(p, t)
  }
}
