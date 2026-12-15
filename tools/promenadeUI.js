import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { footDistrict } from '../src/borough/footways/walk.js'
import { bell } from '../src/bell/survey.js'
import { hash } from '../src/land.js'
const { sin, cos } = Math
const district = footDistrict()
function actor([x, z], t, filter = () => true) {
  let result,
    distance = 1e9
  district.visit(x, z, 415, t, 1, null, (a) => {
    const d = (a.x - x) ** 2 + (a.z - z) ** 2
    if (filter(a) && a.day < 0.815 && d < distance) {
      distance = d
      result = a
    }
  })
  const { x: u, z: v, a, id, actor } = result
  return { x: u, z: v, a, id, actor, t }
}
function face({ x, z, a, id, actor, t }, d = 2.539, fov = 46, angle = 0.276) {
  const b = a + angle
  return { x: x + sin(b) * d, z: z + cos(b) * d, yaw: -b, pitch: -0.157, fov, id, actor, t }
}
const group = (a) => a.group.actors.length > 1 && !a.which
const single = (a) => a.group.actors.length === 1
const standing = (a) => single(a) && a.shop > 0.667
const umbrella = (a) => single(a) && hash(a.actor, 621, 308) > 0.231
const visitor = actor([-86, -128], 15.539, single)
const views = [
  ['morning', { x: -30.567, z: -82.22, t: 23.74, yaw: -0.158, pitch: 0.031, hour: 10.3 }],
  ['arcade', { x: 42.28, z: 82.64, t: 16.515, yaw: 3.32, pitch: -0.1, hour: 17.09 }],
  ['look', face(visitor, 2.626, 42, 0.327)],
  ['two', face(actor([-141, -173], 62.156, group), 3.82, 47, -0.13)],
  ['family', face(actor([118, 98], 27.39, group), 5.372, 45, -0.157)],
  ['shops', face(actor([-313, -111], 9.375, standing), 3.524, 46, 0.44)],
  ['waiting', face(actor([-698, -255], 31.32, standing), 2.748, 51, 0.41)],
  ['sidewalk', { ...face(actor([-233, 182], 23.31, group), 5.078, 54, -0.106), hour: 8.56 }],
  ['rain', { ...face(actor([-172, 141], 36.118, umbrella), 3.27, 49, 0.109), hour: 14.463, weather: 3 }],
  ['market', { ...face(actor([-342, -269], 32.66, group), 5.21, 57, 0.095), hour: 19.4 }],
  [
    'lantern',
    {
      ...face(
        actor([157, -142], 41.36, (a) => single(a) && a.day < 0.35),
        2.795,
        45,
        0.263,
      ),
      hour: 21.343,
    },
  ],
  ['read', { ...face({ x: -61.14, z: 49.775, a: Math.PI / 2, t: 7.43 }, 2.71, 44, 0.546), pitch: -0.292 }],
  ['press', { ...face({ x: -293.459, z: 81.053, a: 3.281, t: 19.367 }, 2.31, 49, 0.49), pitch: -0.309 }],
  [
    'weekly',
    {
      ...face({ x: -75.86, z: 219.605, a: -Math.PI / 2, t: 23.71 }, 2.884, 43, -0.641),
      pitch: -0.31,
      hour: 17.524,
    },
  ],
  [
    'valise',
    face(
      actor([-582, -174], 41.76, (a) => single(a) && Math.floor(hash(a.actor, 7112) * 18) === 8),
      3.244,
      51,
      0.42,
    ),
  ],
  [
    'lunch',
    face(
      actor([127, 116], 155.172, (a) => single(a) && Math.floor(hash(a.actor, 7112) * 18) === 1),
      2.973,
      47,
      -0.32,
    ),
  ],
  [
    'sundown',
    {
      ...face(
        actor([62, 182], 125.878, (a) => a.day < 0.348),
        2.719,
        48,
        0.521,
      ),
      hour: 22.34,
    },
  ],
  ['crowd', { x: -70.34, z: -87.22, yaw: 2.841, pitch: -0.539, alt: 11.53, t: 15.534 }],
]
await excursion('promenadeUI', async ({ page, shot, key, options }) => {
  const names = options.find((s) => s !== 'fine')?.split(',') || []
  if (names.includes('portraits') || names.some((s) => s.startsWith('face'))) {
    for (let id = 0; id < 24; id++) {
      const subject = actor([-110, -158], 10 + id * 1.313, (a) => a.id === id && single(a) && a.day < 0.67)
      const f = face(subject, 1.816, 16, id % 3 === 2 ? -0.57 : 0.423)
      f.pitch = -0.069
      f.hour = id % 4 === 1 ? 16.55 : 12.27
      views.push(['face' + id, f])
      if (names.includes('portraits')) names.push('face' + id)
    }
  }
  async function draw(name, at = {}, pickup = null) {
    const r = await page.evaluate(
      ({ at, pickup, bell }) => {
        const { scene, landAt, frame, p, settings, renderer, U } = check
        const $ = (id) => document.getElementById(id)
        if (!pickup) {
          landAt(at.x + bell.x, at.z + bell.z, at.yaw, at.pitch)
          Object.assign(settings, {
            weather: at.weather ?? 0,
            scale: '1',
            fov: at.fov || 61,
            hour: at.hour ?? 13.632,
          })
          if (at.alt) {
            p.mode = 'fly'
            p.y += at.alt
          }
          $('hud').hidden = !at.meet
        }
        frame(performance.now(), undefined, pickup ?? at.t)
        let people = 0,
          prop = 0,
          coats = 0,
          chorus = 0
        scene.traverse((o) => {
          if (!o.visible || !(o.layers.mask & 1)) return
          if (o.userData.kind === 'citizen') people++
          if (o.userData.kind === 'umbrella') coats++
          if (o.userData.kind?.startsWith('hall-kit')) prop += o.geometry.instanceCount || 0
          if (o.userData.kind === 'ensemble') chorus = Math.floor(o.geometry.drawRange.count / 3)
        })
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          people,
          prop,
          coats,
          chorus,
          fast: U.fast.value,
          mode: p.mode,
          y: p.y,
          t: p.now,
          px: p.x - bell.x,
          pz: p.z - bell.z,
          hello: $('hello').hidden ? '' : $('greeting').textContent,
          reply: $('reply').hidden ? '' : $('reply').textContent,
          pin: $('bearing').hidden ? '' : $('bearing').textContent,
          err: gl.getError(),
        }
      },
      { at, pickup, bell },
    )
    await shot(name, r)
    assert.equal(r.err, 0)
    return r
  }
  for (let [n, f] of views) if (!names.length || names.includes(n)) await draw(n, f)
  if (names.length && !names.includes('greeter')) return
  const start = face(visitor, 2.626, 46, 0.327)
  const a = await draw('greeter', { ...start, meet: true })
  assert.equal(a.hello, 'Say hello')
  await key('e')
  const b = await draw('reply', {}, start.t + 1.056)
  assert.match(b.hello, /^Pin /)
  await key('e')
  const c = await draw('pin', {}, start.t + 1.598)
  assert(c.pin.includes(b.hello.slice(4)))
  const d = await draw('after', {}, start.t + 10.317)
  assert(!d.reply)
})
