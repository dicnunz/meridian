import { local } from '../surveyor.js'
// Allocate an odd and even side to each continuous street. Its longest
// axis sets the direction of counting, including for the crescents.
export function townNumbers(stock) {
  const addresses = new Map()
  let edges = new Map()
  for (let b of stock) {
    const q = b.facade
    let coord = local(q, (q.entrance + 0.5) * q.shopWidth - q.w * 0.5)
    let road = edges.get(b.street)
    if (!road) edges.set(b.street, (road = []))
    road.push({ q, b, coord })
  }
  for (let [name, road] of edges) {
    let width = 0,
      height = 0
    for (let { q } of road) {
      width += Math.abs(q.v[0]) * q.w
      height += Math.abs(q.v[1]) * q.w
    }
    let dir = width > height ? 0 : 1
    road.sort((a, b) => a.coord[dir] - b.coord[dir] || a.b.id - b.b.id)
    let odd = 1,
      even = 2
    for (let { q, b } of road) {
      let side = q.out[1 - dir] > 0.0
      let n = side ? odd : even
      if (side) odd += 2
      else even += 2
      addresses.set(b.id, { n, name, full: n + ' ' + name })
    }
  }
  return addresses
}
