// Preserve the latest location at the top level so a save can still be
// opened in an earlier build. Old single-position saves are read directly.
const slot = 'meridian.pos.1'
export const memory = 24
const valid = (point) => point && ['x', 'z', 'yaw', 'pitch', 'alt'].every((k) => Number.isFinite(point[k]))
function entry(point) {
  const { earlier, ...spot } = point
  if (typeof spot.name !== 'string' || !spot.name) spot.name = 'Waypoint'
  return spot
}
function same(a, b) {
  // A second press in place must not push another destination off the list.
  // Compare passenger state too, e.g. standing and sitting in the same train.
  return (
    ['x', 'z', 'yaw', 'pitch', 'alt'].every((k) => Math.abs(a[k] - b[k]) < 0.00001) &&
    [
      'aerostat',
      'tram',
      'plane',
      'rail',
      'dive',
      'boat',
      'storey',
      'upper',
      'deck',
      'pod',
      'roadway',
    ].every((k) => JSON.stringify(a[k] ?? null) === JSON.stringify(b[k] ?? null))
  )
}
export function logbook(storage = () => localStorage) {
  let items = [],
    index = 0,
    disk = true
  try {
    const head = JSON.parse(storage().getItem(slot))
    const earlier = Array.isArray(head?.earlier) ? head.earlier : []
    items = [head, ...earlier.slice(0, memory - 1)].filter(valid).map(entry)
  } catch {
    disk = false
  }
  return {
    get items() {
      return items
    },
    get index() {
      return index
    },
    get current() {
      return items[index]
    },
    get durable() {
      return disk
    },
    pick(n) {
      if (Number.isInteger(n) && n >= 0 && n < items.length) index = n
    },
    add(spot) {
      if (!valid(spot)) return
      // Freeze small nested structures such as the pilot and seat data.
      const head = entry(JSON.parse(JSON.stringify(spot)))
      const earlier = items.filter((value) => !same(head, value)).slice(0, memory - 1)
      items = [head, ...earlier]
      index = 0
      try {
        storage().setItem(slot, JSON.stringify({ ...head, earlier }))
        disk = true
      } catch {
        disk = false
      }
    },
  }
}
