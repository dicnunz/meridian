// Same-origin entry for the hosted game. Download in bounded lanes.
// Each piece has a stable address, exact length and digest. A retry
// keeps everything already verified, including the executable.
const { layout, packets, program } = WATERWORKS
const progress = window.meridianArrival
const stored = Array(packets.length).fill(null)
const total = packets.reduce((a, p) => a + p.n, program.n)
const delay = (ms) => new Promise((done) => setTimeout(done, ms))
let loaded = 0,
  busy = false,
  started = false,
  installing
// Do not let a large packet on a slow link look like a stuck load.
// A second attempt only counts past the first attempt's high-water mark.
const credited = new Uint32Array(packets.length)
let reported = -Infinity
function note(length) {
  loaded += length
  const now = performance.now()
  if (now - reported > 70 || loaded === total) {
    reported = now
    progress.transfer((0.954 * loaded) / total)
  }
}
function loadCode() {
  if (installing) return installing
  installing = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = program.path
    script.integrity = program.sri
    script.async = true
    script.fetchPriority = 'high'
    script.onload = () => {
      if (typeof window.openWaterworks !== 'function') return script.onerror()
      note(program.n)
      resolve()
    }
    script.onerror = () => {
      script.remove()
      installing = undefined
      reject(Error('Game download interrupted'))
    }
    document.head.appendChild(script)
  })
  return installing
}
function hex(bytes) {
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}
async function body(reply, n, control, tick) {
  if (!reply.body?.getReader) return new Uint8Array(await reply.arrayBuffer())
  const reader = reply.body.getReader()
  const sink = new Uint8Array(n)
  let offset = 0
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      if (!value.byteLength) continue
      if (value.byteLength > n - offset) throw Error('Long transfer')
      sink.set(value, offset)
      offset += value.byteLength
      tick(offset)
    }
    if (offset !== n) throw Error('Short transfer')
    return sink
  } catch (e) {
    control.abort()
    throw e
  } finally {
    reader.releaseLock()
  }
}
async function download(i) {
  if (stored[i]) return
  const packet = packets[i]
  for (let k = 0; k < 3; k++) {
    const control = new AbortController()
    let watch
    function tick(offset) {
      // This measures time without new bytes, not the transfer duration.
      clearTimeout(watch)
      watch = setTimeout(() => control.abort(), 62000)
      if (offset > credited[i]) {
        note(offset - credited[i])
        credited[i] = offset
      }
    }
    tick(0)
    try {
      const reply = await fetch(packet.path, {
        cache: k === 0 ? 'default' : 'reload',
        credentials: 'same-origin',
        signal: control.signal,
      })
      if (!reply.ok || reply.redirected) throw Error('Missing pack')
      tick(0)
      const bytes = await body(reply, packet.n, control, tick)
      clearTimeout(watch)
      if (bytes.byteLength !== packet.n) throw Error('Short transfer')
      if (window.crypto?.subtle) {
        const sum = await window.crypto.subtle.digest('SHA-256', bytes)
        if (hex(sum) !== packet.sha) throw Error('Damaged pack')
      }
      stored[i] = bytes
      if (credited[i] < packet.n) note(packet.n - credited[i])
      credited[i] = packet.n
      return
    } catch (e) {
      control.abort()
      if (k === 2) throw e
      await delay(523 * (k + 1))
    } finally {
      clearTimeout(watch)
    }
  }
}
async function collect() {
  let next = 0,
    failure
  const radio = navigator.connection
  const metered =
    radio?.saveData ||
    ['slow-2g', '2g', '3g'].includes(radio?.effectiveType) ||
    (radio?.downlink > 0 && radio.downlink < 2)
  const lanes = metered ? 2 : 4
  const lane = async () => {
    while (!failure && next < packets.length) {
      const i = next++
      try {
        await download(i)
      } catch (error) {
        failure = error
      }
    }
  }
  await Promise.all([
    loadCode().catch((e) => {
      failure = e
    }),
    ...Array.from({ length: lanes }, lane),
  ])
  if (failure) throw failure
}

function encode(data) {
  if (typeof data.toBase64 === 'function') return data.toBase64()
  // Let the browser encode on older engines without constructing
  // multi-megabyte temporary strings with spread or apply.
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(new Blob([data]))
  })
}

async function restore() {
  let previous = performance.now(),
    count = 0
  async function open(v) {
    if (!v || typeof v !== 'object') return v
    if (v.pack) {
      const [head, length, blocks] = v.pack
      const bytes = new Uint8Array(length)
      let write = 0
      for (const [id, offset, n, last] of blocks) {
        bytes.set(stored[id].subarray(offset, offset + n), write)
        write += n
        if (last) stored[id] = null
      }
      if (write !== length) throw Error('Incomplete asset')
      const encoded = head + (await encode(bytes))
      count += length
      if (performance.now() - previous > 24) {
        progress.transfer(0.954 + (0.046 * count) / (total - program.n))
        await delay(0)
        previous = performance.now()
      }
      return encoded
    }
    // Packing order defines the last reader of each source block.
    const group = Array.isArray(v) ? [] : {}
    for (const k of Object.keys(v)) group[k] = await open(v[k])
    return group
  }
  return open(layout)
}

async function load() {
  if (busy || started) return
  busy = true
  try {
    await collect()
    started = true
    const source = await restore()
    const launch = window.openWaterworks
    delete window.openWaterworks
    progress.transfer(1)
    launch(source)
  } catch (error) {
    // After unpacking begins, some buffers have already been released.
    // Ask the page to reload only if a partial launch could have occurred.
    progress.error(error?.message || 'Loading failed', started ? undefined : load)
  } finally {
    busy = false
  }
}
load()
