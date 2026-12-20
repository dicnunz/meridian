// Store stable scene keys. A changed order or a missing chapter never
// points somebody's saved heart at a different place.
const storageKey = 'meridian-weekend-v1'
export function favourites(cards, columns, lookup = () => localStorage) {
  const byName = new Map(cards.map((c) => [c.key, c]))
  const saved = [],
    pages = cards.length / columns
  let chosen = cards.find((c) => c.key === 'fluke') || cards[0]
  let tab = Math.floor(chosen.id / columns),
    light = true,
    persistent = true
  try {
    const input = JSON.parse(lookup().getItem(storageKey))
    if (Array.isArray(input?.saved)) {
      for (const name of input.saved) {
        const c = byName.get(name)
        if (c && !saved.includes(c)) saved.push(c)
      }
    }
    if (byName.has(input?.last)) chosen = byName.get(input.last)
    tab = input?.personal && saved.includes(chosen) ? pages : Math.floor(chosen.id / columns)
    light = input?.light !== false
  } catch {
    persistent = false
  }
  const mod = (n, m) => ((n % m) + m) % m
  function write() {
    try {
      lookup().setItem(
        storageKey,
        JSON.stringify({
          saved: saved.map((q) => q.key),
          last: chosen.key,
          personal: tab === pages,
          light,
        }),
      )
      persistent = true
    } catch {
      persistent = false
    }
  }
  function contents(t = tab) {
    return t === pages ? saved : cards.slice(t * columns, t * columns + columns)
  }
  function chapter(t) {
    const to = mod(t, pages + (saved.length ? 1 : 0))
    const list = contents(to)
    if (!list.includes(chosen)) chosen = list[0]
    tab = to
    write()
  }
  function pick(c) {
    if (!byName.has(c?.key)) return
    chosen = byName.get(c.key)
    if (!contents().includes(chosen)) tab = Math.floor(chosen.id / columns)
    write()
  }
  function shift(delta) {
    const list = tab === pages ? saved : cards
    pick(list[mod(list.indexOf(chosen) + delta, list.length)])
  }
  function toggle() {
    const k = saved.indexOf(chosen)
    if (k < 0) saved.push(chosen)
    else {
      saved.splice(k, 1)
      if (tab === pages) {
        if (saved.length) chosen = saved[Math.min(k, saved.length - 1)]
        else tab = Math.floor(chosen.id / columns)
      }
    }
    write()
    return k < 0
  }
  function swap(delta) {
    if (tab !== pages) return
    const k = saved.indexOf(chosen),
      to = k + delta
    if (to < 0 || to >= saved.length) return
    saved.splice(k, 1)
    saved.splice(to, 0, chosen)
    write()
  }
  return {
    toggle,
    swap,
    shift,
    chapter,
    pick,
    contents,
    light(on) {
      light = !!on
      write()
    },
    get state() {
      return {
        tab,
        chosen,
        light,
        persistent,
        saved: saved.slice(),
        personal: tab === pages,
        list: contents().slice(),
      }
    },
  }
}
