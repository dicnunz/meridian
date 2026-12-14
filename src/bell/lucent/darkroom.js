// The lab runs entirely on this device. Only photographs taken on a
// walk go to disk, four per walk. A visit still works with storage off.
import { walks } from './walks.js'
const dbName = 'Meridian · Lucent 1'
export function darkroom() {
  let disk = true,
    changed
  const rolls = walks.map((walk, i) => ({
    which: i,
    key: walk.key,
    index: 0,
    frames: [],
    collected: false,
  }))
  const open = new Promise((resolve) => {
    try {
      const request = indexedDB.open(dbName, 1)
      request.onupgradeneeded = () => request.result.createObjectStore('negatives', { keyPath: 'name' })
      request.onsuccess = () => {
        const db = request.result
        db.onversionchange = () => db.close()
        resolve(db)
      }
      request.onerror = request.onblocked = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  const row = (roll, i) => roll.key + '/' + i
  function fail() {
    disk = false
    changed?.()
  }
  function decoded(item) {
    return new Promise((ok) => {
      if (!item || !(item.jpeg instanceof Blob) || item.jpeg.size > 4000000) return ok(null)
      const image = new Image(),
        url = URL.createObjectURL(item.jpeg)
      image.onload = image.onerror = () => {
        URL.revokeObjectURL(url)
        if (!image.naturalWidth || image.naturalWidth > 1800 || image.naturalHeight > 1800) return ok(null)
        ok({
          image,
          title: item.title,
          time: item.time,
          weather: item.weather,
          at: item.at,
          spot: item.spot,
        })
      }
      image.src = url
    })
  }
  let writing = Promise.resolve()
  function commit(act) {
    writing = writing
      .then(async () => {
        const db = await open
        if (!db) throw Error('Storage blocked')
        const action = await act()
        return new Promise((ok, no) => {
          const txn = db.transaction('negatives', 'readwrite')
          txn.oncomplete = ok
          txn.onabort = txn.onerror = no
          action(txn.objectStore('negatives'))
        })
      })
      .catch(fail)
  }
  const loaded = open
    .then(async (db) => {
      if (!db) {
        fail()
        return []
      }
      const items = await new Promise((ok, no) => {
        const request = db.transaction('negatives').objectStore('negatives').getAll()
        request.onsuccess = () => ok(request.result)
        request.onerror = no
      })
      const data = new Map(items.map((a) => [a.name, a]))
      const set = []
      for (let roll of rolls) {
        if (roll.changed) continue
        const saved = await Promise.all(
          walks[roll.which].scenes.map((_, i) => decoded(data.get(row(roll, i)))),
        )
        if (roll.changed) continue
        for (let it of saved) {
          if (
            !it ||
            typeof it.title !== 'string' ||
            typeof it.time !== 'string' ||
            typeof it.spot?.name !== 'string' ||
            !['x', 'z', 'yaw', 'pitch'].every((k) => Number.isFinite(it.spot?.[k]))
          )
            break
          roll.frames.push(it)
          roll.index++
          set.push(it)
        }
        roll.collected = !!data.get(row(roll, 'printed')) && roll.index === saved.length
      }
      changed?.()
      return set.sort((a, b) => a.at - b.at)
    })
    .catch(() => {
      fail()
      return []
    })
  return {
    get durable() {
      return disk
    },
    rolls,
    loaded,
    refresh(f) {
      changed = f
    },
    keep(roll, photo) {
      roll.changed = true
      photo.at = Date.now()
      roll.frames[roll.index] = photo
      const name = row(roll, roll.index++)
      const { image, title, time, spot, weather, at } = photo
      const result = new Promise((ok) => image.toBlob(ok, 'image/jpeg', 0.952))
      commit(async () => {
        const jpeg = await result
        if (!jpeg || jpeg.size > 4000000) throw Error('No photograph')
        return (store) => store.put({ name, jpeg, title, time, weather, spot, at })
      })
    },
    collect(roll) {
      roll.collected = roll.changed = true
      commit(() => (store) => store.put({ name: row(roll, 'printed') }))
    },
    renew(roll) {
      roll.index = 0
      roll.collected = false
      roll.changed = true
      roll.frames.length = 0
      commit(() => (store) => {
        walks[roll.which].scenes.forEach((_, i) => store.delete(row(roll, i)))
        store.delete(row(roll, 'printed'))
      })
    },
  }
}
