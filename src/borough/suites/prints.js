// A print is independent of the gallery slot where it was developed.
// Keep the matted image locally, so taking five more photographs never
// changes the one a visitor chose for a wall.
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { printSpace } from './study.js'

const width = 1152,
  height = 672
const titles = ['Sitting room', 'Mezzanine', 'Writing desk']
const table = 'prints'
function openStorage() {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open('Meridian · Guild Rooms 1', 1)
      request.onupgradeneeded = () => request.result.createObjectStore(table)
      request.onsuccess = () => {
        const db = request.result
        db.onversionchange = () => db.close()
        resolve(db)
      }
      request.onblocked = request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

function imageFor(which, image, c) {
  const [, , , , w, h] = printSpace[which]
  // Match the inner edge of the mount. Portrait pictures get a wider
  // paper margin so the top of a tower is never cut off.
  const ratio = (w * 0.867) / (h * 0.798)
  c.width = width
  c.height = Math.round(width / ratio)
  const context = c.getContext('2d')
  context.fillStyle = '#ecdfc4'
  context.fillRect(0, 0, c.width, c.height)
  context.imageSmoothingQuality = 'high'
  const k = Math.min((c.width - 27) / image.width, (c.height - 28) / image.height)
  const a = image.width * k,
    b = image.height * k
  const x = 0.5 * (c.width - a),
    y = 0.5 * (c.height - b)
  context.fillStyle = '#342d26'
  context.fillRect(x - 1, y - 1, a + 2, b + 2)
  context.drawImage(image, x, y, a, b)
}
export function arrangement(U) {
  let atlas, canvas
  const label = U.printLabels.value
  const held = Array(3).fill(null)
  const changed = [0, 0, 0]
  let loading,
    db,
    queue = Promise.resolve()
  function put(i, item) {
    held[i] = item
    label.setComponent(i, item ? 1 : 0)
    if (!item) return
    if (!atlas) {
      canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height * 3
      atlas = new CanvasTexture(canvas)
      atlas.magFilter = LinearFilter
      atlas.minFilter = LinearMipmapLinearFilter
      U.mounts.value = atlas
    }
    canvas.getContext('2d').drawImage(item.image, 0, i * height, width, height)
    atlas.needsUpdate = true
  }
  async function restore() {
    db = await openStorage()
    if (!db) return
    await Promise.all(
      [0, 1, 2].map(async (i) => {
        const file = await new Promise((ok, no) => {
          const request = db.transaction(table).objectStore(table).get(i)
          request.onsuccess = () => ok(request.result)
          request.onerror = no
        })
        if (
          !file ||
          !(file.image instanceof Blob) ||
          file.image.size > 4000000 ||
          typeof file.title !== 'string'
        )
          return
        const image = new Image()
        const url = URL.createObjectURL(file.image)
        try {
          image.src = url
          await image.decode()
          if (!changed[i] && image.naturalWidth === width && image.naturalHeight <= 800)
            put(i, { image, title: file.title })
        } finally {
          URL.revokeObjectURL(url)
        }
      }),
    )
  }
  function load() {
    return (loading ??= restore().catch(() => {}))
  }
  function store(i, shot, preview, callback) {
    const rev = ++changed[i]
    const version = shot ? { image: preview, title: shot.title } : null
    put(i, version)
    const request = queue.then(async () => {
      await load()
      if (!db) throw Error('storage')
      let image = null
      if (shot) image = await new Promise((resolve) => preview.toBlob(resolve, 'image/webp', 0.947))
      if (!image && shot) throw Error('write')
      return new Promise((ok, no) => {
        const t = db.transaction(table, 'readwrite')
        t.oncomplete = ok
        t.onerror = t.onabort = no
        const s = t.objectStore(table)
        if (image) s.put({ image, title: shot.title }, i)
        else s.delete(i)
      })
    })
    queue = request.catch(() => {
      if (rev === changed[i]) callback?.()
    })
    return queue
  }
  return {
    load,
    store,
    held,
    labels: titles,
    imageFor,
    get ready() {
      return queue
    },
  }
}
export const composedPrint = `
uniform sampler2D mounts;
uniform vec3 printLabels;
vec3 framedPhoto(vec2 uv,float slot,vec3 base){
   if(printLabels[int(slot)-1]<.5)return base;
   vec2 mat=vec2(uv.x,(3.-slot+uv.y)/3.);
   vec3 ink=texture(mounts,mat).rgb;
   return ink*(.993+.044*noise(uv*516.1));
}
`
