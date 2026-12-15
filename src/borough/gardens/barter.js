import { dressFor } from '../footways/wardrobes.js'
import { pitches } from './fair.js'
import { bell, pin } from '../../bell/survey.js'
import { hash, clamp } from '../../land.js'
import { leads } from '../../bell/market/library.js'
import { hear } from '../footways/ears.js'
const { floor, sin, cos, hypot, abs, PI } = Math
const aprons = [1, 11, 5, 21, 9, 7, 8, 6, 22, 3, 17, 2, 14, 13, 19, 20, 4, 23, 18, 12, 16, 15, 10, 0]
const rows = [
  ['cart', 'My father planted those pears before he could read. They go to Nell on the morning tram.'],
  ['bakery', 'Those lemons go into the little cakes at Luna. It’s a mercy the tins have lids.'],
  [
    'orchard',
    'I like to shut up early and take a basket down Pear Walk. The lamps go on before the light goes.',
  ],
  [
    'lucent',
    'I left a camera behind at the station. If they show you one with a green strap, that was mine.',
  ],
  ['paper', 'Our six o’clock rolls go to the printers. Ever seen the first edition come off the press?'],
  ['clock', 'I sold six bunches of pinks before I even opened the shutters. I hope she said yes.'],
  ['spring', 'Hold a white jug next to the water at North Gate. It comes out blue as a duck egg.'],
  ['sonata', 'We bring coffee to the pianist between sets. Leave a request on your way through.'],
  ['bakery', 'My sister always chooses the heel of a loaf. So I wrap one for her with the tea.'],
  [
    'orchard',
    'We grow the ginger on a warm shelf in the east houses. The cart goes back past the orchard.',
  ],
  ['post', 'Sending a pot home? Tell the parcel clerk to use straw under it as well as round the sides.'],
  [
    'spring',
    'I sat by the fountain all yesterday. Just for a second a real bird landed on one of the gold ones.',
  ],
]
const spots = {
  orchard: pin('Pear Walk', 'Morning market', 16.87, -248.63, PI, -0.06),
  spring: pin('Flight', 'North Gate', 17.059, -151.016, PI, 0.07),
  clock: pin('Exchange clock', 'Exchange Square', 17.213, 144.282, 0.01, 0.317),
}
export function prepareTraders(plan) {
  const count = {}
  const sellers = plan.booths.map((s) => {
    const i = count[s.pitch] || 0
    count[s.pitch] = i + 1
    const actor = 11732013 + s.id
    const [name, line] = rows[s.pitch]
    const alias = i === 0 ? pitches[s.pitch][4] : undefined
    const pose = {
      actor,
      seed: actor,
      base: s.h,
      alias,
      counter: { top: 0.884, side: s.side, quiet: 1 },
      borough: true,
      role: [4, 7, 8, 11, 3].includes(s.pitch) ? 'service' : 'vendor',
      indoors: true,
      local: [spots[name] || leads[name], line],
    }
    const fit = aprons[(s.id * 11 + 7) % aprons.length]
    return { s, pose, fit, early: hash(actor, 561) * 47.621 }
  })
  return function display(p, t, people, px, pz, range, story) {
    for (let { s, pose, fit, early } of sellers) {
      const [x, z] = s.clerk
      const dx = px - x,
        dz = pz - z
      if (abs(dx) > range || abs(dz) > range) continue
      const d = hypot(dx, dz, p.y - 1.721 - s.h)
      if (d > range) continue
      const time = t + early
      const facing = sin(s.a) * dx + cos(s.a) * dz
      if (d < 17 && facing > 0) {
        hear(pose, time, x, z, 0, fit, true, false)
        if (!pose.alias && d < 4) pose.local = story(pose.actor, x, z)
      }
      pose.quiet = facing < 0.52 || abs(p.y - s.h - 1.65) > 1.217
      const attention = facing < 0.52 ? 0 : clamp((4.813 - d) * 0.4)
      const customer = s.customer
      const turn = customer ? (1 - attention) * customer.t : 0
      pose.counter.quiet = 1 - Math.max(attention, turn * 0.928)
      const glance = (dx * cos(s.a) - dz * sin(s.a)) / Math.max(0.62, d)
      pose.look =
        0.136 * sin(0.714 * time) +
        0.053 * sin(time * 1.43) +
        attention * glance * 0.632 +
        (customer
          ? turn *
            (0.101 * sin(customer.s * 0.638) + 0.459 * clamp((customer.u - s.side * 0.418) / 2.12, -1, 1))
          : 0)
      people.place(p, bell.x + x, bell.z + z, time, fit, s.a + 0.022 * cos(0.658 * time), 0, pose)
    }
  }
}

export function prepareTables(plan) {
  const views = []
  for (let table of plan.tables) {
    const party = table.chairs.filter((s) => s.occupied)
    const colours = new Set()
    for (let i = 0; i < party.length; i++) {
      const s = party[i]
      let actor = 10628001 + s.id
      const peer = party[(i + 1) % party.length]
      const fit = (17 * s.id + 3) % 24
      for (let attempt = 0; attempt < 20 && colours.has(dressFor(fit, actor)); attempt++) actor += 131
      colours.add(dressFor(fit, actor))
      const direction = Math.atan2(peer.x - s.x, peer.z - s.z) - s.a
      const glance = peer === s ? 0 : 0.671 * sin(direction)
      const pose = {
        actor,
        seed: actor,
        base: s.h - 0.023,
        role: party.length > 1 ? 'chat' : 'rest',
        aboard: 'bench',
        borough: true,
      }
      views.push({
        s,
        pose,
        glance,
        fit,
        party: party.length > 1,
        speech: hash(actor, 632) * 6.283,
        early: hash(actor, 572) * 43.71,
      })
    }
  }
  return function (p, t, people, px, pz, range, story, wet) {
    for (let { s, pose, glance, fit, party, speech, early } of views) {
      if (wet && !plan.tables[s.table].parasol) continue
      const { x, z } = s
      if (abs(x - px) > range || abs(z - pz) > range) continue
      const d = hypot(x - px, z - pz)
      if (d > range) continue
      const time = t + early
      if (d < 17.12 && party) hear(pose, time, x, z, 0, fit, true, false)
      if (d < 3.718) pose.local ??= story(pose.actor, x, z)
      const talking = party && sin(t * 0.72 + speech) > -0.32
      pose.role = talking ? 'chat' : party ? 'listen' : 'rest'
      pose.look = glance * (0.773 + 0.181 * sin(0.637 * time)) + 0.197 * sin(1.08 * time)
      people.place(p, bell.x + x, bell.z + z, time, fit, s.a + 0.044 * glance, 0, pose)
    }
  }
}
