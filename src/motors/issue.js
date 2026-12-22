// A parked car and a moving service may have the same small number.
// Reserve separate ranges and compact the live service addresses into
// a station-wide register, independent of model, colour and draw order.
export const alphabet = 'BCDFGHJKLMNPRSTVWXYZ'
export const glyphs = alphabet + '0123456789'
export function bayId(id) {
  if (id === 'intake-visitor') return 60000001
  if (id === 'water-board') return 60000002
  if (typeof id === 'number') return 50000000 + id
  return 60000000
}
export function trafficId(uid) {
  if (uid >= 3000000000) return uid - 3000000000 + 40000000
  if (uid >= 2000000000) return uid - 2000000000 + 30000000
  if (uid >= 1420000000) return uid - 1420000000 + 20000000
  if (uid >= 1000000000) return uid - 1000000000 + 10000000
  return uid
}
// 20^3 letter groups and 10^4 numbers. Interleave the series so
// neighbours receive separate batches. The multiplier is coprime
// to 80,000,000, and the product fits in an exact JS integer.
export const registration = (key) => (key * 25681177 + 33089143) % 80000000
// Three 5-bit letters and four 4-bit digits. The same pair of small
// integers goes to a near material or a buffered instance.
export function emboss(key, out) {
  const n = registration(key)
  const letters = Math.floor(n / 10000)
  const number = n % 10000
  out.x = Math.floor(letters / 400) + 32 * (Math.floor(letters / 20) % 20) + 1024 * (letters % 20)
  out.y =
    Math.floor(number / 1000) +
    16 * (Math.floor(number / 100) % 10) +
    256 * (Math.floor(number / 10) % 10) +
    4096 * (number % 10)
  return out
}
