import { strict as assert } from 'node:assert'
import { cards, count, sections } from '../../src/weekend/stops.js'
import { favourites } from '../../src/weekend/journal.js'

assert.equal(cards.length, sections.length * count)
assert.equal(new Set(cards.map((c) => c.key)).size, cards.length)
for (const c of cards) {
  assert(c.id >= 0 && c.id < cards.length && cards[c.id] === c)
  assert(c.hour > 0 && c.hour < 24 && c.action && c.area && c.title && c.key && c.story)
}
let seed = 6394874
const random = (n) => {
  seed = Math.imul(16807, seed) >>> 0
  return Math.floor((seed / 4294967296) * n)
}
let size = 0,
  saves = 0,
  reorders = 0,
  backs = 0,
  rests = 0
for (const mode of ['normal', 'malformed', 'restricted', 'readOnly', 'legacy']) {
  let text =
    mode === 'legacy'
      ? JSON.stringify({
          saved: ['nowhere', 'dog', 'dog', 'red', 23, {}, null],
          last: 'red',
          personal: true,
          light: false,
        })
      : mode === 'malformed'
        ? '{;'
        : null
  const fake = {
    getItem() {
      return text
    },
    setItem(k, v) {
      if (mode === 'readOnly') throw Error('Write denied')
      assert.equal(k, 'meridian-weekend-v1')
      saves++
      text = v
    },
  }
  const init = () =>
    favourites(cards, count, () => {
      if (mode === 'restricted') throw Error('Storage denied')
      return fake
    })
  let j = init()
  if (mode === 'legacy') {
    const s = j.state
    assert.equal(s.personal, true)
    assert.equal(s.light, false)
    assert.deepEqual(
      s.saved.map((x) => x.key),
      ['dog', 'red'],
    )
  } else if (mode === 'restricted' || mode === 'malformed') assert(!j.state.persistent)
  // Deliberately start with a complete list and walk it to empty.
  for (let c of cards) {
    j.pick(c)
    if (!j.state.saved.includes(c)) j.toggle()
  }
  j.chapter(sections.length)
  for (let n = 0; n < cards.length; n++) {
    const s = j.state
    assert.equal(s.saved.length, cards.length - n)
    assert(s.personal)
    j.toggle()
  }
  assert(!j.state.personal)
  assert.equal(j.state.saved.length, 0)
  for (let k = 0; k < 10055; k++) {
    const s = j.state
    const direction = random(2) ? -1 : 1
    const oldList = s.personal ? s.saved : cards
    const picked = oldList.indexOf(s.chosen)
    switch (random(9)) {
      case 0:
      case 1:
        j.shift(direction)
        assert.equal(j.state.chosen, oldList[(picked + oldList.length + direction) % oldList.length])
        break
      case 2:
        j.chapter(s.tab + direction)
        break
      case 3:
        j.pick(cards[random(cards.length)])
        break
      case 4:
      case 5: {
        const spare = s.saved.indexOf(s.chosen) < 0
        assert.equal(j.toggle(), spare)
        assert.equal(j.state.saved.includes(s.chosen), spare)
        assert.equal(j.state.saved.length, s.saved.length + (spare ? 1 : -1))
        break
      }
      case 6:
        j.light(!s.light)
        assert.notEqual(j.state.light, s.light)
        break
      case 7:
        j.swap(direction)
        if (s.personal && picked + direction >= 0 && picked + direction < s.saved.length) {
          assert.equal(j.state.saved[picked + direction], s.chosen)
          reorders++
        } else assert.deepEqual(j.state.saved, s.saved)
        break
      case 8:
        if (s.persistent) {
          j = init()
          assert.deepEqual(j.state, s)
          rests++
        }
        if (j.state.saved.length && random(2)) {
          j.chapter(sections.length)
          backs++
        }
    }
    const next = j.state
    assert.equal(next.list.filter((c) => c === next.chosen).length, 1)
    assert.equal(next.personal, next.tab === sections.length)
    assert.equal(next.saved.length, new Set(next.saved).size)
    assert.equal(next.persistent, mode !== 'readOnly' && mode !== 'restricted')
    assert(next.saved.every((c) => cards[c.id] === c))
    size++
  }
}
assert(reorders > 100 && rests > 1000 && backs > 150)
console.log({ size, saves, reorders, backs, rests })
