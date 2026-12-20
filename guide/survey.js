// Export only the information used on the city walk spread. The marks
// are the actual player landings, down to the correct side of a counter.
import { surveyWorld } from '../tools/outingSetup.js'
import { bell } from '../src/bell/survey.js'
import { writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { cards, ticket } from '../src/weekend/stops.js'
const { days, stops } = surveyWorld(process.argv[2])
const local = (v) => [+(v.x - bell.x).toFixed(3), +(v.z - bell.z).toFixed(3)]
const outings = days.map((d) => ({
  name: d.name,
  area: d.area,
  action: d.action,
  point: local(d.pin),
  upper: !!d.pin.upper,
}))
const platforms = stops.map(local)
for (const c of cards.filter((c) => c.code[0] === 'D')) {
  const t = ticket(c, [])
  assert.deepEqual(local(t), outings[Number(c.code.slice(1))].point)
}
assert.equal(outings.length, 30)
writeFileSync('guide/bell.json', JSON.stringify({ outings, platforms }) + '\n')
console.log('Exported', outings.length, 'city stops,', platforms.length, 'platforms')
