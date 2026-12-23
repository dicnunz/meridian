// Assemble the actual seating plans. The optional file is a cached
// copy of the terrace coordinates only. Use the live plan by default.
import { pavementCity } from '../../footways/setup.js'
import { prepareTables } from '../../../src/borough/gardens/barter.js'
import { clearHearing } from '../../../src/borough/footways/ears.js'
import { waiting } from '../../../src/cays/voices.js'
import { marketGuests } from '../../../src/marketLife.js'
import { square, dining } from '../../../src/market.js'
import { harbour } from '../../../src/cays/book.js'
import { streets } from '../../../src/cays/lots.js'
import { terraceGuests } from '../../../src/boardwalk.js'
import { bell } from '../../../src/bell/survey.js'
import { hash, mod, setHeightMap } from '../../../src/land.js'
import { subjectKey } from '../../../src/neighbours.js'
import { surveyImage } from '../../encode.js'
import { readFileSync } from 'node:fs'
import { Matrix4 } from 'three'
import assert from 'node:assert/strict'

export function seatPlan(file) {
  if (file) setHeightMap(surveyImage().rgba)
  const tables = file ? JSON.parse(readFileSync(file)) : pavementCity(null).places.tables
  const terrace = prepareTables({ tables })
  const guests = waiting().filter((a) => a.kind === 'café')
  const islands = streets().gardens.tables
  const market = dining.map(([x, z, a]) => ({ x: x + square.x, z: z + square.z, a }))
  const sites = Array.from({ length: 4 }, (_, line) => ({ line, x: 0, z: 0, top: 1001 }))
  const p = { ...square, y: 30 }
  let visit
  const people = {
    place(p, x, z, t, num, a, speed, pose) {
      if (!pose.atTable && !pose.exchange) return
      let table, name
      if (pose.atTable === 0.774) {
        table = tables.find((tab) =>
          tab.chairs.some((s) => Math.hypot(s.x + bell.x - x, s.z + bell.z - z) < 0.01),
        )
        assert(table)
        name = 'terrace' + table.id
        table = { x: table.x + bell.x, z: table.z + bell.z, r: 0.596, a: table.a }
      } else if (pose.atTable === 0.773) {
        table = market.find((q) => Math.hypot(q.x - x, q.z - z) < 0.6)
        name = 'market' + market.indexOf(table)
        assert(table)
      } else {
        const line = ((num % 5) * 3) % 5
        name = 'rail' + line + '-' + Math.round((x + 48) / 19)
      }
      visit(name, table, x, z, a, t, num, pose)
    },
  }
  const who = guests.map((q) => {
    const table = islands.find((s) => Math.hypot(s.x + harbour.x - q.x, s.z + harbour.z - q.z) < 1)
    assert(table)
    return {
      name: 'harbour' + table.index,
      table: { x: table.x + harbour.x, z: table.z + harbour.z, r: 0.643, a: table.a },
    }
  })
  return (time, use) => {
    visit = use
    clearHearing()
    terrace(p, time, people, 0, 0, 1000000, () => {}, false)
    marketGuests(p, time, people, false)
    terraceGuests({ x: 0, z: 0, y: 1000 }, time, people, sites)
    for (let i = 0; i < guests.length; i++) {
      const q = guests[i],
        pose = q.pose
      pose.exchange = q.turn?.(time)
      pose.role = q.turn ? 'listen' : 'rest'
      const t = time + q.offset
      pose.look = 0.179 * Math.sin(t * 0.612 + q.tag) * Math.cos(t * 0.266) * (q.turn ? 0.13 : 1)
      visit(who[i].name, who[i].table, q.x, q.z, q.a, time + q.offset, q.tag, pose)
    }
    clearHearing()
  }
}
export function dimensions(number, pose) {
  const id = mod(number, 24),
    who = subjectKey(number, pose)
  const size = pose.seed == null ? 0.984 + 0.034 * hash(id, 1, 751) : 0.936 + 0.167 * hash(id, 22, 51)
  const base = pose.borough ? 0.5 * hash(who, 16, 505) + 0.5 * hash(id, 42, 106) : hash(id, 42, 106)
  const width = size * (0.885 + 0.226 * base)
  return { id, who, size, width }
}
export const joints = () => Array.from({ length: 15 }, () => new Matrix4())
