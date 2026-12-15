import { catalogue } from './wares.js'
import { shelfKey } from './ticket.js'

const key = 'meridian.cabinet.1'
export const capacity = 24
export const serial = (a) => a.shop + '/' + shelfKey(a)
function clean(row, directory) {
  if (!row || typeof row !== 'object' || !Number.isSafeInteger(row.shop)) return null
  let v = directory.lookup(row.shop)
  if (!v || typeof row.kind !== 'string' || !Object.prototype.hasOwnProperty.call(catalogue, row.kind))
    return null
  if (!Number.isInteger(row.variant) || row.variant < 0 || row.variant > 1000) return null
  if (
    !Array.isArray(row.size) ||
    row.size.length !== 3 ||
    row.size.some((k) => !Number.isInteger(k) || k < 1 || k > 4096)
  )
    return null
  const a = { ...v, kind: row.kind, variant: row.variant, size: row.size.slice() }
  if (
    row.tint &&
    Array.isArray(row.tint) &&
    row.tint.length === 3 &&
    row.tint.every((k) => Number.isFinite(k) && k >= 0 && k <= 1)
  )
    a.tint = row.tint.slice()
  if (row.on === false) a.on = false
  if (Number.isInteger(row.design) && row.design >= 0 && row.design < 32) a.design = row.design
  return a
}
// Numbers for the physical shelves are stable. Removing one item
// leaves its neighbours in place even after a reload. Stamps mark
// past visits, independent of items still in the cabinet.
export function cabinet(directory, storage = () => localStorage) {
  const shelf = Array(capacity).fill(null)
  let stamps = 0,
    permanent = true,
    revision = 0
  function indices() {
    return shelf.flatMap((v, i) => (v ? [i] : []))
  }
  function find(a) {
    const id = serial(a)
    return shelf.findIndex((v) => v && serial(v) === id)
  }
  function load() {
    try {
      const data = JSON.parse(storage().getItem(key))
      if (!Array.isArray(data?.shelf)) return
      if (Number.isInteger(data.stamps)) stamps = data.stamps & 0xfff
      for (let i = 0; i < capacity; i++) {
        const v = clean(data.shelf[i], directory)
        if (!v || find(v) !== -1) continue
        shelf[i] = v
        stamps |= 1 << v.trade
      }
    } catch {
      permanent = false
    }
  }
  function save() {
    revision++
    try {
      const archive = shelf.map(
        (a) =>
          a && {
            shop: a.shop,
            kind: a.kind,
            size: a.size,
            variant: a.variant,
            tint: a.tint,
            on: a.on,
            design: a.design,
          },
      )
      storage().setItem(key, JSON.stringify({ stamps, shelf: archive }))
      permanent = true
    } catch {
      permanent = false
    }
  }
  function keep(article) {
    const item = clean(article, directory)
    if (!item) return false
    let k = find(item)
    if (k < 0) k = shelf.indexOf(null)
    if (k === -1) return false
    shelf[k] = item
    stamps |= 1 << item.trade
    save()
    return true
  }
  function release(article) {
    const i = find(article)
    if (i < 0) return false
    shelf[i] = null
    save()
    return true
  }
  function swap(a, b) {
    if (
      !Number.isInteger(a) ||
      a < 0 ||
      a >= shelf.length ||
      !Number.isInteger(b) ||
      b < 0 ||
      b >= shelf.length ||
      a === b
    )
      return false
    const v = shelf[a]
    shelf[a] = shelf[b]
    shelf[b] = v
    save()
    return true
  }
  function owned() {
    return shelf.filter(Boolean)
  }
  load()
  return {
    keep,
    release,
    find,
    owned,
    swap,
    shelf,
    indices,
    get count() {
      return indices().length
    },
    get revision() {
      return revision
    },
    get permanent() {
      return permanent
    },
    get stamps() {
      return stamps
    },
    get complete() {
      return stamps === 4095
    },
    get total() {
      let n = 0
      for (let k = stamps; k; k &= k - 1) n++
      return n
    },
  }
}
