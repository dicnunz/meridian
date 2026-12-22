// The sparse lower margin of the road book holds one index per 16
// knots. Each non-empty page is a 16-bit occupancy mask followed by a
// two-sided cut record per occupied knot. No extra terrain sampler.
export const signStart = 2048 * 2048 - 91000
export const pageStart = signStart - 11 * 2048
export const walkBase = 2048 * 1280
export function engrave(book, origin, plan, used) {
  if (!plan) return
  const { net, lines } = plan
  const offset = (origin - walkBase) >> 1
  const capacity = (signStart - pageStart) * 32
  if (offset < 0 || offset + net.values.length > capacity) throw Error('Footway index overflow')
  const code = new Uint16Array(capacity)
  for (const edge of net.edges) {
    const row = lines[edge.id]
    if (row) code.set(row.cover, offset + edge.first)
  }
  let count = 0,
    hits = 0,
    unique = 0
  const cursor = pageStart * 4
  const page = new Map()
  const set = (at, n) => {
    book[at] = n
    book[at + 1] = n >> 8
  }
  for (let i = 0; i < capacity; i += 16) {
    let bits = 0
    for (let j = 0; j < 16; j++) if (code[i + j]) bits |= 1 << j
    if (!bits) continue
    hits++
    const id = String.fromCharCode(...code.subarray(i, i + 16))
    let ptr = page.get(id)
    if (!ptr) {
      ptr = ++count
      page.set(id, ptr)
      unique++
      set(cursor - 2 * ptr, bits)
      for (let j = 0; j < 16; j++) if (code[i + j]) set(cursor - 2 * ++count, code[i + j])
    }
    set(cursor + (i >> 3), ptr)
  }
  if (count >= 65536 || cursor - 2 * count < 4 * used) throw Error('Footway data overflow')
  return { entries: hits, unique, bytes: 2 * count, free: cursor - 2 * count - 4 * used }
}
